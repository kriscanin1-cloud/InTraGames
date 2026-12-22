// Senet: pure rules. The last houses follow Timothy Kendall's reconstruction (1978) as summarised in Wikipedia "Senet"; five pawns on houses
// 1-10 and the exchange are those of the most common modern rules (J. A. Storer, after Jéquier). A rule that the app chose
// where the sources differ is named "a rule of this app" in the rules text. See about.js for what is known and what is not.
//
// board[h - 1]: 0 empty, 1 = player 0 ("Light", moves first), 2 = player 1 ("Dark"), for the 30 houses (layout.js; the path is
// numbered 1-30). Each player has 5 pawns, standing alternately on houses 1-10 at the start (Light on the odd ones). off[p] pawns have left.
// A turn is a throw, then a move of one pawn. The throw is a move of its own that nobody chooses (see `chance`, docs/ARCHITECTURE.md):
//   throw 20 + k   four sticks, k of them show the white side (1 4 6 4 1 out of 16); the throw counts k, and 5 when k = 0.
//                  A throw with no possible move passes the turn at once and is written as "no move". No extra throws.
//   step 100 + from * 32 + to   one pawn forward by the throw, from a house point to a house point, or to its home point (HOME) to leave
// Moving: a pawn goes forward by exactly the throw. It may not land on a pawn of its own, may not land on or cross three or more
// enemy pawns standing side by side (a wall), and may not land on an enemy pawn on house 28 or 29 (those are safe). Landing on any
// other enemy pawn swaps the two (a rule of this app: the sources differ, see about.js).
// Houses: 26 (happiness) cannot be passed, a pawn has to stop there exactly; 27 (water): a pawn landing there goes back to 15, or the
// nearest empty house before it; 28 and 29: the pawn there is safe and can only leave, with exactly 3 and 2; 30: leaves with exactly 1,
// or with any throw once the player has no pawn left on houses 1-10; 26 itself leaves with a 5. First to bring all five off wins.
// Rule of this app: a game ends after PLY_LIMIT moves (throws included): the player with more pawns off wins, then the one whose pawns are
// further along, otherwise a draw. It never happens in play.
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';
import layout, { HOME, HOUSES } from './layout.js';

export const PAWNS = 5;
export const THROW = 20;
export const WEIGHTS = [1, 4, 6, 4, 1]; // k white sides up; k = 0 counts 5
export const PLY_LIMIT = 2000;
export const HAPPINESS = 26, WATER = 27, REBIRTH = 15;
const POINTS = layout.nodes.length;
const OFF = HOUSES + 1; // "house 31": the way off the board

export const valueOf = (k) => (k === 0 ? 5 : k);
export const encodeStep = (from, to) => 100 + from * POINTS + to;
export function decodeMove(move) {
  if (move >= 100) return { from: Math.floor((move - 100) / POINTS), to: (move - 100) % POINTS };
  return { from: null, to: null }; // a throw: not a board move (the shell never offers it as a button)
}

export function initialState() {
  const board = Array(HOUSES).fill(0);
  for (let h = 1; h <= 10; h++) board[h - 1] = h % 2 === 1 ? 1 : 2;
  return { board, off: [0, 0], rolled: -1, lastThrow: -1, lastBy: 0, noMove: 0, currentPlayer: 0, gameOver: false, winner: null, plies: 0 };
}

export const chance = (state) => (!state.gameOver && state.rolled < 0 ? { base: THROW, weights: WEIGHTS } : null);

const at = (board, h) => board[h - 1];

/** The houses (1..30) that belong to a wall of the player `q`: three or more of his pawns side by side. */
export function wallHouses(board, q) {
  const out = new Set();
  let run = [];
  for (let h = 1; h <= HOUSES + 1; h++) {
    if (h <= HOUSES && at(board, h) === q) run.push(h);
    else { if (run.length >= 3) run.forEach((x) => out.add(x)); run = []; }
  }
  return out;
}

/** The moves of the player on turn after a throw counting `n`: [{ move, from (house), to (house, or 31 = off), swap }]. */
export function movesFor(state, n) {
  const p = state.currentPlayer, me = p + 1, you = 2 - p;
  const { board } = state;
  const walls = wallHouses(board, you);
  const noneBack = !board.slice(0, 10).includes(me);
  const out = [];
  for (let s = 1; s <= HOUSES; s++) {
    if (at(board, s) !== me) continue;
    let t = s + n;
    // leaving the board
    if (t >= OFF) {
      const exact = s === HAPPINESS ? n === 5 : s === 28 ? n === 3 : s === 29 ? n === 2 : s === 30 ? n === 1 || noneBack : false;
      if (exact) out.push({ move: encodeStep(s - 1, HOME[p]), from: s, to: OFF, swap: false });
      continue;
    }
    if (s === 28 || s === 29) continue; // only an exact throw takes them off
    if (s < HAPPINESS && t > HAPPINESS) continue; // house 26 cannot be passed
    if (at(board, t) === me) continue;
    let blocked = false;
    for (let h = s + 1; h <= t; h++) if (walls.has(h)) blocked = true;
    if (blocked) continue;
    const swap = at(board, t) === you;
    if (swap && (t === 28 || t === 29)) continue;
    out.push({ move: encodeStep(s - 1, t - 1), from: s, to: t, swap });
  }
  return out;
}

export function legalMoves(state) {
  if (state.gameOver) return [];
  if (state.rolled < 0) return WEIGHTS.map((_, k) => THROW + k);
  return movesFor(state, state.rolled).map((m) => m.move).sort((a, b) => a - b);
}
export const isLegalMove = (state, move) => legalMoves(state).includes(move);

/** Progress of a player: the houses of his pawns, a pawn that left counts 31. */
export function progress(state, p) {
  let sum = state.off[p] * OFF;
  state.board.forEach((v, i) => { if (v === p + 1) sum += i + 1; });
  return sum;
}

function finish(state) {
  const winner = state.off[0] === PAWNS ? 0 : state.off[1] === PAWNS ? 1 : null;
  if (winner !== null) return { ...state, gameOver: true, winner };
  if (state.plies < PLY_LIMIT) return state;
  const [a, b] = state.off, [pa, pb] = [progress(state, 0), progress(state, 1)];
  return { ...state, gameOver: true, winner: a !== b ? (a > b ? 0 : 1) : pa !== pb ? (pa > pb ? 0 : 1) : 'draw' };
}

export function applyMove(state, move) {
  const p = state.currentPlayer;
  if (!isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player: p, move } };
  const plies = state.plies + 1;

  if (state.rolled < 0) {
    const k = move - THROW, value = valueOf(k);
    const none = movesFor(state, value).length === 0;
    const meta = { player: p, move, thrown: value, noMove: none ? 1 : 0, captured: 0, from: null, to: null };
    const next = { ...state, lastThrow: k, lastBy: p, plies };
    return { newState: finish(none ? { ...next, rolled: -1, noMove: 1, currentPlayer: 1 - p } : { ...next, rolled: value, noMove: 0 }), meta };
  }

  const chosen = movesFor(state, state.rolled).find((m) => m.move === move);
  const board = [...state.board];
  const off = [...state.off];
  const { from, to } = decodeMove(move);
  board[chosen.from - 1] = 0;
  let landed = chosen.to, fell = false, captured = 0;
  if (chosen.to === OFF) off[p]++;
  else if (chosen.swap) { board[chosen.to - 1] = p + 1; board[chosen.from - 1] = 2 - p; captured = 1; }
  else if (chosen.to === WATER) {
    // the house of water: back to the house of rebirth, or the nearest empty house before it
    let h = REBIRTH;
    while (h > 1 && board[h - 1] !== 0) h--;
    board[h - 1] = p + 1; landed = h; fell = true;
  } else board[chosen.to - 1] = p + 1;
  const meta = { player: p, move, from, to, captured, fell, borneOff: chosen.to === OFF, steps: state.rolled, path: landed === OFF ? [] : [landed - 1] };
  const newState = finish({ ...state, board, off, rolled: -1, currentPlayer: 1 - p, plies });
  return { newState: newState.gameOver ? { ...newState, currentPlayer: p } : newState, meta };
}

export const pieces = (state) => {
  const out = [...state.board, state.off[0] > 0 ? 1 : 0, state.off[1] > 0 ? 2 : 0];
  return out;
};
/** The two home points show how many pawns have left. */
export const pieceText = (state) => {
  const out = Array(POINTS).fill('');
  [0, 1].forEach((p) => { if (state.off[p] > 0) out[HOME[p]] = String(state.off[p]); });
  return out;
};
export const scores = (state) => [state.off[0], state.off[1]];
/** What the sticks show: the last throw as four sticks, `lastThrow` of them white. */
export const diceView = (state) => ({
  by: state.lastBy, value: state.lastThrow < 0 ? -1 : valueOf(state.lastThrow), noMove: Boolean(state.noMove),
  faces: Array.from({ length: 4 }, (_, i) => state.lastThrow > i), shape: 'stick',
  due: state.rolled < 0 && !state.gameOver,
});

export function checkInvariants(state) {
  const errors = [];
  for (const p of [0, 1]) {
    const on = state.board.filter((v) => v === p + 1).length;
    if (on + state.off[p] !== PAWNS) errors.push(`player ${p} does not have ${PAWNS} pawns`);
  }
  return errors;
}

// How good a position is for player 0: the progress of the pawns, pawns that left, walls, and pawns standing before the house of happiness
// that cannot be reached by an enemy pawn behind them (weighted by the chance of the throw).
export function evaluate(state) {
  if (state.gameOver) return state.winner === 0 ? 1e5 : state.winner === 1 ? -1e5 : 0;
  let score = 0;
  for (const p of [0, 1]) {
    const sign = p === 0 ? 1 : -1, me = p + 1;
    let mine = progress(state, p) * 2 + state.off[p] * 30;
    mine += wallHouses(state.board, me).size * 6;
    state.board.forEach((v, i) => { if (v === me && i + 1 >= 28 && i + 1 <= 29) mine += 14; if (v === me && i + 1 === WATER) mine -= 30; });
    score += sign * mine;
  }
  return score;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate, chance }, state, level, rng);
}
