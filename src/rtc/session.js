import { createTransport } from './transport.js';
import { createProtocol } from './protocol.js';
export function createSession({
  options,
  validOption,
  peerSnapshot,
  peerApply,
  matchSave,
  saveLocal,
  restoreLocal,
  roundChanged,
  peerSetStatus,
  render,
  conflict,
  interrupted,
  focus,
  clearInput,
}) {
  const { peerObject, peerEqual, peerDiff, peerMerge, peerValidSnapshot } = createProtocol(
    options,
    validOption,
  );
  function peerRender() {
    const members = [...peerLinks.values()].filter((link) => link.ready).map((link) => link.number);
    render({
      members,
      guest: !!peerGuest,
      ready: !!peerGuest?.ready,
      total: peerLinks.size,
      flow: peerPending && {
        role: peerPending.role,
        phase: peerPending.phase,
        code: peerPending.code,
        busy: peerPending.busy,
      },
    });
  }
  let peerQueued = false,
    peerBaseline = null;
  let peerOffset = 0,
    peerLocal = null,
    peerRound = 0,
    peerSequence = 0;
  let peerEdits = [];
  let peerGuest = null,
    peerPending = null;
  const peerLinks = new Map();
  const { peerConnection, peerTakeCode, peerNewId, peerMakeCode, peerSend } = createTransport({
    peerLinks,
    onGuest: (link) => (peerGuest = link),
    peerDrop,
    peerMessage,
    peerSetStatus,
  });

  function peerChanged() {
    if (peerQueued || !(peerLocal || [...peerLinks.values()].some((link) => link.ready))) return;
    peerQueued = true;
    queueMicrotask(() => {
      peerQueued = false;

      const next = peerSnapshot();
      if (peerBaseline && !peerDiff(peerBaseline, next).length) return;
      if (peerLocal && peerGuest?.ready && peerBaseline) {
        const edit = {
          kind: 'edit',
          round: peerRound,
          serial: ++peerSequence,
          changes: peerDiff(peerBaseline, next),
        };
        if (peerSend(peerGuest, edit)) peerEdits.push(edit);
      } else if (peerLinks.size) {
        peerBroadcast(next);
      }
      peerBaseline = next;
    });
  }
  function peerReceiveSnapshot(link, msg) {
    if (!Number.isSafeInteger(msg.round) || msg.round < 0 || !peerValidSnapshot(msg.state)) return;
    if (!link.ready) {
      if (msg.sent !== link.hello || !Number.isSafeInteger(msg.time)) return;
      peerLocal = saveLocal();
      peerOffset = Math.round((Date.now() + msg.sent) / 2 - msg.time);
      peerSequence = 0;
      link.ready = true;
      if (peerPending === link) peerPending = null;
      peerSetStatus('Partie synchronisée. En quittant, tu retrouveras ton enquête locale.');
      peerRender();
    }
    if (msg.round !== peerRound) {
      roundChanged(peerEdits.length);
      peerEdits = [];
      peerRound = msg.round;
    }
    if (Number.isSafeInteger(msg.ack)) peerEdits = peerEdits.filter((edit) => edit.serial > msg.ack);
    const next = peerEdits.reduce((state, edit) => peerMerge(state, edit.changes).state, msg.state);
    if (!peerBaseline || !peerEqual(peerBaseline, next)) peerApply(next);
    peerBaseline = peerSnapshot();
    if (msg.conflict === true) {
      peerSetStatus(
        'Une modification concurrente a été conservée. Vérifie le champ concerné avant de réessayer.',
        true,
      );
      conflict();
    }
  }
  function peerRestoreLocal() {
    if (!peerLocal) return;
    const local = peerLocal;
    peerLocal = null;
    peerOffset = 0;
    peerEdits = [];
    peerBaseline = null;
    peerRound = 0;
    restoreLocal(local);
  }
  function peerBroadcast(state, origin = null, ack = null, conflict = false) {
    for (const link of peerLinks.values()) {
      if (link.ready)
        peerSend(link, {
          kind: 'state',
          state,
          round: peerRound,
          ack: link === origin ? ack : null,
          conflict: link === origin && conflict,
        });
    }
  }
  function peerMessage(link, msg) {
    if (!peerObject(msg)) return;
    if (link.role === 'guest') {
      if (msg.kind === 'state') peerReceiveSnapshot(link, msg);
      return;
    }
    if (!link.ready && msg.kind === 'hello' && Number.isSafeInteger(msg.sent)) {
      const sent = msg.sent,
        time = Date.now(),
        state = peerSnapshot();
      if (!peerSend(link, { kind: 'state', state, round: peerRound, sent, time })) {
        peerDrop(link, true);
        return;
      }
      link.ready = true;
      peerBaseline = state;
      clearTimeout(link.connectTimer);
      if (peerPending === link) peerPending = null;
      peerSetStatus('Joueur ' + link.number + ' connecté. L’enquête est synchronisée.');
      peerRender();
      return;
    }
    if (!link.ready || msg.kind !== 'edit' || !Number.isSafeInteger(msg.serial) || msg.serial <= link.last)
      return;
    link.last = msg.serial;
    const before = peerSnapshot();
    const merged =
      msg.round === peerRound ? peerMerge(before, msg.changes) : { state: before, conflict: true };
    if (!peerEqual(before, merged.state)) {
      peerApply(merged.state);
      if (!peerEqual(before.clock, merged.state.clock) || !peerEqual(before.journal, merged.state.journal))
        matchSave();
    }
    peerBaseline = peerSnapshot();
    peerBroadcast(peerBaseline, link, msg.serial, merged.conflict);
  }
  function peerDrop(link, unexpected = false) {
    if (!link || link.closed) return;
    link.closed = true;
    link.finishGathering?.();
    clearTimeout(link.connectTimer);
    clearTimeout(link.disconnectTimer);
    link.channel?.close();
    link.pc?.close();
    if (peerPending === link) peerPending = null;
    if (peerGuest === link) {
      peerGuest = null;
      const hadParty = !!peerLocal;
      peerRestoreLocal();
      if (unexpected)
        peerSetStatus(
          hadParty
            ? 'Connexion interrompue. Ton enquête locale a été restaurée.'
            : 'Connexion directe impossible. Créez une nouvelle invitation ou essayez sur le même réseau.',
          true,
        );
    } else {
      peerLinks.delete(link.id);
      if (unexpected)
        peerSetStatus(
          link.ready
            ? 'Le joueur ' + link.number + ' a été déconnecté.'
            : 'Connexion directe impossible. Créez une nouvelle invitation ou essayez sur le même réseau.',
          true,
        );
    }
    peerRender();
    if (unexpected) interrupted();
  }
  function peerResetRound() {
    if (peerLinks.size) {
      peerRound++;
      peerBaseline = null;
    }
  }
  async function invite() {
    if (peerPending || peerGuest || peerLinks.size >= 3) return;
    let link;
    try {
      link = peerConnection('host', peerNewId());
      peerPending = link;
      clearInput();
      peerSetStatus('Préparation du code d’invitation…');
      peerRender();
      link.code = await peerMakeCode(link, 'offer');
      if (link.closed) return;
      link.phase = 'input';
      peerSetStatus('Envoie le code au joueur, puis colle ici sa réponse.');
      peerRender();
      focus('peerCopy');
    } catch (error) {
      if (link?.closed) return;
      peerDrop(link);
      peerSetStatus(error.message, true);
    }
  }
  function join() {
    if (peerPending || peerLinks.size || peerGuest) return;
    peerPending = { role: 'guest', phase: 'input' };
    peerBaseline = null;
    clearInput();
    peerSetStatus('Colle l’invitation envoyée par l’hôte.');
    peerRender();
    focus('peerInput');
  }
  async function submit(input) {
    let link = peerPending;
    if (!link || link.busy || link.phase !== 'input') return;
    try {
      if (link.role === 'host') {
        const { id, sdp } = peerTakeCode(input, 'answer');
        if (id !== link.id) throw Error('Cette réponse correspond à une autre invitation.');
        link.busy = true;
        peerRender();
        await link.pc.setRemoteDescription({ type: 'answer', sdp });
        if (link.closed || link.ready) return;
        link.phase = 'working';
        link.connectTimer = setTimeout(() => peerDrop(link, true), 30000);
        peerSetStatus('Connexion directe au joueur…');
        peerRender();
      } else {
        const { id, sdp } = peerTakeCode(input, 'offer');
        link = peerConnection('guest', id);
        peerPending = link;
        peerSetStatus('Préparation du code de réponse…');
        peerRender();
        await link.pc.setRemoteDescription({ type: 'offer', sdp });
        link.code = await peerMakeCode(link, 'answer');
        if (link.closed) return;
        peerSetStatus('Renvoie ce code à l’hôte pour terminer la connexion.');
        peerRender();
        focus('peerCopy');
      }
    } catch (error) {
      if (link.closed) return;
      if (link.role === 'guest' && link.pc) peerDrop(link);
      else link.busy = false;
      peerSetStatus(error.message, true);
      peerRender();
    }
  }
  function cancel() {
    peerDrop(peerPending);
    peerSetStatus('Échange annulé.');
    focus('peerInvite');
  }
  function leave() {
    const guest = !!peerGuest;
    if (guest) peerDrop(peerGuest);
    else for (const link of [...peerLinks.values()]) peerDrop(link);
    peerSetStatus(guest ? 'Tu as retrouvé ton enquête locale.' : 'Partage terminé.');
    focus('peerInvite');
  }

  return {
    invite,
    join,
    submit,
    cancel,
    leave,
    peerChanged,
    peerResetRound,
    peerRender,
    get offset() {
      return peerOffset;
    },
    get visiting() {
      return !!peerLocal;
    },
    destroy() {
      if (peerGuest) peerDrop(peerGuest);
      for (const link of peerLinks.values()) peerDrop(link);
    },
  };
}
