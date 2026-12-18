import { useMemo, useState } from 'react';
import styles from './GraphBoard.module.css';

/**
 * One board for every game whose board is a set of points joined by lines (Mu Torere, Nine Men's Morris, Bagh-Chal,
 * Fanorona, ... and grids such as Hnefatafl are just graphs with square-looking nodes). It draws both a live game and
 * a rules illustration, so the picture in the rules is the very board you play on.
 *
 *   layout   { size: [w, h], nodes: [{ x, y, label? }], edges: [[a, b], ...], shape?: 'point' | 'square' }
 *   pieces   one number per node: 0 empty, 1 = player 0, 2 = player 1
 *   moves    legal moves of the viewer right now: [{ from, to, move, remove? }]  (from === null: a piece is placed on `to`;
 *            remove: true means `to` is an enemy piece that may be taken, so the piece itself is highlighted)
 *   onMove   (move) => void   called when the viewer picks a piece and then a target (or taps a target of a placement)
 *   flip     draw the board turned by 180 degrees (player 1 sees their own side at the bottom)
 *   marks    for illustrations and highlights: { from: [], to: [], captured: [], arrows: [[a, b]], landed: [] }
 *   caption/aria text come from the caller
 */
export default function GraphBoard({ layout, pieces, moves = [], onMove, flip = false, marks = {}, size = 'normal', showLabels = false, ariaLabel }) {
  const [w, h] = layout.size;
  // the selection belongs to one position: when the pieces change it is simply no longer valid
  const pieceKey = pieces.join('');
  const [pick, setPick] = useState({ key: '', node: null });
  const selected = pick.key === pieceKey ? pick.node : null;
  const setSelected = (node) => setPick({ key: pieceKey, node });

  const sources = useMemo(() => new Set(moves.filter((m) => m.from !== null).map((m) => m.from)), [moves]);
  const placements = useMemo(() => new Map(moves.filter((m) => m.from === null).map((m) => [m.to, m.move])), [moves]);
  const removals = useMemo(() => new Set(moves.filter((m) => m.remove).map((m) => m.to)), [moves]);
  const targets = useMemo(() => new Map(moves.filter((m) => m.from === selected).map((m) => [m.to, m.move])), [moves, selected]);

  const at = (i) => {
    const n = layout.nodes[i];
    return flip ? { x: w - n.x, y: h - n.y } : { x: n.x, y: n.y };
  };

  const click = (i) => {
    if (!onMove) return;
    if (placements.has(i)) { onMove(placements.get(i)); return; }
    if (selected !== null && targets.has(i)) { onMove(targets.get(i)); return; }
    if (sources.has(i)) setSelected(selected === i ? null : i);
    else setSelected(null);
  };

  const { from = [], to = [], captured = [], arrows = [], landed = [] } = marks;
  const r = size === 'small' ? 5.2 : 5.8;
  const interactive = Boolean(onMove);

  return (
    <svg className={`${styles.board} ${size === 'small' ? styles.small : ''}`} viewBox={`0 0 ${w} ${h}`} role="group" aria-label={ariaLabel}>
      <defs>
        <marker id="gb-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" className={styles.arrowHead} />
        </marker>
      </defs>

      {layout.edges.map(([a, b]) => {
        const p = at(a), q = at(b);
        return <line key={`${a}-${b}`} className={styles.edge} x1={p.x} y1={p.y} x2={q.x} y2={q.y} />;
      })}

      {layout.nodes.map((_, i) => {
        const { x, y } = at(i);
        const isTarget = (targets.has(i) || placements.has(i)) && !removals.has(i);
        const cls = [styles.point, isTarget && styles.target, to.includes(i) && styles.markTo].filter(Boolean).join(' ');
        // a free point you may move to is a button too, so the whole game can be played with the keyboard or VoiceOver
        const targetProps = isTarget && interactive
          ? { role: 'button', tabIndex: 0, 'aria-label': layout.nodes[i].label ?? String(i + 1), className: styles.focusable, onClick: () => click(i), onKeyDown: (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), click(i)) }
          : {};
        return (
          <g key={i} {...targetProps}>
            {layout.shape === 'square'
              ? <rect className={cls} x={x - r} y={y - r} width={2 * r} height={2 * r} rx="1" />
              : <circle className={cls} cx={x} cy={y} r={r * 0.62} />}
            {showLabels && layout.nodes[i].label && (() => {
              // labels sit outside the ring when the layout has a centre, otherwise below the point
              const [cx, cy] = layout.center ? (flip ? [w - layout.center[0], h - layout.center[1]] : layout.center) : [x, y + 1];
              const dx = x - cx, dy = y - cy, len = Math.hypot(dx, dy);
              const k = len > 1 ? (r * 1.75) / len : 0;
              return <text className={styles.label} x={len > 1 ? x + dx * k : x} y={(len > 1 ? y + dy * k : y + r * 1.9) + 1.1}>{layout.nodes[i].label}</text>;
            })()}
          </g>
        );
      })}

      {(layout.texts ?? []).map((t, k) => {
        const x = flip ? w - t.x : t.x, y = flip ? h - t.y + 2.4 : t.y;
        return <text key={k} className={styles.axis} x={x} y={y}>{t.text}</text>;
      })}

      {arrows.map(([a, b], k) => {
        const p = at(a), q = at(b);
        const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy) || 1;
        const pad = r + 1.2; // stop short of the pieces so the head is visible
        return <line key={k} className={styles.arrow} markerEnd="url(#gb-arrow)" x1={p.x + (dx / len) * pad} y1={p.y + (dy / len) * pad} x2={q.x - (dx / len) * (pad + 1)} y2={q.y - (dy / len) * (pad + 1)} />;
      })}

      {pieces.map((v, i) => {
        if (!v) return null;
        const { x, y } = at(i);
        const mine = interactive && sources.has(i);
        const cls = [
          styles.piece,
          v === 1 ? styles.p0 : styles.p1,
          mine && styles.movable,
          selected === i && styles.selected,
          from.includes(i) && styles.markFrom,
          captured.includes(i) && styles.captured,
          landed.includes(i) && styles.landed,
          removals.has(i) && styles.removable,
        ].filter(Boolean).join(' ');
        return (
          <g key={i} className={cls} transform={`translate(${x} ${y})`}
            {...(mine || removals.has(i) ? { role: 'button', tabIndex: 0, 'aria-pressed': mine ? selected === i : undefined, 'aria-label': layout.nodes[i].label ?? String(i + 1), onKeyDown: (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), click(i)) } : {})}>
            <circle className={styles.halo} r={r + 1.6} />
            <circle className={styles.stone} r={r} />
            <circle className={styles.shine} cx={-r * 0.28} cy={-r * 0.3} r={r * 0.32} />
          </g>
        );
      })}

      {interactive && layout.nodes.map((_, i) => {
        const { x, y } = at(i);
        const live = sources.has(i) || targets.has(i) || placements.has(i) || selected !== null;
        return live ? <circle key={i} className={styles.hit} cx={x} cy={y} r={r * 1.7} onClick={() => click(i)} /> : null;
      })}
    </svg>
  );
}
