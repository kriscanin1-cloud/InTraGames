// Buga-shadara, the deer and dogs game of Tuva (Russia): pure rules, after Wikipedia (Winther, Michaelsen).
// Player 0 plays the two deer and moves first, player 1 has twenty-four dogs: eight on the board, sixteen in hand.
// board[i]: 0 empty, 1 a deer, 2 a dog (43 points, see layout.js: the alquerque board and a small board on each side).
// A move is one number: a dog dropped from the hand is the point (0-42); a step or a deer's jump over a dog is
// 100 + from * 43 + to. Dogs must all come in before any dog moves. One jump per turn, never compulsory; dogs never capture.
// The deer win when ten dogs or fewer are left; the dogs win when neither deer can move.
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';
import { POINTS, NEIGHBOURS, JUMPS, DEER_START, RING } from './layout.js';

export { POINTS };
export const DOGS = 24;
export const DOGS_IN_HAND = 16;
export const DEER_WIN_AT = 14;  // dogs taken: 24 - 14 = 10 dogs left
export const QUIET_LIMIT = 60;  // rule of this app: 60 moves without a dog taken, once all dogs are down, is a draw
const DEER = 1, DOG = 2;

export const encodeDrop = (to) => to;
export const encodeMove = (from, to) => 100 + from * POINTS + to;
export function decodeMove(move) {
  if (move >= 100) return { from: Math.floor((move - 100) / POINTS), to: (move - 100) % POINTS };
  return { from: null, to: move };
}

export function initialState() {
  const board = Array(POINTS).fill(0);
  for (const i of DEER_START) board[i] = DEER;
  for (const i of RING) board[i] = DOG;
  return { board, hand: DOGS_IN_HAND, taken: 0, currentPlayer: 0, gameOver: false, winner: null, plies: 0, quiet: 0 };
}

const JUMPS_FROM = Array.from({ length: POINTS }, (_, a) => JUMPS.filter(([f]) => f === a));

/** The moves of `player`: the deer step and jump; the dogs drop while any are in hand, then step. */
export function movesOf(board, hand, player) {
  const out = [];
  if (player === 1 && hand > 0) {
    for (let i = 0; i < POINTS; i++) if (board[i] === 0) out.push(encodeDrop(i));
    return out;
  }
  const own = player === 0 ? DEER : DOG;
  for (let i = 0; i < POINTS; i++) {
    if (board[i] !== own) continue;
    for (const j of NEIGHBOURS[i]) if (board[j] === 0) out.push(encodeMove(i, j));
    if (own === DEER) for (const [, over, to] of JUMPS_FROM[i]) if (board[over] === DOG && board[to] === 0) out.push(encodeMove(i, to));
  }
  return out.sort((a, b) => a - b);
}

export function legalMoves(state) {
  return state.gameOver ? [] : movesOf(state.board, state.hand, state.currentPlayer);
}
export const isLegalMove = (state, move) => legalMoves(state).includes(move);

const jumpOver = (from, to) => JUMPS_FROM[from].find(([, , t]) => t === to)?.[1] ?? -1;
const isNeighbour = (from, to) => NEIGHBOURS[from].includes(to);

export function applyMove(state, move) {
  const player = state.currentPlayer;
  if (state.gameOver || !isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player, move } };
  const { from, to } = decodeMove(move);
  const board = [...state.board];
  let hand = state.hand, captured = 0, jumped = -1;
  if (from === null) { board[to] = DOG; hand--; }
  else {
    board[to] = board[from];
    board[from] = 0;
    if (!isNeighbour(from, to)) { jumped = jumpOver(from, to); board[jumped] = 0; captured = 1; }
  }
  const taken = state.taken + captured;
  const quiet = captured || hand > 0 ? 0 : state.quiet + 1;
  const next = 1 - player;
  let winner = null;
  if (taken >= DEER_WIN_AT) winner = 0;
  else if (movesOf(board, hand, next).length === 0) winner = player; // the side to move is stuck: the penned deer, or (rarely) the dogs
  else if (quiet >= QUIET_LIMIT) winner = 'draw';
  const gameOver = winner !== null;
  return {
    newState: { board, hand, taken, currentPlayer: gameOver ? player : next, gameOver, winner, plies: state.plies + 1, quiet },
    meta: { player, move, from, to, captured, jumped, dropped: from === null, path: [to] },
  };
}

/** The deer are drawn as the "kings" of player 0 (code 4), the dogs as plain pieces of player 1. */
export const pieces = (state) => state.board.map((v) => (v === DEER ? 4 : v));
/** Shown as the score: dogs taken for the deer, dogs still in play (board and hand) for the dogs. */
export const scores = (state) => [state.taken, DOGS - state.taken];

export function checkInvariants(state) {
  const errors = [];
  const dogs = state.board.filter((v) => v === DOG).length;
  if (state.board.filter((v) => v === DEER).length !== 2) errors.push('there are always exactly two deer');
  if (dogs + state.hand + state.taken !== DOGS) errors.push('dogs on the board + in hand + taken must be 24');
  if (state.hand < 0) errors.push('negative hand');
  return errors;
}

// How good a position is for the deer (player 0): dogs taken weigh most; then the dogs they threaten and the points they
// can step to (the dogs want to shrink them).
export function evaluate(state) {
  const { board } = state;
  let threats = 0, steps = 0;
  for (let i = 0; i < POINTS; i++) {
    if (board[i] !== DEER) continue;
    for (const j of NEIGHBOURS[i]) if (board[j] === 0) steps++;
    for (const [, over, to] of JUMPS_FROM[i]) if (board[over] === DOG && board[to] === 0) threats++;
  }
  let score = state.taken * 100 + threats * 25 + steps * 6;
  if (threats === 0 && steps === 0) score -= 200; // both deer penned
  return score;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}
