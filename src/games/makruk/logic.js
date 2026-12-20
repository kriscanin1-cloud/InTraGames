// Makruk (Thai chess): pure rules. board[i]: 0 empty, otherwise kind * 10 + player (see layout.js, a chess-like 8 x 8 board).
// Kinds: 1 bia (pawn), 2 met, 3 khon, 4 ma, 5 ruea, 6 khun (king). White (player 0) sits at the bottom and moves first.
// A move is from * 100 + to. There is no castling, no en passant, no double step and no choice in promotion.
//   khun: one square any way        met: one square diagonally        khon: one square diagonally or one straight ahead
//   ma: like a chess knight         ruea: like a rook                 bia: one square ahead, takes one square diagonally ahead
// A bia that reaches its sixth rank (rank 6 for White, rank 3 for Black) becomes a met.
// No move may leave one's own khun attacked. Checkmate wins; no legal move without check is a draw.
// The traditional counting rules are replaced by a draw after QUIET_LIMIT plies without a capture or a bia move
// (a rule of this app).
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';

export const N = 8;
export const QUIET_LIMIT = 64;
export const BIA = 1, MET = 2, KHON = 3, MA = 4, RUEA = 5, KHUN = 6;
export const code = (kind, player) => kind * 10 + player;
export const kindOf = (v) => Math.floor(v / 10);
export const ownerOf = (v) => v % 10;
export const encodeMove = (from, to) => from * 100 + to;
export const decodeMove = (move) => ({ from: Math.floor(move / 100), to: move % 100 });
const rowOf = (i) => Math.floor(i / N);
const colOf = (i) => i % N;
const sq = (r, c) => (r >= 0 && r < N && c >= 0 && c < N ? r * N + c : -1);

const ROOK = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const KNIGHT = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const forward = (player) => (player === 0 ? -1 : 1); // row change of a step ahead
/** Rank (1..8) of a row for a player: how far from their own side. */
const promotionRow = (player) => (player === 0 ? 2 : 5); // rank 6 for White is row 2; rank 3 for Black is row 5

export function initialState() {
  const board = Array(N * N).fill(0);
  const back0 = [RUEA, MA, KHON, MET, KHUN, KHON, MA, RUEA]; // White: khun on e1, met on d1
  const back1 = [RUEA, MA, KHON, KHUN, MET, KHON, MA, RUEA]; // Black: khun on d8, met on e8
  for (let c = 0; c < N; c++) {
    board[sq(7, c)] = code(back0[c], 0);
    board[sq(0, c)] = code(back1[c], 1);
    board[sq(5, c)] = code(BIA, 0);
    board[sq(2, c)] = code(BIA, 1);
  }
  return { board, currentPlayer: 0, gameOver: false, winner: null, quiet: 0, plies: 0 };
}

/** The squares the piece on `from` attacks (where it could capture), and its quiet moves, as { attacks, quiet }. */
function reach(board, from) {
  const v = board[from], p = ownerOf(v), kind = kindOf(v), r = rowOf(from), c = colOf(from);
  const attacks = [], quiet = [];
  const target = (to, captureOnly = false, quietOnly = false) => {
    if (to < 0) return;
    if (board[to] === 0) { if (!captureOnly) quiet.push(to); }
    else if (ownerOf(board[to]) !== p && !quietOnly) attacks.push(to);
  };
  const slide = (dirs) => {
    for (const [dr, dc] of dirs) for (let k = 1; ; k++) {
      const to = sq(r + dr * k, c + dc * k);
      if (to < 0) break;
      target(to);
      if (board[to]) break;
    }
  };
  if (kind === RUEA) slide(ROOK);
  else if (kind === MA) KNIGHT.forEach(([dr, dc]) => target(sq(r + dr, c + dc)));
  else if (kind === KHUN) [...ROOK, ...DIAG].forEach(([dr, dc]) => target(sq(r + dr, c + dc)));
  else if (kind === MET) DIAG.forEach(([dr, dc]) => target(sq(r + dr, c + dc)));
  else if (kind === KHON) { [...DIAG, [forward(p), 0]].forEach(([dr, dc]) => target(sq(r + dr, c + dc))); }
  else if (kind === BIA) {
    const f = forward(p);
    target(sq(r + f, c), false, true); // straight ahead: a quiet move only
    target(sq(r + f, c - 1), true);
    target(sq(r + f, c + 1), true);
  }
  // for the khon (and others) every reachable occupied square is a capture, and an empty one is a quiet move
  return { attacks, quiet };
}

/** Is square `s` attacked by any piece of `by`? (a bia attacks diagonally ahead only) */
function attacked(board, s, by) {
  for (let i = 0; i < N * N; i++) {
    const v = board[i];
    if (!v || ownerOf(v) !== by) continue;
    if (kindOf(v) === BIA) {
      const f = forward(by);
      if (rowOf(i) + f === rowOf(s) && Math.abs(colOf(i) - colOf(s)) === 1) return true;
      continue;
    }
    // temporarily treat s as occupied by an enemy so that it counts as a capture target
    const probe = board.slice(); probe[s] = code(KHUN, 1 - by);
    if (reach(probe, i).attacks.includes(s)) return true;
  }
  return false;
}

const khunOf = (board, p) => board.indexOf(code(KHUN, p));
export const inCheck = (board, p) => attacked(board, khunOf(board, p), 1 - p);

function applyToBoard(board, from, to) {
  const b = board.slice();
  const v = b[from], p = ownerOf(v);
  b[to] = v;
  b[from] = 0;
  if (kindOf(v) === BIA && rowOf(to) === promotionRow(p)) b[to] = code(MET, p);
  return b;
}

function movesOf(board, p) {
  const out = [];
  for (let i = 0; i < N * N; i++) {
    const v = board[i];
    if (!v || ownerOf(v) !== p) continue;
    const { attacks, quiet } = reach(board, i);
    for (const to of [...attacks, ...quiet]) {
      if (!inCheck(applyToBoard(board, i, to), p)) out.push(encodeMove(i, to));
    }
  }
  return out.sort((a, b) => a - b);
}

export function legalMoves(state) {
  if (state.gameOver) return [];
  return movesOf(state.board, state.currentPlayer);
}
export const isLegalMove = (state, move) => Number.isInteger(move) && legalMoves(state).includes(move);

export function applyMove(state, move) {
  const p = state.currentPlayer;
  if (!isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player: p, move } };
  const { from, to } = decodeMove(move);
  const captured = state.board[to] ? 1 : 0;
  const isBia = kindOf(state.board[from]) === BIA;
  const board = applyToBoard(state.board, from, to);
  const quiet = captured || isBia ? 0 : state.quiet + 1;
  const next = 1 - p;
  const hasMove = movesOf(board, next).length > 0;
  const check = inCheck(board, next);
  let winner = null;
  if (!hasMove) winner = check ? p : 'draw'; // checkmate, or stalemate (a draw)
  else if (quiet >= QUIET_LIMIT) winner = 'draw';
  const gameOver = winner !== null;
  return {
    newState: { board, currentPlayer: gameOver ? p : next, gameOver, winner, quiet, plies: state.plies + 1 },
    meta: { player: p, move, from, to, captured, check, promoted: isBia && kindOf(board[to]) === MET },
  };
}

export const pieces = (state) => state.board;

const VALUE = [0, 100, 150, 250, 300, 500, 0];
// How good a position is for player 0: material (ruea 5, ma 3, khon 2.5, met 1.5, bia 1), advanced bia, and a check.
export function evaluate(state) {
  let score = 0;
  state.board.forEach((v, i) => {
    if (!v) return;
    const p = ownerOf(v), kind = kindOf(v);
    const advance = p === 0 ? 7 - rowOf(i) : rowOf(i); // squares from the own back rank
    let s = VALUE[kind];
    if (kind === BIA) s += (advance - 2) * 8;
    else if (kind !== KHUN) s += Math.min(rowOf(i), 7 - rowOf(i), colOf(i), 7 - colOf(i)) * 3; // towards the centre
    score += p === 0 ? s : -s;
  });
  if (inCheck(state.board, 1)) score += 40;
  if (inCheck(state.board, 0)) score -= 40;
  return score;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}

export function checkInvariants(state) {
  const errors = [];
  for (const p of [0, 1]) {
    if (state.board.filter((v) => v === code(KHUN, p)).length !== 1) errors.push(`player ${p} must have exactly one khun`);
  }
  if (!state.gameOver && inCheck(state.board, 1 - state.currentPlayer)) errors.push('the side that has just moved is in check');
  return errors;
}
