// Tâb: pure rules after Edward William Lane's description of the Egyptian game (Manners and Customs of the Modern Egyptians, chapter "Games",
// read in the Project Gutenberg text, December 2026); what Lane leaves open follows Wikipedia "Tâb" and a modern rule sheet, and the choices of
// this app are named "a rule of this app" in the rules text. See about.js.
//
// The board is four rows of nine squares (layout.js). Each player has nine pieces, one on every square of the home row; they are asleep and wake
// up one at a time. A piece follows the snake of its owner's route (layout.js squareAt): positions 0-8 the home row, 9-17 the second row,
// 18-26 the third row, 27-35 the enemy's home row. At the end of the third row a piece either goes back to the start of the second row and
// circulates through rows two and three, or (once) enters the enemy home row; it leaves that row to the start of the third row. A piece in the
// enemy home row waits until its owner's home row is empty, or holds nothing but one stack while no throw of 1 is there to divide it (Lane).
//
// state: cnt[i] pieces on square i (a stack of one player), who[i] 0 empty / 1 Light / 2 Dark, lvl[i] what the piece or stack has been through
//        (0 first pass, 1 has gone round the middle rows, 2 has been in the enemy home row, 9 asleep), pend[k] the throws not yet used
//        (values 1 2 3 4 6), owe 1 while a throw is due, trail a number that depends on every move made so far, in order. The throws of a turn commute, and throws made while every
//        piece sleeps change nothing, so without it a log with two moves swapped would reach the very same position and pass the check
//        that a log is the history of its state (src/security.js).
// A turn is throws and then moves. A throw is a move that nobody chooses (see `chance`, docs/ARCHITECTURE.md): 20 + k with k white sides up
// (1 4 6 4 1 out of 16): k = 1 counts 1 (a "tâb") and throws again, 2 counts 2, 3 counts 3, 4 counts 4 and throws again, 0 counts 6 and throws again.
// The turn goes on throwing until a 2 or a 3 shows; then every throw is used for one move, in any order.
// A move is `100 + from * 36 + to`: the throw it uses is the distance. SKIP (90) declines the throws when every move would break a stack.
// Rules of this app where the sources differ or are silent: Light throws first; while pieces sleep a 1 has to wake one (Lane: "generally");
// a throw of 1 moves a stack only by splitting off one piece; the throws of a turn are used after the last one; a game is ended after PLY_LIMIT moves (throws included): more pieces wins, equal is a draw.
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';
import { squareAt, POSITION, COLS, SQUARES, LENGTH } from './layout.js';

export const PIECES = 9;
export const THROW = 20;
export const SKIP = 90;
export const WEIGHTS = [1, 4, 6, 4, 1]; // k white sides up
export const VALUE = [6, 1, 2, 3, 4];   // what k counts for
export const VALUES = [1, 2, 3, 4, 6];  // the slots of pend
export const AGAIN = new Set([6, 1, 4]); // these throws are followed by another
export const PLY_LIMIT = 2000;
const ASLEEP = 9;
const LOOP_AT = 26, LOOP_TO = 9; // the end of the third row, and the start of the second row
const ROW4 = 27;                 // the first square of the enemy home row

export const encodeStep = (from, to) => 100 + from * SQUARES + to;
export function decodeMove(move) {
  if (move >= 100) return { from: Math.floor((move - 100) / SQUARES), to: (move - 100) % SQUARES };
  return { from: null, to: null }; // a throw or SKIP: not a board move (the shell offers SKIP as a button)
}

export function initialState() {
  const cnt = Array(SQUARES).fill(0), who = Array(SQUARES).fill(0), lvl = Array(SQUARES).fill(0);
  for (let pos = 0; pos < COLS; pos++) for (const p of [0, 1]) { const s = squareAt(p, pos); cnt[s] = 1; who[s] = p + 1; lvl[s] = ASLEEP; }
  return { cnt, who, lvl, pend: [0, 0, 0, 0, 0], owe: 1, trail: 0, lastThrow: -1, lastBy: 0, noMove: 0, currentPlayer: 0, gameOver: false, winner: null, plies: 0 };
}

export const chance = (state) => (!state.gameOver && state.owe ? { base: THROW, weights: WEIGHTS } : null);

export const piecesOf = (state, p) => state.cnt.reduce((n, c, i) => n + (state.who[i] === p + 1 ? c : 0), 0);
const rowOfPos = (pos) => Math.floor(pos / COLS) + 1;
/** The rows (1..4, from the owner's side) a piece or a stack has been in. */
const visited = (lvl, pos) => (lvl === 2 ? [1, 2, 3, 4] : lvl === 1 ? [1, 2, 3] : Array.from({ length: rowOfPos(pos) }, (_, i) => i + 1));

/**
 * Where a piece at route position `pos` (level `lvl`) can get with a throw of `n`: [{ pos, lvl, rows (entered on the way) }].
 * The end of the third row has two ways on (the middle rows again, or the enemy home row once), so there can be two answers.
 */
export function walk(pos, lvl, n) {
  let paths = [{ pos, lvl, rows: [] }];
  for (let step = 0; step < n; step++) {
    const next = [];
    for (const path of paths) {
      const options = [];
      if (path.pos === LOOP_AT) {
        options.push({ pos: LOOP_TO, lvl: Math.max(path.lvl, 1) });
        if (path.lvl < 2) options.push({ pos: ROW4, lvl: 2 }); // the enemy home row, once
      } else if (path.pos === LENGTH - 1) options.push({ pos: 18, lvl: 2 }); // out of the enemy home row to the third row
      else options.push({ pos: path.pos + 1, lvl: path.pos + 1 === ROW4 ? 2 : path.lvl });
      for (const o of options) {
        const rows = rowOfPos(o.pos) !== rowOfPos(path.pos) ? [...path.rows, rowOfPos(o.pos)] : path.rows;
        next.push({ pos: o.pos, lvl: o.lvl, rows });
      }
    }
    paths = next;
  }
  return paths;
}

/** All the moves with the throws in `pend`: [{ move, from, to, n, split, reduce, capture }] */
export function movesFor(state) {
  const p = state.currentPlayer, me = p + 1, you = 2 - p;
  const { cnt, who, lvl, pend } = state;
  const out = [];
  let asleep = 0, homeSquares = 0, homeSingles = 0, frontPos = -1, enemyHome = 0;
  for (let s = 0; s < SQUARES; s++) {
    const pos = POSITION[p][s];
    if (who[s] === me) {
      if (pos < COLS) { homeSquares++; if (cnt[s] === 1) homeSingles++; }
      if (lvl[s] === ASLEEP) { asleep++; frontPos = Math.max(frontPos, pos); }
    }
    if (who[s] === you && POSITION[1 - p][s] < COLS) enemyHome += cnt[s];
  }
  // a piece in the enemy home row waits for the own home row, unless only one stack is left there and no 1 can divide it
  const mayLeaveRow4 = homeSquares === 0 || (homeSquares === 1 && homeSingles === 0 && pend[0] === 0);
  for (let s = 0; s < SQUARES; s++) {
    if (who[s] !== me) continue;
    const pos = POSITION[p][s];
    const sleeping = lvl[s] === ASLEEP;
    if (sleeping && pos !== frontPos) continue;      // only the front sleeping piece wakes up
    if (pos >= ROW4 && !mayLeaveRow4) continue;
    VALUES.forEach((n, slot) => {
      if (!pend[slot]) return;
      if (sleeping ? n !== 1 : (n === 1 && asleep > 0)) return; // a throw of 1 wakes a piece while there are sleeping ones
      const split = !sleeping && n === 1 && cnt[s] > 1;
      for (const path of walk(pos, sleeping ? 0 : lvl[s], n)) {
        if (path.lvl === 2 && path.rows.includes(4) && (lvl[s] === 2 || enemyHome === 0)) continue; // once only, and only while the enemy home row holds a piece
        const to = squareAt(p, path.pos);
        const group = split ? 1 : cnt[s];
        const seen = visited(sleeping ? 0 : lvl[s], pos);
        const reduce = !split && group > 1 && path.rows.some((r) => seen.includes(r));
        out.push({ move: encodeStep(s, to), from: s, to, n, slot, split, reduce, capture: who[to] === you ? cnt[to] : 0, lvl: path.lvl, sleeping });
      }
    });
  }
  // the same move may come from two throws of equal size only once
  const seen = new Set();
  return out.filter((m) => (seen.has(m.move) ? false : (seen.add(m.move), true)));
}

export function legalMoves(state) {
  if (state.gameOver) return [];
  if (state.owe) return WEIGHTS.map((_, k) => THROW + k);
  const moves = movesFor(state);
  const list = moves.map((m) => m.move);
  if (moves.length > 0 && moves.every((m) => m.reduce)) list.push(SKIP);
  return list.sort((a, b) => a - b);
}
export const isLegalMove = (state, move) => legalMoves(state).includes(move);

function finish(state) {
  const [a, b] = [piecesOf(state, 0), piecesOf(state, 1)];
  if (a === 0 || b === 0) return { ...state, gameOver: true, winner: a === 0 ? 1 : 0 };
  if (state.plies < PLY_LIMIT) return state;
  return { ...state, gameOver: true, winner: a === b ? 'draw' : a > b ? 0 : 1 };
}

/** After a move or a throw that ends the throwing: the next player to act (and a pass when nothing can be moved). */
function settle(state) {
  if (state.owe) return state;
  if (state.pend.every((x) => x === 0) || movesFor(state).length === 0) {
    return { ...state, pend: [0, 0, 0, 0, 0], owe: 1, currentPlayer: 1 - state.currentPlayer, noMove: state.pend.every((x) => x === 0) ? state.noMove : 1 };
  }
  return state;
}

const TRAIL = 999983; // a prime: the database accepts numbers up to 1,000,000 in a state
export function applyMove(state, move) {
  const r = playMove(state, move);
  if (r.meta.illegal) return r;
  return { ...r, newState: { ...r.newState, trail: (state.trail * 131 + move + 1) % TRAIL } };
}

function playMove(state, move) {
  const p = state.currentPlayer;
  if (!isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player: p, move } };
  const plies = state.plies + 1;

  if (state.owe) {
    const k = move - THROW, v = VALUE[k];
    const pend = [...state.pend];
    pend[VALUES.indexOf(v)]++;
    const again = AGAIN.has(v);
    const next = { ...state, pend, owe: again ? 1 : 0, lastThrow: k, lastBy: p, noMove: 0, plies };
    const settled = settle(next);
    const passed = settled.currentPlayer !== p;
    const meta = { player: p, move, thrown: v, noMove: passed ? 1 : 0, extraTurn: again, captured: 0, from: null, to: null };
    return { newState: finish(passed ? { ...settled, noMove: 1 } : settled), meta };
  }

  if (move === SKIP) {
    const cleared = { ...state, pend: [0, 0, 0, 0, 0], owe: 1, currentPlayer: 1 - p, plies, noMove: 0 };
    return { newState: finish(cleared), meta: { player: p, move, skipped: true, captured: 0, from: null, to: null } };
  }

  const chosen = movesFor(state).find((m) => m.move === move);
  const cnt = [...state.cnt], who = [...state.who], lvl = [...state.lvl], pend = [...state.pend];
  const mover = chosen.split ? 1 : cnt[chosen.from];
  pend[chosen.slot]--;
  // the piece or stack leaves its square (a split leaves the rest behind)
  cnt[chosen.from] -= mover;
  if (cnt[chosen.from] === 0) { who[chosen.from] = 0; lvl[chosen.from] = 0; }
  let captured = 0;
  const to = chosen.to;
  if (who[to] === 2 - p) { captured = cnt[to]; cnt[to] = 0; who[to] = 0; lvl[to] = 0; }
  const landing = chosen.reduce ? 1 : mover; // a stack that goes into a row it has been in is reduced to one piece
  const lost = chosen.reduce ? mover - 1 : 0;
  if (who[to] === p + 1) { cnt[to] += landing; lvl[to] = Math.max(lvl[to] === ASLEEP ? 0 : lvl[to], chosen.lvl); } // stacking
  else { cnt[to] = landing; who[to] = p + 1; lvl[to] = chosen.lvl; }
  const meta = { player: p, move, from: chosen.from, to, captured, reduced: lost, woke: chosen.sleeping, split: chosen.split, stacked: cnt[to] > landing, steps: chosen.n, path: [to] };
  const next = settle({ ...state, cnt, who, lvl, pend, plies, noMove: 0 });
  const done = finish(next);
  return { newState: done.gameOver ? { ...done, currentPlayer: p } : done, meta };
}

export const pieces = (state) => state.cnt.map((c, i) => (c > 0 ? (state.lvl[i] === ASLEEP ? 10 + state.who[i] - 1 : state.who[i]) : 0));
/** A stack shows how many pieces it holds. */
export const pieceText = (state) => state.cnt.map((c) => (c > 1 ? String(c) : ''));
export const scores = (state) => [piecesOf(state, 0), piecesOf(state, 1)];
/** What the sticks show, and the throws still to be used this turn. */
export const diceView = (state) => ({
  by: state.lastBy, value: state.lastThrow < 0 ? -1 : VALUE[state.lastThrow], noMove: Boolean(state.noMove),
  faces: Array.from({ length: 4 }, (_, i) => state.lastThrow > i), shape: 'stick',
  pending: VALUES.flatMap((v, i) => Array(state.pend[i]).fill(v)), due: Boolean(state.owe) && !state.gameOver,
});

export function checkInvariants(state) {
  const errors = [];
  for (const p of [0, 1]) if (piecesOf(state, p) > PIECES) errors.push(`player ${p} has more than ${PIECES} pieces`);
  state.cnt.forEach((c, i) => { if ((c === 0) !== (state.who[i] === 0)) errors.push(`square ${i}: count and owner disagree`); });
  return errors;
}

// How good a position is for player 0: pieces (the main thing), how far they have come, pieces in the enemy home row, sleeping pieces a little less.
export function evaluate(state) {
  if (state.gameOver) return state.winner === 0 ? 1e5 : state.winner === 1 ? -1e5 : 0;
  let score = 0;
  for (let s = 0; s < SQUARES; s++) {
    const w = state.who[s];
    if (!w) continue;
    const p = w - 1, sign = p === 0 ? 1 : -1, pos = POSITION[p][s], c = state.cnt[s];
    let v = c * 100;
    if (state.lvl[s] === ASLEEP) v -= 12 * c; else v += pos * 0.8 * c + (pos >= ROW4 ? 8 * c : 0);
    if (c > 1) v -= 6; // a stack is a single target
    score += sign * v;
  }
  return score;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate, chance }, state, level, rng);
}
