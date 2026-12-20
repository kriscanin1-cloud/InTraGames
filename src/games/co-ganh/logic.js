// Cờ gánh (Vietnam): pure rules, after Vietnamese descriptions of the folk game (e.g. FPT Shop, "Cách chơi cờ gánh") and the
// spec of the launch plan. 8 pieces each on the 5 x 5 alquerque board (see layout.js). Pieces never leave the board; they
// change sides, so there are always 16.
// board[i]: 0 empty, 1 = player 0 (moves first, the bottom row, the ends of the row above and the left point of the middle row),
// 2 = player 1 (the mirror image).
// A move is one number: from * 100 + to, one step along a line to an empty point. No jumps, no choice of captures:
//   gánh (carry): if the moved piece lands between two enemy pieces on one line, both become the mover's (several lines at once
//     are possible);
//   vây (enclose): afterwards every enemy piece or connected group of enemy pieces with no empty point beside it becomes
//     the mover's.
// You win when the opponent has no piece left. Rules of this app: 60 plies without a piece changing sides is a draw, and after
// 200 plies in all the player holding more pieces wins (equal: a draw), so that a game cannot go on for ever.
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';
import { SIZE, POINTS, directions } from './layout.js';

export { POINTS };
export const QUIET_LIMIT = 60;
export const MAX_PLIES = 200;
export const TOTAL = 16;

export const encodeMove = (from, to) => from * 100 + to;
export const decodeMove = (move) => ({ from: Math.floor(move / 100), to: move % 100 });

const at = (i, [dr, dc]) => i + dr * SIZE + dc;
const NEIGHBOURS = Array.from({ length: POINTS }, (_, i) => directions(i).map((d) => at(i, d)));
const hasDir = (i, [dr, dc]) => directions(i).some(([a, b]) => a === dr && b === dc);
// for every point, the pairs of points on either side of it on one line
const SIDES = Array.from({ length: POINTS }, (_, i) => directions(i).filter(([dr, dc]) => (dr > 0 || (dr === 0 && dc > 0)) && hasDir(i, [-dr, -dc])).map((d) => [at(i, d), at(i, [-d[0], -d[1]])]));

export function initialState() {
  const board = Array(POINTS).fill(0);
  for (let c = 0; c < SIZE; c++) { board[c] = 2; board[(SIZE - 1) * SIZE + c] = 1; }
  board[SIZE] = 2; board[2 * SIZE - 1] = 2; board[2 * SIZE + SIZE - 1] = 2;                   // top: the row below the back row's ends, the middle row's right end
  board[(SIZE - 2) * SIZE] = 1; board[(SIZE - 2) * SIZE + SIZE - 1] = 1; board[2 * SIZE] = 1; // bottom: the mirror image
  return { board, currentPlayer: 0, gameOver: false, winner: null, plies: 0, quiet: 0 };
}

export function movesOf(board, player) {
  const out = [];
  for (let i = 0; i < POINTS; i++) {
    if (board[i] !== player + 1) continue;
    for (const j of NEIGHBOURS[i]) if (board[j] === 0) out.push(encodeMove(i, j));
  }
  return out.sort((a, b) => a - b);
}

export function legalMoves(state) {
  return state.gameOver ? [] : movesOf(state.board, state.currentPlayer);
}
export const isLegalMove = (state, move) => legalMoves(state).includes(move);

/** The board after `player` has put a piece on `to` (coming from `from`): the pieces that change sides are listed in `turned`. */
function resolve(board, from, to, player) {
  const next = [...board];
  const own = player + 1, enemy = 3 - own;
  next[to] = own;
  next[from] = 0;
  const turned = [];
  for (const [a, b] of SIDES[to]) if (next[a] === enemy && next[b] === enemy) { next[a] = own; next[b] = own; turned.push(a, b); }
  // vây: every group of enemy pieces (joined along the lines) without an empty point beside it
  const seen = new Set();
  for (let i = 0; i < POINTS; i++) {
    if (next[i] !== enemy || seen.has(i)) continue;
    const group = [i];
    seen.add(i);
    let free = false;
    for (let k = 0; k < group.length; k++) {
      for (const j of NEIGHBOURS[group[k]]) {
        if (next[j] === 0) free = true;
        else if (next[j] === enemy && !seen.has(j)) { seen.add(j); group.push(j); }
      }
    }
    if (!free) for (const g of group) { turned.push(g); }
  }
  for (const g of turned) next[g] = own;
  return { board: next, turned };
}

const count = (board, v) => board.reduce((n, x) => n + (x === v ? 1 : 0), 0);

export function applyMove(state, move) {
  const player = state.currentPlayer;
  if (state.gameOver || !isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player, move } };
  const { from, to } = decodeMove(move);
  const { board, turned } = resolve(state.board, from, to, player);
  const next = 1 - player;
  const quiet = turned.length ? 0 : state.quiet + 1;
  let winner = null;
  if (count(board, next + 1) === 0 || movesOf(board, next).length === 0) winner = player;
  else if (quiet >= QUIET_LIMIT) winner = 'draw';
  else if (state.plies + 1 >= MAX_PLIES) {
    const mine = count(board, player + 1), theirs = count(board, next + 1);
    winner = mine > theirs ? player : mine < theirs ? next : 'draw';
  }
  const gameOver = winner !== null;
  return {
    newState: { board, currentPlayer: gameOver ? player : next, gameOver, winner, plies: state.plies + 1, quiet },
    meta: { player, move, from, to, captured: turned.length, turned, path: [to] },
  };
}

export const pieces = (state) => state.board;
/** Shown as the score: the pieces each player holds now. */
export const scores = (state) => [count(state.board, 1), count(state.board, 2)];

export function checkInvariants(state) {
  const errors = [];
  if (count(state.board, 1) + count(state.board, 2) !== TOTAL) errors.push('pieces never leave the board: there are always 16');
  return errors;
}

// How good a position is for player 0: the pieces it holds, then how freely each side can move.
export function evaluate(state) {
  const { board } = state;
  return (count(board, 1) - count(board, 2)) * 100 + (movesOf(board, 0).length - movesOf(board, 1).length) * 2;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}
