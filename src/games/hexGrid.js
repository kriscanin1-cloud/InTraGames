/**
 * A board of hexagonal cells in rings around a centre cell (Agon: 6 rings, 1 + 6 + 12 + 18 + 24 + 30 = 91 cells).
 * Pure geometry, shared by a game's layout.js (where the cells are drawn) and its logic.js (who is next to whom).
 *
 *   const hex = hexBoard(5);        rings 1..5 around the centre, 91 cells
 *   hex.count                        number of cells
 *   hex.coords[i]                    { q, r } axial coordinates of cell i (cell 0 is the centre)
 *   hex.ring[i]                      0 for the centre, 1 for the six cells around it, ...
 *   hex.neighbor(i, d)               the cell next to i in direction d (0..5), or -1 off the board;
 *                                    directions d and (d + 3) % 6 are opposite, so a straight line is a fixed d
 *   hex.neighbors(i)                 every cell next to i
 *   hex.layout({ size, pad, labels })  { size, shape: 'hex', nodes, edges: [], cellRadius, pieceRadius, hitRadius } for GraphBoard
 *
 * Cells are numbered ring by ring from the centre; within a ring they go round clockwise starting from the top-left cell.
 * Cells are drawn pointy side up, so the board as a whole is a hexagon with flat top and bottom edges.
 */
export const HEX_DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];

export function hexBoard(rings) {
  const coords = [{ q: 0, r: 0 }];
  const ring = [0];
  for (let k = 1; k <= rings; k++) {
    // start k steps in direction 4 from the centre, then walk k steps in each of the six directions
    let q = HEX_DIRS[4][0] * k, r = HEX_DIRS[4][1] * k;
    for (let side = 0; side < 6; side++) {
      for (let s = 0; s < k; s++) {
        coords.push({ q, r });
        ring.push(k);
        q += HEX_DIRS[side][0];
        r += HEX_DIRS[side][1];
      }
    }
  }
  const key = (q, r) => `${q},${r}`;
  const index = new Map(coords.map((c, i) => [key(c.q, c.r), i]));
  const at = (q, r) => index.get(key(q, r)) ?? -1;
  const neighbor = (i, d) => at(coords[i].q + HEX_DIRS[d][0], coords[i].r + HEX_DIRS[d][1]);
  const neighbors = (i) => HEX_DIRS.map((_, d) => neighbor(i, d)).filter((j) => j >= 0);

  /** Positions for GraphBoard, fitted into size [w, h] with some padding. */
  function layout({ size = [100, 92], pad = 3, labels = false } = {}) {
    const [w, h] = size;
    // pointy-top hexagons of circumradius R: x = R * sqrt(3) * (q + r / 2), y = R * 1.5 * r
    const span = 2 * rings + 1; // cells across the widest row
    const R = Math.min((w - 2 * pad) / (span * Math.sqrt(3)), (h - 2 * pad) / (1.5 * 2 * rings + 2));
    const nodes = coords.map(({ q, r }, i) => ({
      x: Math.round((w / 2 + R * Math.sqrt(3) * (q + r / 2)) * 100) / 100,
      y: Math.round((h / 2 + R * 1.5 * r) * 100) / 100,
      ...(labels ? { label: String(i + 1) } : {}),
    }));
    return { size, shape: 'hex', nodes, edges: [], pointLabels: false, cellRadius: Math.round(R * 0.97 * 100) / 100, pieceRadius: Math.round(R * 0.62 * 100) / 100, hitRadius: Math.round(R * 0.9 * 100) / 100 };
  }

  return { count: coords.length, coords, ring, at, neighbor, neighbors, layout };
}
