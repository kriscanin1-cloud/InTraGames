const four = Array(6).fill(4);
export default [
  { type: 'board', caption: 0, top: { values: four }, bottom: { values: four } },
  { type: 'board', caption: 1, top: { values: four }, bottom: { values: [1, 5, 5, 5, 4, 4], source: [0], landed: [1, 2, 3] } },
  { type: 'board', caption: 2, top: { values: [4, 4, 4, 2, 4, 4], capture: [3] }, bottom: { values: four } },
  { type: 'board', caption: 3, top: { values: [4, 4, 2, 2, 4, 4], capture: [2, 3] }, bottom: { values: four } },
  { type: 'score', caption: 4, a: 28, b: 20 },
];
