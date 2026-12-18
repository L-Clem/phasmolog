import { tr } from '../i18n/index.js';
import { protocol } from '../domain/rules/contract.js';
import { decode, endpoint, maxBytes, validCode, version } from './wire.js';

const { peerEqual, peerDiff, peerMerge, peerValidSnapshot } = protocol;

export function createSession({
  peerSnapshot, peerApply, matchSave, saveLocal, restoreLocal, roundChanged,
  peerSetStatus, render, conflict, interrupted, focus, clearInput,
}) {
  const members = new Map();
  let socket = null, code = '', requested = '', joining = false, guest = false;
  let confirmed = null;
  let local = null, baseline = null, offset = 0, round = 0, serial = 0, edits = [];
  let queued = false, sent = 0, waiting = 0, deadline;

  function peerRender() {
    render({
      code, joining, guest, ready: !!local, busy: !!socket && !code,
      members: [...members.values()].map(m => m.number),
    });
  }

  function disconnect(failed = false) {
    const old = socket;
    socket = null;
    clearTimeout(deadline);
    old?.close();
    const saved = local;
    confirmed = local = baseline = null;
    offset = serial = waiting = sent = 0;
    edits = [];
    members.clear();
    code = requested = '';
    joining = guest = false;
    if (saved) {
      round = saved.round;
      restoreLocal(saved);
    }
    peerRender();
    if (failed) {
      peerSetStatus(tr(saved ? 'session.connexion_interrompue_ton_enquete_locale_a' : 'online.unavailable'), true);
      interrupted();
    }
  }

  // A silent outage must not leave the UI claiming an edit was synchronized.
  function watch() {
    clearTimeout(deadline);
    if (waiting || !code) deadline = setTimeout(() => disconnect(true), 15000);
  }

  function send(packet) {
    const text = JSON.stringify(packet);
    if (new TextEncoder().encode(text).length > (guest ? 128 * 1024 : maxBytes) ||
        socket.bufferedAmount > maxBytes * 4) {
      disconnect(true);
      peerSetStatus(tr('transport.le_carnet_est_trop_volumineux_pour'), true);
      return false;
    }
    socket.send(text);
    if (++waiting === 1) watch();
    return true;
  }

  function broadcast(state, origin, ack, collision) {
    // WebSocket preserves message order. Patch against the last state sent to each guest.
    for (const [to, member] of members) {
      const changes = member.round === round && !collision ? peerDiff(member.state, state) : null;
      const update = changes && changes.length < 500 ? { changes } : { state };
      if (!send({ kind: 'state', ...update, round, to,
        ack: to === origin ? ack : null, conflict: to === origin && collision })) return;
      member.state = state;
      member.round = round;
    }
  }

  function peerChanged() {
    if (queued || !(local || members.size)) return;
    queued = true;
    const current = socket;
    queueMicrotask(() => {
      queued = false;
      if (!current || current !== socket || !(local || members.size)) return;
      try {
        const next = peerSnapshot();
        const changes = baseline && peerDiff(baseline, next);
        if (changes && !changes.length) return;
        baseline = next;
        if (local) {
          const edit = { kind: 'edit', round, serial: ++serial, changes };
          if (send(edit)) edits.push(edit);
        } else broadcast(next);
      } catch {
        disconnect(true);
      }
    });
  }

  function receiveState(msg) {
    if (msg.kind !== 'state' || !Number.isSafeInteger(msg.round) || msg.round < 0)
      return disconnect(true);
    if (local && msg.round < round) return;
    if (msg.changes) {
      if (!confirmed || msg.round !== round) return disconnect(true);
      const merged = peerMerge(confirmed, msg.changes);
      if (merged.conflict) return disconnect(true);
      confirmed = merged.state;
    } else {
      if (!peerValidSnapshot(msg.state)) return disconnect(true);
      confirmed = msg.state;
    }
    if (!local) {
      if (msg.sent !== sent || !Number.isSafeInteger(msg.time)) return disconnect(true);
      local = { ...saveLocal(), round };
      round = msg.round;
      offset = Math.round((Date.now() + sent) / 2 - msg.time);
      code = requested;
      joining = false;
      waiting = 0;
      roundChanged(false);
      peerSetStatus(tr('session.partie_synchronisee_en_quittant_tu_retrouveras'));
      peerRender();
    }
    if (msg.round !== round) {
      roundChanged(edits.length);
      edits = [];
      round = msg.round;
    }
    if (Number.isSafeInteger(msg.ack)) edits = edits.filter(edit => edit.serial > msg.ack);
    if (waiting !== edits.length || !waiting) {
      waiting = edits.length;
      watch();
    }
    const next = edits.reduce((state, edit) => peerMerge(state, edit.changes).state, confirmed);
    if (!baseline || !peerEqual(baseline, next)) peerApply(next);
    baseline = peerSnapshot();
    if (msg.conflict) {
      peerSetStatus(tr('session.une_modification_concurrente_a_ete_conservee'), true);
      conflict();
    }
  }

  function receiveHost(msg) {
    if (msg.kind === 'receipt') {
      waiting = Math.max(0, waiting - 1);
      watch();
      return;
    }
    if (msg.kind === 'left') {
      members.delete(msg.from);
      peerRender();
      return;
    }
    if (msg.kind === 'hello') {
      const state = peerSnapshot();
      members.set(msg.from, { number: msg.number, last: 0, state, round });
      baseline = state;
      if (send({ kind: 'state', to: msg.from, state, round, sent: msg.sent, time: Date.now() }))
        peerRender();
      return;
    }
    const member = members.get(msg.from);
    if (!member || msg.kind !== 'edit' || msg.serial <= member.last) return;
    member.last = msg.serial;
    const before = peerSnapshot();
    const merged = msg.round === round ? peerMerge(before, msg.changes) : { state: before, conflict: true };
    if (!peerEqual(before, merged.state)) {
      peerApply(merged.state);
      if (!peerEqual(before.clock, merged.state.clock) || !peerEqual(before.journal, merged.state.journal))
        matchSave();
    }
    baseline = peerSnapshot();
    broadcast(baseline, msg.from, msg.serial, merged.conflict);
  }

  function connect(invite) {
    if (socket) return;
    guest = !!invite;
    requested = invite || '';
    joining = guest;
    peerSetStatus(tr('online.connecting'));
    try {
      const url = new URL(endpoint, location.href);
      url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(url, invite ? [version, invite] : [version]);
      socket = ws;
      watch();
      peerRender();
      ws.onclose = ws.onerror = () => { if (socket === ws) disconnect(true); };
      ws.onmessage = event => {
        if (socket !== ws) return;
        try {
          const msg = decode(event.data);
          if (!msg) return disconnect(true);
          if (msg.kind === 'welcome') {
            if (!validCode(msg.code) || code || sent || (guest && msg.code !== invite))
              return disconnect(true);
            if (guest) {
              sent = Date.now();
              send({ kind: 'hello', sent });
            } else {
              code = msg.code;
              watch();
              peerSetStatus(tr('online.share'));
              peerRender();
              focus('peerCopy');
            }
          } else if (guest) receiveState(msg);
          else receiveHost(msg);
        } catch {
          disconnect(true);
        }
      };
    } catch {
      disconnect(true);
    }
  }

  return {
    invite() { connect(); },
    join() {
      if (socket) return;
      joining = true;
      clearInput();
      peerSetStatus('');
      peerRender();
      focus('peerInput');
    },
    submit(value) {
      const invite = value.trim().toUpperCase();
      if (!validCode(invite)) return peerSetStatus(tr('online.invalid'), true);
      connect(invite);
    },
    cancel() {
      disconnect();
      peerSetStatus('');
      focus('peerInvite');
    },
    leave() {
      const visiting = !!local;
      disconnect();
      peerSetStatus(tr(visiting ? 'session.tu_as_retrouve_ton_enquete_locale' : 'session.partage_termine'));
      focus('peerInvite');
    },
    peerChanged, peerRender,
    peerResetRound() {
      if (!members.size) return;
      round++;
      baseline = null;
    },
    get round() { return round; },
    get offset() { return offset; },
    get visiting() { return !!local; },
    destroy() { disconnect(); },
  };
}
