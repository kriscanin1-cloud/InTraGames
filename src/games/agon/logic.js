// Agon (England, 1842): pure rules. board[i]: 0 empty, otherwise kind * 10 + player, kind 1 guard, 2 queen (see layout.js:
// 91 hexagonal cells, cell 0 is the throne). Player 0 moves first. This is the opening described as an alternative in the
// sources: the queens start on opposite corners of the outer ring, then the players place their six guards one per turn on any
// empty cell except the throne.
// A move is one number:
//   cell                   place a guard from the hand on that cell
//   from * 100 + to        step to an adjacent empty cell along the piece's own ring or one ring inward, never outward;
//                          only a queen may enter the throne; never into a gap between two enemy pieces in a straight line
//   10000 + cell           put back a captured piece: a guard on any empty cell of the outer ring, the queen on any empty
//                          cell (the queen first when both wait)
// A piece with enemy pieces on two opposite neighbouring cells is captured; its owner must spend the next turn putting it back.
// The first player with the queen on the throne and the six guards on the cells round it wins; a player who puts six guards
// round an empty throne loses. A player with no legal move loses; a game that runs 600 plies, or 60 plies without a capture,
// an inward step or a placement, is a draw (rules of this app).
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';
import { hex, THRONE, OUTER, AROUND_THRONE, RINGS } from './layout.js';

export const CELLS = hex.count;
export const GUARD = 1, QUEEN = 2;
export const GUARDS = 6;
export const QUIET_LIMIT = 60, MAX_PLIES = 600;
export const code = (kind, player) => kind * 10 + player;
export const kindOf = (v) => Math.floor(v / 10);
export const ownerOf = (v) => v % 10;
export const encodeStep = (from, to) => from * 100 + to;
export const encodeRelocate = (cell) => 10000 + cell;
export const decodeMove = (move) => {
  if (move >= 10000) return { from: null, to: move - 10000, relocate: true };
  if (move < 100) return { from: null, to: move };
  return { from: Math.floor(move / 100), to: move % 100 };
};

// the two corners of the outer ring that the queens start on: opposite, 15 cells apart
export const QUEEN_START = [OUTER[0], OUTER[15]];

export function initialState() {
  const board = Array(CELLS).fill(0);
  board[QUEEN_START[0]] = code(QUEEN, 0);
  board[QUEEN_START[1]] = code(QUEEN, 1);
  return { board, hand: [GUARDS, GUARDS], pg: [0, 0], pq: [0, 0], currentPlayer: 0, gameOver: false, winner: null, quiet: 0, plies: 0 };
}

/** Would a piece of `p` standing on `cell` sit between two enemy pieces in a straight line? */
function inGap(board, cell, p) {
  for (let d = 0; d < 3; d++) {
    const a = hex.neighbor(cell, d), b = hex.neighbor(cell, d + 3);
    if (a >= 0 && b >= 0 && board[a] && board[b] && ownerOf(board[a]) !== p && ownerOf(board[b]) !== p) return true;
  }
  return false;
}

/** The pieces of the enemy that a piece of `p` newly standing on `cell` captures. */
function capturedBy(board, cell, p) {
  const out = [];
  for (let d = 0; d < 6; d++) {
    const x = hex.neighbor(cell, d);
    if (x < 0 || !board[x] || ownerOf(board[x]) === p) continue;
    const beyond = hex.neighbor(x, d);
    if (beyond >= 0 && board[beyond] && ownerOf(board[beyond]) === p) out.push(x);
  }
  return out;
}

function stepsOf(board, p) {
  const out = [];
  for (let i = 0; i < CELLS; i++) {
    const v = board[i];
    if (!v || ownerOf(v) !== p) continue;
    for (const to of hex.neighbors(i)) {
      if (board[to] || hex.ring[to] > hex.ring[i]) continue;
      if (to === THRONE && kindOf(v) !== QUEEN) continue;
      if (inGap(board, to, p)) continue;
      out.push(encodeStep(i, to));
    }
  }
  return out;
}

export function legalMoves(state) {
  if (state.gameOver) return [];
  const { board, currentPlayer: p } = state;
  const cells = (list) => list.filter((c) => !board[c] && !inGap(board, c, p));
  if (state.pq[p] > 0) return cells(Array.from({ length: CELLS }, (_, i) => i)).map(encodeRelocate); // the queen first, on any empty cell
  if (state.pg[p] > 0) return cells(OUTER).map(encodeRelocate);
  if (state.hand[p] > 0) return cells(Array.from({ length: CELLS - 1 }, (_, i) => i + 1));
  return stepsOf(board, p).sort((a, b) => a - b);
}
export const isLegalMove = (state, move) => Number.isInteger(move) && legalMoves(state).includes(move);

export function applyMove(state, move) {
  const p = state.currentPlayer;
  if (!isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player: p, move } };
  const { from, to, relocate } = decodeMove(move);
  const board = [...state.board];
  const hand = [...state.hand], pg = [...state.pg], pq = [...state.pq];
  let progress = false;
  if (relocate) {
    if (pq[p] > 0) { pq[p]--; board[to] = code(QUEEN, p); } else { pg[p]--; board[to] = code(GUARD, p); }
    progress = true;
  } else if (from === null) {
    hand[p]--; board[to] = code(GUARD, p);
    progress = true;
  } else {
    board[to] = board[from];
    board[from] = 0;
    progress = hex.ring[to] < hex.ring[from];
  }
  const taken = capturedBy(board, to, p);
  for (const x of taken) {
    const q = 1 - p;
    if (kindOf(board[x]) === QUEEN) pq[q]++; else pg[q]++;
    board[x] = 0;
  }
  if (taken.length) progress = true;

  const quiet = progress ? 0 : state.quiet + 1;
  const plies = state.plies + 1;
  const next = 1 - p;
  let winner = null, reason = null;
  const ring1 = (q) => AROUND_THRONE.every((c) => board[c] === code(GUARD, q));
  const queenHome = (q) => board[THRONE] === code(QUEEN, q);
  for (const q of [p, next]) {
    if (queenHome(q) && ring1(q)) { winner = q; reason = 'throne'; break; }
    if (!board[THRONE] && ring1(q)) { winner = 1 - q; reason = 'empty throne'; break; }
  }
  const draft = { board, hand, pg, pq, currentPlayer: next, gameOver: false, winner: null, quiet, plies };
  if (winner === null && legalMoves(draft).length === 0) { winner = p; reason = 'no move'; }
  if (winner === null && (quiet >= QUIET_LIMIT || plies >= MAX_PLIES)) { winner = 'draw'; reason = 'long'; }
  const gameOver = winner !== null;
  return {
    newState: { ...draft, currentPlayer: gameOver ? p : next, gameOver, winner },
    meta: { player: p, move, from, to, captured: taken.length, relocated: !!relocate, reason },
  };
}

export const pieces = (state) => state.board;

// How good a position is for player 0: the queen and the guards close to the throne, a captured piece waiting to go back.
export function evaluate(state) {
  let score = 0;
  state.board.forEach((v, i) => {
    if (!v) return;
    const p = ownerOf(v), near = RINGS - hex.ring[i];
    const s = kindOf(v) === QUEEN ? near * 14 + (i === THRONE ? 120 : 0) : near * 10 + (hex.ring[i] === 1 ? 40 : 0);
    score += p === 0 ? s : -s;
  });
  score -= (state.pg[0] * 30 + state.pq[0] * 60) - (state.pg[1] * 30 + state.pq[1] * 60);
  return score;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}

export function checkInvariants(state) {
  const errors = [];
  for (const p of [0, 1]) {
    const own = state.board.filter((v) => v && ownerOf(v) === p);
    const guards = own.filter((v) => kindOf(v) === GUARD).length + state.hand[p] + state.pg[p];
    const queens = own.filter((v) => kindOf(v) === QUEEN).length + state.pq[p];
    if (guards !== GUARDS) errors.push(`player ${p} has ${guards} guards instead of ${GUARDS}`);
    if (queens !== 1) errors.push(`player ${p} has ${queens} queens`);
  }
  if (state.board[THRONE] && kindOf(state.board[THRONE]) !== QUEEN) errors.push('only a queen may stand on the throne');
  return errors;
}
