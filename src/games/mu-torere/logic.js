// Mu Torere: pure rules. Board: 8 outer points (kewai) in a ring, numbered 0..7 clockwise, and the centre (putahi) = 8.
// board[i]: 0 empty, 1 = player 0's piece, 2 = player 1's piece. Each player has 4 pieces, no captures.
// A move is one number: from * 10 + to  (from and to are points 0..8).
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';

export const CENTER = 8;
export const RING = 8;
export const PIECES = 4;
export const MAX_PLIES = 120; // house rule: with best play nobody can win, so after 60 moves each it is a draw

export const encodeMove = (from, to) => from * 10 + to;
export function decodeMove(move) {
  return { from: Math.floor(move / 10), to: move % 10 };
}

const ringNeighbours = (i) => [(i + 1) % RING, (i + RING - 1) % RING];

export function initialState() {
  // player 0 holds four neighbouring points on one side, player 1 the four opposite; the centre is empty
  const board = Array(9).fill(0);
  for (const i of [2, 3, 4, 5]) board[i] = 1;
  for (const i of [6, 7, 0, 1]) board[i] = 2;
  return { board, currentPlayer: 0, gameOver: false, winner: null, plies: 0 };
}

/** Moves of one player in a position (the player need not be the one to move: used for mobility and blocking). */
export function movesOf(board, player) {
  const me = player + 1;
  const enemy = 2 - player;
  const out = [];
  for (let from = 0; from < 9; from++) {
    if (board[from] !== me) continue;
    if (from === CENTER) {
      for (let to = 0; to < RING; to++) if (board[to] === 0) out.push(encodeMove(from, to));
    } else {
      for (const to of ringNeighbours(from)) if (board[to] === 0) out.push(encodeMove(from, to));
      // into the centre only when the piece stands next to an enemy piece
      if (board[CENTER] === 0 && ringNeighbours(from).some((n) => board[n] === enemy)) out.push(encodeMove(from, CENTER));
    }
  }
  return out.sort((a, b) => a - b);
}

export function legalMoves(state) {
  return state.gameOver ? [] : movesOf(state.board, state.currentPlayer);
}
export const isLegalMove = (state, move) => legalMoves(state).includes(move);

export function applyMove(state, move) {
  const player = state.currentPlayer;
  if (!isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player, move } };
  const { from, to } = decodeMove(move);
  const board = [...state.board];
  board[to] = board[from];
  board[from] = 0;
  const next = 1 - player;
  const plies = state.plies + 1;
  const blocked = movesOf(board, next).length === 0;
  const draw = !blocked && plies >= MAX_PLIES;
  const gameOver = blocked || draw;
  return {
    newState: { board, currentPlayer: gameOver ? player : next, gameOver, winner: blocked ? player : draw ? 'draw' : null, plies },
    meta: { player, move, from, to, captured: 0, path: [to] },
  };
}

/** One entry per point: 0 empty, 1 / 2 the owner + 1. */
export const pieces = (state) => state.board;
/** Mu Torere has no score, so the logic exports no `scores`. */
export function checkInvariants(state) {
  const errors = [];
  for (const v of [1, 2]) if (state.board.filter((x) => x === v).length !== PIECES) errors.push(`player ${v - 1} must keep ${PIECES} pieces`);
  if (state.board.length !== 9) errors.push('the board has 9 points');
  return errors;
}

// Fewer moves for the opponent and more for me is better; holding the centre is strong (a piece there can reach any free point).
export function evaluate(state) {
  const mine = movesOf(state.board, 0).length;
  const theirs = movesOf(state.board, 1).length;
  const centre = state.board[CENTER] === 1 ? 1.5 : state.board[CENTER] === 2 ? -1.5 : 0;
  return mine - theirs + centre;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}
