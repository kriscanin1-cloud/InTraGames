/**
 * Two-row board layout for pit games, seen from a seat. Pits 0..n-1 belong to player 0, n..2n-1 to player 1.
 * Seat 0: your pits run left to right along the bottom, the opponent's run right to left along the top.
 * Seat 1 sees the board turned by 180 degrees, so their own pits are at the bottom and still run left to right.
 */
export function boardRows(perSide, seat = 0) {
  const n = perSide;
  const asc = (from) => Array.from({ length: n }, (_, i) => from + i);
  const desc = (from) => Array.from({ length: n }, (_, i) => from - i);
  return seat === 0
    ? { top: desc(2 * n - 1), bottom: asc(0) }
    : { top: desc(n - 1), bottom: asc(n) };
}

/**
 * Four-row board (Bao, Omweso), seen from a seat: each player owns 2 * perRow pits, numbered round their own two rows in
 * the sowing direction, counter-clockwise as the owner sees it: the back row from the owner's left to right
 * (own pits 0..perRow-1), then the front row from right to left (perRow..2*perRow-1).
 * Player 0 has pits 0..2n-1, player 1 has 2n..4n-1. Returns the four rows from top to bottom, each from left to right:
 * the opponent's back row, the opponent's front row, your front row, your back row.
 * In a column, your front pit (base + 2n - 1 - c) faces the opponent's front pit (oppBase + n + c).
 */
export function boardRows4(perRow, seat = 0) {
  const n = perRow;
  const own = seat * 2 * n, opp = (1 - seat) * 2 * n;
  const run = (from, step) => Array.from({ length: n }, (_, i) => from + step * i);
  return [run(opp + n - 1, -1), run(opp + n, 1), run(own + 2 * n - 1, -1), run(own, 1)];
}

/**
 * Pit number as its owner counts it: 1..n from the owner's own left, which is also the sowing direction.
 * Used on the board and in the move history so both always agree.
 */
export const pitLabelOf = (idx, perSide) => (idx < perSide ? idx + 1 : idx - perSide + 1);
