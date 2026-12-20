// Adugo, the jaguar and dogs game of the Bororo (Brazil): pure rules, after Lima (2004) as given by Wikipedia and Ludii.
// Player 0 is the jaguar and moves first, player 1 has the fourteen dogs.
// board[i]: 0 empty, 1 the jaguar, 2 a dog (31 points, see layout.js: the alquerque board and the den below it).
// A move is one number: from * 100 + to, a step along a line or the jaguar's jump over a dog (the dog is eaten).
// One jump per turn. Dogs never capture. The jaguar wins at five dogs eaten; the dogs win when the jaguar cannot move.
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';
import { POINTS, CENTRE, NEIGHBOURS, JUMPS, rc } from './layout.js';

export { POINTS };
export const DOGS = 14;
export const JAGUAR_WINS_AT = 5; // dogs eaten
export const QUIET_LIMIT = 120;  // rule of this app: 60 moves each without a dog eaten is a draw
const JAGUAR = 1, DOG = 2;

export const encodeMove = (from, to) => from * 100 + to;
export const decodeMove = (move) => ({ from: Math.floor(move / 100), to: move % 100 });

// dogs: the two rows away from the den and the middle row but its centre (the jaguar's point)
export const DOG_START = [...Array.from({ length: 15 }, (_, i) => i).filter((i) => i !== CENTRE)];

export function initialState() {
  const board = Array(POINTS).fill(0);
  for (const i of DOG_START) board[i] = DOG;
  board[CENTRE] = JAGUAR;
  return { board, eaten: 0, currentPlayer: 0, gameOver: false, winner: null, plies: 0, quiet: 0 };
}

const JUMPS_FROM = Array.from({ length: POINTS }, (_, a) => JUMPS.filter(([f]) => f === a));

/** The moves of `player` on `board`. */
export function movesOf(board, player) {
  const out = [];
  const own = player === 0 ? JAGUAR : DOG;
  for (let i = 0; i < POINTS; i++) {
    if (board[i] !== own) continue;
    for (const j of NEIGHBOURS[i]) if (board[j] === 0) out.push(encodeMove(i, j));
    if (own === JAGUAR) for (const [, over, to] of JUMPS_FROM[i]) if (board[over] === DOG && board[to] === 0) out.push(encodeMove(i, to));
  }
  return out.sort((a, b) => a - b);
}

export function legalMoves(state) {
  return state.gameOver ? [] : movesOf(state.board, state.currentPlayer);
}
export const isLegalMove = (state, move) => legalMoves(state).includes(move);

const jumpOver = (from, to) => JUMPS_FROM[from].find(([, , t]) => t === to)?.[1] ?? -1;
const isNeighbour = (from, to) => NEIGHBOURS[from].includes(to);

export function applyMove(state, move) {
  const player = state.currentPlayer;
  if (state.gameOver || !isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player, move } };
  const { from, to } = decodeMove(move);
  const board = [...state.board];
  board[to] = board[from];
  board[from] = 0;
  let captured = 0, jumped = -1;
  if (!isNeighbour(from, to)) {
    jumped = jumpOver(from, to);
    board[jumped] = 0;
    captured = 1;
  }
  const eaten = state.eaten + captured;
  const quiet = captured ? 0 : state.quiet + 1;
  const next = 1 - player;
  let winner = null;
  if (eaten >= JAGUAR_WINS_AT) winner = 0;
  else if (movesOf(board, next).length === 0) winner = player; // the side to move is stuck: the trapped jaguar, or (rarely) the dogs
  else if (quiet >= QUIET_LIMIT) winner = 'draw';
  const gameOver = winner !== null;
  return {
    newState: { board, eaten, currentPlayer: gameOver ? player : next, gameOver, winner, plies: state.plies + 1, quiet },
    meta: { player, move, from, to, captured, jumped, path: [to] },
  };
}

/** The jaguar is drawn as the "king" of player 0 (code 4), the dogs as plain pieces of player 1. */
export const pieces = (state) => state.board.map((v) => (v === JAGUAR ? 4 : v));
/** Shown as the score: dogs eaten for the jaguar, dogs still on the board for the dogs. */
export const scores = (state) => [state.eaten, DOGS - state.eaten];

export function checkInvariants(state) {
  const errors = [];
  const dogs = state.board.filter((v) => v === DOG).length;
  if (state.board.filter((v) => v === JAGUAR).length !== 1) errors.push('there is always exactly one jaguar');
  if (dogs + state.eaten !== DOGS) errors.push('dogs on the board + dogs eaten must be 14');
  return errors;
}

// How good a position is for the jaguar (player 0): dogs eaten weigh most; then the dogs it threatens, the points it can
// reach in two moves (the dogs want to shrink them) and how far the dogs stand from it (they close in as a pack).
export function evaluate(state) {
  const { board } = state;
  const at = board.indexOf(JAGUAR);
  let threats = 0;
  for (const [, over, to] of JUMPS_FROM[at]) if (board[over] === DOG && board[to] === 0) threats++;
  const near = new Set();
  for (const j of NEIGHBOURS[at]) if (board[j] === 0) { near.add(j); for (const k of NEIGHBOURS[j]) if (board[k] === 0) near.add(k); }
  const [jr, jc] = rc[at];
  let spread = 0;
  for (let i = 0; i < POINTS; i++) if (board[i] === DOG) spread += Math.max(Math.abs(rc[i][0] - jr), Math.abs(rc[i][1] - jc));
  let score = state.eaten * 100 + threats * 25 + near.size * 4 + spread * 2;
  if (threats === 0 && near.size === 0) score -= 60; // shut in
  return score;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}
