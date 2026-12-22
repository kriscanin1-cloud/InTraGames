// The Royal Game of Ur: pure rules of the modern game that rests on the finds from Ur (seven pieces, tetrahedral dice) and on Irving
// Finkel's work; the tablet of Itti-Marduk-balatu (177-176 BC) describes a later form of the game, see about.js.
//
// Each player has seven pieces and a route of 14 squares (layout.js ROUTE): four on their own side, eight in the shared middle row,
// two on their own side again, then off the board. Route square 0 is "not yet entered", 15 is "off the board".
// state.lanes[p][s - 1] is 1 when a piece of player p stands on route square s; waiting[p] pieces have not entered, off[p] have left.
//
// A turn is a throw, then a move of a piece. The throw is a move of its own that nobody chooses (see `chance`, docs/ARCHITECTURE.md):
//   throw  20 + k   k = 0..4 marked corners up of four tetrahedral dice, probability 1 4 6 4 1 out of 16 (a throw of 0, or a throw
//                   with no possible move, passes the turn at once: it is written in the history as "no move")
//   enter  `to`     a new piece onto route square k (a placement: board point `to`)
//   step   100 + from * 24 + to   a piece k squares on (from a board point to a board point, or to the home point of the player)
// After a throw of k the player must move if any move exists. A piece may not land on a piece of its own. In the middle row a piece
// landing on an enemy piece sends it back to the start, except on the rosette in the middle (route square 8), where it is safe and
// cannot be landed on. A piece leaves the board only by the exact throw to route square 15. Landing on a rosette (route squares 4, 8
// and 14) gives another throw. The first to bring all seven pieces off wins.
// Rule of this app: a game is ended after PLY_LIMIT moves (throws included), so that it has a proven end: the player with more
// pieces off the board wins, then the one whose pieces are further along; otherwise it is a draw. It never happens in play.
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';
import layout, { ROUTE, ROSETTES, WAITING, HOME } from './layout.js';

export const PIECES = 7;
export const THROW = 20;
export const WEIGHTS = [1, 4, 6, 4, 1]; // 0..4 marked corners up
export const PLY_LIMIT = 1500;
export const CENTRE = 8;                // the shared rosette
export const SHARED = [5, 12];          // route squares of the middle row (first, last)
const POINTS = layout.nodes.length;
const OFF = 15;

export const encodeEnter = (to) => to;
export const encodeStep = (from, to) => 100 + from * POINTS + to;
export function decodeMove(move) {
  if (move >= 100) return { from: Math.floor((move - 100) / POINTS), to: (move - 100) % POINTS };
  if (move >= THROW) return { from: null, to: null }; // a throw: not a board move (the shell never offers it as a button)
  return { from: null, to: move };
}

export function initialState() {
  return {
    lanes: [Array(14).fill(0), Array(14).fill(0)], waiting: [PIECES, PIECES], off: [0, 0],
    rolled: -1, lastThrow: -1, lastBy: 0, noMove: 0,
    currentPlayer: 0, gameOver: false, winner: null, plies: 0,
  };
}

export const chance = (state) => (!state.gameOver && state.rolled < 0 ? { base: THROW, weights: WEIGHTS } : null);

const isShared = (s) => s >= SHARED[0] && s <= SHARED[1];
const nodeAt = (p, s) => ROUTE[p][s - 1];
/** The route square of player `p` that is the board point `node`, or 0 when it is not on their route. */
const squareOf = (p, node) => ROUTE[p].indexOf(node) + 1;

/** The moves of the player on turn after a throw of `n` (1..4): [{ move, from (route square), to (route square), capture }]. */
export function movesFor(state, n) {
  const p = state.currentPlayer, q = 1 - p;
  const out = [];
  for (let s = 0; s <= 14; s++) {
    if (s === 0 ? state.waiting[p] === 0 : !state.lanes[p][s - 1]) continue;
    const t = s + n;
    if (t > OFF) continue;
    let capture = false;
    if (t < OFF) {
      if (state.lanes[p][t - 1]) continue; // never on a piece of your own
      if (isShared(t) && state.lanes[q][squareOf(q, nodeAt(p, t)) - 1]) {
        if (t === CENTRE) continue; // safe on the rosette in the middle
        capture = true;
      }
    }
    const to = t === OFF ? HOME[p] : nodeAt(p, t);
    out.push({ move: s === 0 ? encodeEnter(to) : encodeStep(nodeAt(p, s), to), from: s, to: t, capture });
  }
  return out;
}

export function legalMoves(state) {
  if (state.gameOver) return [];
  if (state.rolled < 0) return WEIGHTS.map((_, k) => THROW + k);
  return movesFor(state, state.rolled).map((m) => m.move).sort((a, b) => a - b);
}
export const isLegalMove = (state, move) => legalMoves(state).includes(move);

/** Progress of a player: the squares travelled by all pieces (off the board counts 15). */
export function progress(state, p) {
  let sum = state.off[p] * OFF;
  state.lanes[p].forEach((v, i) => { if (v) sum += i + 1; });
  return sum;
}

function finish(state) {
  const [a, b] = [state.off[0], state.off[1]];
  const winner = a === PIECES ? 0 : b === PIECES ? 1 : null;
  if (winner !== null) return { ...state, gameOver: true, winner };
  if (state.plies < PLY_LIMIT) return state;
  const [pa, pb] = [progress(state, 0), progress(state, 1)];
  const w = a !== b ? (a > b ? 0 : 1) : pa !== pb ? (pa > pb ? 0 : 1) : 'draw';
  return { ...state, gameOver: true, winner: w };
}

export function applyMove(state, move) {
  const p = state.currentPlayer;
  if (!isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player: p, move } };
  const plies = state.plies + 1;

  if (state.rolled < 0) {
    const k = move - THROW;
    const next = { ...state, lastThrow: k, lastBy: p, plies };
    const none = k === 0 || movesFor({ ...state }, k).length === 0;
    const meta = { player: p, move, thrown: k, noMove: none ? 1 : 0, captured: 0, from: null, to: null };
    if (none) return { newState: finish({ ...next, rolled: -1, noMove: 1, currentPlayer: 1 - p }), meta };
    return { newState: finish({ ...next, rolled: k, noMove: 0 }), meta };
  }

  const q = 1 - p;
  const chosen = movesFor(state, state.rolled).find((m) => m.move === move);
  const lanes = [[...state.lanes[0]], [...state.lanes[1]]];
  const waiting = [...state.waiting], off = [...state.off];
  if (chosen.from === 0) waiting[p]--; else lanes[p][chosen.from - 1] = 0;
  let captured = 0;
  if (chosen.to === OFF) off[p]++;
  else {
    lanes[p][chosen.to - 1] = 1;
    if (isShared(chosen.to)) {
      const theirs = squareOf(q, nodeAt(p, chosen.to));
      if (lanes[q][theirs - 1]) { lanes[q][theirs - 1] = 0; waiting[q]++; captured = 1; }
    }
  }
  const again = chosen.to !== OFF && ROSETTES.includes(chosen.to); // a rosette: throw again
  const { from, to } = decodeMove(move);
  const meta = {
    player: p, move, from, to, captured, entered: chosen.from === 0, borneOff: chosen.to === OFF, extraTurn: again, steps: state.rolled,
    path: to === null ? [] : [to],
  };
  const newState = finish({
    ...state, lanes, waiting, off, rolled: -1, currentPlayer: again ? p : q, plies,
  });
  return { newState: newState.gameOver ? { ...newState, currentPlayer: p } : newState, meta };
}

export const pieces = (state) => {
  const out = Array(POINTS).fill(0);
  for (const p of [0, 1]) {
    state.lanes[p].forEach((v, i) => { if (v) out[ROUTE[p][i]] = p + 1; });
    if (state.waiting[p] > 0) out[WAITING[p]] = p + 1;
    if (state.off[p] > 0) out[HOME[p]] = p + 1;
  }
  return out;
};
/** The two counting points show how many pieces wait and how many are home. */
export const pieceText = (state) => {
  const out = Array(POINTS).fill('');
  for (const p of [0, 1]) {
    if (state.waiting[p] > 0) out[WAITING[p]] = String(state.waiting[p]);
    if (state.off[p] > 0) out[HOME[p]] = String(state.off[p]);
  }
  return out;
};
/** The score line: pieces that are home. */
export const scores = (state) => [state.off[0], state.off[1]];
/** What the dice show: the last throw as four dice, `n` of them marked. null before the first throw. */
export const diceView = (state) => ({
  by: state.lastBy, value: state.lastThrow, noMove: Boolean(state.noMove),
  faces: Array.from({ length: 4 }, (_, i) => state.lastThrow > i),
  due: state.rolled < 0 && !state.gameOver,
});

export function checkInvariants(state) {
  const errors = [];
  for (const p of [0, 1]) {
    const onBoard = state.lanes[p].reduce((a, b) => a + b, 0);
    if (onBoard + state.waiting[p] + state.off[p] !== PIECES) errors.push(`player ${p} does not have ${PIECES} pieces`);
  }
  for (let s = SHARED[0]; s <= SHARED[1]; s++) {
    if (state.lanes[0][squareOf(0, nodeAt(1, s)) - 1] && state.lanes[1][s - 1]) errors.push(`both players on one square of the middle row (${s})`);
  }
  return errors;
}

// How good a position is for player 0: the progress of the pieces, pieces home, a piece on a rosette, and the pieces in the middle row
// that an enemy piece can reach (weighted by the chance of the throw that does it).
const ROSETTE_BONUS = { 4: 6, 8: 14, 14: 6 };
export function evaluate(state) {
  if (state.gameOver) return state.winner === 0 ? 1e5 : state.winner === 1 ? -1e5 : 0;
  let score = 0;
  for (const p of [0, 1]) {
    const sign = p === 0 ? 1 : -1;
    const q = 1 - p;
    let mine = progress(state, p) * 3 + state.off[p] * 20;
    for (let s = 1; s <= 14; s++) {
      if (!state.lanes[p][s - 1]) continue;
      mine += ROSETTE_BONUS[s] ?? 0;
      if (isShared(s) && s !== CENTRE) {
        // enemy pieces behind this square (or waiting to enter: they cannot reach the middle row) that a throw of 1-4 brings onto it
        let risk = 0;
        const here = nodeAt(p, s);
        const theirs = squareOf(q, here);
        for (let d = 1; d <= 4; d++) if (theirs - d >= 1 && state.lanes[q][theirs - d - 1]) risk += WEIGHTS[d] / 16;
        mine -= Math.min(1, risk) * (s * 3 + 8);
      }
    }
    score += sign * mine;
  }
  return score;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate, chance }, state, level, rng);
}
