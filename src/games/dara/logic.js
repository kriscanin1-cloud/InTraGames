// Dara (Nigeria and Niger): pure rules, after Wikipedia ("Dara (game)") and the Ludii reconstruction ("Basic" rules).
// board[i]: 0 empty, 1 = player 0 (moves first), 2 = player 1 (5 rows x 6 columns, see layout.js). hand[p]: pieces still to place.
// A move is one number:  0..29 place a piece on that point  |  100 + from * 30 + to  step one point up, down, left or right  |
//   10000 + point  take an enemy piece (the move after a row of three has been made, state.removing).
// While placing, a row of three counts for nothing, but a row of four or more is not allowed. In the moving phase a step that
// makes exactly three in a row (across or down, through the moved piece) takes an enemy piece that is not itself in a row of
// three (any piece if all are); a step that would make four or more is not allowed. A player who is down to two pieces, or
// who cannot move, loses. Rule of this app: 50 plies without a piece taken is a draw.
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';
import { ROWS, COLS, POINTS } from './layout.js';

export { POINTS };
export const PIECES = 12;
export const QUIET_LIMIT = 50;
export const REMOVE_BASE = 10000;

export const encodePlace = (to) => to;
export const encodeStep = (from, to) => 100 + from * POINTS + to;
export const encodeRemove = (point) => REMOVE_BASE + point;
export function decodeMove(move) {
  if (move >= REMOVE_BASE) return { from: null, to: move - REMOVE_BASE, remove: true };
  if (move >= 100) return { from: Math.floor((move - 100) / POINTS), to: (move - 100) % POINTS };
  return { from: null, to: move };
}

export function initialState() {
  return { board: Array(POINTS).fill(0), hand: [PIECES, PIECES], removing: 0, currentPlayer: 0, gameOver: false, winner: null, plies: 0, quiet: 0 };
}

const rowOf = (i) => Math.floor(i / COLS);
const colOf = (i) => i % COLS;
const NEIGHBOURS = Array.from({ length: POINTS }, (_, i) => {
  const r = rowOf(i), c = colOf(i), out = [];
  if (r > 0) out.push(i - COLS);
  if (c > 0) out.push(i - 1);
  if (c < COLS - 1) out.push(i + 1);
  if (r < ROWS - 1) out.push(i + COLS);
  return out;
});

/** The lengths of the horizontal and vertical runs of the same colour through point i. */
export function runsAt(board, i) {
  const v = board[i];
  if (!v) return [0, 0];
  const r = rowOf(i), c = colOf(i);
  let h = 1, k = 1;
  for (let x = c - 1; x >= 0 && board[r * COLS + x] === v; x--) h++;
  for (let x = c + 1; x < COLS && board[r * COLS + x] === v; x++) h++;
  for (let y = r - 1; y >= 0 && board[y * COLS + c] === v; y--) k++;
  for (let y = r + 1; y < ROWS && board[y * COLS + c] === v; y++) k++;
  return [h, k];
}
const longest = (board, i) => Math.max(...runsAt(board, i));
const makesThree = (board, i) => runsAt(board, i).includes(3);

const count = (board, v) => board.reduce((n, x) => n + (x === v ? 1 : 0), 0);
export const totalPieces = (state, p) => count(state.board, p + 1) + state.hand[p];

/** Moves of a player in the placing or moving phase (not the removal step). */
export function movesOf(board, hand, p) {
  const own = p + 1;
  const out = [];
  if (hand[p] > 0) {
    for (let i = 0; i < POINTS; i++) {
      if (board[i] !== 0) continue;
      board[i] = own;
      if (longest(board, i) < 4) out.push(encodePlace(i));
      board[i] = 0;
    }
    return out;
  }
  for (let i = 0; i < POINTS; i++) {
    if (board[i] !== own) continue;
    for (const j of NEIGHBOURS[i]) {
      if (board[j] !== 0) continue;
      board[i] = 0; board[j] = own;
      if (longest(board, j) < 4) out.push(encodeStep(i, j));
      board[j] = 0; board[i] = own;
    }
  }
  return out.sort((a, b) => a - b);
}

/** The enemy pieces that may be taken: those outside a row of three, or any if every one stands in a row. */
function removals(board, p) {
  const enemy = 2 - p;
  const all = [];
  for (let i = 0; i < POINTS; i++) if (board[i] === enemy) all.push(i);
  const loose = all.filter((i) => longest(board, i) < 3);
  return (loose.length ? loose : all).map(encodeRemove);
}

export function legalMoves(state) {
  if (state.gameOver) return [];
  const p = state.currentPlayer;
  return state.removing ? removals(state.board, p) : movesOf([...state.board], state.hand, p);
}
export const isLegalMove = (state, move) => legalMoves(state).includes(move);

// After a complete turn: has the opponent lost, or is it a draw?
function endTurn(board, hand, p, plies, quiet, meta) {
  const next = 1 - p;
  const tmp = { board, hand };
  const lost = totalPieces(tmp, next) <= 2 || movesOf([...board], hand, next).length === 0;
  const draw = !lost && quiet >= QUIET_LIMIT;
  const gameOver = lost || draw;
  return {
    newState: { board, hand, removing: 0, currentPlayer: gameOver ? p : next, gameOver, winner: lost ? p : draw ? 'draw' : null, plies, quiet },
    meta,
  };
}

export function applyMove(state, move) {
  const p = state.currentPlayer;
  if (!isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player: p, move } };
  const { from, to, remove } = decodeMove(move);
  const board = [...state.board];
  const hand = [...state.hand];
  const plies = state.plies + 1;

  if (remove) {
    board[to] = 0;
    return endTurn(board, hand, p, plies, 0, { player: p, move, from: null, to, removed: true, captured: 1, path: [] });
  }

  const placing = from === null;
  if (placing) { board[to] = p + 1; hand[p]--; } else { board[to] = board[from]; board[from] = 0; }
  const meta = { player: p, move, from, to, captured: 0, path: [to] };
  if (!placing && makesThree(board, to)) {
    return { newState: { board, hand, removing: 1, currentPlayer: p, gameOver: false, winner: null, plies, quiet: 0 }, meta: { ...meta, mill: true } };
  }
  return endTurn(board, hand, p, plies, placing ? 0 : state.quiet + 1, meta);
}

export const pieces = (state) => state.board;
/** Shown as the score: pieces each player still owns (on the board and in hand). */
export const scores = (state) => [totalPieces(state, 0), totalPieces(state, 1)];

export function checkInvariants(state) {
  const errors = [];
  for (const p of [0, 1]) {
    if (state.hand[p] < 0) errors.push(`player ${p} has a negative hand`);
    if (totalPieces(state, p) > PIECES) errors.push(`player ${p} has more than ${PIECES} pieces`);
  }
  if (state.board.some((v, i) => v !== 0 && longest(state.board, i) >= 4)) errors.push('no row of four');
  return errors;
}

// How good a position is for player 0: material (hand included), then the pairs that are one step from a row of three.
export function evaluate(state) {
  const { board } = state;
  let score = (totalPieces(state, 0) - totalPieces(state, 1)) * 100;
  const window = (a, b, c) => {
    let x = 0, y = 0;
    for (const i of [a, b, c]) { if (board[i] === 1) x++; else if (board[i] === 2) y++; }
    if (x === 2 && y === 0) score += 6;
    if (y === 2 && x === 0) score -= 6;
    if (x === 3) score += 2;
    if (y === 3) score -= 2;
  };
  for (let r = 0; r < ROWS; r++) for (let c = 0; c + 2 < COLS; c++) window(r * COLS + c, r * COLS + c + 1, r * COLS + c + 2);
  for (let r = 0; r + 2 < ROWS; r++) for (let c = 0; c < COLS; c++) window(r * COLS + c, (r + 1) * COLS + c, (r + 2) * COLS + c);
  if (state.removing) score += state.currentPlayer === 0 ? 60 : -60;
  return score;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}
