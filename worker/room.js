import { decode, version } from '../src/sync/wire.js';

// All membership and throttling state survives hibernation on the sockets.
// The host keeps the journal. Nothing is written to the storage API.
export class Room {
  constructor(ctx) {
    this.ctx = ctx;
  }

  active(tag) {
    return this.ctx.getWebSockets(tag).filter(socket => socket.readyState === 1);
  }

  fetch(request) {
    const { pathname } = new URL(request.url);
    const hosting = pathname === '/create';
    const sockets = this.active();
    if (hosting && sockets.length) return new Response(null, { status: 409 });
    if (!hosting && !this.active('host').length) return new Response(null, { status: 404 });
    const used = sockets.map(s => s.deserializeAttachment().number);
    const number = hosting ? 1 : [2, 3, 4].find(n => !used.includes(n));
    if (!number) return new Response(null, { status: 409 });

    const [client, socket] = Object.values(new WebSocketPair());
    const id = crypto.randomUUID();
    this.ctx.acceptWebSocket(socket, [hosting ? 'host' : 'guest', id]);
    socket.serializeAttachment({ id, number, start: Date.now(), count: 0 });
    socket.send(JSON.stringify({ kind: 'welcome', number, code: request.headers.get('X-Room-Code') }));
    return new Response(null, {
      status: 101, webSocket: client, headers: { 'Sec-WebSocket-Protocol': version },
    });
  }

  webSocketMessage(socket, text) {
    const meta = socket.deserializeAttachment();
    const host = meta.number === 1;
    const now = Date.now();
    if (now - meta.start >= 1000) {
      meta.start = now;
      meta.count = 0;
    }
    if (++meta.count > (host ? 60 : 12)) return socket.close(1008, 'Rate limit');
    socket.serializeAttachment(meta);
    const msg = decode(text, host ? undefined : 128 * 1024);
    if (!msg) return socket.close(1008, 'Invalid message');

    if (host) {
      if (msg.kind !== 'state' || typeof msg.to !== 'string' || !/^[a-f0-9-]{36}$/.test(msg.to))
        return socket.close(1008, 'Invalid state');
      const target = this.active(msg.to)[0];
      if (target) target.send(text);
      socket.send('{"kind":"receipt"}');
      return;
    }

    const owner = this.active('host')[0];
    if (!owner) return socket.close(1000, 'Room closed');
    if (msg.kind === 'hello' && !meta.joined && Number.isSafeInteger(msg.sent)) {
      meta.joined = true;
      socket.serializeAttachment(meta);
    } else if (msg.kind !== 'edit' || !meta.joined || !Array.isArray(msg.changes) ||
               !Number.isSafeInteger(msg.serial) || !Number.isSafeInteger(msg.round)) {
      return socket.close(1008, 'Invalid edit');
    }
    // Never trust a client-supplied identity.
    owner.send(JSON.stringify({ ...msg, from: meta.id, number: meta.number }));
  }

  webSocketClose(socket) {
    const { number, id } = socket.deserializeAttachment();
    if (number === 1) {
      for (const guest of this.active('guest')) guest.close(1000, 'Room closed');
    } else {
      this.active('host')[0]?.send(JSON.stringify({ kind: 'left', from: id }));
    }

  }

  webSocketError(socket) {
    socket.close(1011, 'Connection error');
    this.webSocketClose(socket);
  }
}
