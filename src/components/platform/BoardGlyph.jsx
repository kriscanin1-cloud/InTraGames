/**
 * A small drawing of a game's board for the catalog and "Playing now", from meta.glyph:
 *   'pits:9'  two rows of 9 pits      'pits:6:stores'  two rows of 6 with a store at each end
 *   'star'    eight points and a centre (Mu Torere)     'morris'  three nested squares
 *   'alquerque'  5 x 5 points with the diagonals (Bagh-Chal)
 * Decoration only (aria-hidden): the game's name is next to it.
 */
const R = 15;
const starPoint = (i) => [32 + R * Math.sin(((22.5 + 45 * i) * Math.PI) / 180), 20 - R * Math.cos(((22.5 + 45 * i) * Math.PI) / 180)];

export default function BoardGlyph({ glyph = '', size = 64 }) {
  const [kind, n, stores] = glyph.split(':');
  let body = null;
  if (kind === 'pits') {
    const count = Number(n) || 6;
    const left = stores ? 9 : 3;
    const gap = (64 - 2 * left) / count;
    const r = Math.min(2.7, gap * 0.36);
    body = (
      <>
        {[14, 26].map((y) => Array.from({ length: count }, (_, i) => (
          <circle key={`${y}-${i}`} cx={left + gap * (i + 0.5)} cy={y} r={r} fill="var(--point)" stroke="var(--ink)" strokeWidth="0.8" />
        )))}
        {stores && <><rect x="1" y="10" width="5.5" height="20" rx="2.75" fill="none" stroke="var(--ink)" strokeWidth="0.8" /><rect x="57.5" y="10" width="5.5" height="20" rx="2.75" fill="none" stroke="var(--ink)" strokeWidth="0.8" /></>}
      </>
    );
  } else if (kind === 'star') {
    body = (
      <>
        {Array.from({ length: 8 }, (_, i) => { const [x, y] = starPoint(i); return <line key={`l${i}`} x1="32" y1="20" x2={x} y2={y} stroke="var(--ink)" strokeWidth="0.9" />; })}
        {Array.from({ length: 8 }, (_, i) => { const [x, y] = starPoint(i); return <circle key={`c${i}`} cx={x} cy={y} r="2.7" fill={[6, 7, 0, 1].includes(i) ? 'var(--stone-b)' : 'var(--stone-a)'} />; })}
        <circle cx="32" cy="20" r="2.2" fill="var(--point)" stroke="var(--ink)" strokeWidth="0.8" />
      </>
    );
  } else if (kind === 'morris') {
    body = (
      <>
        {[16, 10.5, 5].map((s) => <rect key={s} x={32 - s} y={20 - s} width={2 * s} height={2 * s} fill="none" stroke="var(--ink)" strokeWidth="0.9" />)}
        <path d="M32 4v10.5M32 25.5V36M16 20h10.5M37.5 20H48" stroke="var(--ink)" strokeWidth="0.9" />
        <circle cx="16" cy="4" r="2.7" fill="var(--stone-a)" /><circle cx="32" cy="9.5" r="2.7" fill="var(--stone-b)" /><circle cx="48" cy="36" r="2.7" fill="var(--stone-a)" />
      </>
    );
  } else if (kind === 'alquerque') {
    const p = (i) => [20 + i * 6, 8 + i * 6];
    const lines = [];
    for (let i = 0; i < 5; i++) {
      lines.push(<line key={`h${i}`} x1="20" y1={p(i)[1]} x2="44" y2={p(i)[1]} stroke="var(--ink)" strokeWidth="0.7" />);
      lines.push(<line key={`v${i}`} x1={p(i)[0]} y1="8" x2={p(i)[0]} y2="32" stroke="var(--ink)" strokeWidth="0.7" />);
    }
    body = (
      <>
        {lines}
        <path d="M20 8L44 32M44 8L20 32M32 8L44 20L32 32L20 20Z" fill="none" stroke="var(--ink)" strokeWidth="0.7" />
        {[[20, 8], [44, 8], [20, 32], [44, 32]].map(([x, y]) => <circle key={`t${x}${y}`} cx={x} cy={y} r="2.8" fill="var(--stone-b)" />)}
        {[[32, 20], [26, 14], [38, 26]].map(([x, y]) => <circle key={`g${x}${y}`} cx={x} cy={y} r="2.3" fill="var(--stone-a)" />)}
      </>
    );
  }
  return <svg width={size} height={(size * 40) / 64} viewBox="0 0 64 40" aria-hidden="true" focusable="false">{body}</svg>;
}
