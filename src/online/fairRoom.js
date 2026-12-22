import { isHex32 } from '../fair.js';

/**
 * `fair` as the database returns it: an object or, when the keys are dense, an array (and the same one level down, with
 * holes as null). Normalised to { [logPosition]: [hex | null, hex | null] }; anything that is not a 64-digit hex string is dropped.
 */
export function normalizeFair(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  const at = (c, k) => (c && typeof c === 'object' ? c[k] : undefined);
  const hex = (v) => (isHex32(v) ? v : null);
  for (const key of Object.keys(raw)) {
    if (!/^(0|[1-9]\d{0,3})$/.test(key)) continue;
    const pair = [hex(at(raw[key], 0)), hex(at(raw[key], 1))];
    if (pair[0] || pair[1]) out[key] = pair;
  }
  return out;
}


/**
 * The times (server time) at which a seat showed its value, `fair/<position>/a<seat>`: { [logPosition]: [time | null, time | null] }.
 * Used by the chess clocks (src/online/clock.js) to tell who was holding up a throw.
 */
export function normalizeFairAt(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  for (const key of Object.keys(raw)) {
    if (!/^(0|[1-9]\d{0,3})$/.test(key) || !raw[key] || typeof raw[key] !== 'object') continue;
    const pair = [num(raw[key].a0), num(raw[key].a1)];
    if (pair[0] !== null || pair[1] !== null) out[key] = pair;
  }
  return out;
}

/** `forfeit` as the database returns it ({ 0: { at, reason }, 1: ... }, or an array): [record | null, record | null], by the seat that lost. */
export function normalizeForfeit(raw) {
  const one = (r) => (r && typeof r === 'object' && Number.isFinite(r.at) && (r.reason === 'left' || r.reason === 'resign') ? { at: r.at, reason: r.reason } : null);
  return [one(raw?.[0]), one(raw?.[1])];
}
