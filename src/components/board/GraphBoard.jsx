import { useMemo, useState } from 'react';
import styles from './GraphBoard.module.css';
import { pieceOwner, pieceKind, isLegacyKing } from '../../games/pieces.js';

/**
 * SVG path data for a route over the board: [{ p, around? }], straight from point to point, and three quarters of a circle
 * round the point `around` where the route takes a loop (Surakarta). `pos(i)` gives a point's position (already flipped);
 * the ends can be trimmed so an arrow stops short of the pieces.
 */
function routePath(route, pos, trimStart = 0, trimEnd = 0) {
  const segs = [];
  for (let k = 1; k < route.length; k++) {
    const a = pos(route[k - 1].p), b = pos(route[k].p);
    if (route[k].around === undefined) { segs.push({ line: true, a, b }); continue; }
    const c = pos(route[k].around);
    const radius = Math.hypot(a.x - c.x, a.y - c.y);
    const t0 = Math.atan2(a.y - c.y, a.x - c.x), t1 = Math.atan2(b.y - c.y, b.x - c.x);
    const turn = (((t1 - t0) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    // a loop goes round the outside: the long way, three quarters of a circle
    segs.push({ c, radius, t0, sweep: Math.abs(turn - 1.5 * Math.PI) < 0.3 ? 1.5 * Math.PI : -1.5 * Math.PI });
  }
  if (!segs.length) return '';
  const trim = (seg, len, atStart) => {
    if (seg.line) {
      const dx = seg.b.x - seg.a.x, dy = seg.b.y - seg.a.y, d = Math.hypot(dx, dy) || 1, k = Math.min(len, d * 0.45) / d;
      return atStart ? { ...seg, a: { x: seg.a.x + dx * k, y: seg.a.y + dy * k } } : { ...seg, b: { x: seg.b.x - dx * k, y: seg.b.y - dy * k } };
    }
    const dt = Math.sign(seg.sweep) * Math.min(len / seg.radius, Math.abs(seg.sweep) * 0.45);
    return atStart ? { ...seg, t0: seg.t0 + dt, sweep: seg.sweep - dt } : { ...seg, sweep: seg.sweep - dt };
  };
  if (trimStart) segs[0] = trim(segs[0], trimStart, true);
  if (trimEnd) segs[segs.length - 1] = trim(segs[segs.length - 1], trimEnd, false);
  const f = (n) => Math.round(n * 100) / 100;
  const on = (seg, t) => ({ x: seg.c.x + seg.radius * Math.cos(t), y: seg.c.y + seg.radius * Math.sin(t) });
  const first = segs[0].line ? segs[0].a : on(segs[0], segs[0].t0);
  let d = `M${f(first.x)} ${f(first.y)}`;
  for (const seg of segs) {
    if (seg.line) { d += `L${f(seg.b.x)} ${f(seg.b.y)}`; continue; }
    const end = on(seg, seg.t0 + seg.sweep);
    d += `A${f(seg.radius)} ${f(seg.radius)} 0 ${Math.abs(seg.sweep) > Math.PI ? 1 : 0} ${seg.sweep > 0 ? 1 : 0} ${f(end.x)} ${f(end.y)}`;
  }
  return d;
}

/** Characters as a person counts them (an emoji is one, not two UTF-16 units). */
const glyphs = (text) => [...text].length;

/** Corners of a pointy-top hexagon round (x, y) with corner radius R, for an SVG polygon. */
function hexPoints(x, y, R) {
  const f = (n) => Math.round(n * 100) / 100;
  return Array.from({ length: 6 }, (_, k) => {
    const t = ((60 * k - 30) * Math.PI) / 180;
    return `${f(x + R * Math.cos(t))},${f(y + R * Math.sin(t))}`;
  }).join(' ');
}

/** The body of a piece of radius r: a round stone, or the shape its kind asks for (Rithmomachia: triangles and squares). */
function pieceBody(shape = 'round', r, className) {
  if (shape === 'square') return <rect className={className} x={-r * 0.9} y={-r * 0.9} width={r * 1.8} height={r * 1.8} rx={r * 0.18} />;
  if (shape === 'triangle') return <polygon className={className} points={`0,${-r * 1.08} ${r * 1.02},${r * 0.72} ${-r * 1.02},${r * 0.72}`} strokeLinejoin="round" />;
  if (shape === 'hex') return <polygon className={className} points={hexPoints(0, 0, r * 1.02)} strokeLinejoin="round" />;
  return <circle className={className} r={r} />;
}

/**
 * One board for every game whose board is a set of points joined by lines (Mu Torere, Nine Men's Morris, Bagh-Chal,
 * Fanorona, ... and grids such as Hnefatafl are just graphs with square-looking nodes). It draws both a live game and
 * a rules illustration, so the picture in the rules is the very board you play on.
 *
 *   layout   { size: [w, h], nodes: [{ x, y, label? }], edges: [[a, b], ...], shape?: 'point' | 'square' | 'hex',
 *              pieceRadius?, cellRadius? (half a square, or the corner radius of a hexagon), hitRadius?,
 *              special?: { [node]: one of SPECIALS (throne, refuge, river, trap, den, rosette, castle, mountain, tray: a place that only counts pieces, Ur) },
 *              pieceKinds?: { [kind]: { text?, shape?, crown? } }  how pieces of each kind are drawn (see games/pieces.js),
 *              circuits?: [{ route: [{ p, around? }], tone: 'a' | 'b' }]  lines with corner loops (Surakarta), see routePath }
 *   pieces   one number per node: 0 empty, 1 = player 0, 2 = player 1, 3 = the king of player 1, 4 = the king of player 0,
 *            kind * 10 + side for a piece of a named kind (games/pieces.js)
 *   pieceText  optional, one short string per node written on the piece (Rithmomachia: its number); overrides the kind's text
 *   pieceNames optional { [kind]: name } read out by screen readers after the point's label
 *   moves    legal moves of the viewer right now: [{ from, to, move, remove?, mark? }]  (from === null: a piece is placed on `to`;
 *            remove: true means `to` is an enemy piece that may be taken, so the piece itself is highlighted;
 *            to === null: not a board move at all (e.g. "end the turn"), the caller offers it as a button.
 *            Two moves with the same from and to (Fanorona: capture by approach or by withdrawal) are told apart by
 *            `mark`, a point of each: after the target the viewer taps the marked enemy piece to choose.)
 *   onMove   (move) => void   called when the viewer picks a piece and then a target (or taps a target of a placement)
 *   flip     draw the board turned by 180 degrees (player 1 sees their own side at the bottom)
 *   marks    for illustrations and highlights: { from: [], to: [], captured: [], arrows: [[a, b]], routes: [[{ p, around? }]], landed: [] }
 *            (a route is an arrow that follows the lines and loops of the board)
 *   An enemy piece that the selected piece can move onto (a capture by replacement, as in Surakarta) is highlighted.
 *   caption/aria text come from the caller
 */
export default function GraphBoard({ layout, pieces, pieceText, pieceNames, moves = [], onMove, flip = false, marks = {}, size = 'normal', showLabels = false, ariaLabel }) {
  const [w, h] = layout.size;
  // the selection belongs to one position: when the pieces change it is simply no longer valid
  const pieceKey = pieces.join(',');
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

  const { from = [], to = [], captured = [], arrows = [], routes = [], landed = [] } = marks;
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
      {(layout.circuits ?? []).map((c, k) => <path key={`c${k}`} className={`${styles.circuit} ${c.tone === 'b' ? styles.circuitB : styles.circuitA}`} d={routePath(c.route, at)} />)}

      {layout.nodes.map((_, i) => {
        const { x, y } = at(i);
        const isTarget = !choice && (targets.has(i) || placements.has(i)) && !removals.has(i) && !pieces[i]; // an occupied target: the piece itself is the button
        const cls = [styles.point, (layout.shape === 'square' || layout.shape === 'hex') && styles.cell, special[i] && styles[special[i]], isTarget && styles.target, to.includes(i) && styles.markTo].filter(Boolean).join(' ');
        // a free point you may move to is a button too, so the whole game can be played with the keyboard or VoiceOver
        const targetProps = isTarget && interactive
          ? { role: 'button', tabIndex: 0, 'aria-label': layout.nodes[i].label ?? String(i + 1), className: styles.focusable, onClick: () => click(i), onKeyDown: (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), click(i)) }
          : {};
        return (
          <g key={i} {...targetProps}>
            {layout.shape === 'square'
              ? <rect className={cls} x={x - cellR} y={y - cellR} width={2 * cellR} height={2 * cellR} rx="0.8" />
              : layout.shape === 'hex'
                ? <polygon className={cls} points={hexPoints(x, y, cellR)} />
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
        const takeable = interactive && !choice && selected !== null && targets.has(i); // the selected piece can land on it
        const kind = pieceKind(v);
        const def = kind ? layout.pieceKinds?.[kind] ?? {} : {};
        const text = pieceText?.[i] || def.text || '';
        const crowned = isLegacyKing(v) || def.crown;
        const cls = [
          styles.piece,
          pieceOwner(v) === 0 ? styles.p0 : styles.p1,
          crowned && styles.king,
          mine && styles.movable,
          selected === i && styles.selected,
          from.includes(i) && styles.markFrom,
          captured.includes(i) && styles.captured,
          landed.includes(i) && styles.landed,
          (removals.has(i) || takeable) && styles.removable,
        ].filter(Boolean).join(' ');
        const name = kind && pieceNames?.[kind];
        const label = `${layout.nodes[i].label ?? String(i + 1)}${name ? `, ${name}` : ''}`;
        return (
          <g key={i} className={cls} transform={`translate(${x} ${y})`}
            {...(mine || removals.has(i) || takeable ? { role: 'button', tabIndex: 0, 'aria-pressed': mine ? selected === i : undefined, 'aria-label': label, onKeyDown: (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), click(i)) } : {})}>
            <circle className={styles.halo} r={r + 1.6} />
            {pieceBody(def.shape, r, styles.stone)}
            {crowned && !text
              ? <path className={styles.crown} d={`M${-r * 0.55} ${r * 0.32}L${-r * 0.62} ${-r * 0.3}L${-r * 0.28} ${-r * 0.02}L0 ${-r * 0.5}L${r * 0.28} ${-r * 0.02}L${r * 0.62} ${-r * 0.3}L${r * 0.55} ${r * 0.32}Z`} />
              : !text && (def.shape ?? 'round') === 'round' && <circle className={styles.shine} cx={-r * 0.28} cy={-r * 0.3} r={r * 0.32} />}
            {text && <text className={`${styles.pieceText} ${crowned ? styles.crownedText : ''}`} y={r * 0.36} fontSize={r * (glyphs(text) > 2 ? 0.72 : glyphs(text) > 1 ? 0.92 : 1.08)}>{text}</text>}
          </g>
        );
      })}

      {arrows.map(([a, b], k) => {
        const p = at(a), q = at(b);
        const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy) || 1;
        const pad = len >= 2 * r + 7.4 ? r + 1.2 : len * 0.14; // stop short of the pieces; on a tight board the arrow crosses their edges
        return <line key={k} className={styles.arrow} markerEnd="url(#gb-arrow)" x1={p.x + (dx / len) * pad} y1={p.y + (dy / len) * pad} x2={q.x - (dx / len) * (pad + 1)} y2={q.y - (dy / len) * (pad + 1)} />;
      })}

      {routes.map((route, k) => <path key={`r${k}`} className={`${styles.arrow} ${styles.route}`} markerEnd="url(#gb-arrow)" d={routePath(route, at, r + 1.2, r + 2.2)} />)}

      {interactive && layout.nodes.map((_, i) => {
        const { x, y } = at(i);
        const live = sources.has(i) || targets.has(i) || placements.has(i) || selected !== null || removals.has(i);
        return live ? <circle key={i} className={styles.hit} cx={x} cy={y} r={hitR} onClick={() => click(i)} /> : null;
      })}
    </svg>
  );
}
