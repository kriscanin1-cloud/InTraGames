// Hare and Hounds (the French military game, Lucas 1895): pure rules, after Wikipedia ("Hare games") and the Ludii
// reconstruction. Player 0 has the three hounds and moves first, player 1 the hare.
// board[i]: 0 empty, 1 a hound, 2 the hare (11 points, see layout.js; the hare is drawn as the "king" of player 1).
// A move is one number: from * 100 + to, one step along a line to an empty point. No captures.
// The hare moves in any direction. A hound moves forward or sideways, never back: "forward" is towards the far end of the board,
// "sideways" stays in the same column (COL_OF). The hounds win by leaving the hare no move. The hare wins by getting level
// with or behind every hound (the hounds can never come back), or when the hounds make ten sideways moves in a row
// (state.sideways counts them). A side with no move loses.
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';
import { POINTS, COL_OF, NEIGHBOURS } from './layout.js';

export { POINTS };
export const STALL_LIMIT = 10;
const HOUND = 1, HARE = 2;

export const encodeMove = (from, to) => from * 100 + to;
export const decodeMove = (move) => ({ from: Math.floor(move / 100), to: move % 100 });

export function initialState() {
  const board = Array(POINTS).fill(0);
  for (const i of [0, 1, 3]) board[i] = HOUND; // the end point and the top and bottom points next to it
  board[5] = HARE;                             // the centre
  return { board, currentPlayer: 0, gameOver: false, winner: null, plies: 0, sideways: 0 };
}

const harePoint = (board) => board.indexOf(HARE);

export function movesOf(board, player) {
  const out = [];
  for (let i = 0; i < POINTS; i++) {
    if (board[i] !== (player === 0 ? HOUND : HARE)) continue;
    for (const j of NEIGHBOURS[i]) {
      if (board[j] !== 0) continue;
      if (player === 0 && COL_OF[j] < COL_OF[i]) continue; // hounds never go back
      out.push(encodeMove(i, j));
    }
  }
  return out.sort((a, b) => a - b);
}

export function legalMoves(state) {
  return state.gameOver ? [] : movesOf(state.board, state.currentPlayer);
}
export const isLegalMove = (state, move) => legalMoves(state).includes(move);

/** The hare is out of reach: no hound stands behind it any more (every hound is level with it or in front). */
export function harePassed(board) {
  const h = COL_OF[harePoint(board)];
  for (let i = 0; i < POINTS; i++) if (board[i] === HOUND && COL_OF[i] < h) return false;
  return true;
}

export function applyMove(state, move) {
  const player = state.currentPlayer;
  if (state.gameOver || !isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player, move } };
  const { from, to } = decodeMove(move);
  const board = [...state.board];
  board[to] = board[from];
  board[from] = 0;
  const next = 1 - player;
  const sideways = player === 0 ? (COL_OF[to] === COL_OF[from] ? state.sideways + 1 : 0) : state.sideways;
  let winner = null;
  if (harePassed(board) || sideways >= STALL_LIMIT) winner = 1;
  else if (movesOf(board, next).length === 0) winner = player; // the side to move is stuck
  const gameOver = winner !== null;
  return {
    newState: { board, currentPlayer: gameOver ? player : next, gameOver, winner, plies: state.plies + 1, sideways },
    meta: { player, move, from, to, captured: 0, path: [to] },
  };
}

/** The hare is drawn as the king of player 1 (code 3), the hounds as plain pieces of player 0. */
export const pieces = (state) => state.board.map((v) => (v === HARE ? 3 : v));

export function checkInvariants(state) {
  const errors = [];
  if (state.board.filter((v) => v === HOUND).length !== 3) errors.push('there are always 3 hounds');
  if (state.board.filter((v) => v === HARE).length !== 1) errors.push('there is always 1 hare');
  if (state.sideways < 0 || state.sideways > STALL_LIMIT) errors.push('the sideways counter is within 0..10');
  return errors;
}

// How good a position is for the hounds (player 0): the hare's room to move, how far the hounds have come, and how much the
// hare is still in front of its pursuers.
export function evaluate(state) {
  const { board } = state;
  const h = harePoint(board);
  let score = -movesOf(board, 1).length * 12;
  let behind = 0;
  for (let i = 0; i < POINTS; i++) if (board[i] === HOUND) { score += COL_OF[i] * 6; behind += COL_OF[h] - COL_OF[i]; }
  score += behind * 5 - state.sideways * 3;
  return score;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}
