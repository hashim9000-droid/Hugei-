import { EventEmitter } from 'events';
import Redis from 'ioredis';
import { serverEnv } from '../config/env.ts';

export interface RealtimeEnvelope {
  id: string;
  channel: string;
  type: 'chat_message' | 'typing' | 'read_receipt' | 'live_comment' | 'live_gift' | 'notification' | 'presence';
  payload: Record<string, unknown>;
  publishedAt: string;
}

type MessageHandler = (envelope: RealtimeEnvelope) => void;

export interface PubSubAdapter {
  readonly mode: 'redis' | 'memory';
  publish(channel: string, envelope: RealtimeEnvelope): Promise<void>;
  subscribe(channel: string, handler: MessageHandler): () => void;
  close(): Promise<void>;
}

/**
 * In-memory EventEmitter Pub/Sub fallback for single-node local/preview deployments.
 */
class MemoryPubSub implements PubSubAdapter {
  readonly mode = 'memory' as const;
  private readonly emitter = new EventEmitter();

  constructor() {
    this.emitter.setMaxListeners(5000);
  }

  async publish(channel: string, envelope: RealtimeEnvelope): Promise<void> {
    this.emitter.emit(channel, envelope);
  }

  subscribe(channel: string, handler: MessageHandler): () => void {
    this.emitter.on(channel, handler);
    return () => {
      this.emitter.off(channel, handler);
    };
  }

  async close(): Promise<void> {
    this.emitter.removeAllListeners();
  }
}

/**
 * Redis Pub/Sub adapter (dual dedicated publisher & subscriber connections via ioredis)
 * for horizontal fan-out across stateless Cloud Run / GKE pods.
 */
class RedisPubSub implements PubSubAdapter {
  readonly mode = 'redis' as const;
  private readonly pub: Redis;
  private readonly sub: Redis;
  private readonly handlers = new Map<string, Set<MessageHandler>>();
  private readonly subscribedChannels = new Set<string>();

  constructor(redisUrl: string, tlsEnabled: boolean) {
    const redisOptions = {
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
      lazyConnect: true,
      ...(tlsEnabled ? { tls: {} } : {}),
    };
    this.pub = new Redis(redisUrl, redisOptions);
    this.sub = new Redis(redisUrl, redisOptions);

    this.pub.on('error', (err) => {
      console.error('[hugei:redis:pub] error:', err.message);
    });
    this.sub.on('error', (err) => {
      console.error('[hugei:redis:sub] error:', err.message);
    });

    this.sub.on('message', (channel: string, raw: string) => {
      const set = this.handlers.get(channel);
      if (!set || set.size === 0) return;
      try {
        const envelope = JSON.parse(raw) as RealtimeEnvelope;
        for (const handler of set) {
          handler(envelope);
        }
      } catch (err) {
        console.error('[hugei:redis:sub] invalid JSON payload:', err);
      }
    });
  }

  async connect(): Promise<void> {
    await Promise.all([this.pub.connect(), this.sub.connect()]);
  }

  async publish(channel: string, envelope: RealtimeEnvelope): Promise<void> {
    await this.pub.publish(channel, JSON.stringify(envelope));
  }

  subscribe(channel: string, handler: MessageHandler): () => void {
    let set = this.handlers.get(channel);
    if (!set) {
      set = new Set();
      this.handlers.set(channel, set);
    }
    set.add(handler);

    if (!this.subscribedChannels.has(channel)) {
      this.subscribedChannels.add(channel);
      void this.sub.subscribe(channel).catch((err) => {
        console.error('[hugei:redis:sub] subscribe error:', err);
      });
    }

    return () => {
      const current = this.handlers.get(channel);
      if (!current) return;
      current.delete(handler);
      if (current.size === 0) {
        this.handlers.delete(channel);
        this.subscribedChannels.delete(channel);
        void this.sub.unsubscribe(channel).catch(() => {});
      }
    };
  }

  async close(): Promise<void> {
    await Promise.allSettled([this.pub.quit(), this.sub.quit()]);
  }
}

let activeAdapter: PubSubAdapter | null = null;

export async function initPubSub(): Promise<PubSubAdapter> {
  if (activeAdapter) return activeAdapter;

  const redisUrl = serverEnv.redis.url;
  if (redisUrl) {
    try {
      const redisAdapter = new RedisPubSub(redisUrl, serverEnv.redis.tlsEnabled);
      await redisAdapter.connect();
      activeAdapter = redisAdapter;
      console.log(`[hugei:pubsub] Connected to Redis Pub/Sub cluster (tls: ${serverEnv.redis.tlsEnabled})`);
      return activeAdapter;
    } catch (err) {
      console.warn(
        '[hugei:pubsub] Redis unavailable, falling back to in-memory Pub/Sub:',
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  activeAdapter = new MemoryPubSub();
  return activeAdapter;
}

export function getPubSub(): PubSubAdapter {
  if (!activeAdapter) {
    activeAdapter = new MemoryPubSub();
  }
  return activeAdapter;
}
