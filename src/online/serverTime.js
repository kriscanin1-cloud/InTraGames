/**
 * A placeholder for "the time on the database server at the moment this write is processed".
 * It has the exact shape Firebase uses for ServerValue.TIMESTAMP, so the Firebase transport can send it as it is and the
 * rules (database.rules.json) can demand `newData.val() === now`. The in-memory backend replaces it with its own clock.
 * Game code never reads the client's clock for anything that decides a result: see src/online/clock.js.
 */
export const SERVER_TIME = Object.freeze({ '.sv': 'timestamp' });

export const isServerTime = (v) => Boolean(v) && typeof v === 'object' && v['.sv'] === 'timestamp';

/** A copy of `value` with every placeholder replaced by `now` (a number, or a function that makes one). */
export function resolveServerTime(value, now) {
  if (isServerTime(value)) return typeof now === 'function' ? now() : now;
  if (Array.isArray(value)) return value.map((v) => resolveServerTime(v, now));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolveServerTime(v, now)]));
  return value;
}
