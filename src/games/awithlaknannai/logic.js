// Awithlaknannai Mosona (Zuni, New Mexico): pure rules, after Culin (1907) as given by Wikipedia.
// board[i]: 0 empty, 1 = player 0 (moves first, the bottom row), 2 = player 1 (the top row); 25 points, see layout.js.
// A move is one number: from * 100 + to, a step along a line or a leap over an adjacent enemy piece (the piece is taken).
// Captures are compulsory; a piece that can leap again must go on in the same turn (state.chainFrom), and with several
// captures the player chooses. Taking every enemy piece wins.
// Rules of this app: after 40 plies without a capture, the player with more pieces wins (equal: a draw); a player who cannot
// move loses.
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';
import { POINTS, MID, BOTTOM, CENTRE, NEIGHBOURS, LEAPS } from './layout.js';

export { POINTS };
export const PIECES = 12;
export const QUIET_LIMIT = 40;

export const encodeMove = (from, to) => from * 100 + to;
export const decodeMove = (move) => ({ from: Math.floor(move / 100), to: move % 100 });

const LEAPS_FROM = Array.from({ length: POINTS }, (_, a) => LEAPS.filter(([f]) => f === a));

export function initialState() {
  const board = Array(POINTS).fill(0);
  // each side: the outer row nearest it and the four middle points on its right; only the centre is empty
  for (let i = BOTTOM; i < POINTS; i++) board[i] = 1;
  for (let i = CENTRE + 1; i <= MID + 8; i++) board[i] = 1;
  for (let i = 0; i < MID; i++) board[i] = 2;
  for (let i = MID; i < CENTRE; i++) board[i] = 2;
  return { board, chainFrom: -1, currentPlayer: 0, gameOver: false, winner: null, plies: 0, quiet: 0 };
}

function leapsFrom(board, i) {
  const enemy = 3 - board[i];
  const out = [];
  for (const [, over, to] of LEAPS_FROM[i]) if (board[over] === enemy && board[to] === 0) out.push(encodeMove(i, to));
  return out;
}

/** Moves of `player`: the captures if there are any (they are compulsory), otherwise the steps. */
export function movesOf(board, player) {
  const own = player + 1;
  const leaps = [], steps = [];
  for (let i = 0; i < POINTS; i++) {
    if (board[i] !== own) continue;
    leaps.push(...leapsFrom(board, i));
    for (const j of NEIGHBOURS[i]) if (board[j] === 0) steps.push(encodeMove(i, j));
  }
  return (leaps.length ? leaps : steps).sort((a, b) => a - b);
}

export function legalMoves(state) {
  if (state.gameOver) return [];
  if (state.chainFrom >= 0) return leapsFrom(state.board, state.chainFrom).sort((a, b) => a - b);
  return movesOf(state.board, state.currentPlayer);
}
export const isLegalMove = (state, move) => legalMoves(state).includes(move);

const count = (board, v) => board.reduce((n, x) => n + (x === v ? 1 : 0), 0);

export function applyMove(state, move) {
  const player = state.currentPlayer;
  if (state.gameOver || !isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player, move } };
  const { from, to } = decodeMove(move);
  const board = [...state.board];
  board[to] = board[from];
  board[from] = 0;
  const leap = LEAPS_FROM[from].find(([, , t]) => t === to && !NEIGHBOURS[from].includes(to));
  let captured = 0, jumped = -1;
  if (leap) { jumped = leap[1]; board[jumped] = 0; captured = 1; }
  const plies = state.plies + 1;
  const meta = { player, move, from, to, captured, jumped, path: [to] };
  const enemyLeft = count(board, 2 - player);

  if (captured && enemyLeft > 0 && leapsFrom(board, to).length > 0) {
    // the same piece must leap on
    return { newState: { board, chainFrom: to, currentPlayer: player, gameOver: false, winner: null, plies, quiet: 0 }, meta };
  }
  const quiet = captured ? 0 : state.quiet + 1;
  const next = 1 - player;
  let winner = null;
  if (enemyLeft === 0 || movesOf(board, next).length === 0) winner = player;
  else if (quiet >= QUIET_LIMIT) {
    const mine = count(board, player + 1);
    winner = mine > enemyLeft ? player : mine < enemyLeft ? next : 'draw';
  }
  const gameOver = winner !== null;
  return { newState: { board, chainFrom: -1, currentPlayer: gameOver ? player : next, gameOver, winner, plies, quiet }, meta };
}

export const pieces = (state) => state.board;
/** Shown as the score: pieces each player still has. */
export const scores = (state) => [count(state.board, 1), count(state.board, 2)];

export function checkInvariants(state) {
  const errors = [];
  for (const v of [1, 2]) if (count(state.board, v) > PIECES) errors.push(`player ${v - 1} has more than 12 pieces`);
  if (state.chainFrom >= 0 && state.board[state.chainFrom] !== state.currentPlayer + 1) errors.push('the leaping piece belongs to the player to move');
  return errors;
}

// How good a position is for player 0: material first, then freedom to move (mobility counts steps and leaps).
export function evaluate(state) {
  const { board } = state;
  let score = (count(board, 1) - count(board, 2)) * 100;
  for (let i = 0; i < POINTS; i++) {
    if (!board[i]) continue;
    const sign = board[i] === 1 ? 1 : -1;
    let free = 0;
    for (const j of NEIGHBOURS[i]) if (board[j] === 0) free++;
    score += sign * (free * 2 + leapsFrom(board, i).length * 15);
  }
  return score;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}
