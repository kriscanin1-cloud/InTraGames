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
 * Pit number as its owner counts it: 1..n from the owner's own left, which is also the sowing direction.
 * Used on the board and in the move history so both always agree.
 */
export const pitLabelOf = (idx, perSide) => (idx < perSide ? idx + 1 : idx - perSide + 1);
