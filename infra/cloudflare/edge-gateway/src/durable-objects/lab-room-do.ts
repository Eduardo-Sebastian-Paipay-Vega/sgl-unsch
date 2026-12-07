/**
 * Durable Object de sala por laboratorio (`tenant:{tenantId}:lab:{labId}`).
 * Usa WebSocket Hibernation API y un buffer circular de los últimos 50 eventos
 * para reconexiones sin pérdida de estado (`?lastSeq=N`, IMP-11, RF-036).
 */

export interface WebSocketLike {
  send(message: string): void;
  close(code?: number, reason?: string): void;
}

export interface RoomEventFrame {
  seq: number;
  eventId: string;
  type: string;
  payload: unknown;
  timestamp: string;
}

interface LabRoomStateLike {
  acceptWebSocket(ws: WebSocketLike): void;
  getWebSockets(): WebSocketLike[];
  storage: {
    get<T>(key: string): Promise<T | undefined>;
    put<T>(key: string, value: T): Promise<void>;
  };
}

const MAX_RECENT_EVENTS = 50;

export class LabRoomDO {
  constructor(private readonly state: LabRoomStateLike) {}

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (request.headers.get('Upgrade') === 'websocket') {
      const pair = new (globalThis as unknown as {
        WebSocketPair: new () => [WebSocketLike, WebSocketLike];
      }).WebSocketPair();
      const [client, server] = [pair[0], pair[1]];
      this.state.acceptWebSocket(server);

      const lastSeqParam = url.searchParams.get('lastSeq');
      if (lastSeqParam !== null) {
        const lastSeq = Number(lastSeqParam);
        if (Number.isFinite(lastSeq) && lastSeq >= 0) {
          const recent = (await this.state.storage.get<RoomEventFrame[]>('recent_events')) ?? [];
          for (const frame of recent) {
            if (frame.seq > lastSeq) {
              server.send(JSON.stringify(frame));
            }
          }
        }
      }

      return new Response(null, { status: 101, webSocket: client } as ResponseInit & { webSocket: unknown });
    }

    if (request.method === 'POST' && url.pathname === '/broadcast') {
      const body = (await request.json()) as { eventId: string; type: string; payload: unknown };
      const nextSeq = ((await this.state.storage.get<number>('seq')) ?? 0) + 1;
      await this.state.storage.put('seq', nextSeq);

      const frame: RoomEventFrame = {
        seq: nextSeq,
        eventId: body.eventId,
        type: body.type,
        payload: body.payload,
        timestamp: new Date().toISOString()
      };

      const recent = (await this.state.storage.get<RoomEventFrame[]>('recent_events')) ?? [];
      recent.push(frame);
      if (recent.length > MAX_RECENT_EVENTS) {
        recent.splice(0, recent.length - MAX_RECENT_EVENTS);
      }
      await this.state.storage.put('recent_events', recent);

      const serialized = JSON.stringify(frame);
      for (const ws of this.state.getWebSockets()) {
        try {
          ws.send(serialized);
        } catch {
          ws.close(1011, 'Send failed');
        }
      }
      return Response.json({ delivered: this.state.getWebSockets().length, seq: nextSeq });
    }

    return new Response('Not Found', { status: 404 });
  }

  async webSocketMessage(ws: WebSocketLike, message: string | ArrayBuffer): Promise<void> {
    if (message === 'ping') {
      ws.send('pong');
    }
  }

  async webSocketClose(ws: WebSocketLike, code: number, reason: string): Promise<void> {
    try {
      ws.close(code, reason);
    } catch {
      // Conexión ya cerrada por el cliente
    }
  }

  async webSocketError(ws: WebSocketLike): Promise<void> {
    try {
      ws.close(1011, 'WebSocket error');
    } catch {
      // Sin acción adicional
    }
  }
}
