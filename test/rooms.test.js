import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.js';
import { Room } from '../worker/room.js';
import { makeCode, validCode, version } from '../src/sync/wire.js';
import { createSession } from '../src/sync/session.js';
import { newRound } from '../src/domain/rules/contract.js';

function upgrade(protocol = version, origin = 'https://example.test') {
  return new Request('https://example.test/api/room', {
    headers: { Origin: origin, Upgrade: 'websocket', 'Sec-WebSocket-Protocol': protocol },
  });
}

test('Room creation and access checks run before allocating a Durable Object', async () => {
  const env = { JOINS: { limit: async () => ({ success: false }) } };
  assert.equal((await worker.fetch(upgrade(version, 'https://other.test'), env)).status, 403);
  assert.equal((await worker.fetch(upgrade(version + ', BAD'), env)).status, 400);
  assert.equal((await worker.fetch(upgrade(), env)).status, 429);
  assert.ok(validCode(makeCode()));
});

function socket(number) {
  let attachment = { number, id: crypto.randomUUID(), count: 0, start: Date.now() };
  return {
    readyState: 1, messages: [],
    deserializeAttachment: () => structuredClone(attachment),
    serializeAttachment(value) { attachment = structuredClone(value); },
    send(text) { this.messages.push(JSON.parse(text)); },
    close(code) { this.closed = code; this.readyState = 3; },
  };
}

function context(...sockets) {
  return {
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
  assert.equal(guest.closed, 1008);
  new Room(ctx).webSocketClose(host);
  assert.equal(other.closed, 1000);
});

test('A missing host or a full room rejects new guests', () => {
  const req = new Request('https://example.test/join');
  assert.equal(new Room(context()).fetch(req).status, 404);
  assert.equal(new Room(context(...[1,2,3,4].map(socket))).fetch(req).status, 409);
});

function client(t) {
  let live = newRound(), connection, team;
  const solo = structuredClone(live);
  const noop = () => {};
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'WebSocket');
  globalThis.WebSocket = class {
    constructor() { connection = this; }
    send(text) { this.last = JSON.parse(text); }
    close() {}
    receive(packet) { this.onmessage({ data: JSON.stringify(packet) }); }
  };
  globalThis.location = new URL('https://example.test');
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
  session.submit(code);
  return { session, connection, code, solo, state: () => live, team: () => team };
}

test('A rejected upgrade leaves the solo journal editable and does not retry', t => {
  const c = client(t);
  c.connection.onerror();
  assert.equal(c.session.visiting, false);
  assert.equal(c.team().busy, false);
  assert.deepEqual(c.state(), c.solo);
  c.state().proof.e = 1;
  c.session.peerChanged();
  assert.equal(c.connection.last, undefined);
});

test('Guest edits survive concurrent patches and disconnect restores the original solo state', async t => {
  const c = client(t);
  const ws = c.connection;
  ws.receive({ kind: 'welcome', code: c.code });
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
  ws.onclose();
  assert.equal(c.session.visiting, false);
  assert.deepEqual(c.state(), c.solo);
});
