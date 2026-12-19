import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.ts';
import { Room } from '../worker/room.ts';
import { makeCode, validCode, version, rulesVersion } from '../src/sync/wire.ts';
import { createSession } from '../src/sync/session.ts';
import { newRound } from '../src/domain/rules/contract.ts';

function upgrade(protocol = version, origin = 'https://example.test') {
  return new Request('https://example.test/api/room', {
    headers: { Origin: origin, Upgrade: 'websocket', 'Sec-WebSocket-Protocol': protocol },
  });
}

test('Room creation and access checks run before allocating a Durable Object', async () => {
  const env = { JOINS: { limit: async () => ({ success: false }) } };
  assert.equal((await worker.fetch(upgrade(version, 'https://other.test'), env)).status, 403);
  assert.equal((await worker.fetch(upgrade(version + ', BAD'), env)).status, 400);
  assert.equal((await worker.fetch(upgrade('phasmo.v3'), env)).status, 400);
  assert.equal((await worker.fetch(upgrade(), env)).status, 429);
  assert.ok(validCode(makeCode()));
});

globalThis.WebSocketRequestResponsePair = class {
  constructor(request, response) { Object.assign(this, {request, response}); }
};

function socket(number) {
  let attachment = { number, rulesVersion, token: String(number).repeat(64), seen: Date.now(), id: crypto.randomUUID(), count: 0, start: Date.now() };
  return {
    readyState: 1, messages: [], closed: undefined as number | undefined, pingAt: undefined as Date | undefined,
    deserializeAttachment: () => structuredClone(attachment),
    serializeAttachment(value) { attachment = structuredClone(value); },
    send(text) { this.messages.push(JSON.parse(text)); },
    close(code) { this.closed = code; this.readyState = 3; },
  };
}

function context(...sockets) {
  const kv = Object.assign(new Map(), {put: Map.prototype.set});
  return {
    pair: null as {request: string; response: string} | null,
    storage: {
      next: null as number | null,
      kv,
      async setAlarm(at) { this.next = at; },
      async deleteAlarm() { this.next = null; },
      async deleteAll() {
        kv.clear();
        this.next = null;
      },
    },
    setWebSocketAutoResponse(pair) { this.pair = pair; },
    getWebSocketAutoResponseTimestamp(s) { return s.pingAt; },
    acceptWebSocket(s) { sockets.push(s); },
    getWebSockets(tag) {
      return sockets.filter(s => {
        const { id, number } = s.deserializeAttachment();
        return !tag || tag === id || tag === (number === 1 ? 'host' : 'guest');
      });
    },
  };
}

test('The relay restores identities after hibernation and rejects guest broadcasts', () => {
  const host = socket(1), guest = socket(2), other = socket(3);
  const ctx = context(host, guest, other);
  const id = guest.deserializeAttachment().id;
  new Room(ctx).webSocketMessage(guest, JSON.stringify({ kind: 'hello', sent: 1, number: 1, from: 'fake' }));
  assert.deepEqual(host.messages[0], { kind: 'hello', sent: 1, number: 2, from: id });
  new Room(ctx).webSocketMessage(host, JSON.stringify({ kind: 'state', to: id, state: {} }));
  assert.equal(guest.messages.length, 1);
  assert.equal(other.messages.length, 0);
  new Room(ctx).webSocketMessage(guest, JSON.stringify({ kind: 'state', to: id }));
  assert.equal(guest.closed, 4000);
  new Room(ctx).webSocketClose(host, 1000);
  assert.equal(other.closed, 4000);
});

test('Host leave deletes all room data and cancels recovery for disconnected guests', async () => {
  const host = socket(1), guest = socket(2), away = socket(3);
  const closing = socket(4);
  closing.readyState = 2;
  const ctx = context(host, guest, away, closing);
  ctx.storage.kv.put('extra', true);
  new Room(ctx).webSocketClose(away, 1006);
  assert.ok(ctx.storage.next);
  assert.equal(new Room(ctx).reserved.length, 1);

  await new Room(ctx).webSocketMessage(host, JSON.stringify({ kind: 'leave' }));
  assert.equal(host.closed, 4000);
  assert.equal(guest.closed, 4000);
  new Room(ctx).webSocketClose(guest, 1006);
  new Room(ctx).webSocketClose(closing, 1006);
  assert.equal(ctx.storage.kv.size, 0);
  assert.equal(ctx.storage.next, null);
});

test('A missing host or a full room rejects new guests', async () => {
  const req = new Request('https://example.test/join');
  assert.equal((await new Room(context()).fetch(req)).status, 404);
  assert.equal((await new Room(context(...[1,2,3,4].map(socket))).fetch(req)).status, 409);
});

async function client(t, host = false) {
  let live = newRound(), connection, team;
  const solo = structuredClone(live);
  const noop = () => {};
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'WebSocket');
  const MockSocket = class {
    protocols: string[];
    readyState: number;
    last: unknown;
    onmessage: (event: {data: string}) => void;
    constructor(url, protocols) { connection = this; this.protocols = protocols; this.readyState = 1; }
    send(text) { this.last = text === 'ping' ? text : JSON.parse(text); }
    close() {}
    receive(packet) { this.onmessage({ data: JSON.stringify(packet) }); }
  };
  Object.assign(globalThis, {WebSocket: MockSocket, location: new URL('https://example.test')});
  const session = createSession({
    render: data => { team = data; }, peerSnapshot: () => structuredClone(live),
    peerApply: state => { live = structuredClone(state); }, saveLocal: () => ({ state: live }),
    restoreLocal: saved => { live = saved.state; }, matchSave: noop, roundChanged: noop,
    peerSetStatus: noop, conflict: noop, interrupted: noop, focus: noop, clearInput: noop,
  });
  t.after(() => {
    session.destroy();
    delete globalThis.location;
    Object.defineProperty(globalThis, 'WebSocket', descriptor);
  });
  assert.equal(connection, undefined);
  const code = makeCode();
  if (host) session.invite(); else session.submit(code);
  await Promise.resolve();
  return { session, get connection() { return connection; }, code, solo, state: () => live, team: () => team };
}

test('A rejected upgrade leaves the solo journal editable and does not retry', async t => {
  const c = await client(t);
  c.connection.readyState = 3;
  c.connection.onerror();
  assert.equal(c.session.visiting, false);
  assert.equal(c.team().busy, false);
  assert.deepEqual(c.state(), c.solo);
  c.state().proof.e = 1;
  c.session.peerChanged();
  assert.equal(c.connection.last, undefined);
});

test('Guest edits survive concurrent patches and disconnect restores the original solo state', async t => {
  const c = await client(t);
  const ws = c.connection;
  welcome(c);
  const state = newRound();
  state.proof.e = 1;
  ws.receive({ kind: 'state', state, sent: ws.last.sent, time: Date.now(), round: 1 });
  assert.equal(c.session.visiting, true);
  c.state().proof.u = 1;
  c.session.peerChanged();
  await Promise.resolve();
  assert.equal(ws.last.kind, 'edit');
  ws.receive({ kind: 'state', changes: [['proof','d',null,-1]], round: 1 });
  assert.deepEqual(c.state().proof, { e: 1, d: -1, u: 1 });
  ws.receive({ kind: 'state', changes: [['proof','u',null,1]], round: 1, ack: ws.last.serial });
  ws.onclose({ code: 4000 });
  assert.equal(c.session.visiting, false);
  assert.deepEqual(c.state(), c.solo);
});
function welcome(c, host = false) {
  const number = host ? 1 : 2;
  c.connection.receive({ kind: 'welcome', rulesVersion, number, token: String(number).repeat(64), code: c.code });
  c.connection.receive({ kind: 'presence', online: [1,2], away: [], resync: host });
}

function sync(c, state, round = 1) {
  const ws = c.connection;
  ws.receive({ kind: 'state', state, sent: ws.last.sent, time: Date.now(), round });
}

function clock(t) {
  t.after(() => t.mock.timers.reset());
  t.mock.timers.enable({ apis: ['Date','setTimeout','setInterval'], now: 100000 });
  return ms => t.mock.timers.tick(ms);
}

test('Automatic pongs extend presence across hibernation, expired guest seats are freed', t => {
  const tick = clock(t);
  const host = socket(1), guest = socket(2);
  const ctx = context(host, guest);
  tick(40000);
  host.pingAt = new Date();
  tick(5000);
  new Room(ctx).alarm();
  assert.equal(ctx.pair.request, 'ping');
  assert.equal(ctx.pair.response, 'pong');
  assert.equal(guest.closed, 4001);
  assert.deepEqual(host.messages.at(-1).away, [2]);
  assert.equal(new Room(ctx).reserved[0].number, 2);
  tick(60000);
  host.pingAt = new Date();
  new Room(ctx).alarm();
  assert.deepEqual(new Room(ctx).reserved, []);
  assert.deepEqual(host.messages.at(-1).away, []);
});

test('Temporary host loss reserves its seat and ends sharing after the grace period', async t => {
  const tick = clock(t);
  const host = socket(1), guest = socket(2);
  const ctx = context(host, guest);
  new Room(ctx).webSocketClose(host, 1006);
  assert.deepEqual(guest.messages.at(-1).away, [1]);
  assert.equal(guest.readyState, 1);
  const forged = new Request('https://example.test/join', { headers: { 'X-Resume': 'f'.repeat(64) } });
  assert.equal((await new Room(ctx).fetch(forged)).status, 403);
  tick(60000);
  await new Room(ctx).alarm();
  assert.equal(ctx.storage.kv.size, 0);
  assert.equal(guest.closed, 4000);
  assert.equal(ctx.storage.next, null);
});

test('Guest resumes with a private token and merges offline changes into a fresh snapshot', async t => {
  const tick = clock(t);
  const c = await client(t);
  welcome(c);
  sync(c, newRound());
  const old = c.connection;
  old.onclose({ code: 1006 });
  assert.equal(c.team().reconnecting, true);
  c.state().proof.u = 1;
  c.session.peerChanged();
  await Promise.resolve();
  tick(1000);
  assert.notEqual(c.connection, old);
  assert.deepEqual(c.connection.protocols, [version,c.code,'2'.repeat(64)]);
  welcome(c);
  const latest = newRound();
  latest.proof.e = 1;
  sync(c, latest);
  assert.deepEqual(c.state().proof, { e: 1, u: 1 });
  assert.deepEqual(c.connection.last.changes, [['proof','u',null,1]]);
  old.onclose({ code: 4002 });
  assert.equal(c.session.visiting, true);
  c.session.leave();
  assert.deepEqual(c.state(), c.solo);
});

test('Stopping sharing during recovery resumes only to delete the old room', async t => {
  const tick = clock(t);
  const c = await client(t, true);
  welcome(c, true);
  c.connection.onclose({ code: 1006 });
  c.session.leave();
  assert.equal(c.team().code, '');
  tick(1000);
  assert.deepEqual(c.connection.protocols, [version, c.code, '1'.repeat(64)]);
  welcome(c, true);
  assert.deepEqual(c.connection.last, { kind: 'leave' });
  assert.equal(c.team().code, '');

  const host = socket(1), guest = socket(2);
  const ctx = context(host, guest);
  ctx.storage.kv.put('extra', true);
  await new Room(ctx).webSocketMessage(host, JSON.stringify(c.connection.last));
  assert.equal(guest.closed, 4000);
  assert.equal(ctx.storage.kv.size, 0);
});

test('Host silence triggers a heartbeat timeout, recovery keeps the current journal', async t => {
  const tick = clock(t);
  const c = await client(t, true);
  welcome(c, true);
  c.state().proof.d = 1;
  tick(20000);
  assert.equal(c.connection.last, 'ping');
  tick(25000);
  assert.equal(c.team().reconnecting, true);
  tick(1000);
  assert.deepEqual(c.connection.protocols, [version,c.code,'1'.repeat(64)]);
  welcome(c, true);
  c.connection.receive({kind:'hello', number:2, sent:Date.now(), from:'guest'});
  assert.equal(c.connection.last.state.proof.d, 1);
  assert.equal(c.team().reconnecting, false);
});

test('Host reconnection discards queued edits from a previous round', async t => {
  const c = await client(t);
  welcome(c);
  sync(c, newRound());
  c.connection.receive({ kind: 'presence', online: [2], away: [1] });
  c.state().proof.u = 1;
  c.session.peerChanged();
  await Promise.resolve();
  assert.equal(c.team().syncing, true);
  c.connection.receive({ kind: 'presence', online: [1,2], away: [], resync: true });
  assert.equal(c.connection.last.kind, 'hello');
  sync(c, newRound(), 2);
  assert.deepEqual(c.state().proof, {});
  assert.equal(c.team().syncing, false);
});

test('Failed recovery gives the guest their solo journal after 60 seconds', async t => {
  const tick = clock(t);
  const c = await client(t);
  welcome(c);
  const state = newRound();
  state.proof.u = 1;
  sync(c, state);
  c.connection.onerror();
  tick(60000);
  assert.equal(c.session.visiting, false);
  assert.deepEqual(c.state(), c.solo);
});

test('A new socket replaces a ghost connection without freeing its seat twice', async t => {
  const host = socket(1), guest = socket(2);
  const ctx = context(host, guest);
  const identity = {name:'Ana', player:1};
  new Room(ctx).webSocketMessage(guest, JSON.stringify({kind:'identity', ...identity}));
  const before = guest.deserializeAttachment();
  const next = socket(2);
  const original = globalThis.Response;
  globalThis.WebSocketPair = class {
    constructor() { return [{}, next]; }
  };
  Object.assign(globalThis, { Response: class {
    constructor(body, options) { return options; }
  } });
  t.after(() => {
    globalThis.Response = original;
    delete globalThis.WebSocketPair;
  });
  const request = new Request('https://example.test/join', {
    headers: { 'X-Resume': before.token, 'X-Room-Code': 'K7MX42QW' },
  });
  assert.equal((await new Room(ctx).fetch(request)).status, 101);
  assert.equal(guest.closed, 4002);
  assert.equal(next.deserializeAttachment().id, before.id);
  assert.equal(next.deserializeAttachment().number, 2);
  new Room(ctx).webSocketClose(guest, 1006);
  assert.deepEqual(new Room(ctx).reserved, []);
  assert.deepEqual(host.messages.at(-1), {kind:'presence', online:[1,2], away:[], resync:false, identities:{2:identity}});
  assert.ok(!JSON.stringify(host.messages).includes(before.token));
  new Room(ctx).webSocketMessage(next, JSON.stringify({kind:'leave'}));
  assert.deepEqual(host.messages.at(-1).online, [1]);
  assert.deepEqual(new Room(ctx).reserved, []);
});

test('Retry intervals double until the 15 second cap and stop on departure', async t => {
  const tick = clock(t);
  const c = await client(t, true);
  welcome(c, true);
  for (const delay of [1000,2000,4000,8000,15000,15000]) {
    const current = c.connection;
    current.onerror();
    tick(delay - 1);
    assert.equal(c.connection, current);
    tick(1);
    assert.notEqual(c.connection, current);
  }
  c.connection.onerror();
  c.session.leave();
  const last = c.connection;
  tick(60000);
  assert.equal(last, c.connection);
});

test('Le salon lie uniquement sa propre place, y compris pendant la réservation', t => {
  const tick = clock(t);
  const host = socket(1), guest = socket(2), ctx = context(host, guest);
  const identify = (socket, player, name='Ana') => new Room(ctx).webSocketMessage(socket,
    JSON.stringify({kind:'identity', player, name, number:1, token:'fake'}));
  identify(guest, 1);
  assert.deepEqual(host.messages.at(-1).identities, {2:{name:'Ana', player:1}});
  for (const [id,name] of [[1,'Sam'],[0,'Hi'],[2,'x'.repeat(25)],[2,'A\nB']] as const) {
    identify(host,id,name);
    assert.deepEqual(host.messages.at(-1), {kind:'identityError'});
  }
  new Room(ctx).webSocketClose(guest,1006);
  identify(host,1);
  assert.equal(host.messages.at(-1).kind,'identityError');
  tick(40000);
  host.pingAt = new Date();
  tick(21000);
  new Room(ctx).alarm();
  identify(host,1);
  assert.deepEqual(host.messages.at(-1).identities,{1:{name:'Ana',player:1}});
  identify(host,null,'');
  assert.equal(host.messages.at(-1).identities[1].player,null);
});

test('Une identité acquittée détermine l’auteur sans changer le diagnostic', async t => {
  const c = await client(t,true);
  welcome(c,true);
  c.session.identify('Ana',3);
  assert.deepEqual(c.connection.last,{kind:'identity',name:'Ana',player:3});
  assert.equal(c.session.author,undefined);
  c.connection.receive({kind:'presence',online:[1,2],away:[],identities:{1:{name:'Ana',player:3}}});
  assert.equal(c.session.author,3);
  assert.deepEqual(c.state(),c.solo);
});

test('Un moteur incompatible ne peut pas rejoindre le salon', async t => {
  const c = await client(t);
  c.connection.receive({kind:'welcome',number:2,code:c.code,rulesVersion:'old',token:'2'.repeat(64)});
  assert.equal(c.team().ready,false);
  assert.equal(c.team().busy,false);
  assert.deepEqual(c.state(),c.solo);
});

test('4.7 · conflit acquitté, changement concurrent et nouvelle proposition conditionnelle', async t => {
  const c = await client(t);
  welcome(c);
  sync(c,newRound());
  c.state().proof.e = 1;
  c.state().proof.u = 1;
  c.session.peerChanged();
  await Promise.resolve();
  const ws = c.connection;
  ws.receive({kind:'state',round:1,ack:ws.last.serial,conflict:true,
    changes:[['proof','e',null,-1],['proof','u',null,1]]});
  const [first] = c.team().conflicts;
  assert.deepEqual(first,{group:'proof',key:'e',from:null,mine:1,shared:-1,id:1});
  assert.equal(c.team().conflicts.length,1);
  ws.receive({kind:'state',round:1,changes:[['proof','e',-1,null]]});
  assert.equal(c.session.resolveConflict(first.id,true),false);
  assert.equal(c.session.resolveConflict(c.team().conflicts[0].id,true),true);
  await Promise.resolve();
  assert.deepEqual(ws.last.changes,[['proof','e',null,1]]);
  assert.equal(c.team().conflicts.length,0);
  assert.deepEqual(c.state().proof,{u:1,e:1});
});

test('4.7 · conflits hors ligne, conservation sans envoi et purge au changement de manche', async t => {
  const c = await client(t);
  welcome(c);
  sync(c,newRound());
  const ws = c.connection;
  ws.receive({kind:'presence',online:[2],away:[1]});
  c.state().proof.e = 1;
  c.state().proof.d = 1;
  c.session.peerChanged();
  await Promise.resolve();
  ws.receive({kind:'presence',online:[1,2],away:[],resync:true});
  const room = newRound();
  room.proof={e:-1,d:-1};
  sync(c,room);
  assert.equal(c.team().conflicts.length,2);
  const [a,b] = c.team().conflicts;
  assert.ok(c.session.resolveConflict(a.id,false));
  await Promise.resolve();
  assert.equal(ws.last.kind,'hello');
  assert.deepEqual(c.state(),room);
  ws.receive({kind:'state',round:2,state:newRound()});
  assert.equal(c.team().conflicts.length,0);
  assert.equal(c.session.resolveConflict(b.id,true),false);
});

test('4.7 · seule la place établie par le salon attribue une contribution', async t => {
  const c = await client(t,true);
  welcome(c,true);
  const ws = c.connection;
  ws.receive({kind:'hello',number:2,from:'guest',sent:Date.now()});
  ws.receive({kind:'hello',number:3,from:'other',sent:Date.now()});
  ws.receive({kind:'edit',from:'guest',number:4,actor:4,serial:1,round:0,changes:[['proof','e',null,1]]});
  assert.equal(ws.last.to,'other');
  assert.equal(ws.last.actor,2);
  assert.deepEqual(ws.last.changes,[['proof','e',null,1]]);
  c.state().proof.u = -1;
  c.session.peerChanged();
  await Promise.resolve();
  assert.equal(ws.last.actor,1);
});
