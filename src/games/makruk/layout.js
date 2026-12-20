// The Makruk board: 8 x 8 squares, not checkered. Square i: row Math.floor(i / 8) (0 = top, rank 8), column i % 8.
// Labels like a chess board: a..h across, 1..8 up. White (player 0) sits at the bottom.
export const N = 8;
const COLS = 'abcdefgh';
const STEP = 11;
const X0 = 11.5, Y0 = 6.5;
export const nodes = Array.from({ length: N * N }, (_, i) => {
  const r = Math.floor(i / N), c = i % N;
  return { x: X0 + c * STEP, y: Y0 + r * STEP, label: `${COLS[c]}${N - r}` };
});

// kinds: 1 bia (pawn), 2 met (counsellor), 3 khon (bishop), 4 ma (horse), 5 ruea (boat), 6 khun (king)
export const pieceKinds = {
  1: { text: 'B' }, 2: { text: 'M' }, 3: { text: 'Kn' }, 4: { text: 'H' }, 5: { text: 'R' }, 6: { text: 'K' },
};

export default {
  size: [100, 100],
  shape: 'square',
  nodes,
  edges: [],
  pointLabels: false,
  pieceRadius: 4.5,
  cellRadius: STEP / 2 - 0.25,
  hitRadius: STEP / 2,
  pieceKinds,
  texts: [
    ...[...COLS].map((ch, c) => ({ x: X0 + c * STEP, y: 98.5, text: ch })),
    ...Array.from({ length: N }, (_, r) => ({ x: 2.8, y: Y0 + 1.1 + r * STEP, text: String(N - r) })),
  ],
};
