// Rithmomachia (the philosophers' game): pure rules. The board is 8 files by 16 ranks (see layout.js); square i = row * 8 + column,
// row 0 at the top. board[i]: 0 empty, otherwise kind * 10 + player; num[i]: the number written on the piece (0 on an empty square).
// Kinds: 1 round, 2 triangle, 3 square, 4 pyramid. Player 0 plays the evens (bottom, moves first), player 1 the odds (top).
// A move is from * 128 + to. Movement (pieces leap, so only the target square matters; it may be empty, or hold an enemy piece
// of the same number, which is a capture by meeting):
//   round: one square diagonally    triangle: exactly two squares straight    square: exactly three squares straight
//   pyramid: as a round, a triangle or a square
// After a move, the piece that moved captures (and they are removed from the board):
//   meeting:  it lands on an enemy piece with the same number
//   assault:  in a straight line, with only empty squares between it and an enemy piece (at least one), its number times the
//             count of empty squares equals the number of that enemy piece
//   ambush:   with another piece of its own, the two numbers add up to an enemy piece's number, and both could move onto that piece
//   siege:    an enemy piece next to it has all four neighbours on the board filled by pieces of the mover
// The first player who has captured WIN_CAPTURES pieces wins ("de corpore"); a player who cannot move loses;
// QUIET_LIMIT plies without a capture are a draw (a rule of this app). The classic "proper victories" (progressions) are not used.
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';

export const COLS = 8, ROWS = 16;
export const WIN_CAPTURES = 8;
export const QUIET_LIMIT = 100;
export const ROUND = 1, TRIANGLE = 2, SQUARE = 3, PYRAMID = 4;
export const code = (kind, player) => kind * 10 + player;
export const kindOf = (v) => Math.floor(v / 10);
export const ownerOf = (v) => v % 10;
export const encodeMove = (from, to) => from * 128 + to;
export const decodeMove = (move) => ({ from: Math.floor(move / 128), to: move % 128 });
const rowOf = (i) => Math.floor(i / COLS);
const colOf = (i) => i % COLS;
const sq = (r, c) => (r >= 0 && r < ROWS && c >= 0 && c < COLS ? r * COLS + c : -1);
const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

// Evens (player 0, bottom): the king is the pyramid 91. Odds (player 1, top): the pyramid 190.
// Each side: back rank squares and the pyramid, middle rank triangles, front rank rounds, from the left of the board.
const SETUP = [
  { back: [[3, 289], [3, 169], [3, 81], [4, 91], [3, 153], [3, 45], [3, 25], [3, 15]], mid: [72, 42, 20, 6, 81, 49, 25, 9], front: [64, 36, 16, 4, 8, 6, 4, 2] },
  { back: [[3, 361], [3, 225], [3, 121], [4, 190], [3, 120], [3, 66], [3, 49], [3, 28]], mid: [100, 64, 36, 16, 90, 56, 30, 12], front: [81, 49, 25, 9, 9, 7, 5, 3] },
];

export function initialState() {
  const board = Array(COLS * ROWS).fill(0), num = Array(COLS * ROWS).fill(0);
  const put = (r, c, kind, p, n) => { board[sq(r, c)] = code(kind, p); num[sq(r, c)] = n; };
  for (const p of [0, 1]) {
    const rows = p === 0 ? [15, 14, 13] : [0, 1, 2]; // back, middle, front
    SETUP[p].back.forEach(([kind, n], c) => put(rows[0], c, kind, p, n));
    SETUP[p].mid.forEach((n, c) => put(rows[1], c, TRIANGLE, p, n));
    SETUP[p].front.forEach((n, c) => put(rows[2], c, ROUND, p, n));
  }
  return { board, num, cap: [0, 0], currentPlayer: 0, gameOver: false, winner: null, quiet: 0, plies: 0 };
}

const shapesOf = (kind) => (kind === PYRAMID ? [ROUND, TRIANGLE, SQUARE] : [kind]);

/** The squares a piece of `kind` on `from` can move onto, whatever stands there. */
function targets(kind, from) {
  const r = rowOf(from), c = colOf(from), out = [];
  for (const shape of shapesOf(kind)) {
    if (shape === ROUND) DIAG.forEach(([dr, dc]) => out.push(sq(r + dr, c + dc)));
    else ORTH.forEach(([dr, dc]) => out.push(sq(r + dr * (shape === TRIANGLE ? 2 : 3), c + dc * (shape === TRIANGLE ? 2 : 3))));
  }
  return [...new Set(out.filter((t) => t >= 0))];
}
const canReach = (kind, from, to) => targets(kind, from).includes(to);

function movesOf(board, num, p) {
  const out = [];
  for (let i = 0; i < board.length; i++) {
    const v = board[i];
    if (!v || ownerOf(v) !== p) continue;
    for (const to of targets(kindOf(v), i)) {
      if (!board[to] || (ownerOf(board[to]) !== p && num[to] === num[i])) out.push(encodeMove(i, to));
    }
  }
  return out.sort((a, b) => a - b);
}

export function legalMoves(state) {
  if (state.gameOver) return [];
  return movesOf(state.board, state.num, state.currentPlayer);
}
export const isLegalMove = (state, move) => Number.isInteger(move) && legalMoves(state).includes(move);

/** Enemy pieces captured by the piece that has just arrived on `to` (not counting a meeting, which is decided by the move). */
export function capturesBy(board, num, to) {
  const v = board[to], p = ownerOf(v), n = num[to], kind = kindOf(v), r = rowOf(to), c = colOf(to);
  const taken = new Set();
  const enemy = (i) => i >= 0 && board[i] && ownerOf(board[i]) !== p;
  // assault
  for (const [dr, dc] of ORTH) {
    let empties = 0;
    for (let k = 1; ; k++) {
      const i = sq(r + dr * k, c + dc * k);
      if (i < 0) break;
      if (board[i] === 0) { empties++; continue; }
      if (enemy(i) && empties >= 1 && n * empties === num[i]) taken.add(i);
      break;
    }
  }
  // ambush
  const reachable = targets(kind, to).filter(enemy);
  for (const e of reachable) {
    for (let f = 0; f < board.length; f++) {
      if (f === to || !board[f] || ownerOf(board[f]) !== p) continue;
      if (n + num[f] === num[e] && canReach(kindOf(board[f]), f, e)) { taken.add(e); break; }
    }
  }
  // siege
  for (const [dr, dc] of ORTH) {
    const e = sq(r + dr, c + dc);
    if (!enemy(e)) continue;
    const er = rowOf(e), ec = colOf(e);
    const ring = ORTH.map(([a, b]) => sq(er + a, ec + b));
    if (ring.every((i) => i >= 0 && board[i] && ownerOf(board[i]) === p)) taken.add(e);
  }
  return [...taken].sort((a, b) => a - b);
}

export function applyMove(state, move) {
  const p = state.currentPlayer;
  if (!isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player: p, move } };
  const { from, to } = decodeMove(move);
  const board = state.board.slice(), num = state.num.slice();
  const taken = new Set();
  if (board[to]) taken.add(to); // meeting
  board[to] = board[from]; num[to] = num[from];
  board[from] = 0; num[from] = 0;
  for (const i of capturesBy(board, num, to)) taken.add(i);
  for (const i of taken) { board[i] = i === to ? board[i] : 0; num[i] = i === to ? num[i] : 0; }
  const captured = taken.size;
  const cap = state.cap.slice(); cap[p] += captured;
  const quiet = captured ? 0 : state.quiet + 1;
  const next = 1 - p;
  let winner = null;
  if (cap[p] >= WIN_CAPTURES) winner = p;
  else if (movesOf(board, num, next).length === 0) winner = p;
  else if (quiet >= QUIET_LIMIT) winner = 'draw';
  const gameOver = winner !== null;
  return {
    newState: { board, num, cap, currentPlayer: gameOver ? p : next, gameOver, winner, quiet, plies: state.plies + 1 },
    meta: { player: p, move, from, to, captured, taken: [...taken].filter((i) => i !== to).length },
  };
}

export const pieces = (state) => state.board;
export const pieceText = (state) => state.num.map((n) => (n ? String(n) : ''));
export const scores = (state) => state.cap;
export const TOTAL_PIECES = 48;

// How good a position is for player 0: captures dominate, then the pieces that are attacked or that attack.
export function evaluate(state) {
  let score = (state.cap[0] - state.cap[1]) * 1000;
  for (let i = 0; i < state.board.length; i++) {
    const v = state.board[i];
    if (!v) continue;
    const p = ownerOf(v);
    const advance = p === 0 ? 15 - rowOf(i) : rowOf(i);
    let s = advance * 25;
    if (kindOf(v) === PYRAMID) s += 40;
    score += p === 0 ? s : -s;
  }
  // capturing chances: moves of each side that would take something right now
  for (const p of [0, 1]) {
    let chances = 0;
    for (const m of movesOf(state.board, state.num, p)) {
      const { from, to } = decodeMove(m);
      const board = state.board.slice(), num = state.num.slice();
      const meeting = board[to] ? 1 : 0;
      board[to] = board[from]; num[to] = num[from]; board[from] = 0; num[from] = 0;
      chances += meeting + capturesBy(board, num, to).length;
    }
    const bonus = chances * (p === state.currentPlayer ? 500 : 300);
    score += p === 0 ? bonus : -bonus;
  }
  return score;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}

export function checkInvariants(state) {
  const errors = [];
  let count = 0;
  state.board.forEach((v, i) => {
    if (v) count++;
    if (Boolean(v) !== Boolean(state.num[i])) errors.push(`square ${i}: piece and number disagree`);
  });
  if (count + state.cap[0] + state.cap[1] !== TOTAL_PIECES) errors.push('pieces on the board plus captured must be 48');
  return errors;
}
