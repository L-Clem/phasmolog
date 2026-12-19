import { tr } from '../i18n/index.ts';
import { protocol } from '../domain/rules/contract.ts';
import { maxBytes, validCode } from './wire.ts';
import { validIdentity } from '../domain/identity.ts';
import { openLink } from './link.ts';

const { peerEqual, peerDiff, peerMerge, peerValidSnapshot } = protocol;

export function createSession({
  peerSnapshot, peerApply, matchSave, saveLocal, restoreLocal, roundChanged,
  peerSetStatus, render, conflict, interrupted, focus, clearInput,
}) {
  const members = new Map();
  const disputes = new Map();
  let ticket = 0;
  const valueAt = (state, group, key) => key === null ? state[group] : state[group][key] ?? null;

  // Only surface rejected local edits after acknowledgement or a full resync.
  // A newer change of the same field invalidates the displayed decision.
  function reconcile(next, rejected) {
    const size = disputes.size;
    let changed = false;
    for (const [path, item] of disputes) {
      const current = valueAt(next,item.group,item.key);
      if (peerEqual(current,item.mine)) disputes.delete(path);
      else if (!peerEqual(current,item.shared)) {
        disputes.set(path,{...item,shared:current,id:++ticket});
        changed = true;
      }
    }
    for (const [group,key,from,mine] of rejected) {
      const shared = valueAt(next,group,key);
      const path = JSON.stringify([group,key]);
      if (peerEqual(shared,mine)) {
        disputes.delete(path);
        continue;
      }
      // A disjoint event edit can have merged both authors' changes.
      if (group === 'journal' && shared && peerEqual(protocol.combineEvent(shared,from,mine),shared)) continue;
      disputes.set(path,{group,key,from,mine,shared,id:++ticket});
      changed = true;
    }
    if (changed || size !== disputes.size) peerRender();
    return changed;
  }

  function resolveConflict(id, retry) {
    const entry = [...disputes].find(([,item]) => item.id === id);
    if (!entry || !local || syncing || reconnecting) return false;
    const [path,{group,key,shared,mine}] = entry;
    const current = peerSnapshot();
    if (!peerEqual(valueAt(current,group,key),shared)) {
      reconcile(current,[]);
      return false;
    }
    if (retry) {
      const merged = peerMerge(current,[[group,key,shared,mine]]);
      if (merged.conflict) return false;
      peerApply(merged.state,number);
      peerChanged();
    }
    disputes.delete(path);
    peerRender();
    return true;
  }
  let socket = null, code = '', requested = '', joining = false, guest = false;
  let link, number, roster = [], reconnecting = false, syncing = false;
  let confirmed = null;
  let local = null, baseline = null, offset = 0, round = 0, serial = 0, edits = [];
  let queued = false, sent = 0, waiting = 0, deadline;

  function peerRender() {
    render({
      conflicts:structuredClone([...disputes.values()]),
      code, joining, guest, ready: !!local, busy: !!link && !code, number, reconnecting, syncing, roster,
    });
  }

  function disconnect(failed = false) {
    link?.stop();
    link = null;
    number = null;
    roster = [];
    syncing = reconnecting = false;
    socket = null;
    clearTimeout(deadline);

    disputes.clear();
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
    if (waiting) deadline = setTimeout(() => link?.retry(), 15000);
  }

  function send(packet) {
    const text = JSON.stringify(packet);
    if (new TextEncoder().encode(text).length > (guest ? 128 * 1024 : maxBytes) ||
        socket?.bufferedAmount > maxBytes * 4) {
      disconnect(true);
      peerSetStatus(tr('transport.le_carnet_est_trop_volumineux_pour'), true);
      return false;
    }
    if (!socket || socket.readyState !== 1) {
      link?.retry();
      return false;
    }
    socket.send(text);
    if (++waiting === 1) watch();
    return true;
  }

  function broadcast(state, origin?, ack?, collision?) {
    // WebSocket preserves message order. Patch against the last state sent to each guest.
    for (const [to, member] of members) {
      const changes = member.round === round && !collision ? peerDiff(member.state, state) : null;
      const update = changes && changes.length < 500 ? { changes } : { state };
      if (!send({ kind: 'state', ...update, round, to, actor: members.get(origin)?.number ?? 1,
        ack: to === origin ? ack : null, conflict: to === origin && collision })) return;
      member.state = state;
      member.round = round;
    }
  }

  function peerChanged() {
    if (queued || !(local || members.size)) return;
    queued = true;
    const current = link;
    queueMicrotask(() => {
      queued = false;
      if (!current || current !== link || !(local || members.size)) return;
      try {
        const next = peerSnapshot();
        const changes = baseline && peerDiff(baseline, next);
        if (changes && !changes.length) return;
        baseline = next;
        if (disputes.size) reconcile(next,[]);
        if (local) {
          const edit = { kind: 'edit', round, serial: ++serial, changes };
          edits.push(edit);
          if (!reconnecting && !syncing) send(edit);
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
    const refreshing = syncing && msg.sent === sent && !!sent;
    if (syncing && !refreshing) return;
    if (msg.changes) {
      if (!confirmed || msg.round !== round) return disconnect(true);
      const merged = peerMerge(confirmed, msg.changes);
      if (merged.conflict) return disconnect(true);
      confirmed = merged.state;
    } else {
      if (!peerValidSnapshot(msg.state)) return disconnect(true);
      confirmed = msg.state;
    }
    if (refreshing && !Number.isSafeInteger(msg.time)) return disconnect(true);
    if (!local) {
      if (!refreshing) return disconnect(true);
      local = { ...saveLocal(), round };
      round = msg.round;
      code = requested;
      joining = false;
      waiting = 0;
      roundChanged(false);
    }
    if (refreshing) {
      offset = Math.round((Date.now() + sent) / 2 - msg.time);
      syncing = false;
      waiting = 0;
      sent = 0;
      peerRender();
      peerSetStatus(tr('session.partie_synchronisee_en_quittant_tu_retrouveras'));
    }
    const newRound = msg.round !== round;
    if (newRound) {
      disputes.clear();
      roundChanged(edits.length);
      edits = [];
      round = msg.round;
      peerRender();
    }
    const rejected = msg.conflict ? [...(edits.find(edit => edit.serial === msg.ack)?.changes ?? [])] : [];
    if (Number.isSafeInteger(msg.ack)) edits = edits.filter(edit => edit.serial > msg.ack);
    if (waiting !== edits.length || !waiting) {
      waiting = edits.length;
      watch();
    }
    let next = confirmed;
    for (const edit of edits) {
      const merged = peerMerge(next, edit.changes);
      next = merged.state;
      if (refreshing && merged.conflict) rejected.push(...edit.changes);
    }
    if (refreshing || newRound || !baseline || !peerEqual(baseline, next))
      peerApply(next, refreshing || msg.conflict ? null : msg.actor);
    if (refreshing && edits.length) {
      // Rebase unsent changes and discard edits already present on the host.
      const changes = peerDiff(confirmed, next);
      edits = [];
      if (changes.length) {
        const edit = { kind: 'edit', round, serial: ++serial, changes };
        edits.push(edit);
        if (!send(edit)) return;
      }
    }
    baseline = peerSnapshot();
    if (reconcile(baseline,rejected) || msg.conflict) {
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
      return;
    }
    if (msg.kind === 'hello') {
      const state = peerSnapshot();
      members.set(msg.from, { number: msg.number, last: 0, state, round });
      baseline = state;
      send({ kind: 'state', to: msg.from, state, round, sent: msg.sent, time: Date.now() });
      return;
    }
    const member = members.get(msg.from);
    if (!member || msg.kind !== 'edit' || msg.serial <= member.last) return;
    member.last = msg.serial;
    const before = peerSnapshot();
    const merged = msg.round === round ? peerMerge(before, msg.changes) : { state: before, conflict: true };
    if (!peerEqual(before, merged.state)) {
      peerApply(merged.state, member.number);
      if (!peerEqual(before.clock, merged.state.clock) || !peerEqual(before.journal, merged.state.journal))
        matchSave();
    }
    baseline = peerSnapshot();
    broadcast(baseline, msg.from, msg.serial, merged.conflict);
  }

  function presence(msg) {
    roster = [1, 2, 3, 4].map(slot => ({
      number: slot,
      identity: validIdentity(msg.identities?.[slot]) ? msg.identities[slot] : null,
      status: msg.online.includes(slot) ? 'connected' : msg.away.includes(slot) ? 'reconnecting' : 'available',
    }));
    if (guest && !msg.online.includes(1)) {
      syncing = true;
      waiting = sent = 0;
      watch();
      peerSetStatus(tr('online.waitHost'));
    } else if (guest && (msg.resync || (syncing && !sent))) {
      // A replacement host socket has no incremental history for the guests.
      syncing = true;
      sent = Date.now();
      waiting = 0;
      peerSetStatus(tr('online.syncing'));
      send({ kind: 'hello', sent });
    }
    peerRender();
  }

  function connect(invite?: string) {
    if (link) return;
    guest = !!invite;
    requested = invite || '';
    joining = guest;
    peerSetStatus(tr('online.connecting'));
    link = openLink(invite, {
      welcome(ws, msg) {
        socket = ws;
        number = msg.number;
        reconnecting = false;
        syncing = guest;
        if (!guest) {
          code = msg.code;
          peerSetStatus(tr('online.share'));
          peerRender();
          focus('peerCopy');
        }
      },
      paused() {
        socket = null;
        waiting = sent = 0;
        watch();
        reconnecting = true;
        members.clear();
        peerSetStatus(tr('online.reconnecting'));
        peerRender();
      },
      packet(msg) {
        if (msg.kind === 'identityError') peerSetStatus(tr('players.taken'), true);
        else if (msg.kind === 'presence') presence(msg);
        else if (guest) receiveState(msg);
        else receiveHost(msg);
      },
      ended(reason) {
        disconnect(true);
        if (reason === 'version') peerSetStatus(tr('players.version'), true);
      },
    });
    peerRender();
  }

  return {
    identify(name, player) {
      if (!validIdentity({ name, player })) return peerSetStatus(tr('players.invalid'), true);
      if (!code || reconnecting || syncing || socket?.readyState !== 1)
        return peerSetStatus(tr('online.reconnecting'), true);
      // The room echoes identity through presence, outside the host edit/ack queue.
      socket.send(JSON.stringify({ kind: 'identity', name, player }));
      peerSetStatus('');
    },
    get author() { return roster.find(slot => slot.number === number)?.identity?.player ?? undefined; },
    invite() { connect(); },
    join() {
      if (link) return;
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
      link?.leave();
      link = null;
      disconnect();
      peerSetStatus(tr(visiting ? 'session.tu_as_retrouve_ton_enquete_locale' : 'session.partage_termine'));
      focus('peerInvite');
    },
    peerChanged, peerRender, resolveConflict,
    peerResetRound() {
      if (!code || guest) return;
      round++;
      baseline = null;
    },
    get round() { return round; },
    get offset() { return offset; },
    get visiting() { return !!local; },
    destroy() { disconnect(); },
  };
}
