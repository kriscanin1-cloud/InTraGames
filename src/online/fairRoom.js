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

