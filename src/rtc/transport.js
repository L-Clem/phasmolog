import { tr } from '../i18n/index.js';
const peerPrefix = 'PHASMO-P2P1.';
export function createTransport({ peerLinks, onGuest, peerDrop, peerMessage, peerSetStatus }) {
  const peerLimit = 2000000,
    peerChunk = 12000;
  function peerTakeCode(input, kind) {
    const text = input.trim();
    if (!text.startsWith(peerPrefix) || text.length > 64000)
      throw Error(tr('transport.code_invalide_copie_le_code_entier'));
    let code;
    try {
      code = JSON.parse(atob(text.slice(peerPrefix.length)));
    } catch {
      throw Error(tr('transport.code_invalide_copie_le_code_entier'));
    }
    if (
      !code ||
      code.kind !== kind ||
      typeof code.id !== 'string' ||
      !/^[0-9a-f]{24}$/.test(code.id) ||
      typeof code.sdp !== 'string' ||
      !/^v=0\r?\n/.test(code.sdp) ||
      (code.sdp.match(/^m=/gm) || []).length !== 1 ||
      !/^m=application .*\bSCTP\b.*$/im.test(code.sdp) ||
      !/^a=candidate:/m.test(code.sdp)
    ) {
      throw Error(
        kind === 'offer' ? tr('transport.ce_code_n_est_pas_une') : tr('transport.ce_code_n_est_pas_une_2'),
      );
    }
    return code;
  }
  function peerNewId() {
    return Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) =>
      n.toString(16).padStart(2, '0'),
    ).join('');
  }
  function peerWaitICE(link) {
    const pc = link.pc;
    if (pc.iceGatheringState === 'complete') return Promise.resolve();
    return new Promise((resolve) => {
      function finish() {
        clearTimeout(timer);
        pc.removeEventListener('icegatheringstatechange', check);
        link.finishGathering = null;
        resolve();
      }
      function check() {
        if (pc.iceGatheringState === 'complete') finish();
      }
      const timer = setTimeout(finish, 10000);
      link.finishGathering = finish;
      pc.addEventListener('icegatheringstatechange', check);
    });
  }
  async function peerMakeCode(link, kind) {
    await link.pc.setLocalDescription(
      kind === 'offer' ? await link.pc.createOffer() : await link.pc.createAnswer(),
    );
    await peerWaitICE(link);
    if (link.closed) return '';
    const sdp = link.pc.localDescription?.sdp;
    if (!sdp || !/^a=candidate:/m.test(sdp))
      throw Error(tr('transport.aucun_chemin_reseau_trouve_verifie_la'));
    return peerPrefix + btoa(JSON.stringify({ kind, id: link.id, sdp }));
  }
  function peerConnection(role, id) {
    if (typeof RTCPeerConnection !== 'function') throw Error(tr('transport.ce_navigateur_ne_prend_pas_en'));
    const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    const link = { role, id, pc, phase: 'working', ready: false, closed: false, buffer: '', last: 0 };
    pc.onconnectionstatechange = () => {
      if (link.closed) return;
      clearTimeout(link.disconnectTimer);
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') peerDrop(link, true);
      if (pc.connectionState === 'disconnected')
        link.disconnectTimer = setTimeout(() => peerDrop(link, true), 12000);
    };
    if (role === 'host') {
      link.number = [2, 3, 4].find((n) => ![...peerLinks.values()].some((other) => other.number === n));
      peerLinks.set(id, link);
      peerChannel(link, pc.createDataChannel('phasmo-party'));
    } else {
      onGuest(link);
      pc.ondatachannel = (event) => {
        if (event.channel.label === 'phasmo-party' && !link.channel) peerChannel(link, event.channel);
        else event.channel.close();
      };
    }
    return link;
  }
  function peerChannel(link, channel) {
    link.channel = channel;
    channel.onopen = () => {
      if (link.closed) return;
      if (link.role === 'guest') {
        link.hello = Date.now();
        peerSend(link, { kind: 'hello', sent: link.hello });
      }
    };
    channel.onmessage = (event) => {
      if (link.closed) return;
      try {
        const raw = event.data;
        if (
          typeof raw !== 'string' ||
          raw.length < 2 ||
          raw.length > peerChunk + 1 ||
          !['+', '.'].includes(raw[0]) ||
          link.buffer.length + raw.length > peerLimit + 1
        ) {
          return peerDrop(link, true);
        }
        link.buffer += raw.slice(1);
        if (raw[0] === '.') {
          const msg = JSON.parse(link.buffer);
          link.buffer = '';
          peerMessage(link, msg);
        }
      } catch {
        peerDrop(link, true);
      }
    };
    channel.onerror = channel.onclose = () => {
      if (!link.closed) peerDrop(link, true);
    };
  }
  function peerSend(link, msg) {
    if (link.channel?.readyState !== 'open') return false;
    const wire = JSON.stringify(msg);
    if (wire.length > peerLimit || link.channel.bufferedAmount > peerLimit * 4) {
      peerSetStatus(tr('transport.le_carnet_est_trop_volumineux_pour'), true);
      return false;
    }
    try {
      for (let at = 0; at < wire.length;) {
        let end = Math.min(at + peerChunk, wire.length);
        // Garde ensemble les deux unités UTF-16 d’un même caractère.
        if (end < wire.length && /[\uD800-\uDBFF]/.test(wire[end - 1])) end--;
        link.channel.send((end === wire.length ? '.' : '+') + wire.slice(at, end));
        at = end;
      }
      return true;
    } catch {
      peerDrop(link, true);
      return false;
    }
  }
  return { peerConnection, peerTakeCode, peerNewId, peerMakeCode, peerSend };
}
