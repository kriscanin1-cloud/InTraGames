// Hnefatafl, Copenhagen rules (11 x 11), the tournament rules of today's tafl players.
// Player 0: the 24 attackers (move first). Player 1: the 12 defenders and their king.
// board[i]: 0 empty, 1 attacker, 2 defender, 3 king (square i, see layout.js).
// A move: from * 121 + to, a piece sliding like a rook. Only the king may stop on the throne (f6) and the corners;
// every piece may pass over the empty throne.
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';
import { N, THRONE, CORNERS } from './layout.js';

export const SQUARES = N * N;
export const QUIET_LIMIT = 200; // rule of this app: 100 moves each without a capture is a draw
const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const isCorner = (i) => i === 0 || i === 10 || i === 110 || i === 120;
const restricted = (i) => i === THRONE || isCorner(i);
const onEdge = (i) => { const r = Math.floor(i / N), c = i % N; return r === 0 || c === 0 || r === N - 1 || c === N - 1; };
const step = (i, [dr, dc]) => { const r = Math.floor(i / N) + dr, c = (i % N) + dc; return r >= 0 && r < N && c >= 0 && c < N ? r * N + c : -1; };
const sideOf = (v) => (v === 1 ? 0 : v === 2 || v === 3 ? 1 : -1);

export const encodeMove = (from, to) => from * SQUARES + to;
export function decodeMove(move) {
  return { from: Math.floor(move / SQUARES), to: move % SQUARES };
}

const START_ATTACKERS = [3, 4, 5, 6, 7, 16, 33, 44, 55, 66, 77, 56, 43, 54, 65, 76, 87, 64, 113, 114, 115, 116, 117, 104];
const START_DEFENDERS = [38, 48, 49, 50, 58, 59, 61, 62, 70, 71, 72, 82];

export function initialState() {
  const board = Array(SQUARES).fill(0);
  for (const i of START_ATTACKERS) board[i] = 1;
  for (const i of START_DEFENDERS) board[i] = 2;
  board[THRONE] = 3;
  return { board, currentPlayer: 0, gameOver: false, winner: null, reason: null, plies: 0, quiet: 0, reps: positionKey(board, 0) };
}

/** Two numbers below 1,000,000 that identify a position (pieces and side to move): repetitions are counted with them. */
export function positionKey(board, player) {
  let a = 2166136261, b = 5381;
  for (let i = 0; i < SQUARES; i++) {
    a = Math.imul(a ^ (board[i] + 1), 16777619) >>> 0;
    b = (Math.imul(b, 33) + board[i] * 7 + i) >>> 0;
  }
  return [(a ^ player) % 1000000, (b + player * 131) % 1000000];
}

function movesFrom(board, from, out) {
  const king = board[from] === 3;
  for (const d of DIRS) {
    for (let to = step(from, d); to >= 0; to = step(to, d)) {
      if (board[to] !== 0) break;
      if (!restricted(to) || king) out.push(encodeMove(from, to));
      // the empty throne can be passed by anyone; a corner ends the line anyway
    }
  }
}

function movesOf(board, player) {
  const out = [];
  for (let i = 0; i < SQUARES; i++) if (sideOf(board[i]) === player) movesFrom(board, i, out);
  return out;
}

function hasMove(board, player) {
  for (let i = 0; i < SQUARES; i++) {
    if (sideOf(board[i]) !== player) continue;
    for (const d of DIRS) {
      for (let to = step(i, d); to >= 0 && board[to] === 0; to = step(to, d)) if (!restricted(to) || board[i] === 3) return true;
    }
  }
  return false;
}

export function legalMoves(state) {
  if (state.gameOver) return [];
  return movesOf(state.board, state.currentPlayer).sort((a, b) => a - b);
}
/** The same answer as legalMoves(state).includes(move), without listing every move: the online check calls it a lot. */
export function isLegalMove(state, move) {
  if (state.gameOver || !Number.isInteger(move) || move < 0 || move >= SQUARES * SQUARES) return false;
  const { from, to } = decodeMove(move);
  const { board } = state;
  if (from === to || sideOf(board[from]) !== state.currentPlayer || board[to] !== 0) return false;
  if (restricted(to) && board[from] !== 3) return false;
  const fr = Math.floor(from / N), fc = from % N, tr = Math.floor(to / N), tc = to % N;
  if (fr !== tr && fc !== tc) return false;
  const d = [Math.sign(tr - fr), Math.sign(tc - fc)];
  for (let i = step(from, d); i !== to; i = step(i, d)) if (board[i] !== 0) return false;
  return true;
}

/** Is square i hostile to a piece of `side` (an empty restricted square that helps capture it)? */
function hostileTo(board, i, side) {
  if (isCorner(i)) return true;
  if (i === THRONE) return side === 0 || board[THRONE] === 0; // always to attackers, to defenders only when empty
  return false;
}
/** Does square i close a capture of an enemy of `side`: a piece of `side` (the king included), or a hostile square. */
const closes = (board, i, side, victimSide) => (i >= 0 && (sideOf(board[i]) === side || hostileTo(board, i, victimSide)));

/** Pieces taken by the piece of `side` that has just arrived on `to`: custodial captures, then shieldwalls. */
function captures(board, to, side) {
  const enemy = 1 - side;
  const taken = new Set();
  for (const d of DIRS) {
    const n = step(to, d);
    if (n < 0 || sideOf(board[n]) !== enemy || board[n] === 3) continue; // the king is never taken this way
    if (closes(board, step(n, d), side, enemy)) taken.add(n);
  }
  if (onEdge(to)) for (const i of shieldwall(board, to, side)) taken.add(i);
  return [...taken];
}

/**
 * Shieldwall: a row of two or more enemy pieces along the edge, bracketed at both ends (a corner may be one end) and
 * with a piece of `side` directly in front of each of them, is taken by the flanking move to `to`. A king in the row
 * stays on the board.
 */
function shieldwall(board, to, side) {
  const enemy = 1 - side;
  const r = Math.floor(to / N), c = to % N;
  const out = [];
  // which edge `to` is on decides the direction of the row and what "in front" means
  const edges = [];
  if (r === 0) edges.push({ along: [[0, 1], [0, -1]], inward: [1, 0] });
  if (r === N - 1) edges.push({ along: [[0, 1], [0, -1]], inward: [-1, 0] });
  if (c === 0) edges.push({ along: [[1, 0], [-1, 0]], inward: [0, 1] });
  if (c === N - 1) edges.push({ along: [[1, 0], [-1, 0]], inward: [0, -1] });
  for (const { along, inward } of edges) {
    for (const d of along) {
      const row = [];
      let i = step(to, d);
      while (i >= 0 && sideOf(board[i]) === enemy) {
        const front = step(i, inward);
        if (front < 0 || sideOf(board[front]) !== side) { row.length = 0; i = -1; break; }
        row.push(i);
        i = step(i, d);
      }
      if (row.length < 2 || i < 0) continue;
      if (sideOf(board[i]) === side || isCorner(i)) out.push(...row.filter((x) => board[x] !== 3));
    }
  }
  return out;
}

/** The king is taken when attackers stand on all four sides, or on three when the fourth is the throne. Never on the edge. */
function kingTaken(board, king) {
  if (onEdge(king)) return false;
  return DIRS.every((d) => { const n = step(king, d); return board[n] === 1 || (n === THRONE && board[THRONE] === 0); });
}

/** Encirclement: no defender (king included) can reach the edge without passing an attacker. */
function encircled(board) {
  const seen = new Uint8Array(SQUARES);
  const stack = [];
  for (let i = 0; i < SQUARES; i++) if (sideOf(board[i]) === 1) { seen[i] = 1; stack.push(i); }
  while (stack.length) {
    const i = stack.pop();
    if (onEdge(i)) return false;
    for (const d of DIRS) {
      const n = step(i, d);
      if (n >= 0 && !seen[n] && board[n] !== 1) { seen[n] = 1; stack.push(n); }
    }
  }
  return true;
}

/**
 * Exit fort: the king stands on the edge, can move, and the defenders around him can never be captured. Checked
 * conservatively: the king's free space must be closed off by defenders and the edge only, and each of those
 * defenders must be covered on both lines (row and column) by the edge, the king's space or another defender of the
 * fort (which then has to be covered the same way), and on the edge also in front, so that neither a normal capture
 * nor a shieldwall can ever start.
 */
function exitFort(board, king) {
  if (!onEdge(king)) return false;
  const space = new Set([king]);
  const wall = new Set();
  const stack = [king];
  while (stack.length) {
    const i = stack.pop();
    for (const d of DIRS) {
      const n = step(i, d);
      if (n < 0 || space.has(n)) continue;
      if (board[n] === 0) { if (n === THRONE || isCorner(n)) return false; space.add(n); stack.push(n); }
      else if (board[n] === 2) wall.add(n);
      else return false; // an attacker touches the king's space
    }
  }
  if (space.size < 2) return false; // the king must be able to move
  // every defender the fort relies on must itself be covered; a defender that covers another joins the fort
  const fort = new Set(wall);
  const queue = [...wall];
  const cover = (a, b) => {
    for (const i of [a, b]) if (i < 0 || (space.has(i) && i !== THRONE) || fort.has(i)) return true;
    for (const i of [a, b]) if (board[i] === 2) { fort.add(i); queue.push(i); return true; }
    return false;
  };
  while (queue.length) {
    const w = queue.pop();
    if (!cover(step(w, [-1, 0]), step(w, [1, 0]))) return false;
    if (!cover(step(w, [0, -1]), step(w, [0, 1]))) return false;
    if (onEdge(w)) {
      // a shieldwall needs an attacker in front of every piece of the row: a covered front rules it out
      const r = Math.floor(w / N), c = w % N;
      const inward = r === 0 ? [1, 0] : r === N - 1 ? [-1, 0] : c === 0 ? [0, 1] : [0, -1];
      const front = step(w, inward);
      if (!cover(front, front)) return false;
    }
  }
  return true;
}

function play(state, move) {
  const p = state.currentPlayer;
  const { from, to } = decodeMove(move);
  const board = [...state.board];
  board[to] = board[from];
  board[from] = 0;
  const taken = captures(board, to, p);
  for (const i of taken) board[i] = 0;
  const king = board.indexOf(3);
  const plies = state.plies + 1;
  const quiet = taken.length ? 0 : state.quiet + 1;
  const next = 1 - p;

  let winner = null, reason = null;
  if (p === 1 && isCorner(to) && board[to] === 3) { winner = 1; reason = 'corner'; }
  else if (p === 0 && DIRS.some((d) => step(king, d) === to) && kingTaken(board, king)) { winner = 0; reason = 'king'; }
  else if (p === 0 && encircled(board)) { winner = 0; reason = 'ring'; }
  else if (p === 1 && exitFort(board, king)) { winner = 1; reason = 'fort'; }
  else if (!hasMove(board, next)) { winner = p; reason = 'stuck'; }

  // repetitions: positions since the last capture; the third time a position appears the defenders lose
  const key = positionKey(board, next);
  const reps = taken.length ? key : [...(state.reps ?? []), ...key];
  if (winner === null) {
    let seen = 0;
    for (let k = 0; k < reps.length; k += 2) if (reps[k] === key[0] && reps[k + 1] === key[1]) seen++;
    if (seen >= 3) { winner = 0; reason = 'repeat'; }
    else if (quiet >= QUIET_LIMIT) { winner = 'draw'; reason = 'quiet'; }
  }
  const gameOver = winner !== null;
  return {
    newState: { board, currentPlayer: gameOver ? p : next, gameOver, winner, reason, plies, quiet, reps },
    meta: { player: p, move, from, to, captured: taken.length, taken, reason },
  };
}

export function applyMove(state, move) {
  if (!isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player: state.currentPlayer, move } };
  return play(state, move);
}

export const pieces = (state) => state.board;
/** Pieces on the board: attackers, and defenders with their king. */
export const scores = (state) => [state.board.filter((v) => v === 1).length, state.board.filter((v) => v === 2 || v === 3).length];

export function checkInvariants(state) {
  const errors = [];
  if (state.board.filter((v) => v === 3).length !== 1 && !(state.gameOver && state.reason === 'king')) errors.push('exactly one king');
  if (state.board.filter((v) => v === 1).length > 24) errors.push('at most 24 attackers');
  if (state.board.filter((v) => v === 2).length > 12) errors.push('at most 12 defenders');
  for (const i of [THRONE, ...CORNERS]) if (state.board[i] !== 0 && state.board[i] !== 3) errors.push('only the king stands on the throne or a corner');
  return errors;
}

/** Squares from which the king has a free straight line to a corner. */
function cornerLines(board, king) {
  let lines = 0;
  for (const d of DIRS) {
    let i = step(king, d);
    while (i >= 0 && board[i] === 0) { if (isCorner(i)) { lines++; break; } i = step(i, d); }
    if (i >= 0 && isCorner(i) && board[i] === 0) lines += 0;
  }
  return lines;
}

// How good a position is for the attackers (player 0).
export function evaluate(state) {
  const { board } = state;
  const king = board.indexOf(3);
  if (king < 0) return 1000;
  let att = 0, def = 0;
  for (const v of board) { if (v === 1) att++; else if (v === 2) def++; }
  let score = att * 10 - def * 18;
  // the king next to attackers is in danger; free lines to a corner are deadly for the attackers
  for (const d of DIRS) { const n = step(king, d); if (n >= 0 && board[n] === 1) score += 9; }
  const direct = cornerLines(board, king);
  score -= direct * (state.currentPlayer === 1 ? 400 : 120);
  // two-move escapes: squares the king reaches in one move that see a corner
  let routes = 0;
  for (const d of DIRS) {
    for (let i = step(king, d); i >= 0 && board[i] === 0; i = step(i, d)) if (cornerLines(board, i) > 0) routes++;
  }
  score -= routes * 25;
  // attackers guarding the corners (on the squares diagonally next to them) close the escape routes
  for (const g of [12, 20, 100, 108]) if (board[g] === 1) score += 6;
  // the king's distance from the centre: out on the board he is closer to a corner
  const kr = Math.floor(king / N), kc = king % N;
  score -= (Math.abs(kr - 5) + Math.abs(kc - 5)) * 2;
  return score;
}

const trusted = { legalMoves, applyMove: play, evaluate };
export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove(trusted, state, level, rng);
}
