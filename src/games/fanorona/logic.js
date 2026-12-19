// Fanorona: pure rules. Player 0 is White (starts, lower half), player 1 Black.
// board[i]: 0 empty, 1 white, 2 black (45 points, see layout.js).
// A move is one number:
//   100 + ((from * 45 + to) * 3 + kind)   one step; kind 0 = no capture (paika), 1 = capture by approach, 2 = by withdrawal
//   99                                    stop a capturing sequence that could go on
// After a capture the same piece may capture again (state.chain): never in the same direction twice in a row, never
// onto a point it has already stood on this turn. The player may also stop.
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';
import { W, H, directions } from './layout.js';

export const POINTS = W * H;
export const STOP_MOVE = 99;
export const QUIET_LIMIT = 100; // rule of this app: 50 moves each without a capture is a draw
export const PAIKA = 0, APPROACH = 1, WITHDRAWAL = 2;

export const encodeStep = (from, to, kind) => 100 + (from * POINTS + to) * 3 + kind;
const delta = ([dr, dc]) => dr * W + dc;
const onBoard = (i, [dr, dc]) => { const r = Math.floor(i / W) + dr, c = (i % W) + dc; return r >= 0 && r < H && c >= 0 && c < W; };
const dirOf = (from, to) => [Math.sign(Math.floor(to / W) - Math.floor(from / W)), Math.sign((to % W) - (from % W))];
const DIRS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const dirIndex = (d) => DIRS.findIndex(([a, b]) => a === d[0] && b === d[1]);

/** What a move means. `mark`: the first piece a capture would take (tapped to choose between approach and withdrawal). */
export function decodeMove(move) {
  if (move === STOP_MOVE) return { from: null, to: null, stop: true };
  const n = move - 100;
  const kind = n % 3, pair = (n - kind) / 3;
  const from = Math.floor(pair / POINTS), to = pair % POINTS;
  const d = dirOf(from, to);
  const mark = kind === APPROACH ? to + delta(d) : kind === WITHDRAWAL ? from - delta(d) : null;
  return { from, to, kind, mark };
}

export function initialState() {
  const board = Array(POINTS).fill(0);
  for (let i = 0; i < 2 * W; i++) board[i] = 2;            // rows 5 and 4: Black
  for (let i = 3 * W; i < POINTS; i++) board[i] = 1;       // rows 2 and 1: White
  [2, 1, 2, 1, 0, 2, 1, 2, 1].forEach((v, c) => { board[2 * W + c] = v; }); // row 3: a3 black, b3 white ... e3 empty
  return { board, currentPlayer: 0, chain: null, gameOver: false, winner: null, plies: 0, quiet: 0 };
}

/** Capturing steps of the piece on `from`, leaving out one direction and the points already visited. */
function capturesFrom(board, from, avoidDir = -1, visited = []) {
  const me = board[from];
  const enemy = 3 - me;
  const out = [];
  for (const d of directions(from)) {
    const to = from + delta(d);
    if (board[to] !== 0 || dirIndex(d) === avoidDir || visited.includes(to)) continue;
    if (onBoard(to, d) && board[to + delta(d)] === enemy) out.push(encodeStep(from, to, APPROACH));
    const back = [-d[0], -d[1]];
    if (onBoard(from, back) && board[from + delta(back)] === enemy) out.push(encodeStep(from, to, WITHDRAWAL));
  }
  return out;
}

function movesOf(board, player) {
  const me = player + 1;
  const captures = [];
  const paika = [];
  for (let i = 0; i < POINTS; i++) {
    if (board[i] !== me) continue;
    captures.push(...capturesFrom(board, i));
    for (const d of directions(i)) if (board[i + delta(d)] === 0) paika.push(encodeStep(i, i + delta(d), PAIKA));
  }
  return (captures.length ? captures : paika).sort((a, b) => a - b); // capturing is compulsory
}

export function legalMoves(state) {
  if (state.gameOver) return [];
  if (state.chain) {
    const { at, visited, dir } = state.chain;
    return [STOP_MOVE, ...capturesFrom(state.board, at, dir, visited)].sort((a, b) => a - b);
  }
  return movesOf(state.board, state.currentPlayer);
}
export const isLegalMove = (state, move) => legalMoves(state).includes(move);

export function applyMove(state, move) {
  const p = state.currentPlayer;
  if (!isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player: p, move } };
  const board = [...state.board];
  const plies = state.plies + 1;

  const endTurn = (quiet, meta) => {
    const next = 1 - p;
    const left = board.filter((v) => v === next + 1).length;
    let winner = null;
    if (left === 0 || movesOf(board, next).length === 0) winner = p; // all taken, or nothing left to move
    else if (quiet >= QUIET_LIMIT) winner = 'draw';
    const gameOver = winner !== null;
    return { newState: { board, currentPlayer: gameOver ? p : next, chain: null, gameOver, winner, plies, quiet }, meta };
  };

  if (move === STOP_MOVE) return endTurn(state.quiet, { player: p, move, stop: true, from: null, to: null, captured: 0, path: [] });

  const { from, to, kind } = decodeMove(move);
  const d = dirOf(from, to);
  board[to] = board[from];
  board[from] = 0;
  if (kind === PAIKA) return endTurn(state.quiet + 1, { player: p, move, from, to, captured: 0, path: [to] });

  // take the whole unbroken line of enemy pieces in front (approach) or behind (withdrawal)
  const step = kind === APPROACH ? d : [-d[0], -d[1]];
  const enemy = 2 - p;
  const taken = [];
  for (let i = (kind === APPROACH ? to : from) + delta(step), at = kind === APPROACH ? to : from; onBoard(at, step) && board[i] === enemy; at = i, i += delta(step)) {
    taken.push(i);
    board[i] = 0;
  }
  const meta = { player: p, move, from, to, kind, captured: taken.length, taken, path: [to] };
  const visited = [...(state.chain?.visited ?? [from]), to];
  const more = capturesFrom(board, to, dirIndex(d), visited);
  if (more.length && board.some((v) => v === enemy)) {
    // the same piece may go on capturing
    return { newState: { board, currentPlayer: p, chain: { at: to, visited, dir: dirIndex(d) }, gameOver: false, winner: null, plies, quiet: 0 }, meta };
  }
  return endTurn(0, meta);
}

export const pieces = (state) => state.board;
/** The score: pieces each player still has. */
export const scores = (state) => [state.board.filter((v) => v === 1).length, state.board.filter((v) => v === 2).length];

export function checkInvariants(state) {
  const [w, b] = scores(state);
  const errors = [];
  if (w > 22 || b > 22) errors.push('nobody has more than 22 pieces');
  if (state.chain && state.board[state.chain.at] !== state.currentPlayer + 1) errors.push('the chain belongs to a piece of the player to move');
  return errors;
}

// How good a position is for White (player 0): pieces first; a capture sequence still running counts a little for its owner.
export function evaluate(state) {
  const [w, b] = scores(state);
  let score = (w - b) * 10;
  if (state.chain) score += state.currentPlayer === 0 ? 3 : -3;
  return score;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}
