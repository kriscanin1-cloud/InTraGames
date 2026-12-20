// Picaria (Pueblo peoples, New Mexico): pure rules, as given by Wikipedia ("Picaria"), the 9-point board.
// board[i]: 0 empty, 1 = player 0 (moves first), 2 = player 1. hand[p]: pieces still to be placed (3 each at the start).
// A move is one number:  0..8 place a piece on that point  |  100 + from * 10 + to  move a piece one step along a line.
// The centre may not be used until both players have placed their first piece. Three in a row (row, column or long
// diagonal) wins at once. Rules of this app: a player who cannot move loses; the same position a third time is a draw, and
// so are 50 moves each in the moving phase.
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';
import { POINTS, CENTRE, NEIGHBOURS, LINES } from './layout.js';

export { POINTS };
export const PIECES = 3;
export const QUIET_LIMIT = 100; // plies in the moving phase

export const encodePlace = (to) => to;
export const encodeMove = (from, to) => 100 + from * 10 + to;
export function decodeMove(move) {
  if (move >= 100) return { from: Math.floor((move - 100) / 10), to: (move - 100) % 10 };
  return { from: null, to: move };
}

export function initialState() {
  return { board: Array(POINTS).fill(0), hand: [PIECES, PIECES], currentPlayer: 0, gameOver: false, winner: null, plies: 0, quiet: 0, seen: [0] };
}

/** A position for the repetition rule: the board read in base 3, times 2, plus the player to move (below 39,366). */
export const positionKey = (board, toMove) => board.reduceRight((n, v) => n * 3 + v, 0) * 2 + toMove;

export function movesOf(board, hand, player) {
  const out = [];
  if (hand[player] > 0) {
    const centreOpen = hand[0] < PIECES && hand[1] < PIECES;
    for (let i = 0; i < POINTS; i++) if (board[i] === 0 && (i !== CENTRE || centreOpen)) out.push(encodePlace(i));
    return out;
  }
  for (let i = 0; i < POINTS; i++) {
    if (board[i] !== player + 1) continue;
    for (const j of NEIGHBOURS[i]) if (board[j] === 0) out.push(encodeMove(i, j));
  }
  return out.sort((a, b) => a - b);
}

export function legalMoves(state) {
  return state.gameOver ? [] : movesOf(state.board, state.hand, state.currentPlayer);
}
export const isLegalMove = (state, move) => legalMoves(state).includes(move);

export const hasLine = (board, v) => LINES.some((l) => l.every((i) => board[i] === v));

export function applyMove(state, move) {
  const player = state.currentPlayer;
  if (state.gameOver || !isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player, move } };
  const { from, to } = decodeMove(move);
  const board = [...state.board];
  const hand = [...state.hand];
  if (from === null) { board[to] = player + 1; hand[player]--; } else { board[to] = board[from]; board[from] = 0; }
  const next = 1 - player;
  const moving = hand[0] === 0 && hand[1] === 0;
  const quiet = moving && from !== null ? state.quiet + 1 : 0;
  // positions only count for repetition in the moving phase (while placing, the board only fills up)
  const key = positionKey(board, next);
  const seen = moving ? [...(from === null ? [] : state.seen), key] : [0];
  const repeats = seen.filter((k) => k === key).length;
  let winner = null;
  if (hasLine(board, player + 1)) winner = player;
  else if (movesOf(board, hand, next).length === 0) winner = player;
  else if (repeats >= 3 || quiet >= QUIET_LIMIT) winner = 'draw';
  const gameOver = winner !== null;
  return {
    newState: { board, hand, currentPlayer: gameOver ? player : next, gameOver, winner, plies: state.plies + 1, quiet, seen },
    meta: { player, move, from, to, captured: 0, path: [to] },
  };
}

export const pieces = (state) => state.board;

export function checkInvariants(state) {
  const errors = [];
  for (const p of [0, 1]) if (state.board.filter((v) => v === p + 1).length + state.hand[p] !== PIECES) errors.push(`player ${p} has 3 pieces`);
  if (!Array.isArray(state.seen) || state.seen.length === 0) errors.push('seen is a non-empty list');
  if (state.seen.length > QUIET_LIMIT + 1) errors.push('seen stays short');
  return errors;
}

// How good a position is for player 0: open twos (two own pieces and an empty third point on a line), then the centre.
export function evaluate(state) {
  const { board } = state;
  let score = 0;
  for (const l of LINES) {
    let a = 0, b = 0;
    for (const i of l) { if (board[i] === 1) a++; else if (board[i] === 2) b++; }
    if (a === 2 && b === 0) score += 10;
    if (b === 2 && a === 0) score -= 10;
  }
  if (board[CENTRE] === 1) score += 4;
  if (board[CENTRE] === 2) score -= 4;
  let free0 = 0, free1 = 0;
  for (let i = 0; i < POINTS; i++) for (const j of NEIGHBOURS[i]) if (board[j] === 0) { if (board[i] === 1) free0++; else if (board[i] === 2) free1++; }
  return score + (free0 - free1);
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}
