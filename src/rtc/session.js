import { tr } from '../i18n/index.js';
import { createTransport } from './transport.js';
import { protocol } from '../domain/rules/contract.js';
export function createSession({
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
  const { peerObject, peerEqual, peerDiff, peerMerge, peerValidSnapshot } = protocol;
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
      peerSetStatus(tr('session.partie_synchronisee_en_quittant_tu_retrouveras'));
      peerRender();
    }
    if (msg.round < peerRound) return;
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
      peerSetStatus(tr('session.une_modification_concurrente_a_ete_conservee'), true);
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
      peerSetStatus(
        tr('ProfileDialog.joueur') +
          ' ' +
          link.number +
          (' ' + tr('session.connecte_l_enquete_est_synchronisee')),
      );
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
            ? tr('session.connexion_interrompue_ton_enquete_locale_a')
            : tr('session.connexion_directe_impossible_creez_une_nouvelle'),
          true,
        );
    } else {
      peerLinks.delete(link.id);
      if (unexpected)
        peerSetStatus(
          link.ready
            ? tr('session.le_joueur') + ' ' + link.number + (' ' + tr('session.a_ete_deconnecte'))
            : tr('session.connexion_directe_impossible_creez_une_nouvelle'),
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
      peerSetStatus(tr('session.preparation_du_code_d_invitation'));
      peerRender();
      link.code = await peerMakeCode(link, 'offer');
      if (link.closed) return;
      link.phase = 'input';
      peerSetStatus(tr('session.envoie_le_code_au_joueur_puis'));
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
    peerSetStatus(tr('session.colle_l_invitation_envoyee_par_l'));
    peerRender();
    focus('peerInput');
  }
  async function submit(input) {
    let link = peerPending;
    if (!link || link.busy || link.phase !== 'input') return;
    try {
      if (link.role === 'host') {
        const { id, sdp } = peerTakeCode(input, 'answer');
        if (id !== link.id) throw Error(tr('session.cette_reponse_correspond_a_une_autre'));
        link.busy = true;
        peerRender();
        await link.pc.setRemoteDescription({ type: 'answer', sdp });
        if (link.closed || link.ready) return;
        link.phase = 'working';
        link.connectTimer = setTimeout(() => peerDrop(link, true), 30000);
        peerSetStatus(tr('session.connexion_directe_au_joueur'));
        peerRender();
      } else {
        const { id, sdp } = peerTakeCode(input, 'offer');
        link = peerConnection('guest', id);
        peerPending = link;
        peerSetStatus(tr('session.preparation_du_code_de_reponse'));
        peerRender();
        await link.pc.setRemoteDescription({ type: 'offer', sdp });
        link.code = await peerMakeCode(link, 'answer');
        if (link.closed) return;
        peerSetStatus(tr('session.renvoie_ce_code_a_l_hote'));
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
    peerSetStatus(tr('session.echange_annule'));
    focus('peerInvite');
  }
  function leave() {
    const guest = !!peerGuest;
    if (guest) peerDrop(peerGuest);
    else for (const link of [...peerLinks.values()]) peerDrop(link);
    peerSetStatus(guest ? tr('session.tu_as_retrouve_ton_enquete_locale') : tr('session.partage_termine'));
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
    get round() { return peerRound; },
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
