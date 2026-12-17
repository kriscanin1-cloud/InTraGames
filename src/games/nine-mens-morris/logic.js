// Nine Men's Morris: pure rules.
// board[i]: 0 empty, 1 = player 0, 2 = player 1 (24 points, see layout.js). hand[p] = pieces still to be placed.
// A move is one number:  0..23 place a piece on that point | 100 + from*24 + to  slide (or fly) | 1000 + point  remove an enemy piece.
// Closing a mill does not end the turn: the same player then makes a removal move (state.removing).
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';

export const POINTS = 24;
export const PIECES = 9;
export const QUIET_LIMIT = 80; // house rule: 40 moves each in the moving phase without a mill is a draw

const ring = (o, ...p) => p.map((i) => o + i);
export const MILLS = [
  ...[0, 8, 16].flatMap((o) => [ring(o, 0, 1, 2), ring(o, 2, 3, 4), ring(o, 4, 5, 6), ring(o, 6, 7, 0)]),
  [1, 9, 17], [3, 11, 19], [5, 13, 21], [7, 15, 23],
];
const millsAt = Array.from({ length: POINTS }, (_, i) => MILLS.filter((m) => m.includes(i)));

export const NEIGHBOURS = Array.from({ length: POINTS }, () => []);
for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) {
  const a = 8 * k + i, b = 8 * k + ((i + 1) % 8);
  NEIGHBOURS[a].push(b); NEIGHBOURS[b].push(a);
}
for (const i of [1, 3, 5, 7]) for (const k of [0, 1]) { NEIGHBOURS[8 * k + i].push(8 * (k + 1) + i); NEIGHBOURS[8 * (k + 1) + i].push(8 * k + i); }

export const encodePlace = (to) => to;
export const encodeSlide = (from, to) => 100 + from * POINTS + to;
export const encodeRemove = (point) => 1000 + point;
export function decodeMove(move) {
  if (move >= 1000) return { from: null, to: move - 1000, remove: true };
  if (move >= 100) return { from: Math.floor((move - 100) / POINTS), to: (move - 100) % POINTS };
  return { from: null, to: move };
}

export function initialState() {
  return { board: Array(POINTS).fill(0), hand: [PIECES, PIECES], removing: false, currentPlayer: 0, gameOver: false, winner: null, plies: 0, quiet: 0 };
}

const countOn = (board, v) => board.reduce((n, x) => n + (x === v ? 1 : 0), 0);
export const totalPieces = (state, p) => countOn(state.board, p + 1) + state.hand[p];
const inMill = (board, i) => millsAt[i].some((m) => m.every((j) => board[j] === board[i]));

/** Moves of a player in the placing or moving phase (not the removal step). */
function movesOf(board, hand, p) {
  const me = p + 1;
  const out = [];
  if (hand[p] > 0) {
    for (let i = 0; i < POINTS; i++) if (board[i] === 0) out.push(encodePlace(i));
    return out;
  }
  const flying = countOn(board, me) === 3;
  for (let from = 0; from < POINTS; from++) {
    if (board[from] !== me) continue;
    if (flying) { for (let to = 0; to < POINTS; to++) if (board[to] === 0) out.push(encodeSlide(from, to)); }
    else for (const to of NEIGHBOURS[from]) if (board[to] === 0) out.push(encodeSlide(from, to));
  }
  return out;
}

function removals(board, p) {
  const enemy = 2 - p;
  const all = [];
  for (let i = 0; i < POINTS; i++) if (board[i] === enemy) all.push(i);
  const loose = all.filter((i) => !inMill(board, i)); // pieces in a mill are protected, unless nothing else is left
  return (loose.length ? loose : all).map(encodeRemove);
}

export function legalMoves(state) {
  if (state.gameOver) return [];
  const p = state.currentPlayer;
  return state.removing ? removals(state.board, p) : movesOf(state.board, state.hand, p);
}
export const isLegalMove = (state, move) => legalMoves(state).includes(move);

// After a complete turn: has the opponent lost, or is it a draw?
function endTurn(board, hand, p, plies, quiet, extraMeta) {
  const next = 1 - p;
  const tmp = { board, hand };
  const lost = totalPieces(tmp, next) < 3 || movesOf(board, hand, next).length === 0;
  const draw = !lost && hand[0] === 0 && hand[1] === 0 && quiet >= QUIET_LIMIT;
  const gameOver = lost || draw;
  return {
    newState: { board, hand, removing: false, currentPlayer: gameOver ? p : next, gameOver, winner: lost ? p : draw ? 'draw' : null, plies, quiet },
    meta: extraMeta,
  };
}

export function applyMove(state, move) {
  const p = state.currentPlayer;
  if (!isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player: p, move } };
  const { from, to, remove } = decodeMove(move);
  const board = [...state.board];
  const hand = [...state.hand];
  const plies = state.plies + 1;

  if (remove) {
    board[to] = 0;
    return endTurn(board, hand, p, plies, 0, { player: p, move, from: null, to, removed: true, captured: 1, path: [] });
  }

  if (from === null) { board[to] = p + 1; hand[p]--; } else { board[to] = board[from]; board[from] = 0; }
  const mill = inMill(board, to);
  const meta = { player: p, move, from, to, captured: 0, mill, path: [to] };
  if (mill) {
    // the same player goes on: now they remove a piece
    return { newState: { board, hand, removing: true, currentPlayer: p, gameOver: false, winner: null, plies, quiet: 0 }, meta };
  }
  return endTurn(board, hand, p, plies, from === null ? 0 : state.quiet + 1, meta);
}

export const pieces = (state) => state.board;
/** Pieces each player still owns (on the board and in hand): the "score". */
export const scores = (state) => [totalPieces(state, 0), totalPieces(state, 1)];

export function checkInvariants(state) {
  const errors = [];
  if (state.board.length !== POINTS) errors.push('the board has 24 points');
  for (const p of [0, 1]) {
    if (state.hand[p] < 0) errors.push(`player ${p} has a negative hand`);
    if (totalPieces(state, p) > PIECES) errors.push(`player ${p} has more than ${PIECES} pieces`);
  }
  return errors;
}

// How good a position is for player 0. Material first (pieces owned, including those in hand), then freedom of movement and
// the pairs that are one piece short of a mill; a pending removal is worth almost a piece to the player who is about to take it.
export function evaluate(state) {
  const { board, hand } = state;
  let score = (totalPieces(state, 0) - totalPieces(state, 1)) * 10;
  let mobility = 0;
  for (let i = 0; i < POINTS; i++) {
    if (board[i] === 0) continue;
    const sign = board[i] === 1 ? 1 : -1;
    for (const j of NEIGHBOURS[i]) if (board[j] === 0) mobility += sign;
  }
  score += mobility * 0.5;
  for (const m of MILLS) {
    let a = 0, b = 0, empty = 0;
    for (const i of m) { if (board[i] === 1) a++; else if (board[i] === 2) b++; else empty++; }
    if (empty === 1 && b === 0 && a === 2) score += 3;
    if (empty === 1 && a === 0 && b === 2) score -= 3;
    if (a === 3) score += 1.5;
    if (b === 3) score -= 1.5;
  }
  if (state.removing) score += state.currentPlayer === 0 ? 8 : -8;
  void hand;
  return score;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}
