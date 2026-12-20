// Alquerque (Spain, from the Arabic world): pure rules, after the Libro de los juegos of Alfonso X (1283) with R. C. Bell's
// rule against moving backwards (as given by Wikipedia). 12 pieces each on the 5 x 5 alquerque board (see layout.js).
// board[i]: 0 empty, 1 = player 0 (moves first, the two bottom rows and the two points right of the centre), 2 = player 1.
// A move is one number: from * 100 + to, a step along a line (forward or sideways only) or a jump over an adjacent enemy
// piece onto the empty point behind it, in any direction (the jumped piece is taken).
// Capturing is compulsory, and a piece that can jump again must go on in the same turn (state.chainFrom), changing direction
// if it likes; with several captures the player chooses. A player with no pieces or no move loses.
// Rule of this app: 40 plies without a capture is a draw.
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';
import { SIZE, POINTS, directions } from './layout.js';

export { POINTS };
export const PIECES = 12;
export const QUIET_LIMIT = 40;

export const encodeMove = (from, to) => from * 100 + to;
export const decodeMove = (move) => ({ from: Math.floor(move / 100), to: move % 100 });

const rowOf = (i) => Math.floor(i / SIZE);
const colOf = (i) => i % SIZE;
const at = (i, [dr, dc], n = 1) => i + n * (dr * SIZE + dc);
const hasDir = (i, [dr, dc]) => directions(i).some(([a, b]) => a === dr && b === dc);

// the steps of every point (forward means towards the other side: up the board for player 0, down for player 1) and its jumps
const STEPS = [0, 1].map((p) => Array.from({ length: POINTS }, (_, i) => directions(i).filter(([dr]) => dr === 0 || dr === (p === 0 ? -1 : 1)).map((d) => at(i, d))));
const JUMPS = Array.from({ length: POINTS }, (_, i) => directions(i).filter((d) => hasDir(at(i, d), d)).map((d) => [at(i, d), at(i, d, 2)]));

export function initialState() {
  const board = Array(POINTS).fill(0);
  for (let i = 0; i < 2 * SIZE; i++) { board[i] = 2; board[POINTS - 1 - i] = 1; }
  const centre = (POINTS - 1) / 2;
  board[centre - 2] = 2; board[centre - 1] = 2; // the two points left of the centre (a3, b3) belong to player 1
  board[centre + 1] = 1; board[centre + 2] = 1; // the two points right of the centre (d3, e3) belong to player 0
  return { board, chainFrom: -1, currentPlayer: 0, gameOver: false, winner: null, plies: 0, quiet: 0 };
}

function jumpsFrom(board, i) {
  const enemy = 3 - board[i];
  const out = [];
  for (const [over, to] of JUMPS[i]) if (board[over] === enemy && board[to] === 0) out.push(encodeMove(i, to));
  return out;
}

/** Moves of `player`: the captures if there are any (compulsory), otherwise the steps. */
export function movesOf(board, player) {
  const own = player + 1;
  const jumps = [], steps = [];
  for (let i = 0; i < POINTS; i++) {
    if (board[i] !== own) continue;
    jumps.push(...jumpsFrom(board, i));
    for (const j of STEPS[player][i]) if (board[j] === 0) steps.push(encodeMove(i, j));
  }
  return (jumps.length ? jumps : steps).sort((a, b) => a - b);
}

export function legalMoves(state) {
  if (state.gameOver) return [];
  if (state.chainFrom >= 0) return jumpsFrom(state.board, state.chainFrom).sort((a, b) => a - b);
  return movesOf(state.board, state.currentPlayer);
}
export const isLegalMove = (state, move) => legalMoves(state).includes(move);

const count = (board, v) => board.reduce((n, x) => n + (x === v ? 1 : 0), 0);
const isJump = (from, to) => Math.abs(rowOf(to) - rowOf(from)) === 2 || Math.abs(colOf(to) - colOf(from)) === 2;

export function applyMove(state, move) {
  const player = state.currentPlayer;
  if (state.gameOver || !isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player, move } };
  const { from, to } = decodeMove(move);
  const board = [...state.board];
  board[to] = board[from];
  board[from] = 0;
  let captured = 0, jumped = -1;
  if (isJump(from, to)) { jumped = (from + to) / 2; board[jumped] = 0; captured = 1; }
  const plies = state.plies + 1;
  const meta = { player, move, from, to, captured, jumped, path: [to] };
  const enemyLeft = count(board, 2 - player);

  if (captured && enemyLeft > 0 && jumpsFrom(board, to).length > 0) {
    return { newState: { board, chainFrom: to, currentPlayer: player, gameOver: false, winner: null, plies, quiet: 0 }, meta };
  }
  const quiet = captured ? 0 : state.quiet + 1;
  const next = 1 - player;
  let winner = null;
  if (enemyLeft === 0 || movesOf(board, next).length === 0) winner = player;
  else if (quiet >= QUIET_LIMIT) winner = 'draw';
  const gameOver = winner !== null;
  return { newState: { board, chainFrom: -1, currentPlayer: gameOver ? player : next, gameOver, winner, plies, quiet }, meta };
}

export const pieces = (state) => state.board;
/** Shown as the score: pieces each player still has. */
export const scores = (state) => [count(state.board, 1), count(state.board, 2)];

export function checkInvariants(state) {
  const errors = [];
  for (const v of [1, 2]) if (count(state.board, v) > PIECES) errors.push(`player ${v - 1} has more than 12 pieces`);
  if (state.chainFrom >= 0 && state.board[state.chainFrom] !== state.currentPlayer + 1) errors.push('the jumping piece belongs to the player to move');
  return errors;
}

// How good a position is for player 0: material first, then how far the pieces have advanced and how many moves each has.
export function evaluate(state) {
  const { board } = state;
  let score = (count(board, 1) - count(board, 2)) * 100;
  for (let i = 0; i < POINTS; i++) {
    if (!board[i]) continue;
    const sign = board[i] === 1 ? 1 : -1;
    const advance = board[i] === 1 ? SIZE - 1 - rowOf(i) : rowOf(i);
    score += sign * (advance * 3 + jumpsFrom(board, i).length * 12);
  }
  return score;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}
