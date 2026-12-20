// Kōnane (Hawaii): pure rules. board[i]: 0 empty, 1 = player 0 ("Light", moves first), 2 = player 1 (36 points, see layout.js).
// Point i: row Math.floor(i / 6), column i % 6. Player 0 owns the points where row + column is even, player 1 the others.
// A move is one number:
//   10000 + point      the opening: remove the stone on that point (phase 0: player 0, phase 1: player 1)
//   from * 100 + to    jump over the adjacent enemy stone into the empty point just beyond (the jumped stone is removed)
//   20000              stop a chain of jumps that could go on
// After a jump the same stone may jump again, only in the same direction: the player may go on or stop (state.chainFrom,
// state.chainDir). The player who cannot jump on their turn loses. There are no draws.
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';

export const N = 6;
export const POINTS = N * N;
export const STOP_MOVE = 20000;
export const REMOVE_BASE = 10000;
export const OPEN_BLACK = 0, OPEN_WHITE = 1, PLAY = 2; // state.phase
const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]]; // up, down, left, right

export const encodeRemove = (point) => REMOVE_BASE + point;
export const encodeJump = (from, to) => from * 100 + to;
const rowOf = (i) => Math.floor(i / N);
const colOf = (i) => i % N;
const inside = (r, c) => r >= 0 && r < N && c >= 0 && c < N;

// player 0's choices for the first removal: the two central points of its colour and the corners of its colour
export const OPENING_POINTS = [0, 2 * N + 2, 3 * N + 3, POINTS - 1];

export function decodeMove(move) {
  if (move === STOP_MOVE) return { from: null, to: null, stop: true };
  if (move >= REMOVE_BASE) return { from: null, to: move - REMOVE_BASE, remove: true };
  return { from: Math.floor(move / 100), to: move % 100 };
}

export function initialState() {
  const board = Array.from({ length: POINTS }, (_, i) => ((rowOf(i) + colOf(i)) % 2 === 0 ? 1 : 2));
  return { board, phase: OPEN_BLACK, chainFrom: -1, chainDir: -1, currentPlayer: 0, gameOver: false, winner: null, plies: 0 };
}

/** The jumps of the stone on `from`, all four ways or only along direction `dir`. */
function jumpsFrom(board, from, dir = -1) {
  const enemy = 3 - board[from];
  const out = [];
  DIRS.forEach(([dr, dc], d) => {
    if (dir >= 0 && d !== dir) return;
    const r = rowOf(from), c = colOf(from);
    if (!inside(r + 2 * dr, c + 2 * dc)) return;
    const over = from + dr * N + dc;
    const to = from + 2 * (dr * N + dc);
    if (board[over] === enemy && board[to] === 0) out.push(encodeJump(from, to));
  });
  return out;
}

function jumpsOf(board, player) {
  const out = [];
  for (let i = 0; i < POINTS; i++) if (board[i] === player + 1) out.push(...jumpsFrom(board, i));
  return out.sort((a, b) => a - b);
}

const hole = (board) => board.indexOf(0);

export function legalMoves(state) {
  if (state.gameOver) return [];
  const { board, phase } = state;
  if (phase === OPEN_BLACK) return OPENING_POINTS.map(encodeRemove);
  if (phase === OPEN_WHITE) {
    const h = hole(board), r = rowOf(h), c = colOf(h);
    return DIRS.flatMap(([dr, dc]) => (inside(r + dr, c + dc) && board[h + dr * N + dc] === 2 ? [encodeRemove(h + dr * N + dc)] : [])).sort((a, b) => a - b);
  }
  if (state.chainFrom >= 0) return [STOP_MOVE, ...jumpsFrom(board, state.chainFrom, state.chainDir)].sort((a, b) => a - b);
  return jumpsOf(board, state.currentPlayer);
}
export const isLegalMove = (state, move) => legalMoves(state).includes(move);

export function applyMove(state, move) {
  const p = state.currentPlayer;
  if (!isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player: p, move } };
  const board = [...state.board];
  const plies = state.plies + 1;

  // the turn passes; whoever then has no jump has lost
  const endTurn = (phase, meta) => {
    const next = 1 - p;
    const stuck = phase === PLAY && jumpsOf(board, next).length === 0;
    return { newState: { board, phase, chainFrom: -1, chainDir: -1, currentPlayer: stuck ? p : next, gameOver: stuck, winner: stuck ? p : null, plies }, meta };
  };

  if (move === STOP_MOVE) return endTurn(PLAY, { player: p, move, stop: true, from: null, to: null, captured: 0 });

  const { from, to, remove } = decodeMove(move);
  if (remove) {
    board[to] = 0;
    return endTurn(state.phase === OPEN_BLACK ? OPEN_WHITE : PLAY, { player: p, move, from: null, to, removed: true, captured: 0 });
  }

  const dir = DIRS.findIndex(([dr, dc]) => (to - from) === 2 * (dr * N + dc));
  const over = (from + to) / 2;
  board[to] = board[from];
  board[from] = 0;
  board[over] = 0;
  const meta = { player: p, move, from, to, over, captured: 1 };
  if (jumpsFrom(board, to, dir).length > 0) {
    // the same stone may go on in the same direction (or the player stops)
    return { newState: { board, phase: PLAY, chainFrom: to, chainDir: dir, currentPlayer: p, gameOver: false, winner: null, plies }, meta };
  }
  return endTurn(PLAY, meta);
}

export const pieces = (state) => state.board;

export function checkInvariants(state) {
  const errors = [];
  const empty = state.board.filter((v) => v === 0).length;
  if (state.phase === OPEN_BLACK && empty !== 0) errors.push('the board is full before the first removal');
  if (state.phase === OPEN_WHITE && empty !== 1) errors.push('exactly one hole between the two removals');
  if (state.chainFrom >= 0 && state.board[state.chainFrom] !== state.currentPlayer + 1) errors.push('the chain belongs to a stone of the player to move');
  return errors;
}

// How good a position is for player 0: the number of jumps it has minus the number of jumps player 1 has (mobility).
export function evaluate(state) {
  if (state.phase !== PLAY) return 0;
  return jumpsOf(state.board, 0).length - jumpsOf(state.board, 1).length;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}
