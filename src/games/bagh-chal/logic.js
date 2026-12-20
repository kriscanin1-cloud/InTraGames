// Bagh-Chal ("moving tigers"): pure rules. Player 0 has the 20 goats and moves first, player 1 the 4 tigers.
// board[i]: 0 empty, 1 goat, 2 tiger (25 points, see layout.js). toPlace: goats still to be put on the board.
// A move is one number:  0..24 place a goat there  |  100 + from * 25 + to  move a piece (a tiger's jump included).
// seen: earlier positions that may not come back once all goats are placed (see `seen` below).
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';
import { SIZE, directions } from './layout.js';

export const POINTS = SIZE * SIZE;
export const GOATS = 20;
export const TIGERS_WIN_AT = 5;   // goats eaten
export const QUIET_LIMIT = 120;   // rule of this app: 60 moves each after all goats are placed, nothing eaten: a draw
const GOAT = 1, TIGER = 2;

export const encodePlace = (to) => to;
export const encodeMove = (from, to) => 100 + from * POINTS + to;
export function decodeMove(move) {
  if (move >= 100) return { from: Math.floor((move - 100) / POINTS), to: (move - 100) % POINTS };
  return { from: null, to: move };
}

export function initialState() {
  const board = Array(POINTS).fill(0);
  for (const corner of [0, SIZE - 1, POINTS - SIZE, POINTS - 1]) board[corner] = TIGER;
  return { board, toPlace: GOATS, eaten: 0, currentPlayer: 0, gameOver: false, winner: null, plies: 0, quiet: 0, seen: positionKey(board) };
}

// No repeats: once all goats are placed, no move may bring back a board position that has been on the board before.
// A position is kept as three numbers, the points 0-8, 9-17 and 18-24 read in base 3 (each below 3^9 = 19,683, inside the
// database rules' number limit), and `seen` is a flat list of such triples. After placing, goats can only become fewer, so a
// position with more goats than the board now has can never return and is dropped: the list stays short (positions since the
// last goat was eaten, plus placing-phase positions with no more goats than now).
const CHUNKS = [[0, 9], [9, 18], [18, 25]];
export function positionKey(board) {
  return CHUNKS.map(([a, b]) => {
    let n = 0;
    for (let i = b - 1; i >= a; i--) n = n * 3 + board[i];
    return n;
  });
}
function goatsInKey(seen, k) {
  let goats = 0;
  for (let j = k; j < k + 3; j++) for (let n = seen[j]; n > 0; n = Math.floor(n / 3)) if (n % 3 === GOAT) goats++;
  return goats;
}
function wasSeen(seen, key) {
  for (let k = 0; k + 2 < seen.length; k += 3) if (seen[k] === key[0] && seen[k + 1] === key[1] && seen[k + 2] === key[2]) return true;
  return false;
}
function boardAfter(board, move) {
  const { from, to } = decodeMove(move);
  const next = [...board];
  if (from === null) { next[to] = GOAT; return next; }
  next[to] = next[from];
  next[from] = 0;
  const r1 = Math.floor(from / SIZE), c1 = from % SIZE, r2 = Math.floor(to / SIZE), c2 = to % SIZE;
  if (Math.abs(r2 - r1) === 2 || Math.abs(c2 - c1) === 2) next[((r1 + r2) / 2) * SIZE + (c1 + c2) / 2] = 0;
  return next;
}
/** The moves of `player`, without those that would repeat a position once every goat is placed. */
function allowedMoves(board, toPlace, player, seen) {
  const moves = movesOf(board, toPlace, player);
  if (toPlace > 0 || !seen) return moves;
  return moves.filter((m) => !wasSeen(seen, positionKey(boardAfter(board, m))));
}

const step = (i, [dr, dc], n = 1) => i + n * (dr * SIZE + dc);

/** Moves of one side in a position (also used to see whether a side is trapped). */
export function movesOf(board, toPlace, player) {
  const out = [];
  if (player === 0) {
    if (toPlace > 0) {
      for (let i = 0; i < POINTS; i++) if (board[i] === 0) out.push(encodePlace(i));
      return out;
    }
    for (let i = 0; i < POINTS; i++) {
      if (board[i] !== GOAT) continue;
      for (const d of directions(i)) if (board[step(i, d)] === 0) out.push(encodeMove(i, step(i, d)));
    }
    return out.sort((a, b) => a - b);
  }
  for (let i = 0; i < POINTS; i++) {
    if (board[i] !== TIGER) continue;
    for (const d of directions(i)) {
      const near = step(i, d);
      if (board[near] === 0) out.push(encodeMove(i, near));
      // a jump over one goat, straight on along the same line, to a free point
      else if (board[near] === GOAT && directions(near).some(([a, b]) => a === d[0] && b === d[1]) && board[step(i, d, 2)] === 0) {
        out.push(encodeMove(i, step(i, d, 2)));
      }
    }
  }
  return out.sort((a, b) => a - b);
}

export function legalMoves(state) {
  return state.gameOver ? [] : allowedMoves(state.board, state.toPlace, state.currentPlayer, state.seen);
}
export const isLegalMove = (state, move) => legalMoves(state).includes(move);

export function applyMove(state, move) {
  const player = state.currentPlayer;
  if (state.gameOver || !isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player, move } };
  const { from, to } = decodeMove(move);
  const board = [...state.board];
  let toPlace = state.toPlace;
  let eaten = state.eaten;
  let captured = 0;
  let jumped = null;

  if (from === null) { board[to] = GOAT; toPlace--; }
  else {
    board[to] = board[from];
    board[from] = 0;
    const r1 = Math.floor(from / SIZE), c1 = from % SIZE, r2 = Math.floor(to / SIZE), c2 = to % SIZE;
    if (Math.abs(r2 - r1) === 2 || Math.abs(c2 - c1) === 2) {
      jumped = ((r1 + r2) / 2) * SIZE + (c1 + c2) / 2;
      board[jumped] = 0;
      eaten++;
      captured = 1;
    }
  }

  const next = 1 - player;
  const placing = toPlace > 0;
  const quiet = captured || placing ? 0 : state.quiet + 1;
  const plies = state.plies + 1;
  const key = positionKey(board);
  let seen = state.seen ?? [];
  if (toPlace === 0) {
    const goatsNow = board.filter((v) => v === GOAT).length;
    seen = seen.filter((_, j, all) => goatsInKey(all, j - (j % 3)) <= goatsNow);
  }
  if (!wasSeen(seen, key)) seen = [...seen, ...key];
  let winner = null;
  if (eaten >= TIGERS_WIN_AT) winner = 1;
  else if (allowedMoves(board, toPlace, next, seen).length === 0) winner = player; // the side to move is trapped (all tigers, or all goats)
  else if (quiet >= QUIET_LIMIT) winner = 'draw';
  const gameOver = winner !== null;

  return {
    newState: { board, toPlace, eaten, currentPlayer: gameOver ? player : next, gameOver, winner, plies, quiet, seen },
    meta: { player, move, from, to, captured, jumped, path: [to] },
  };
}

export const pieces = (state) => state.board;
/** Shown as the score: goats still alive for the goat player, goats eaten for the tiger player. */
export const scores = (state) => [GOATS - state.eaten, state.eaten];

export function checkInvariants(state) {
  const errors = [];
  const goats = state.board.filter((v) => v === GOAT).length;
  const tigers = state.board.filter((v) => v === TIGER).length;
  if (tigers !== 4) errors.push('there are always 4 tigers');
  if (goats + state.toPlace + state.eaten !== GOATS) errors.push('goats on the board + to place + eaten must be 20');
  if (!Array.isArray(state.seen) || state.seen.length === 0 || state.seen.length % 3 !== 0) errors.push('seen is a non-empty list of position triples');
  else if (!wasSeen(state.seen, positionKey(state.board))) errors.push('the current position is in seen');
  return errors;
}

// How good a position is for the goats (player 0). Goats eaten weigh most; then how free the tigers are, how many goats
// stand open to a jump, and how many tigers are already shut in.
export function evaluate(state) {
  const { board, toPlace } = state;
  let score = -state.eaten * 40;
  let tigerMoves = 0, threats = 0, trapped = 0;
  for (let i = 0; i < POINTS; i++) {
    if (board[i] !== TIGER) continue;
    let own = 0;
    for (const d of directions(i)) {
      const near = step(i, d);
      if (board[near] === 0) { own++; continue; }
      if (board[near] === GOAT && directions(near).some(([a, b]) => a === d[0] && b === d[1]) && board[step(i, d, 2)] === 0) { own++; threats++; }
    }
    tigerMoves += own;
    if (own === 0) trapped++;
  }
  score += trapped * 12 - tigerMoves * 1.5 - threats * 10;
  if (toPlace > 0) score -= toPlace * 0.2; // goats still in hand are safe, but cannot help yet
  return score;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}
