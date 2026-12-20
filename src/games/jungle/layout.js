// The Jungle board: 7 columns x 9 rows of squares. Square i: row Math.floor(i / 7) (0 = top), column i % 7.
// Labels like a chess board: a..g across, 1..9 up (9 at the top). Player 0 sits at the bottom (rows 1-3).
// Two rivers of 2 x 3 squares in the middle, a den in the middle of each back row, three traps round each den.
export const W = 7, H = 9;
const COLS = 'abcdefg';
const STEP = 11;
const X0 = 9, Y0 = 6;
const at = (c) => X0 + c * STEP;
export const nodes = Array.from({ length: W * H }, (_, i) => {
  const r = Math.floor(i / W), c = i % W;
  return { x: at(c), y: Y0 + r * STEP, label: `${COLS[c]}${H - r}` };
});

export const RIVER = [];
for (const r of [3, 4, 5]) for (const c of [1, 2, 4, 5]) RIVER.push(r * W + c);
export const DEN = [59, 3]; // DEN[p]: the den of player p (d1, d9)
export const TRAPS = [[58, 60, 52], [2, 4, 10]]; // TRAPS[p]: the traps round the den of player p (c1 e1 d2, c9 e9 d8)

// the animals by rank: 1 rat ... 8 elephant (pieces code: rank * 10 + player)
export const pieceKinds = {
  1: { text: '🐭' }, 2: { text: '🐱' }, 3: { text: '🐶' }, 4: { text: '🐺' },
  5: { text: '🐆' }, 6: { text: '🐯' }, 7: { text: '🦁' }, 8: { text: '🐘' },
};

export default {
  size: [84, 106],
  shape: 'square',
  nodes,
  edges: [],
  pointLabels: false,
  pieceRadius: 4.4,
  cellRadius: STEP / 2 - 0.3,
  hitRadius: STEP / 2,
  special: Object.fromEntries([
    ...RIVER.map((i) => [i, 'river']),
    ...DEN.map((i) => [i, 'den']),
    ...TRAPS.flat().map((i) => [i, 'trap']),
  ]),
  pieceKinds,
  texts: [
    ...[...COLS].map((ch, c) => ({ x: at(c), y: 104.5, text: ch })),
    ...Array.from({ length: H }, (_, r) => ({ x: 2.2, y: Y0 + 1.1 + r * STEP, text: String(H - r) })),
  ],
};
