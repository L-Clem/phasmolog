import { decode, endpoint, graceMs, heartbeatMs, ping, pong, silenceMs, validCode, version, rulesVersion } from './wire.ts';

const delays = [1000, 2000, 4000, 8000, 15000];

// A token belongs only to this tab, never to the public room code or the URL.
export function openLink(invite, { welcome, packet, paused, ended }) {
  let socket, token, code = invite, stopped = false;
  let leaving = false;
  let attempt = 0, expires = 0, retry, timeout, pulse, watchdog, limit;

  function clearConnection(closeCode) {
    clearTimeout(timeout);
    clearTimeout(retry);
    clearInterval(pulse);
    clearTimeout(watchdog);
    const previous = socket;
    socket = null;
    if (token && previous?.readyState === 1 && closeCode === 1000)
      previous.send(JSON.stringify({ kind: 'leave' }));
    previous?.close(closeCode);
  }

  function stop(failed = false) {
    if (stopped) return;
    stopped = true;
    clearTimeout(limit);
    globalThis.removeEventListener?.('online', online);
    globalThis.removeEventListener?.('offline', lost);
    (navigator as Navigator & {connection?: EventTarget}).connection?.removeEventListener?.('change', networkChanged);
    clearConnection(1000);
    if (failed && !leaving) ended();
  }

  function leave() {
    // Keep the existing retry deadline, but resume only to close the host's room.
    if (!invite && expires) leaving = true;
    else stop();
  }

  function lost() {
    if (stopped) return;
    if (!token) return stop(true);
    clearConnection(4101);
    if (!expires) {
      expires = Date.now() + graceMs;
      limit = setTimeout(() => stop(true), graceMs);
      paused();
    }
    if (Date.now() >= expires) return stop(true);
    retry = setTimeout(connect, delays[Math.min(attempt++, delays.length - 1)]);
  }

  function networkChanged() {
    if (socket?.readyState !== 1) return;
    clearTimeout(watchdog);
    watchdog = setTimeout(lost, 5000);
    probe();
  }

  function online() {
    if (!expires) return networkChanged();
    if (!socket) {
      clearTimeout(retry);
      connect();
    }
  }

  function alive() {
    clearTimeout(watchdog);
    watchdog = setTimeout(lost, silenceMs);
  }

  function probe() {
    if (socket?.readyState === 1) socket.send(ping);
  }

  function connect() {
    if (stopped || socket) return;
    if (navigator.onLine === false && token) return lost();
    try {
      const url = new URL(endpoint, location.href);
      url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
      const protocols = [version, code, token].filter(Boolean);
      const ws = new WebSocket(url, protocols);
      socket = ws;
      timeout = setTimeout(lost, token ? 5000 : 15000);
      ws.onclose = event => {
        if (socket !== ws) return;
        if ([4000, 4002].includes(event?.code)) stop(true);
        else lost();
      };
      ws.onerror = () => { if (socket === ws) lost(); };
      let accepted = false;
      ws.onmessage = event => {
        if (socket !== ws) return;
        try {
          if (accepted && event.data === pong) return alive();
          const msg = decode(event.data);
          if (!msg) return stop(true);
          if (!accepted) {
            if (msg.kind === 'welcome' && msg.rulesVersion !== rulesVersion) {
              stop();
              if (!leaving) ended('version');
              return;
            }
            if (msg.kind !== 'welcome' || !validCode(msg.code) || (code && code !== msg.code) ||
                !/^[a-f0-9]{64}$/.test(msg.token) || (token && token !== msg.token)) return stop(true);
            accepted = true;
            code = msg.code;
            token = msg.token;
            if (leaving) return stop();
            clearTimeout(timeout);
            clearTimeout(limit);
            attempt = expires = 0;
            alive();
            pulse = setInterval(probe, heartbeatMs);
            welcome(ws, msg);
          } else packet(msg);
        } catch {
          stop(true);
        }
      };
    } catch {
      lost();
    }
  }

  globalThis.addEventListener?.('online', online);
  globalThis.addEventListener?.('offline', lost);
  (navigator as Navigator & {connection?: EventTarget}).connection?.addEventListener?.('change', networkChanged);
  // Let the caller install the link before a synchronous connection error.
  queueMicrotask(connect);
  return { stop, leave, retry: lost };
}
