// Bao la Kiswahili (Tanzania, Zanzibar): pure rules. pits[i]: seeds in pit i. Player 0 owns pits 0..15, player 1 owns pits 16..31.
// Each player's 16 pits form a loop numbered in the sowing direction (counter-clockwise as the owner sees the board): the outer row
// from the owner's left to right (own pits 0..7), then the inner row from right to left (own pits 8..15). So own pit 8 is the right
// kichwa (the end of the inner row on the owner's right), own pit 15 the left kichwa, and own pit 11, the fourth from the right,
// is the nyumba. See games/boardLayout.js (boardRows4). Source: Bao (game), Wikipedia, after de Voogt.
//
// A move is one number. In an ordinary move it is the pit chosen (an own pit). When a turn needs a further choice, the same player
// moves again (state.st says what is asked):
//   st 1  direction of a sowing:                   100 counter-clockwise, 101 clockwise
//   st 2  kichwa to start sowing the seeds of the marker pit state.pk (taken now):   100 the right kichwa (counter-clockwise), 101 the left kichwa (clockwise)
//   st 3  safari, a mtaji sowing ended in the nyumba:   102 sow its seeds on, 103 stop
// Namua (seeds in hand): put one seed from the hand into a non-empty pit of the inner row. If that pit faces a non-empty enemy inner
// pit (a "marker"), the turn is a mtaji (capturing) turn and capturing is compulsory: the enemy pit is taken and its seeds are sown
// from a kichwa (the nearest one if the captured pit lies in a kimbi, one of the two pits at each end, else the player chooses; the
// first seed goes into the kichwa itself). Otherwise the turn is a takasa turn: the seeds of the pit are sown, in a direction of
// the player's choice, and nothing is captured. Taxing the nyumba: a takasa turn that starts from the nyumba sows only two seeds.
// Mtaji phase (no seeds in hand): lift all seeds of an own pit with at least two and sow them clockwise or counter-clockwise. If the
// last seed falls into a marker that already held seeds, the turn is a mtaji turn: capturing is compulsory; a pit of more than 15
// seeds never captures. If no first sowing captures, the turn is takasa and starts from the inner row if possible.
// Relay: while the last seed falls into a pit that already held seeds the turn goes on: in a mtaji turn a marker captures again (the
// captured seeds are sown from the nearest kichwa in a kimbi, otherwise from the kichwa that keeps the direction), another pit is
// lifted and sown on; in a takasa turn pits are simply lifted and sown on. A takasa sowing that ends in the nyumba ends the turn;
// a mtaji sowing that ends in the nyumba (not a marker) may go on or stop (safari). The nyumba loses these powers when its seeds are
// first sown on (taxing does not count) or when it is captured. A turn sows at most MAX_DROPS seeds (a cycle guard).
// A player with no seeds in the inner row, or without a move, loses. A draw after QUIET_LIMIT plies without a capture (a rule of
// this app).
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';

export const ROWS = 4;
export const PER_ROW = 8;
export const OWN = 2 * PER_ROW;
export const TOTAL_STONES = 64;
export const MAX_DROPS = 2000;
export const QUIET_LIMIT = 100;
export const NYUMBA = 11, RIGHT_KICHWA = 8, LEFT_KICHWA = 15;
export const CCW = 100, CW = 101, SAFARI = 102, STOP = 103; // moves of the choices (st 1, 2 and 3)
export const CHOICES = [CCW, CW, SAFARI, STOP];

export const pitOwner = (i) => (i < OWN ? 0 : 1);
export const baseOf = (p) => p * OWN;
const prev = (r, dir) => (r - dir + OWN) % OWN;

export function initialState() {
  const pits = Array(2 * OWN).fill(0);
  for (let p = 0; p < 2; p++) { pits[baseOf(p) + NYUMBA] = 6; pits[baseOf(p) + 9] = 2; pits[baseOf(p) + 10] = 2; }
  return { pits, hand: [22, 22], ny: [1, 1], currentPlayer: 0, gameOver: false, winner: null, quiet: 0, st: 0, pk: 0, md: 0, dr: 0, at: 0, nm: 0, am: 0 };
}

/** The enemy pit facing own inner pit r (8..15), as a pit number. */
const facingAbs = (p, r) => (1 - p) * OWN + PER_ROW + (PER_ROW - 1 - (r - PER_ROW));
/** The kichwa that is nearest to a captured pit if it lies in a kimbi (the two pits at each end of the row), else -1. */
const nearKichwa = (r) => { const j = r - PER_ROW; return j <= 1 ? RIGHT_KICHWA : j >= 6 ? LEFT_KICHWA : -1; };
const kichwaFor = (dir) => (dir === 1 ? RIGHT_KICHWA : LEFT_KICHWA);

const marker = (pits, p, r) => r >= PER_ROW && pits[facingAbs(p, r)] > 0;
const innerSeeds = (pits, p) => { let t = 0; for (let r = PER_ROW; r < OWN; r++) t += pits[baseOf(p) + r]; return t; };

/** The last pit and the pits after sowing n seeds from own pit r in direction dir (the source pit is not skipped). */
function firstSowing(pits, p, r, dir) {
  const a = pits.slice(), b = baseOf(p);
  const n = a[b + r];
  a[b + r] = 0;
  let at = r;
  for (let k = 0; k < n; k++) { at = (at + dir + OWN) % OWN; a[b + at]++; }
  return { pits: a, last: at, n };
}

/** The first sowings (pit, direction) of the mtaji phase: { capture: [[r, dir]...], quiet: [[r, dir]...] }. */
function firstSowings(pits, p) {
  const b = baseOf(p), capture = [], plain = [];
  for (let r = 0; r < OWN; r++) {
    if (pits[b + r] < 2) continue;
    for (const dir of [1, -1]) {
      const s = firstSowing(pits, p, r, dir);
      if (s.n <= 15 && s.pits[b + s.last] > 1 && marker(s.pits, p, s.last)) capture.push([r, dir]);
      else plain.push([r, dir]);
    }
  }
  if (capture.length) return { capture, plain: [] };
  const inner = plain.filter(([r]) => r >= PER_ROW);
  return { capture: [], plain: inner.length ? inner : plain };
}

function namuaMoves(state, p) {
  const b = baseOf(p), inner = [];
  for (let r = PER_ROW; r < OWN; r++) if (state.pits[b + r] > 0) inner.push(r);
  const marks = inner.filter((r) => marker(state.pits, p, r));
  return (marks.length ? marks : inner).map((r) => b + r);
}

export function legalMoves(state) {
  if (state.gameOver) return [];
  const p = state.currentPlayer;
  if (state.st === 1) return [CCW, CW].filter((_, k) => state.am & (1 << k));
  if (state.st === 2) return [CCW, CW];
  if (state.st === 3) return [SAFARI, STOP];
  if (state.hand[p] > 0) return namuaMoves(state, p);
  const s = firstSowings(state.pits, p);
  const list = s.capture.length ? s.capture : s.plain;
  return [...new Set(list.map(([r]) => baseOf(p) + r))].sort((a, b) => a - b);
}
export const isLegalMove = (state, move) => Number.isInteger(move) && legalMoves(state).includes(move);

// ----- one turn: a mutable context, run until the turn ends or a choice is needed -----

function context(state) {
  return {
    p: state.currentPlayer, pits: state.pits.slice(), hand: state.hand.slice(), ny: state.ny.slice(),
    mode: state.md, drops: 0, captured: 0, path: [], capturedPits: [], pitIdx: -1,
  };
}

/** Take the enemy pit facing own pit r (the pit that was just reached) and give back the seeds taken. */
function capture(c, r) {
  const f = facingAbs(c.p, r), n = c.pits[f];
  c.pits[f] = 0;
  if (f === (1 - c.p) * OWN + NYUMBA) c.ny[1 - c.p] = 0;
  c.captured += n;
  c.capturedPits.push(f);
  return n;
}

/** Sow `hand` seeds, the first one into the pit after `at`, going `dir`, and carry on according to the rules. Returns a stage or null. */
function run(c, hand, at, dir) {
  const b = baseOf(c.p);
  for (;;) {
    while (hand > 0) {
      if (c.drops >= MAX_DROPS) { c.pits[b + at] += hand; hand = 0; return null; } // the guard: the seeds in hand stay where the turn stops
      at = (at + dir + OWN) % OWN;
      c.pits[b + at]++; hand--; c.drops++;
      c.path.push(b + at);
    }
    if (c.pits[b + at] <= 1) return null; // the last seed fell into an empty pit
    if (c.mode === 1) {
      if (marker(c.pits, c.p, at)) {
        const n = capture(c, at), nk = nearKichwa(at);
        const kr = nk >= 0 ? nk : kichwaFor(dir), kd = kr === RIGHT_KICHWA ? 1 : -1;
        hand = n; dir = kd; at = prev(kr, kd);
        continue;
      }
      if (at === NYUMBA && c.ny[c.p]) return { st: 3, at, dr: dir };
    } else if (at === NYUMBA && c.ny[c.p]) return null; // a takasa sowing that ends in the nyumba ends the turn
    // relay: lift the pit and sow on
    hand = c.pits[b + at];
    c.pits[b + at] = 0;
    if (at === NYUMBA) c.ny[c.p] = 0;
  }
}

/** Build the state after a turn (or after a choice that the same player must make next). */
function finish(state, c, stage) {
  const p = c.p;
  const base = { pits: c.pits, hand: c.hand, ny: c.ny, quiet: c.captured > 0 ? 0 : state.quiet, st: 0, pk: 0, md: 0, dr: 0, at: 0, nm: 0, am: 0 };
  const meta = { player: p, pitIdx: c.pitIdx, captured: c.captured, path: c.path, captureChain: c.capturedPits };
  if (stage) {
    return { newState: { ...base, ...stage, currentPlayer: p, gameOver: false, winner: null, quiet: state.quiet }, meta };
  }
  const next = 1 - p;
  const quiet = c.captured > 0 ? 0 : state.quiet + 1;
  const draft = { ...base, quiet, currentPlayer: next, gameOver: false, winner: null };
  let winner = null;
  if (innerSeeds(c.pits, next) === 0 || legalMoves(draft).length === 0) winner = p;
  else if (quiet >= QUIET_LIMIT) winner = 'draw';
  const gameOver = winner !== null;
  return { newState: { ...draft, currentPlayer: gameOver ? p : next, gameOver, winner }, meta };
}

export function applyMove(state, move) {
  const p = state.currentPlayer;
  if (!isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player: p, move } };
  const c = context(state), b = baseOf(p);

  if (state.st === 1) { // direction of a sowing from the pit state.pk
    const dir = move === CCW ? 1 : -1, r = state.pk;
    c.pitIdx = b + r;
    const taxed = state.nm === 1 && r === NYUMBA && c.ny[p] === 1 && state.md === 0;
    const n = taxed ? 2 : c.pits[b + r];
    c.pits[b + r] -= n;
    if (r === NYUMBA && !taxed) c.ny[p] = 0;
    return finish(state, c, run(c, n, r, dir));
  }
  if (state.st === 2) { // the kichwa for the seeds of the marker state.pk, which are taken only now
    const kr = move === CCW ? RIGHT_KICHWA : LEFT_KICHWA, kd = move === CCW ? 1 : -1;
    c.pitIdx = b + kr;
    c.mode = 1;
    const n = capture(c, state.pk);
    return finish(state, c, run(c, n, prev(kr, kd), kd));
  }
  if (state.st === 3) { // safari
    c.pitIdx = b + state.at;
    if (move === STOP) return finish(state, c, null);
    const n = c.pits[b + state.at];
    c.pits[b + state.at] = 0;
    c.ny[p] = 0;
    return finish(state, c, run(c, n, state.at, state.dr));
  }

  const r = move - b;
  c.pitIdx = move;
  if (state.hand[p] > 0) { // namua: put a seed from the hand into the pit
    c.hand[p]--;
    c.pits[move]++;
    if (marker(c.pits, p, r)) {
      c.mode = 1;
      const nk = nearKichwa(r);
      if (nk < 0) return finish(state, c, { st: 2, pk: r, md: 1 }); // the player chooses the kichwa
      const kd = nk === RIGHT_KICHWA ? 1 : -1;
      const n = capture(c, r);
      return finish(state, c, run(c, n, prev(nk, kd), kd));
    }
    c.mode = 0;
    return finish(state, c, { st: 1, pk: r, md: 0, nm: 1, am: 3 });
  }
  // mtaji phase: the pit is chosen, then (if both ways are possible) the direction
  const s = firstSowings(c.pits, p);
  const options = (s.capture.length ? s.capture : s.plain).filter(([q]) => q === r).map(([, d]) => d);
  const mode = s.capture.length ? 1 : 0;
  const big = c.pits[move] > 15;
  const am = (options.includes(1) ? 1 : 0) | (options.includes(-1) ? 2 : 0);
  if (am === 3) return finish(state, c, { st: 1, pk: r, md: big ? 0 : mode, nm: 0, am });
  const dir = am === 1 ? 1 : -1;
  c.mode = big ? 0 : mode;
  const n = c.pits[move];
  c.pits[move] = 0;
  if (r === NYUMBA) c.ny[p] = 0;
  return finish(state, c, run(c, n, r, dir));
}

export const scores = (state) => [0, 1].map((p) => state.pits.slice(baseOf(p), baseOf(p) + OWN).reduce((a, x) => a + x, 0) + state.hand[p]);

/** Which pits wear a badge: the nyumba of each player while it has its powers, and the pit waiting for a direction. */
export function pitBadges(state) {
  const out = {};
  for (const p of [0, 1]) if (state.ny[p] && state.pits[baseOf(p) + NYUMBA] > 0) out[baseOf(p) + NYUMBA] = 'N';
  if (state.st === 1) out[baseOf(state.currentPlayer) + state.pk] = '→';
  return out;
}

// How good a position is for player 0: seeds in the inner row count most (they can be captured, but they capture), then the outer
// row and the hand; an intact nyumba is worth a little.
export function evaluate(state) {
  let score = 0;
  for (let p = 0; p < 2; p++) {
    const b = baseOf(p);
    let s = state.hand[p] * 9 + (state.ny[p] ? 12 : 0);
    for (let r = 0; r < OWN; r++) s += state.pits[b + r] * (r >= PER_ROW ? 14 : 8);
    score += p === 0 ? s : -s;
  }
  return score;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}

export function checkInvariants(state) {
  const errors = [];
  const total = state.pits.reduce((a, x) => a + x, 0) + state.hand[0] + state.hand[1];
  if (total !== TOTAL_STONES) errors.push(`${total} seeds instead of ${TOTAL_STONES}`);
  return errors;
}
