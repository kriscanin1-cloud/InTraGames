/**
 * A small drawing of a game's board for the catalog and "Playing now", from meta.glyph:
 *   'pits:9'  two rows of 9 pits      'pits:6:stores'  two rows of 6 with a store at each end
 *   'star'    eight points and a centre (Mu Torere)     'morris'  three nested squares
 *   'alquerque'  5 x 5 points with the diagonals (Bagh-Chal)
 *   'fanorona'   9 x 5 points with the diagonals, full of pieces but the centre (Fanorona)
 *   'tafl'       11 x 11 squares with the starting position, the king on the throne (Hnefatafl)
 *   'surakarta'  6 x 6 points with the two circuits looping round the corners, both armies in place (Surakarta)
 *   'grid'       6 x 6 points joined by straight lines, light and dark stones alternating, two holes (Konane)
 *   'serpent'    three long rows of points with crossing diagonals, both armies in place, the centre empty (Awithlaknannai Mosona)
 *   'pits:8x4'   four rows of 8 pits, two rows per player (Bao, Omweso)
 *   'dablot'     6 x 7 points with the diagonals of every square, full of pieces on both sides (Dablot Prejjesne)
 *   'jungle'     7 x 9 squares with the two rivers and the two dens (Jungle)
 *   'hex'        a hexagon of hexagonal cells round a marked centre (Agon)
 *   'hare'       the 11-point spearhead board, three hounds on the left, the hare in the middle (Hare and Hounds)
 *   'picaria'    3 x 3 points with the long diagonals and the diamond through the side midpoints, three stones each (Picaria)
 *   'buga'       an alquerque board with a small square board on each side, two deer at the joins, dogs round the centre (Buga-shadara)
 *   'ur'         the 20 squares of the Royal Game of Ur (3 x 4, a bridge of two, 3 x 2) with five rosettes and a piece on each side (Ur)
 *   'senet'      three rows of ten squares with the five pawns of each side alternating on the first row (Senet)
 *   'sahkku'     three rows of fifteen lines, a row of soldiers on the top and the bottom one, the king on the castle (Sáhkku)
 *   'track'      four rows of nine squares, a row of pieces on the top and the bottom one, the home rows tinted (Tâb)
 * Decoration only (aria-hidden): the game's name is next to it.
 */
const R = 15;
const starPoint = (i) => [32 + R * Math.sin(((22.5 + 45 * i) * Math.PI) / 180), 20 - R * Math.cos(((22.5 + 45 * i) * Math.PI) / 180)];

export default function BoardGlyph({ glyph = '', size = 64 }) {
  const [kind, n, stores] = glyph.split(':');
  let body = null;
  if (kind === 'pits' && /^\d+x4$/.test(n ?? '')) {
    const count = Number(n.split('x')[0]);
    const gap = 58 / count, r = Math.min(2.5, gap * 0.34);
    body = (
      <>
        {[7, 15, 25, 33].map((y) => Array.from({ length: count }, (_, i) => (
          <circle key={`${y}-${i}`} cx={3 + gap * (i + 0.5)} cy={y} r={r} fill="var(--point)" stroke="var(--ink)" strokeWidth="0.8" />
        )))}
        <line x1="4" y1="20" x2="60" y2="20" stroke="var(--ink)" strokeWidth="0.5" opacity="0.6" />
      </>
    );
  } else if (kind === 'pits') {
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
  } else if (kind === 'fanorona') {
    const X = (c) => 8 + c * 6, Y = (r) => 8 + r * 6;
    const lines = [];
    for (let r = 0; r < 5; r++) lines.push(<line key={`h${r}`} x1={X(0)} y1={Y(r)} x2={X(8)} y2={Y(r)} />);
    for (let c = 0; c < 9; c++) lines.push(<line key={`v${c}`} x1={X(c)} y1={Y(0)} x2={X(c)} y2={Y(4)} />);
    // diagonals: zigzags between the top and bottom rows through every other point
    for (let c = 0; c <= 4; c += 2) {
      lines.push(<line key={`d${c}`} x1={X(c)} y1={Y(0)} x2={X(c + 4)} y2={Y(4)} />);
      lines.push(<line key={`e${c}`} x1={X(c + 4)} y1={Y(0)} x2={X(c)} y2={Y(4)} />);
    }
    lines.push(<line key="d6" x1={X(6)} y1={Y(0)} x2={X(8)} y2={Y(2)} />, <line key="d7" x1={X(0)} y1={Y(2)} x2={X(2)} y2={Y(4)} />);
    lines.push(<line key="e6" x1={X(2)} y1={Y(0)} x2={X(0)} y2={Y(2)} />, <line key="e7" x1={X(8)} y1={Y(2)} x2={X(6)} y2={Y(4)} />);
    const mid = [2, 1, 2, 1, 0, 2, 1, 2, 1];
    const stones = [];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) {
      const v = r < 2 ? 2 : r > 2 ? 1 : mid[c];
      if (v) stones.push(<circle key={`s${r}${c}`} cx={X(c)} cy={Y(r)} r="1.9" fill={v === 1 ? 'var(--stone-a)' : 'var(--stone-b)'} />);
    }
    body = (
      <>
        <g stroke="var(--ink)" strokeWidth="0.5">{lines}</g>
        {stones}
      </>
    );
  } else if (kind === 'tafl') {
    const S = 3.3, x0 = 32 - 5.5 * S, y0 = 20 - 5.5 * S;
    const att = [3, 4, 5, 6, 7, 16, 33, 44, 55, 66, 77, 56, 43, 54, 65, 76, 87, 64, 113, 114, 115, 116, 117, 104];
    const def = [38, 48, 49, 50, 58, 59, 61, 62, 70, 71, 72, 82];
    const dot = (i, fill, r = 1.25) => <circle key={`p${i}`} cx={x0 + (i % 11 + 0.5) * S} cy={y0 + (Math.floor(i / 11) + 0.5) * S} r={r} fill={fill} />;
    body = (
      <>
        <rect x={x0} y={y0} width={11 * S} height={11 * S} fill="var(--raised)" stroke="var(--ink)" strokeWidth="0.5" />
        {[0, 10, 110, 120, 60].map((i) => <rect key={`s${i}`} x={x0 + (i % 11) * S} y={y0 + Math.floor(i / 11) * S} width={S} height={S} fill="var(--accent)" opacity="0.35" />)}
        {att.map((i) => dot(i, 'var(--stone-a)'))}
        {def.map((i) => dot(i, 'var(--stone-b)'))}
        {dot(60, 'var(--stone-b)', 1.6)}
      </>
    );
  } else if (kind === 'surakarta') {
    const S = 3.2, x0 = 32 - 2.5 * S, y0 = 20 - 2.5 * S, X = (c) => x0 + c * S, Y = (r) => y0 + r * S;
    const lines = [];
    for (let i = 0; i < 6; i++) {
      lines.push(<line key={`h${i}`} x1={X(0)} y1={Y(i)} x2={X(5)} y2={Y(i)} />, <line key={`v${i}`} x1={X(i)} y1={Y(0)} x2={X(i)} y2={Y(5)} />);
    }
    // three quarters of a circle round each corner, radius one step (small circuit) and two steps (large circuit)
    const loops = (k) => [[0, 0, 1, 0, 0, 1], [5, 0, 0, 1, -1, 0], [5, 5, -1, 0, 0, -1], [0, 5, 0, -1, 1, 0]].map(([c, r, ax, ay, bx, by]) => {
      const cx = X(c), cy = Y(r), R = k * S;
      return `M${cx + ax * R} ${cy + ay * R}A${R} ${R} 0 1 0 ${cx + bx * R} ${cy + by * R}`;
    }).join('');
    const stones = [];
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
      if (r < 2 || r > 3) stones.push(<circle key={`s${r}${c}`} cx={X(c)} cy={Y(r)} r="1.15" fill={r > 3 ? 'var(--stone-a)' : 'var(--stone-b)'} />);
    }
    body = (
      <>
        <g stroke="var(--ink)" strokeWidth="0.35" opacity="0.7">{lines}</g>
        <path d={loops(1)} fill="none" stroke="var(--danger)" strokeWidth="0.8" />
        <path d={loops(2)} fill="none" stroke="var(--accent)" strokeWidth="0.8" />
        {stones}
      </>
    );
  } else if (kind === 'grid') {
    const S = 5.2, x0 = 32 - 2.5 * S, y0 = 20 - 2.5 * S, X = (c) => x0 + c * S, Y = (r) => y0 + r * S;
    const lines = [];
    for (let i = 0; i < 6; i++) lines.push(<line key={`h${i}`} x1={X(0)} y1={Y(i)} x2={X(5)} y2={Y(i)} />, <line key={`v${i}`} x1={X(i)} y1={Y(0)} x2={X(i)} y2={Y(5)} />);
    const stones = [];
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
      if ((r === 2 && c === 2) || (r === 2 && c === 3)) continue; // the two holes of the opening
      stones.push(<circle key={`s${r}${c}`} cx={X(c)} cy={Y(r)} r="1.9" fill={(r + c) % 2 === 0 ? 'var(--stone-a)' : 'var(--stone-b)'} />);
    }
    body = (
      <>
        <g stroke="var(--ink)" strokeWidth="0.45" opacity="0.8">{lines}</g>
        {stones}
      </>
    );
  } else if (kind === 'jungle') {
    // drawn sideways to fit the catalog's wide box: 9 columns x 7 rows, the dens at the left and right ends
    const S = 4.2, x0 = 32 - 4.5 * S, y0 = 20 - 3.5 * S;
    const cells = [];
    for (let c = 0; c < 9; c++) for (let r = 0; r < 7; r++) {
      const river = c >= 3 && c <= 5 && [1, 2, 4, 5].includes(r);
      const den = r === 3 && (c === 0 || c === 8);
      const trap = (r === 3 && (c === 1 || c === 7)) || ((r === 2 || r === 4) && (c === 0 || c === 8));
      cells.push(<rect key={`${c}-${r}`} x={x0 + c * S} y={y0 + r * S} width={S} height={S} fill={river ? '#7FB2DD' : den ? 'var(--accent)' : trap ? 'color-mix(in srgb, var(--danger) 25%, var(--raised))' : 'var(--raised)'} stroke="var(--ink)" strokeWidth="0.3" />);
    }
    const dot = (c, r, fill) => <circle key={`p${c}${r}`} cx={x0 + (c + 0.5) * S} cy={y0 + (r + 0.5) * S} r="1.4" fill={fill} />;
    body = (
      <>
        {cells}
        {[[0, 0], [0, 6], [1, 1], [1, 5], [2, 0], [2, 2], [2, 4], [2, 6]].map(([c, r]) => dot(c, r, 'var(--stone-a)'))}
        {[[8, 0], [8, 6], [7, 1], [7, 5], [6, 0], [6, 2], [6, 4], [6, 6]].map(([c, r]) => dot(c, r, 'var(--stone-b)'))}
      </>
    );
  } else if (kind === 'serpent') {
    const S = 6.6, X = (k) => 32 + (k - 4) * S, Y = [11, 20, 29];
    const lines = [<line key="m" x1={X(0)} y1={Y[1]} x2={X(8)} y2={Y[1]} />];
    for (const y of [Y[0], Y[2]]) {
      lines.push(<line key={`o${y}`} x1={X(0.5)} y1={y} x2={X(7.5)} y2={y} />);
      for (let k = 0; k < 8; k++) lines.push(<line key={`a${y}${k}`} x1={X(k + 0.5)} y1={y} x2={X(k)} y2={Y[1]} />, <line key={`b${y}${k}`} x1={X(k + 0.5)} y1={y} x2={X(k + 1)} y2={Y[1]} />);
    }
    const stones = [];
    for (let k = 0; k < 8; k++) stones.push(<circle key={`t${k}`} cx={X(k + 0.5)} cy={Y[0]} r="1.9" fill="var(--stone-b)" />, <circle key={`u${k}`} cx={X(k + 0.5)} cy={Y[2]} r="1.9" fill="var(--stone-a)" />);
    for (let k = 0; k < 9; k++) if (k !== 4) stones.push(<circle key={`m${k}`} cx={X(k)} cy={Y[1]} r="1.9" fill={k < 4 ? 'var(--stone-b)' : 'var(--stone-a)'} />);
    body = (
      <>
        <g stroke="var(--ink)" strokeWidth="0.45" opacity="0.8">{lines}</g>
        {stones}
      </>
    );
  } else if (kind === 'dablot') {
    // 6 x 7 points (5 x 6 squares) with both diagonals, five rows of pieces on each side
    const S = 4.6, x0 = 32 - 2.5 * S, y0 = 20 - 3 * S, X = (c) => x0 + c * S, Y = (r) => y0 + r * S;
    const lines = [];
    for (let r = 0; r <= 6; r++) lines.push(<line key={`h${r}`} x1={X(0)} y1={Y(r)} x2={X(5)} y2={Y(r)} />);
    for (let c = 0; c <= 5; c++) lines.push(<line key={`v${c}`} x1={X(c)} y1={Y(0)} x2={X(c)} y2={Y(6)} />);
    for (let c = 0; c < 5; c++) for (let r = 0; r < 6; r++) {
      lines.push(<line key={`d${c}${r}`} x1={X(c)} y1={Y(r)} x2={X(c + 1)} y2={Y(r + 1)} />, <line key={`e${c}${r}`} x1={X(c + 1)} y1={Y(r)} x2={X(c)} y2={Y(r + 1)} />);
    }
    const dots = [];
    for (let r = 0; r <= 6; r++) for (let c = 0; c <= 5; c++) {
      if (r === 3) continue;
      dots.push(<circle key={`s${r}${c}`} cx={X(c)} cy={Y(r)} r="0.95" fill={r < 3 ? 'var(--stone-b)' : 'var(--stone-a)'} />);
    }
    body = (
      <>
        <g stroke="var(--ink)" strokeWidth="0.3" opacity="0.7">{lines}</g>
        {dots}
      </>
    );
  } else if (kind === 'hex') {
    // three rings of pointy-top hexagons round the centre (the real Agon board has five)
    const R = 2.75, cells = [];
    for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) {
      if (Math.abs(q + r) > 3) continue;
      const x = 32 + R * Math.sqrt(3) * (q + r / 2), y = 20 + R * 1.5 * r;
      const pts = Array.from({ length: 6 }, (_, k) => { const t = ((60 * k - 30) * Math.PI) / 180; return `${(x + R * Math.cos(t)).toFixed(2)},${(y + R * Math.sin(t)).toFixed(2)}`; }).join(' ');
      cells.push(<polygon key={`${q},${r}`} points={pts} fill={q === 0 && r === 0 ? 'var(--accent)' : 'var(--raised)'} stroke="var(--ink)" strokeWidth="0.4" opacity={q === 0 && r === 0 ? 0.6 : 1} />);
    }
    const at = (q, r) => [32 + R * Math.sqrt(3) * (q + r / 2), 20 + R * 1.5 * r];
    body = (
      <>
        {cells}
        {[[3, -3], [2, -2], [3, -1]].map(([q, r]) => { const [x, y] = at(q, r); return <circle key={`a${q}${r}`} cx={x} cy={y} r="1.5" fill="var(--stone-a)" />; })}
        {[[-3, 3], [-2, 2], [-3, 1]].map(([q, r]) => { const [x, y] = at(q, r); return <circle key={`b${q}${r}`} cx={x} cy={y} r="1.5" fill="var(--stone-b)" />; })}
      </>
    );
  } else if (kind === 'hare') {
    const X = [8, 20, 32, 44, 56], Y = [10, 20, 30];
    const P = [[X[0], Y[1]], [X[1], Y[0]], [X[1], Y[1]], [X[1], Y[2]], [X[2], Y[0]], [X[2], Y[1]], [X[2], Y[2]], [X[3], Y[0]], [X[3], Y[1]], [X[3], Y[2]], [X[4], Y[1]]];
    const E = [[0, 1], [0, 2], [0, 3], [7, 10], [8, 10], [9, 10], [1, 2], [2, 3], [4, 5], [5, 6], [7, 8], [8, 9], [1, 4], [4, 7], [2, 5], [5, 8], [3, 6], [6, 9], [1, 5], [5, 9], [3, 5], [5, 7]];
    body = (
      <>
        <g stroke="var(--ink)" strokeWidth="0.6" opacity="0.85">{E.map(([a, b]) => <line key={`${a}-${b}`} x1={P[a][0]} y1={P[a][1]} x2={P[b][0]} y2={P[b][1]} />)}</g>
        {[0, 1, 3].map((i) => <circle key={`h${i}`} cx={P[i][0]} cy={P[i][1]} r="2.6" fill="var(--stone-a)" />)}
        <circle cx={P[5][0]} cy={P[5][1]} r="2.6" fill="var(--stone-b)" />
      </>
    );
  } else if (kind === 'senet') {
    const X = (c) => 4.5 + c * 5.5, Y = (r) => 9 + r * 8;
    body = (
      <>
        {[0, 1, 2].flatMap((r) => Array.from({ length: 10 }, (_, c) => (
          <rect key={`${r}-${c}`} x={X(c) - 2.5} y={Y(r) - 3.4} width="5" height="6.8" rx="0.7" fill="var(--point)" stroke="var(--ink)" strokeWidth="0.55" />
        )))}
        {Array.from({ length: 10 }, (_, c) => <circle key={`s${c}`} cx={X(c)} cy={Y(0)} r="2" fill={c % 2 === 0 ? 'var(--stone-a)' : 'var(--stone-b)'} />)}
        <path d={`M${X(9) + 2.9} ${Y(0)}V${Y(1)}H${X(9) + 1}`} fill="none" stroke="var(--ink)" strokeWidth="0.5" opacity="0.5" />
      </>
    );
  } else if (kind === 'sahkku') {
    const X = (c) => 3.7 + c * 4.1, Y = (r) => 12 + r * 8;
    body = (
      <>
        {[0, 1, 2].flatMap((r) => Array.from({ length: 15 }, (_, c) => (
          <rect key={`${r}-${c}`} x={X(c) - 1.8} y={Y(r) - 3.4} width="3.6" height="6.8" rx="0.5" fill="var(--point)" stroke="var(--ink)" strokeWidth="0.5" />
        )))}
        {Array.from({ length: 15 }, (_, c) => <circle key={`a${c}`} cx={X(c)} cy={Y(0)} r="1.3" fill="var(--stone-b)" />)}
        {Array.from({ length: 15 }, (_, c) => <circle key={`b${c}`} cx={X(c)} cy={Y(2)} r="1.3" fill="var(--stone-a)" />)}
        <polygon points={`${X(7)},${Y(1) - 3.1} ${X(7) + 2.7},${Y(1) - 1.5} ${X(7) + 2.7},${Y(1) + 1.5} ${X(7)},${Y(1) + 3.1} ${X(7) - 2.7},${Y(1) + 1.5} ${X(7) - 2.7},${Y(1) - 1.5}`} fill="var(--surface)" stroke="var(--ink)" strokeWidth="0.7" />
      </>
    );
  } else if (kind === 'track') {
    const X = (c) => 6.2 + c * 6.4, Y = (r) => 9 + r * 7.6;
    body = (
      <>
        {[0, 1, 2, 3].flatMap((r) => Array.from({ length: 9 }, (_, c) => (
          <rect key={`${r}-${c}`} x={X(c) - 2.8} y={Y(r) - 3.2} width="5.6" height="6.4" rx="0.7" fill={r === 0 || r === 3 ? 'var(--raised)' : 'var(--point)'} stroke="var(--ink)" strokeWidth="0.55" />
        )))}
        {Array.from({ length: 9 }, (_, c) => <rect key={`a${c}`} x={X(c) - 1.7} y={Y(0) - 1.7} width="3.4" height="3.4" fill="var(--stone-b)" />)}
        {Array.from({ length: 9 }, (_, c) => <rect key={`b${c}`} x={X(c) - 1.7} y={Y(3) - 1.7} width="3.4" height="3.4" fill="var(--stone-a)" />)}
        <circle cx={X(6)} cy={Y(1)} r="1.9" fill="var(--stone-a)" />
        <circle cx={X(3)} cy={Y(2)} r="1.9" fill="var(--stone-b)" />
      </>
    );
  } else if (kind === 'ur') {
    const X = (c) => 5 + c * 6.8, Y = (r) => 8 + r * 8.4;
    const cells = [...[0, 1, 2, 3, 6, 7].flatMap((c) => [[c, 0], [c, 2]]), ...[0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c, 1])];
    const rosettes = new Set(['0,0', '0,2', '6,0', '6,2', '3,1']);
    body = (
      <>
        {cells.map(([c, r]) => (
          <rect key={`${c}${r}`} x={X(c) - 3.1} y={Y(r) - 3.6} width="6.2" height="7.2" rx="0.8" fill={rosettes.has(`${c},${r}`) ? 'var(--primary)' : 'var(--point)'} fillOpacity={rosettes.has(`${c},${r}`) ? 0.35 : 1} stroke="var(--ink)" strokeWidth="0.6" />
        ))}
        <circle cx={X(1)} cy={Y(2)} r="2.3" fill="var(--stone-a)" />
        <circle cx={X(5)} cy={Y(1)} r="2.3" fill="var(--stone-a)" />
        <circle cx={X(2)} cy={Y(0)} r="2.3" fill="var(--stone-b)" />
      </>
    );
  } else if (kind === 'picaria') {
    const X = (c) => 18 + c * 14, Y = (r) => 6 + r * 14;
    body = (
      <>
        <g stroke="var(--ink)" strokeWidth="0.7" fill="none">
          <rect x={X(0)} y={Y(0)} width="28" height="28" />
          <path d={`M${X(1)} ${Y(0)}V${Y(2)}M${X(0)} ${Y(1)}H${X(2)}M${X(0)} ${Y(0)}L${X(2)} ${Y(2)}M${X(2)} ${Y(0)}L${X(0)} ${Y(2)}M${X(1)} ${Y(0)}L${X(2)} ${Y(1)}L${X(1)} ${Y(2)}L${X(0)} ${Y(1)}Z`} />
        </g>
        {[[0, 0], [2, 0], [1, 2]].map(([c, r]) => <circle key={`a${c}${r}`} cx={X(c)} cy={Y(r)} r="2.8" fill="var(--stone-a)" />)}
        {[[0, 2], [2, 2], [1, 0]].map(([c, r]) => <circle key={`b${c}${r}`} cx={X(c)} cy={Y(r)} r="2.8" fill="var(--stone-b)" />)}
      </>
    );
  } else if (kind === 'buga') {
    const X = (c) => 4 + c * 5.6, Y = (r) => 8 + r * 6;
    const box = (c0, r0, n) => `M${X(c0)} ${Y(r0)}H${X(c0 + n)}V${Y(r0 + n)}H${X(c0)}Z`;
    const cross = (c0, r0, n) => { let d = ''; for (let k = 1; k < n; k++) d += `M${X(c0 + k)} ${Y(r0)}V${Y(r0 + n)}M${X(c0)} ${Y(r0 + k)}H${X(c0 + n)}`; return d; };
    const diag = (c0, r0, n) => `M${X(c0)} ${Y(r0)}L${X(c0 + n)} ${Y(r0 + n)}M${X(c0 + n)} ${Y(r0)}L${X(c0)} ${Y(r0 + n)}`;
    body = (
      <>
        <g stroke="var(--ink)" strokeWidth="0.6" fill="none" opacity="0.9">
          <path d={`${box(3, 0, 4)}${cross(3, 0, 4)}${diag(3, 0, 4)}M${X(5)} ${Y(0)}L${X(7)} ${Y(2)}L${X(5)} ${Y(4)}L${X(3)} ${Y(2)}Z`} />
          <path d={`${box(0, 1, 2)}${cross(0, 1, 2)}${diag(0, 1, 2)}M${X(2)} ${Y(2)}H${X(3)}`} />
          <path d={`${box(8, 1, 2)}${cross(8, 1, 2)}${diag(8, 1, 2)}M${X(7)} ${Y(2)}H${X(8)}`} />
        </g>
        {[[2, 2], [8, 2]].map(([c, r]) => <circle key={`d${c}`} cx={X(c)} cy={Y(r)} r="2.3" fill="var(--stone-a)" />)}
        {[[4, 1], [5, 1], [6, 1], [4, 2], [6, 2], [4, 3], [5, 3], [6, 3]].map(([c, r]) => <circle key={`g${c}${r}`} cx={X(c)} cy={Y(r)} r="1.7" fill="var(--stone-b)" />)}
      </>
    );
  }
  return <svg width={size} height={(size * 40) / 64} viewBox="0 0 64 40" aria-hidden="true" focusable="false">{body}</svg>;
}
