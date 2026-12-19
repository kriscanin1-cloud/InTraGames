// Surakarta: 6 x 6 points, two circuits with loops round the corners. The rules are those of the Computer Olympiad and
// of Ludii (the Maastricht database of traditional games): a piece steps to a free neighbouring point in any of the eight
// directions, and captures only by travelling along a circuit through at least one corner loop onto an enemy piece.
// Player 0 starts on the two bottom rows and moves first; player 1 on the two top rows.
// board[i]: 0 empty, 1 player 0, 2 player 1 (point i, see layout.js). A move: from * 36 + to.
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';
import { N, CIRCUITS } from './layout.js';

export const POINTS = N * N;
export const QUIET_LIMIT = 100; // rule of this app: 50 moves each without a capture end the game (the larger army wins)
const PER_SIDE = 12;
const LEN = 4 * N; // points on one circuit (a crossing point counts twice)
const sideOf = (v) => (v === 1 ? 0 : v === 2 ? 1 : -1);

export const encodeMove = (from, to) => from * POINTS + to;
export function decodeMove(move) {
  return { from: Math.floor(move / POINTS), to: move % POINTS };
}

export function initialState() {
  const board = Array(POINTS).fill(0);
  for (let i = 0; i < 2 * N; i++) { board[i] = 2; board[POINTS - 1 - i] = 1; }
  return { board, currentPlayer: 0, gameOver: false, winner: null, reason: 'none', plies: 0, quiet: 0 };
}

const neighbours = Array.from({ length: POINTS }, (_, i) => {
  const r = Math.floor(i / N), c = i % N;
  const out = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if ((dr || dc) && r + dr >= 0 && r + dr < N && c + dc >= 0 && c + dc < N) out.push((r + dr) * N + c + dc);
  }
  return out;
});

/** Where each point lies on the circuits: [circuit, position] pairs (a crossing point of a circuit has two). */
const onCircuits = Array.from({ length: POINTS }, () => []);
CIRCUITS.forEach((circuit, k) => circuit.points.forEach((p, j) => onCircuits[p].push([k, j])));

/**
 * Walks from `from` along every circuit through it, both ways, and calls found(to, route) for each enemy piece it can
 * capture. The path runs over empty points (and over the starting point, which the moving piece has left) and must pass
 * at least one loop before it lands. route: [{ p, around? }] from the start to the captured piece; `around` is the corner
 * a loop turns round on the way to p. Stops early when found returns true.
 */
function walkCaptures(board, from, found) {
  const side = sideOf(board[from]);
  for (const [k, j0] of onCircuits[from]) {
    const { points, loops } = CIRCUITS[k];
    for (const dir of [1, -1]) {
      const route = [{ p: from }];
      let loopsPassed = 0;
      for (let t = 1, j = j0; t < LEN; t++) {
        const prev = j;
        j = (j + dir + LEN) % LEN;
        const loop = loops[dir === 1 ? j : prev]; // the loop between two neighbouring positions, if any
        if (loop !== undefined) loopsPassed++;
        const p = points[j];
        route.push(loop !== undefined ? { p, around: loop } : { p });
        if (p === from || board[p] === 0) continue;
        if (sideOf(board[p]) !== side && loopsPassed > 0 && found(p, route)) return;
        break; // any piece ends the path
      }
    }
  }
}

function capturesFrom(board, from) {
  const out = new Set();
  walkCaptures(board, from, (to) => { out.add(to); });
  return out;
}

function canCapture(board, from, to) {
  let ok = false;
  walkCaptures(board, from, (p) => (ok = p === to));
  return ok;
}

/**
 * The route a capture takes (the shortest one, if there are several), for drawing it: [{ p, around? }].
 * null for a step or an impossible move.
 */
export function captureRoute(state, move) {
  const { from, to } = decodeMove(move);
  if (!isLegalMove(state, move) || state.board[to] === 0) return null;
  let best = null;
  walkCaptures(state.board, from, (p, route) => {
    if (p === to && (!best || route.length < best.length)) best = route.map((x) => ({ ...x }));
    return false;
  });
  return best;
}

function movesOf(board, player) {
  const out = [];
  for (let i = 0; i < POINTS; i++) {
    if (sideOf(board[i]) !== player) continue;
    for (const n of neighbours[i]) if (board[n] === 0) out.push(encodeMove(i, n));
    for (const to of capturesFrom(board, i)) out.push(encodeMove(i, to));
  }
  return out;
}

export function legalMoves(state) {
  if (state.gameOver) return [];
  return movesOf(state.board, state.currentPlayer).sort((a, b) => a - b);
}

/** The same answer as legalMoves(state).includes(move), checked directly. */
export function isLegalMove(state, move) {
  if (state.gameOver || !Number.isInteger(move) || move < 0 || move >= POINTS * POINTS) return false;
  const { from, to } = decodeMove(move);
  const { board } = state;
  if (from === to || sideOf(board[from]) !== state.currentPlayer) return false;
  if (board[to] === 0) return neighbours[from].includes(to);
  if (sideOf(board[to]) === state.currentPlayer) return false;
  return canCapture(board, from, to);
}

const count = (board, v) => board.reduce((n, x) => n + (x === v ? 1 : 0), 0);

/** The game ends without a winner by capture: the larger army wins, equal armies draw. */
const byCount = (board) => {
  const a = count(board, 1), b = count(board, 2);
  return a > b ? 0 : b > a ? 1 : 'draw';
};

function hasMove(board, player) {
  for (let i = 0; i < POINTS; i++) {
    if (sideOf(board[i]) !== player) continue;
    if (neighbours[i].some((n) => board[n] === 0)) return true;
    if (capturesFrom(board, i).size > 0) return true;
  }
  return false;
}

function play(state, move) {
  const p = state.currentPlayer;
  const { from, to } = decodeMove(move);
  const board = [...state.board];
  const captured = board[to] !== 0 ? 1 : 0;
  board[to] = board[from];
  board[from] = 0;
  const plies = state.plies + 1;
  const quiet = captured ? 0 : state.quiet + 1;
  const next = 1 - p;

  let winner = null, reason = 'none';
  if (count(board, p === 0 ? 2 : 1) === 0) { winner = p; reason = 'all'; }
  else if (quiet >= QUIET_LIMIT) { winner = byCount(board); reason = 'quiet'; }
  else if (!hasMove(board, next)) { winner = byCount(board); reason = 'stuck'; }
  const gameOver = winner !== null;
  return {
    newState: { board, currentPlayer: gameOver ? p : next, gameOver, winner, reason, plies, quiet },
    meta: { player: p, move, from, to, captured, taken: captured ? [to] : [], reason },
  };
}

export function applyMove(state, move) {
  if (!isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player: state.currentPlayer, move } };
  return play(state, move);
}

export const pieces = (state) => state.board;
/** Pieces left on the board. */
export const scores = (state) => [count(state.board, 1), count(state.board, 2)];

export function checkInvariants(state) {
  const errors = [];
  if (state.board.length !== POINTS || !state.board.every((v) => v === 0 || v === 1 || v === 2)) errors.push('36 points holding 0, 1 or 2');
  if (count(state.board, 1) > PER_SIDE || count(state.board, 2) > PER_SIDE) errors.push('at most 12 pieces a side');
  if (!state.gameOver && (count(state.board, 1) === 0 || count(state.board, 2) === 0)) errors.push('a side without pieces has lost');
  return errors;
}

// How good a position is for player 0: the armies, then the captures each side has ready (the side to move gets to use
// its own first), then pieces on the corners, which no circuit passes and so can never be taken.
export function evaluate(state) {
  const { board } = state;
  if (state.gameOver) return state.winner === 0 ? 10000 : state.winner === 1 ? -10000 : 0;
  let score = (count(board, 1) - count(board, 2)) * 100;
  const threats = [0, 0];
  for (let i = 0; i < POINTS; i++) {
    const s = sideOf(board[i]);
    if (s >= 0) threats[s] += capturesFrom(board, i).size;
  }
  const mover = state.currentPlayer;
  score += (threats[0] - threats[1]) * 6 + (mover === 0 ? 1 : -1) * Math.min(threats[mover], 1) * 40;
  for (const c of [0, N - 1, POINTS - N, POINTS - 1]) score += board[c] === 1 ? 4 : board[c] === 2 ? -4 : 0;
  return score;
}

const trusted = { legalMoves, applyMove: play, evaluate };
export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove(trusted, state, level, rng);
}
