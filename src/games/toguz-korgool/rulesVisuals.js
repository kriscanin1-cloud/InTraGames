// Rules illustrations as data. Rows are shown left to right as on the board; top = opponent, bottom = you.
const nine = Array(9).fill(9);
export default [
  { type: 'board', caption: 0, top: { values: nine }, bottom: { values: nine } },
  // first stone stays in the pit, the other eight go on
  { type: 'board', caption: 1, top: { values: nine }, bottom: { values: [1, 10, 10, 10, 10, 10, 10, 10, 10], source: [0], landed: [1, 2, 3, 4, 5, 6, 7, 8] } },
  { type: 'board', caption: 2, top: { values: [9, 9, 9, 9, 9, 9, 9, 8, 9], capture: [7] }, bottom: { values: nine } },
  { type: 'board', caption: 3, top: { values: [9, 9, 9, 9, 9, 9, 9, 3, 9], tuz: [7] }, bottom: { values: nine } },
  { type: 'score', caption: 4, a: 92, b: 70 },
];
