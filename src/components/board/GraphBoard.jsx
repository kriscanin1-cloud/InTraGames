import { useMemo, useState } from 'react';
import styles from './GraphBoard.module.css';

/**
 * One board for every game whose board is a set of points joined by lines (Mu Torere, Nine Men's Morris, Bagh-Chal,
 * Fanorona, ... and grids such as Hnefatafl are just graphs with square-looking nodes). It draws both a live game and
 * a rules illustration, so the picture in the rules is the very board you play on.
 *
 *   layout   { size: [w, h], nodes: [{ x, y, label? }], edges: [[a, b], ...], shape?: 'point' | 'square',
 *              pieceRadius?, cellRadius? (half a square), hitRadius?, special?: { [node]: 'throne' | 'refuge' } }
 *   pieces   one number per node: 0 empty, 1 = player 0, 2 = player 1, 3 = the king of player 1, 4 = the king of player 0
 *   moves    legal moves of the viewer right now: [{ from, to, move, remove?, mark? }]  (from === null: a piece is placed on `to`;
 *            remove: true means `to` is an enemy piece that may be taken, so the piece itself is highlighted;
 *            to === null: not a board move at all (e.g. "end the turn"), the caller offers it as a button.
 *            Two moves with the same from and to (Fanorona: capture by approach or by withdrawal) are told apart by
 *            `mark`, a point of each: after the target the viewer taps the marked enemy piece to choose.)
 *   onMove   (move) => void   called when the viewer picks a piece and then a target (or taps a target of a placement)
 *   flip     draw the board turned by 180 degrees (player 1 sees their own side at the bottom)
 *   marks    for illustrations and highlights: { from: [], to: [], captured: [], arrows: [[a, b]], landed: [] }
 *   caption/aria text come from the caller
 */
export default function GraphBoard({ layout, pieces, moves = [], onMove, flip = false, marks = {}, size = 'normal', showLabels = false, ariaLabel }) {
  const [w, h] = layout.size;
  // the selection belongs to one position: when the pieces change it is simply no longer valid
  const pieceKey = pieces.join('');
  const [pick, setPick] = useState({ key: '', node: null, choice: null });
  const current = pick.key === pieceKey ? pick : { node: null, choice: null };
  const boardMoves = useMemo(() => moves.filter((m) => m.to !== null && m.to !== undefined), [moves]);
  const sources = useMemo(() => new Set(boardMoves.filter((m) => m.from !== null).map((m) => m.from)), [boardMoves]);
  // a single piece that can move (a capture sequence going on) is picked up already
  const selected = current.node ?? (sources.size === 1 ? [...sources][0] : null);
  const setSelected = (node, choice = null) => setPick({ key: pieceKey, node, choice });
  const choice = current.choice; // moves that differ only by what they take: tap one of the marked pieces

  const placements = useMemo(() => new Map(boardMoves.filter((m) => m.from === null).map((m) => [m.to, m.move])), [boardMoves]);
  const removals = useMemo(() => new Set(choice ? choice.map((m) => m.mark) : boardMoves.filter((m) => m.remove).map((m) => m.to)), [boardMoves, choice]);
  const targets = useMemo(() => {
    const map = new Map();
    for (const m of boardMoves) if (m.from === selected && m.from !== null) map.set(m.to, [...(map.get(m.to) ?? []), m]);
    return map;
  }, [boardMoves, selected]);

  const at = (i) => {
    const n = layout.nodes[i];
    return flip ? { x: w - n.x, y: h - n.y } : { x: n.x, y: n.y };
  };

  const click = (i) => {
    if (!onMove) return;
    if (choice) {
      const m = choice.find((c) => c.mark === i);
      if (m) { onMove(m.move); return; }
      setSelected(sources.has(i) ? i : selected); // tapped elsewhere: forget the choice (or pick up another piece)
      return;
    }
    if (placements.has(i)) { onMove(placements.get(i)); return; }
    if (selected !== null && targets.has(i)) {
      const options = targets.get(i);
      if (options.length === 1) onMove(options[0].move);
      else setSelected(selected, options);
      return;
    }
    if (sources.has(i)) setSelected(selected === i ? null : i);
    else setSelected(null);
  };

  const { from = [], to = [], captured = [], arrows = [], landed = [] } = marks;
  const r = (layout.pieceRadius ?? 5.8) * (size === 'small' ? 0.9 : 1);
  const hitR = layout.hitRadius ?? r * 1.7;
  const cellR = layout.cellRadius ?? r; // squares keep their size: a small board is scaled as a whole
  const special = layout.special ?? {};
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
        const isTarget = !choice && (targets.has(i) || placements.has(i)) && !removals.has(i);
        const cls = [styles.point, layout.shape === 'square' && styles.cell, special[i] && styles[special[i]], isTarget && styles.target, to.includes(i) && styles.markTo].filter(Boolean).join(' ');
        // a free point you may move to is a button too, so the whole game can be played with the keyboard or VoiceOver
        const targetProps = isTarget && interactive
          ? { role: 'button', tabIndex: 0, 'aria-label': layout.nodes[i].label ?? String(i + 1), className: styles.focusable, onClick: () => click(i), onKeyDown: (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), click(i)) }
          : {};
        return (
          <g key={i} {...targetProps}>
            {layout.shape === 'square'
              ? <rect className={cls} x={x - cellR} y={y - cellR} width={2 * cellR} height={2 * cellR} rx="0.8" />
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

      {pieces.map((v, i) => {
        if (!v) return null;
        const { x, y } = at(i);
        const mine = interactive && sources.has(i);
        const cls = [
          styles.piece,
          v === 1 || v === 4 ? styles.p0 : styles.p1,
          v >= 3 && styles.king,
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
            {v >= 3
              ? <path className={styles.crown} d={`M${-r * 0.55} ${r * 0.32}L${-r * 0.62} ${-r * 0.3}L${-r * 0.28} ${-r * 0.02}L0 ${-r * 0.5}L${r * 0.28} ${-r * 0.02}L${r * 0.62} ${-r * 0.3}L${r * 0.55} ${r * 0.32}Z`} />
              : <circle className={styles.shine} cx={-r * 0.28} cy={-r * 0.3} r={r * 0.32} />}
          </g>
        );
      })}

      {arrows.map(([a, b], k) => {
        const p = at(a), q = at(b);
        const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy) || 1;
        const pad = len >= 2 * r + 7.4 ? r + 1.2 : len * 0.14; // stop short of the pieces; on a tight board the arrow crosses their edges
        return <line key={k} className={styles.arrow} markerEnd="url(#gb-arrow)" x1={p.x + (dx / len) * pad} y1={p.y + (dy / len) * pad} x2={q.x - (dx / len) * (pad + 1)} y2={q.y - (dy / len) * (pad + 1)} />;
      })}

      {interactive && layout.nodes.map((_, i) => {
        const { x, y } = at(i);
        const live = sources.has(i) || targets.has(i) || placements.has(i) || selected !== null || removals.has(i);
        return live ? <circle key={i} className={styles.hit} cx={x} cy={y} r={hitR} onClick={() => click(i)} /> : null;
      })}
    </svg>
  );
}
