// Yoté (Senegal and West Africa): pure rules, after Wikipedia ("Yoté") and the Ludii reconstruction.
// board[i]: 0 empty, 1 = player 0 ("Light", moves first), 2 = player 1 (5 rows x 6 columns, see layout.js, empty at the start).
// hand[p]: pieces not yet on the board (12 each at the start). A turn is one of:
//   place a piece from hand on any empty point        move 0..29
//   step one piece up, down, left or right            move 100 + from * 30 + to
//   jump over an adjacent enemy piece onto the empty point beyond it, taking it (never compulsory, one jump per turn)   same move code
// After a jump the same player takes one more enemy piece of their choice from the board (move 10000 + point; state.removing);
// if the enemy has no piece on the board, nothing more is taken. A player with no pieces left (board and hand) loses; when both
// are down to three pieces or fewer, it is a draw.
// Rules of this app: a player who cannot move ends the game, and the one with more pieces wins (equal: a draw); 100 plies
// without a capture are a draw.
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';
import { ROWS, COLS, POINTS } from './layout.js';

export { POINTS };
export const PIECES = 12;
export const QUIET_LIMIT = 100;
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
const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const inside = (r, c) => r >= 0 && r < ROWS && c >= 0 && c < COLS;

const count = (board, v) => board.reduce((n, x) => n + (x === v ? 1 : 0), 0);
export const totalPieces = (state, p) => count(state.board, p + 1) + state.hand[p];
const totalOf = (board, hand, p) => count(board, p + 1) + hand[p];

/** Moves of a player in the normal part of a turn (not the extra taking). */
export function movesOf(board, hand, p) {
  const own = p + 1, enemy = 3 - own;
  const out = [];
  if (hand[p] > 0) for (let i = 0; i < POINTS; i++) if (board[i] === 0) out.push(encodePlace(i));
  for (let i = 0; i < POINTS; i++) {
    if (board[i] !== own) continue;
    const r = rowOf(i), c = colOf(i);
    for (const [dr, dc] of DIRS) {
      if (!inside(r + dr, c + dc)) continue;
      const near = i + dr * COLS + dc;
      if (board[near] === 0) out.push(encodeStep(i, near));
      else if (board[near] === enemy && inside(r + 2 * dr, c + 2 * dc) && board[i + 2 * (dr * COLS + dc)] === 0) out.push(encodeStep(i, i + 2 * (dr * COLS + dc)));
    }
  }
  return out.sort((a, b) => a - b);
}

export function legalMoves(state) {
  if (state.gameOver) return [];
  const p = state.currentPlayer;
  if (state.removing) {
    const out = [];
    for (let i = 0; i < POINTS; i++) if (state.board[i] === 2 - p) out.push(encodeRemove(i));
    return out;
  }
  return movesOf(state.board, state.hand, p);
}
export const isLegalMove = (state, move) => legalMoves(state).includes(move);

const isJump = (from, to) => Math.abs(rowOf(to) - rowOf(from)) === 2 || Math.abs(colOf(to) - colOf(from)) === 2;

// After a complete turn: has someone won, is it a draw?
function endTurn(board, hand, p, plies, quiet, meta) {
  const next = 1 - p;
  const mine = totalOf(board, hand, p), theirs = totalOf(board, hand, next);
  let winner = null;
  if (theirs === 0) winner = p;
  else if (mine <= 3 && theirs <= 3) winner = 'draw';
  else if (movesOf(board, hand, next).length === 0) winner = mine > theirs ? p : mine < theirs ? next : 'draw';
  else if (quiet >= QUIET_LIMIT) winner = 'draw';
  const gameOver = winner !== null;
  return { newState: { board, hand, removing: 0, currentPlayer: gameOver ? p : next, gameOver, winner, plies, quiet }, meta };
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
  if (from === null) {
    board[to] = p + 1; hand[p]--;
    return endTurn(board, hand, p, plies, state.quiet + 1, { player: p, move, from: null, to, captured: 0, path: [to] });
  }
  board[to] = board[from];
  board[from] = 0;
  if (!isJump(from, to)) return endTurn(board, hand, p, plies, state.quiet + 1, { player: p, move, from, to, captured: 0, path: [to] });

  const jumped = (from + to) / 2;
  board[jumped] = 0;
  const meta = { player: p, move, from, to, captured: 1, jumped, path: [to] };
  if (count(board, 2 - p) > 0) {
    // the capturing player now takes one more enemy piece from the board
    return { newState: { board, hand, removing: 1, currentPlayer: p, gameOver: false, winner: null, plies, quiet: 0 }, meta };
  }
  return endTurn(board, hand, p, plies, 0, meta);
}

export const pieces = (state) => state.board;
/** Shown as the score: pieces each player still owns (board and hand). */
export const scores = (state) => [totalPieces(state, 0), totalPieces(state, 1)];

export function checkInvariants(state) {
  const errors = [];
  for (const p of [0, 1]) {
    if (state.hand[p] < 0) errors.push(`player ${p} has a negative hand`);
    if (totalPieces(state, p) > PIECES) errors.push(`player ${p} has more than ${PIECES} pieces`);
  }
  return errors;
}

// How good a position is for player 0: material (hand included), the jumps each side has, and a pending taking.
export function evaluate(state) {
  const { board, hand } = state;
  let score = (totalPieces(state, 0) - totalPieces(state, 1)) * 100;
  const jumps = (p) => movesOf(board, [0, 0], p).filter((m) => { const { from, to } = decodeMove(m); return from !== null && isJump(from, to); }).length;
  score += (jumps(0) - jumps(1)) * 12;
  void hand;
  if (state.removing) score += state.currentPlayer === 0 ? 90 : -90;
  return score;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}
