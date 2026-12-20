// The Rithmomachia board: 8 files by 16 ranks, drawn upright. Square i: row Math.floor(i / 8) (0 = top), column i % 8.
// Player 0 (evens) sits at the bottom. The pieces carry their numbers (pieceText in logic.js); the kinds only give the shape.
export const COLS = 8;
export const ROWS = 16;
const STEP = 11.5;
const X0 = 8.5, Y0 = 8;
export const nodes = Array.from({ length: COLS * ROWS }, (_, i) => {
  const r = Math.floor(i / COLS), c = i % COLS;
  return { x: X0 + c * STEP, y: Y0 + r * STEP, label: `${'abcdefgh'[c]}${ROWS - r}` };
});

// kinds: 1 round, 2 triangle, 3 square, 4 pyramid (the king). The number is written on the piece.
export const pieceKinds = {
  1: { shape: 'round' }, 2: { shape: 'triangle' }, 3: { shape: 'square' }, 4: { shape: 'hex', crown: true },
};

export default {
  size: [100, 192],
  shape: 'square',
  nodes,
  edges: [],
  pointLabels: false,
  pieceRadius: 5,
  cellRadius: STEP / 2 - 0.25,
  hitRadius: STEP / 2,
  pieceKinds,
  texts: [],
};
