// The Cờ gánh board: the same 25 points as Bagh-Chal and Alquerque (5 x 5, with diagonals through the points whose row +
// column is even), so the geometry is taken from there. Point i is row Math.floor(i / 5) (0 = top), column i % 5.
import baghChal, { SIZE, directions } from '../bagh-chal/layout.js';

export { SIZE, directions };
export const POINTS = SIZE * SIZE;
export default baghChal;
