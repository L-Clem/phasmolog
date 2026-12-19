import { endpoint, makeCode, validCode, version } from '../src/sync/wire.js';
export { Room } from './room.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== endpoint) return new Response(null, { status: 404 });
    const headers = request.headers;
    if (request.method !== 'GET' || headers.get('Upgrade')?.toLowerCase() !== 'websocket')
      return new Response(null, { status: 426 });
    if (headers.get('Origin') !== url.origin) return new Response(null, { status: 403 });

    // Keep room codes out of request URLs. Only the server can mint a room.
    const protocols = headers.get('Sec-WebSocket-Protocol')?.split(',').map(p => p.trim()) ?? [];
    const [clientVersion, invite, resume] = protocols;
    if (clientVersion !== version || protocols.length > 3 ||
        (resume !== undefined && !/^[a-f0-9]{64}$/.test(resume)) || (invite !== undefined && !validCode(invite)))
      return new Response(null, { status: 400 });

    const ip = headers.get('CF-Connecting-IP') || 'local';
    const { success } = await env.JOINS.limit({ key: ip });
    if (!success) return new Response(null, { status: 429 });
    const code = invite || makeCode();
    const room = env.ROOMS.get(env.ROOMS.idFromName(code));
    const internal = new URL(invite ? '/join' : '/create', url);
    const forwarded = new Headers(headers);
    forwarded.set('X-Room-Code', code);
    // Never accept a client-supplied internal header.
    forwarded.set('X-Resume', resume || '');
    return room.fetch(internal, { headers: forwarded });
  },
};
