export const endpoint = '/api/room';
// Incompatible spatial facts require the same protocol and rule revision on all seats.
export const version = 'phasmo.v4';
export const rulesVersion = '4.4';
export const ping = 'ping';
export const pong = 'pong';
export const heartbeatMs = 20_000;
export const silenceMs = 45_000;
export const graceMs = 60_000;
export const maxBytes = 2_000_000;
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function makeCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), n => alphabet[n % 32]).join('');
}

export function validCode(code: unknown): code is string {
  return typeof code === 'string' && /^[A-HJ-NP-Z2-9]{8}$/.test(code);
}

export function decode(text: unknown, limit = maxBytes) {
  if (typeof text !== 'string' || text.length > limit || new TextEncoder().encode(text).length > limit)
    return null;
  try {
    const packet = JSON.parse(text);
    return packet && typeof packet.kind === 'string' ? packet : null;
  } catch {
    return null;
  }
}
