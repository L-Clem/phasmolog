interface Seat {
  id: string;
  token: string;
  number: number;
  rulesVersion: string;
  identity?: { name: string; player: number | null };
}
interface RoomSocket extends WebSocket {
  deserializeAttachment(): Seat & { retired?: boolean; seen: number; start: number; count: number };
  serializeAttachment(data: ReturnType<RoomSocket['deserializeAttachment']>): void;
}
declare const WebSocketPair: new () => [RoomSocket, RoomSocket];
declare const WebSocketRequestResponsePair: new (request: string, response: string) => object;
interface RoomContext {
  setWebSocketAutoResponse(pair: object): void;
  getWebSockets(tag?: string): RoomSocket[];
  acceptWebSocket(socket: RoomSocket, tags: string[]): void;
  getWebSocketAutoResponseTimestamp(socket: RoomSocket): Date | null;
  storage: {
    kv: {
      get(key: string): (Seat & {expires: number})[] | undefined;
      put(key: string, seats: (Seat & {expires: number})[]): void;
      delete(key: string): void;
    };
    setAlarm(at: number): Promise<void>;
    deleteAlarm(): Promise<void>;
    deleteAll(): Promise<void>;
  };
}

import { validIdentity } from '../src/domain/identity.ts';
import { decode, version, rulesVersion, ping, pong, silenceMs, graceMs } from '../src/sync/wire.ts';

// Only disconnected seats need temporary storage. The journal lives on the host.
export class Room {
  private readonly ctx: RoomContext;
  constructor(ctx: RoomContext) {
    this.ctx = ctx;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(ping, pong));
  }

  active(tag?: string) {
    return this.ctx.getWebSockets(tag).filter(s => s.readyState === 1 && !s.deserializeAttachment().retired);
  }

  get reserved() {
    return this.ctx.storage.kv.get('reserved') ?? [];
  }

  reserve(seats) {
    if (seats.length) this.ctx.storage.kv.put('reserved', seats);
    else this.ctx.storage.kv.delete('reserved');
  }

  lastSeen(socket) {
    return Math.max(socket.deserializeAttachment().seen,
      this.ctx.getWebSocketAutoResponseTimestamp(socket)?.getTime() ?? 0);
  }

  // One alarm per room, never one per player. Auto-pongs do not wake the object.
  schedule() {
    const next = Math.min(...this.active().map(s => this.lastSeen(s) + silenceMs),
      ...this.reserved.map(seat => seat.expires));
    if (Number.isFinite(next)) return this.ctx.storage.setAlarm(next);
    return this.ctx.storage.deleteAlarm();
  }

  retire(socket, code = 4001) {
    socket.serializeAttachment({ retired: true });
    if (socket.readyState === 1) socket.close(code);
  }

  finish() {
    // A pending close event must not recreate a reservation after deleteAll.
    for (const socket of this.ctx.getWebSockets()) {
      if (!socket.deserializeAttachment().retired) this.retire(socket, 4000);
    }
    // With our compatibility date, deleteAll also cancels the room alarm.
    return this.ctx.storage.deleteAll();
  }

  announce(resync = false) {
    const sockets = this.active();
    const online = sockets.map(s => s.deserializeAttachment().number);
    const away = this.reserved.map(s => s.number);
    // Never broadcast the attachment, private resume token or transport identifier.
    const identities = {};
    for (const seat of [...sockets.map(s => s.deserializeAttachment()), ...this.reserved]) {
      if (seat.identity) identities[seat.number] = seat.identity;
    }
    const packet = JSON.stringify({ kind: 'presence', online, away, resync, identities });
    for (const socket of sockets) socket.send(packet);
  }

  expire() {
    const seats = this.reserved;
    const valid = seats.filter(s => s.expires > Date.now());
    if (valid.length === seats.length) return;
    if (seats.some(s => s.number === 1 && s.expires <= Date.now())) return this.finish();
    this.reserve(valid);
    this.announce();
  }

  alarm() {
    const cleanup = this.expire();
    if (cleanup) return cleanup;
    for (const socket of this.active()) {
      if (Date.now() - this.lastSeen(socket) >= silenceMs) this.depart(socket, false);
    }
    return this.schedule();
  }

  async fetch(request) {
    const cleanup = this.expire();
    if (cleanup) await cleanup;
    const hosting = new URL(request.url).pathname === '/create';
    const resume = request.headers.get('X-Resume');
    const sockets = this.active();
    const seats = this.reserved;
    if (!hosting && [...sockets.map(s => s.deserializeAttachment()), ...seats]
      .some(meta => meta.rulesVersion !== rulesVersion)) return new Response(null, { status: 409 });
    const old = resume && sockets.find(s => s.deserializeAttachment().token === resume);
    const seat = old ? old.deserializeAttachment() : resume && seats.find(s => s.token === resume);
    if (resume && !seat) return new Response(null, { status: 403 });
    if (hosting && (sockets.length || seats.length)) return new Response(null, { status: 409 });
    if (!hosting && !seat && !this.active('host').length) return new Response(null, { status: 404 });

    const used = [...sockets.map(s => s.deserializeAttachment().number), ...seats.map(s => s.number)];
    const number = seat?.number ?? (hosting ? 1 : [2,3,4].find(n => !used.includes(n)));
    if (!number) return new Response(null, { status: 409 });

    const [client, socket] = Object.values(new WebSocketPair());
    const id = seat?.id ?? crypto.randomUUID();
    const token = seat?.token ?? (crypto.randomUUID() + crypto.randomUUID()).replaceAll('-', '');
    if (old) this.retire(old, 4002);
    else if (seat) this.reserve(seats.filter(s => s.id !== id));

    this.ctx.acceptWebSocket(socket, [number === 1 ? 'host' : 'guest', id]);
    socket.serializeAttachment({ id, token, number, rulesVersion, identity: seat?.identity, seen: Date.now(), start: Date.now(), count: 0 });
    socket.send(JSON.stringify({ kind: 'welcome', rulesVersion, number, token, code: request.headers.get('X-Room-Code') }));
    this.announce(number === 1);
    this.schedule();
    return new Response(null, {
      status: 101, webSocket: client, headers: { 'Sec-WebSocket-Protocol': version },
    } as ResponseInit & { webSocket: WebSocket });
  }

  webSocketMessage(socket, text) {
    const meta = socket.deserializeAttachment();
    if (meta.retired) return;
    const host = meta.number === 1;
    const now = Date.now();
    if (now - meta.start >= 1000) {
      meta.start = now;
      meta.count = 0;
    }
    if (++meta.count > (host ? 60 : 12)) return this.depart(socket, true);
    meta.seen = now;
    socket.serializeAttachment(meta);
    const msg = decode(text, host ? undefined : 128 * 1024);
    if (!msg || msg.kind === 'leave') return this.depart(socket, true);

    if (msg.kind === 'identity') {
      if (!validIdentity(msg)) return socket.send('{"kind":"identityError"}');
      const taken = msg.player !== null && [...this.active().map(s => s.deserializeAttachment()), ...this.reserved]
        .some(seat => seat.number !== meta.number && seat.identity?.player === msg.player);
      if (taken) return socket.send('{"kind":"identityError"}');
      meta.identity = { name: msg.name, player: msg.player };
      socket.serializeAttachment(meta);
      this.announce();
      return;
    }

    if (host) {
      if (msg.kind !== 'state' || typeof msg.to !== 'string' || !/^[a-f0-9-]{36}$/.test(msg.to))
        return this.depart(socket, true);
      const target = this.active(msg.to)[0];
      if (target) target.send(text);
      socket.send('{"kind":"receipt"}');
      return;
    }

    const owner = this.active('host')[0];
    if (!owner) return; // Pending edits are replayed after the host returns.
    if (msg.kind === 'hello' && Number.isSafeInteger(msg.sent)) {
      meta.joined = true;
      socket.serializeAttachment(meta);
    } else if (msg.kind !== 'edit' || !meta.joined || !Array.isArray(msg.changes) ||
               !Number.isSafeInteger(msg.serial) || !Number.isSafeInteger(msg.round)) {
      return this.depart(socket, true);
    }
    owner.send(JSON.stringify({ ...msg, from: meta.id, number: meta.number }));
  }

  depart(socket, permanent) {
    const { id, number, token, retired, identity, rulesVersion } = socket.deserializeAttachment();
    if (retired) return;
    this.retire(socket, permanent ? 4000 : 4001);
    if (permanent && number === 1) return this.finish();
    if (!permanent) this.reserve([...this.reserved, { id, number, token, identity, rulesVersion, expires: Date.now() + graceMs }]);
    if (number !== 1) this.active('host')[0]?.send(JSON.stringify({ kind: 'left', from: id }));
    this.announce();
    this.schedule();
  }

  webSocketClose(socket, code) {
    return this.depart(socket, code === 1000 || code === 1001);
  }

  webSocketError(socket) {
    this.depart(socket, false);
  }
}
