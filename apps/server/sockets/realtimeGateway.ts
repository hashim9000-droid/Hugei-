import type { Server as HttpServer } from 'http';
import type { Request, Response } from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import crypto from 'crypto';
import { getPubSub, type RealtimeEnvelope } from '../services/pubsub.ts';
import { serverEnv, isOriginAllowed } from '../config/env.ts';

const CHANNEL_REGEX = /^(chat|live|notifications):[a-zA-Z0-9_\-]{1,64}$/;
const MAX_CHANNELS_PER_SOCKET = 24;
const MAX_WS_PAYLOAD_BYTES = 16 * 1024;
const WS_RATE_LIMIT_PER_MIN = Math.min(serverEnv.rateLimit.maxPerMin, 120);

interface SocketState {
  uid: string;
  isAlive: boolean;
  unsubs: Map<string, () => void>;
  msgCount: number;
  windowStart: number;
}

const activeSockets = new Set<WebSocket>();
let wssInstance: WebSocketServer | null = null;

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function parseWsUid(urlStr: string | undefined): string {
  if (!urlStr) return 'demo_guest';
  try {
    const parsed = new URL(urlStr, 'http://localhost');
    const token = parsed.searchParams.get('token') || '';
    if (token.startsWith('hugei-local:')) {
      return token.slice('hugei-local:'.length).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'user_alex';
    }
    const uid = parsed.searchParams.get('uid');
    if (uid && !serverEnv.isProduction) {
      return uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'demo_guest';
    }
  } catch {
    // ignore malformed URL
  }
  return 'demo_guest';
}

export async function publishRealtimeEvent(
  channel: string,
  type: RealtimeEnvelope['type'],
  payload: Record<string, unknown>
): Promise<RealtimeEnvelope | null> {
  if (!CHANNEL_REGEX.test(channel)) return null;
  const envelope: RealtimeEnvelope = {
    id: `evt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    channel,
    type,
    payload,
    publishedAt: new Date().toISOString(),
  };
  await getPubSub().publish(channel, envelope);
  return envelope;
}

export function getRealtimeStats() {
  return {
    pubsubMode: getPubSub().mode,
    activeWebSockets: activeSockets.size,
  };
}

/**
 * Attaches the scalable WebSocket gateway to the Node HTTP server on path `/ws`.
 */
export function attachWebSocketGateway(httpServer: HttpServer): WebSocketServer {
  if (wssInstance) return wssInstance;

  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws',
    maxPayload: MAX_WS_PAYLOAD_BYTES,
    verifyClient: ({ origin }, callback) => {
      if (isOriginAllowed(origin)) {
        callback(true);
        return;
      }
      callback(false, 403, 'Origin not allowed');
    },
  });
  wssInstance = wss;

  // Heartbeat sweep to terminate dead TCP sockets and avoid memory leaks
  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      const state = (ws as WebSocket & { _hugei?: SocketState })._hugei;
      if (!state) continue;
      if (!state.isAlive) {
        ws.terminate();
        continue;
      }
      state.isAlive = false;
      ws.ping();
    }
  }, 30000);
  heartbeat.unref?.();

  wss.on('connection', (ws, req) => {
    const uid = parseWsUid(req.url);
    const state: SocketState = {
      uid,
      isAlive: true,
      unsubs: new Map(),
      msgCount: 0,
      windowStart: Date.now(),
    };
    (ws as WebSocket & { _hugei?: SocketState })._hugei = state;
    activeSockets.add(ws);

    const safeSend = (data: unknown) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(data));
      }
    };

    safeSend({
      type: 'connected',
      uid,
      pubsubMode: getPubSub().mode,
      serverTime: new Date().toISOString(),
    });

    // Auto-subscribe user to their personal notifications channel
    const notifChannel = `notifications:${uid}`;
    if (CHANNEL_REGEX.test(notifChannel)) {
      const unsub = getPubSub().subscribe(notifChannel, (env) => safeSend(env));
      state.unsubs.set(notifChannel, unsub);
    }

    ws.on('pong', () => {
      state.isAlive = true;
    });

    ws.on('message', async (raw) => {
      const now = Date.now();
      if (now - state.windowStart > 60000) {
        state.windowStart = now;
        state.msgCount = 0;
      }
      state.msgCount += 1;
      if (state.msgCount > WS_RATE_LIMIT_PER_MIN) {
        safeSend({ type: 'error', error: 'Rate limit exceeded' });
        return;
      }

      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString('utf8')) as Record<string, unknown>;
      } catch {
        safeSend({ type: 'error', error: 'Malformed JSON payload' });
        return;
      }

      const action = sanitizeText(msg.action, 32);
      const channel = sanitizeText(msg.channel, 96);

      if (action === 'ping') {
        safeSend({ type: 'pong', ts: Date.now() });
        return;
      }

      if (!CHANNEL_REGEX.test(channel)) {
        safeSend({ type: 'error', error: 'Invalid channel name' });
        return;
      }

      if (action === 'subscribe') {
        if (channel.startsWith('notifications:') && channel !== `notifications:${uid}`) {
          safeSend({ type: 'error', error: 'Cannot subscribe to another user notifications' });
          return;
        }
        if (state.unsubs.has(channel)) return;
        if (state.unsubs.size >= MAX_CHANNELS_PER_SOCKET) {
          safeSend({ type: 'error', error: 'Channel subscription limit reached' });
          return;
        }
        const unsub = getPubSub().subscribe(channel, (env) => safeSend(env));
        state.unsubs.set(channel, unsub);
        safeSend({ type: 'subscribed', channel });
        return;
      }

      if (action === 'unsubscribe') {
        const unsub = state.unsubs.get(channel);
        if (unsub) {
          unsub();
          state.unsubs.delete(channel);
        }
        safeSend({ type: 'unsubscribed', channel });
        return;
      }

      if (action === 'publish') {
        const typeRaw = sanitizeText(msg.type, 32);
        const text = sanitizeText(msg.text, 1000);
        const senderName = sanitizeText(msg.senderName, 60) || uid;

        if (channel.startsWith('chat:') && typeRaw === 'typing') {
          await publishRealtimeEvent(channel, 'typing', {
            senderId: uid,
            senderName,
            isTyping: Boolean(msg.isTyping),
          });
          return;
        }

        if (channel.startsWith('chat:') && typeRaw === 'read_receipt') {
          const messageId = sanitizeText(msg.messageId, 128);
          if (!messageId) {
            safeSend({ type: 'error', error: 'messageId is required for read_receipt' });
            return;
          }
          await publishRealtimeEvent(channel, 'read_receipt', {
            readerId: uid,
            messageId,
            readAt: new Date().toISOString(),
          });
          return;
        }

        if (!text) {
          safeSend({ type: 'error', error: 'Message text is required' });
          return;
        }

        if (channel.startsWith('chat:') && typeRaw === 'chat_message') {
          await publishRealtimeEvent(channel, 'chat_message', {
            senderId: uid,
            senderName,
            text,
          });
          return;
        }

        if (channel.startsWith('live:') && typeRaw === 'live_comment') {
          await publishRealtimeEvent(channel, 'live_comment', {
            user: senderName,
            text,
            kind: 'comment',
          });
          return;
        }

        safeSend({ type: 'error', error: 'Unsupported publish action for channel' });
      }
    });

    ws.on('close', () => {
      for (const unsub of state.unsubs.values()) {
        unsub();
      }
      state.unsubs.clear();
      activeSockets.delete(ws);
    });

    ws.on('error', () => {
      activeSockets.delete(ws);
    });
  });

  wss.on('close', () => {
    clearInterval(heartbeat);
  });

  return wss;
}

/**
 * Server-Sent Events (SSE) handler for instant fallback & unidirectional fan-out.
 * Route: GET /api/v1/events/stream?channels=live:main,notifications:user_alex
 */
export function handleSseStream(req: Request, res: Response): void {
  const uid = req.auth?.uid || 'demo_guest';
  const rawChannels = typeof req.query.channels === 'string' ? req.query.channels : '';
  const requested = rawChannels
    .split(',')
    .map((c) => c.trim())
    .filter((c) => CHANNEL_REGEX.test(c))
    .filter((c) => !c.startsWith('notifications:') || c === `notifications:${uid}`)
    .slice(0, 12);

  const channels = new Set<string>(requested);
  channels.add(`notifications:${uid}`);

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  res.write(`retry: 3000\n`);
  res.write(
    `event: connected\ndata: ${JSON.stringify({
      uid,
      channels: Array.from(channels),
      pubsubMode: getPubSub().mode,
      serverTime: new Date().toISOString(),
    })}\n\n`
  );

  const unsubs: Array<() => void> = [];
  for (const ch of channels) {
    const unsub = getPubSub().subscribe(ch, (env) => {
      res.write(`id: ${env.id}\n`);
      res.write(`event: ${env.type}\n`);
      res.write(`data: ${JSON.stringify(env)}\n\n`);
    });
    unsubs.push(unsub);
  }

  // Keepalive comment every 20s prevents reverse proxies from closing idle SSE streams
  const keepalive = setInterval(() => {
    res.write(`: keepalive ${Date.now()}\n\n`);
  }, 20000);
  keepalive.unref?.();

  req.on('close', () => {
    clearInterval(keepalive);
    for (const unsub of unsubs) {
      unsub();
    }
  });
}
