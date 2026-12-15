const four = Array(6).fill(4);
export default [
  { type: 'board', caption: 0, top: { values: four }, bottom: { values: four } },
  // all stones are lifted and sown, none stays behind
  { type: 'board', caption: 1, top: { values: four }, bottom: { values: [4, 0, 5, 5, 5, 5], source: [1], landed: [2, 3, 4, 5] } },
  { type: 'board', caption: 2, top: { values: [4, 4, 3, 2, 4, 4], capture: [2, 3] }, bottom: { values: four } },
  // grand slam: every opponent pit would be taken, so nothing is captured
  { type: 'board', caption: 3, top: { values: [2, 3, 2, 3, 2, 2], tuz: [0, 1, 2, 3, 4, 5] }, bottom: { values: four } },
  { type: 'score', caption: 4, a: 27, b: 21 },
];
