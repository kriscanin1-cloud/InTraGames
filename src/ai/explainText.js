/**
 * Words for the reasons of src/ai/explain.js. The app's texts (src/i18n.js, `explain`) cover every reason; a game may word any
 * of them itself in its own i18n.js (`explain: { capture: (n) => 'Takes ' + n + ' seeds' }`, or a plain string).
 *
 *   explainReasons([{ id: 'capture', n: 3 }, { id: 'safe' }], { t, gt, unit: 'stones' })
 *   -> 'Takes 3 stones · Leaves you nothing to capture'
 */
export function explainReasons(why, { t, gt, unit = 'pieces' }) {
  if (!Array.isArray(why)) return '';
  const parts = [];
  for (const { id, n } of why) {
    const own = gt?.explain && Object.hasOwn(gt.explain, id) ? gt.explain[id] : undefined;
    const base = Object.hasOwn(t.explain, id) ? t.explain[id] : undefined;
    const word = own ?? base;
    const text = typeof word === 'function' ? word(n ?? 0, unit) : word;
    if (typeof text === 'string' && text) parts.push(text);
  }
  return parts.join(' · ');
}
