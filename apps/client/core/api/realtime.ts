import { clientEnv } from '../config/env';

export interface RealtimeMessageEvent {
  id: string;
  channel: string;
  type: 'chat_message' | 'typing' | 'read_receipt' | 'live_comment' | 'live_gift' | 'notification' | 'presence';
  payload: Record<string, unknown>;
  publishedAt: string;
}

type Listener = (event: RealtimeMessageEvent) => void;

/**
 * Client-side real-time gateway connector:
 * - Connects via WebSocket (/ws) first
 * - Automatically falls back to Server-Sent Events (/api/v1/events/stream) if WS fails
 * - Reconnects with exponential backoff and jitter
 * - Cleanly resubscribes active channels after reconnect
 */
export class HugeiRealtimeClient {
  private ws: WebSocket | null = null;
  private sse: EventSource | null = null;
  private channels = new Set<string>();
  private listeners = new Set<Listener>();
  private statusListeners = new Set<(status: 'connected' | 'reconnecting') => void>();
  private reconnectAttempts = 0;
  private reconnectTimer: number | null = null;
  private destroyed = false;
  private token = 'hugei-local:user_alex';

  setToken(token: string) {
    if (this.token === token) return;
    this.token = token;
    if (this.ws || this.sse) {
      this.connect();
    }
  }

  onEvent(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  onStatus(listener: (status: 'connected' | 'reconnecting') => void): () => void {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  }

  private emitStatus(status: 'connected' | 'reconnecting') {
    for (const l of this.statusListeners) l(status);
  }

  private emitEvent(event: RealtimeMessageEvent) {
    for (const l of this.listeners) l(event);
  }

  connect(): void {
    if (this.destroyed || typeof window === 'undefined') return;
    this.closeTransports();

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsBase = clientEnv.wsBaseUrl || `${protocol}//${window.location.host}`;
    const wsUrl = `${wsBase}/ws?token=${encodeURIComponent(this.token)}`;

    try {
      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      ws.onopen = () => {
        this.reconnectAttempts = 0;
        this.emitStatus('connected');
        for (const ch of this.channels) {
          ws.send(JSON.stringify({ action: 'subscribe', channel: ch }));
        }
      };

      ws.onmessage = (evt) => {
        try {
          const data = JSON.parse(String(evt.data));
          if (data?.channel && data?.type) {
            this.emitEvent(data as RealtimeMessageEvent);
          }
        } catch {
          // ignore malformed packet
        }
      };

      ws.onerror = () => {
        ws.close();
      };

      ws.onclose = () => {
        if (this.destroyed) return;
        this.ws = null;
        this.emitStatus('reconnecting');
        this.openSseFallback();
        this.scheduleReconnect();
      };
    } catch {
      this.openSseFallback();
      this.scheduleReconnect();
    }
  }

  private openSseFallback(): void {
    if (this.destroyed || typeof EventSource === 'undefined' || this.sse) return;
    const chList = Array.from(this.channels).join(',');
    const tokenParam = this.token.startsWith('hugei-local:') ? `&token=${encodeURIComponent(this.token)}` : '';
    const url = `${clientEnv.apiBaseUrl}/v1/events/stream?channels=${encodeURIComponent(chList)}${tokenParam}`;
    try {
      const es = new EventSource(url);
      this.sse = es;
      const forward = (evt: MessageEvent) => {
        try {
          const data = JSON.parse(String(evt.data));
          if (data?.channel && data?.type) {
            this.emitEvent(data as RealtimeMessageEvent);
          }
        } catch {
          // ignore malformed event
        }
      };
      es.addEventListener('connected', () => this.emitStatus('connected'));
      es.addEventListener('chat_message', forward);
      es.addEventListener('live_comment', forward);
      es.addEventListener('live_gift', forward);
      es.addEventListener('notification', forward);
      es.onerror = () => {
        this.sse?.close();
        this.sse = null;
      };
    } catch {
      // ignore SSE error in restricted sandboxes
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer !== null || this.destroyed) return;
    const delay = Math.min(15000, 1200 * Math.pow(1.6, this.reconnectAttempts)) + Math.random() * 400;
    this.reconnectAttempts += 1;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  subscribe(channel: string): void {
    this.channels.add(channel);
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ action: 'subscribe', channel }));
    }
  }

  unsubscribe(channel: string): void {
    this.channels.delete(channel);
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ action: 'unsubscribe', channel }));
    }
  }

  publish(channel: string, type: 'chat_message' | 'live_comment', payload: { text: string; senderName: string }): boolean {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ action: 'publish', channel, type, ...payload }));
      return true;
    }
    return false;
  }

  private closeTransports(): void {
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
    if (this.sse) {
      this.sse.close();
      this.sse = null;
    }
  }

  destroy(): void {
    this.destroyed = true;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.closeTransports();
    this.listeners.clear();
    this.statusListeners.clear();
  }
}

export const realtimeClient = new HugeiRealtimeClient();
