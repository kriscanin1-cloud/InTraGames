// Geometry of the Mu Torere board: an eight-pointed star. Points 0..7 on a ring (clockwise, starting just right of "twelve
// o'clock"), point 8 in the middle. Player 0 starts on the lower half (2..5), player 1 on the upper half (6, 7, 0, 1).
const R = 38;
const nodes = Array.from({ length: 8 }, (_, i) => {
  const a = ((22.5 + 45 * i) * Math.PI) / 180;
  return { x: +(50 + R * Math.sin(a)).toFixed(2), y: +(50 - R * Math.cos(a)).toFixed(2), label: String(i + 1) };
});
nodes.push({ x: 50, y: 50, label: '◎' });

export default {
  size: [100, 100],
  center: [50, 50], // labels are drawn outside the ring, away from this point
  nodes,
  edges: [...Array.from({ length: 8 }, (_, i) => [i, (i + 1) % 8]), ...Array.from({ length: 8 }, (_, i) => [i, 8])],
};
