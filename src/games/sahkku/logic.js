// Sáhkku: pure rules, in the Vuovdaguoika / Gávkevuotna variant, after the rules published by the Centre for Sámi Studies (UiT, project
// Reaidu, "Vuovdaguoika-bircun", M. Berg-Nordlie, resting on Oahpt'ii Hánsa's rules) and Wikipedia "Sáhkku"; checked December 2026.
// See about.js for what is known and what this app decided.
//
// Board (layout.js): three rows of fifteen lines; each player has fifteen soldiers on the home row, asleep. The neutral king stands on the
// castle in the middle. A soldier runs along its home row, back along the middle row, along the enemy home row, and round the middle row
// and the enemy home row for ever. Nobody ever goes back to the own home row.
//
// state: b[i] 0 empty, 1 Light soldier, 2 Dark soldier, 3 sleeping Light, 4 sleeping Dark; king = the king's square, kown = 0 nobody, 1 Light, 2 Dark;
//        pend[k] the dice not yet played (values 1 2 3 4), owe = dice still to throw in the set (3 at the start of a turn), xs = how many X in
//        this set, again = 1 while an XXX lies unused (the player may throw all three again instead of using it), dice = the three dice of the set
//        (0 not yet thrown), trail = a number that depends on every move so far in order (the dice of a turn commute, see tab/logic.js).
//
// A turn is a set of three stick dice, each throw a move that nobody chooses (`chance`, docs/ARCHITECTURE.md): 30 + k, k = 0 X (1), 1 II (2),
// 2 III (3), 3 blank (4), all equally likely. Then every die is used for one move, in any order: a soldier or the king goes forward by
// that many lines; an X may instead wake the front-most sleeping soldier, which goes one line forward as it wakes. After three X the player
// either uses them or throws all three dice again (move RETHROW, only while none of the three is used).
// A move is `100 + from * 45 + to`: the die it uses is the distance. A soldier may not win the king when the line ahead of him holds a
// soldier of its own side (the king may not be pushed onto it).
// Rules of this app where the sources are silent: the dice have four equally likely faces; Light starts (at the table: whoever throws an X
// first); a soldier may not land on its own king's line; the dice must be used when they can; a game is ended after PLY_LIMIT moves
// (throws included): more soldiers wins, equal is a draw.
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';
import { squareAt, POSITION, nextPos, SQUARES, COLS, CASTLE } from './layout.js';

export const SOLDIERS = 15;
export const THROW = 30;
export const RETHROW = 91;
export const VALUES = [1, 2, 3, 4];     // what the four faces count: X II III blank
export const PLY_LIMIT = 3500;

export const encodeStep = (from, to) => 100 + from * SQUARES + to;
export function decodeMove(move) {
  if (move >= 100) return { from: Math.floor((move - 100) / SQUARES), to: (move - 100) % SQUARES };
  return { from: null, to: null }; // a throw, or the "throw again" button
}

export function initialState() {
  const b = Array(SQUARES).fill(0);
  for (let pos = 0; pos < COLS; pos++) { b[squareAt(0, pos)] = 3; b[squareAt(1, pos)] = 4; }
  return { b, king: CASTLE, kown: 0, pend: [0, 0, 0, 0], owe: 3, xs: 0, again: 0, dice: [0, 0, 0], trail: 0, lastThrow: -1, lastBy: 0, noMove: 0, currentPlayer: 0, gameOver: false, winner: null, plies: 0 };
}

export const chance = (state) => (!state.gameOver && state.owe > 0 ? { base: THROW, weights: [1, 1, 1, 1] } : null);

const awake = (p) => 1 + p, asleep = (p) => 3 + p;
export const soldiersOf = (state, p) => state.b.reduce((n, v) => n + (v === awake(p) || v === asleep(p) ? 1 : 0), 0);

/** The squares passed by a piece of player p from square s with a throw of d, the last one is where it lands. */
function pathOf(p, s, d) {
  const out = [];
  let pos = POSITION[p][s];
  for (let i = 0; i < d; i++) { pos = nextPos(pos); out.push(squareAt(p, pos)); }
  return out;
}

/** All the moves with the dice in `pend`: [{ move, from, to, n, capture, recruit, ram, wake }] */
export function movesFor(state) {
  const p = state.currentPlayer, you = 1 - p;
  const { b, king, kown, pend } = state;
  const mine = (v) => v === awake(p) || v === asleep(p);
  const front = frontSleeper(state);
  const out = [];
  VALUES.forEach((n, slot) => {
    if (!pend[slot]) return;
    for (let s = 0; s < SQUARES; s++) {
      const isKing = kown === p + 1 && s === king;
      const wake = n === 1 && s === front; // an X wakes the front sleeping soldier, which goes one line as it wakes
      if (b[s] !== awake(p) && !isKing && !wake) continue;
      const path = pathOf(p, s, n);
      const to = path[n - 1];
      // a soldier may not jump or land on its own soldiers; the king may jump them but not land on one
      if (mine(b[to])) continue;
      if (!isKing && path.slice(0, -1).some((q) => mine(b[q]))) continue;
      const enemy = b[to] === awake(you) || b[to] === asleep(you);
      let recruit = false, ram = false;
      if (!isKing && to === king) {
        if (kown === p + 1) continue; // its own king: a piece of its own
        const ahead = squareAt(p, nextPos(POSITION[p][to]));
        if (mine(b[ahead])) continue;
        recruit = true;
        ram = b[ahead] === awake(you) || b[ahead] === asleep(you);
      } else if (isKing && to === king) continue;
      out.push({ move: encodeStep(s, to), from: s, to, n, slot, capture: enemy ? 1 : 0, recruit, ram, king: isKing, wake });
    }
  });
  const seen = new Set();
  return out.filter((m) => (seen.has(m.move) ? false : (seen.add(m.move), true)));
}

/** Three X that are all still unused: the player may throw the three dice again instead. */
const canRethrow = (state) => state.again === 1 && state.pend[0] === 3;

/** The sleeping soldier of the player on turn that is furthest along (waking goes front first); -1 when none sleeps. */
function frontSleeper(state) {
  const p = state.currentPlayer;
  let best = -1, bestPos = -1;
  for (let s = 0; s < SQUARES; s++) if (state.b[s] === asleep(p) && POSITION[p][s] > bestPos) { best = s; bestPos = POSITION[p][s]; }
  return best;
}

export function legalMoves(state) {
  if (state.gameOver) return [];
  if (state.owe > 0) return VALUES.map((_, k) => THROW + k);
  const list = movesFor(state).map((m) => m.move);
  if (canRethrow(state)) list.push(RETHROW);
  return list.sort((a, b) => a - b);
}
export const isLegalMove = (state, move) => legalMoves(state).includes(move);

function finish(state) {
  const [a, c] = [soldiersOf(state, 0), soldiersOf(state, 1)];
  if (a === 0 || c === 0) return { ...state, gameOver: true, winner: a === 0 ? 1 : 0 };
  if (state.plies < PLY_LIMIT) return state;
  return { ...state, gameOver: true, winner: a === c ? 'draw' : a > c ? 0 : 1 };
}

/** After a throw or a move: if nothing is left to play, the other player throws. */
function settle(state) {
  if (state.owe > 0 || canRethrow(state)) return state;
  if (state.pend.every((x) => x === 0) || movesFor(state).length === 0) {
    const lost = state.pend.some((x) => x > 0);
    return { ...state, pend: [0, 0, 0, 0], owe: 3, xs: 0, again: 0, dice: [0, 0, 0], currentPlayer: 1 - state.currentPlayer, noMove: lost ? 1 : state.noMove };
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

  if (state.owe > 0) {
    const k = move - THROW, v = VALUES[k];
    const pend = [...state.pend];
    pend[k]++;
    const dice = [...state.dice];
    dice[3 - state.owe] = v;
    const owe = state.owe - 1;
    const xs = state.xs + (v === 1 ? 1 : 0);
    const again = owe === 0 && xs === 3 ? 1 : 0;
    const next = { ...state, pend, dice, owe, xs, again, lastThrow: k, lastBy: p, noMove: 0, plies };
    const settled = settle(next);
    const passed = owe === 0 && settled.owe === 3 && settled.currentPlayer !== p; // the set was thrown and nothing could be played
    const meta = { player: p, move, thrown: v, noMove: passed ? 1 : 0, extraTurn: again === 1 && owe === 0, captured: 0, from: null, to: null };
    return { newState: finish(settled), meta };
  }

  if (move === RETHROW) {
    const next = { ...state, pend: [0, 0, 0, 0], owe: 3, xs: 0, again: 0, dice: [0, 0, 0], noMove: 0, plies };
    return { newState: finish(next), meta: { player: p, move, rethrow: true, extraTurn: true, captured: 0, from: null, to: null } };
  }

  const chosen = movesFor(state).find((m) => m.move === move);
  const b = [...state.b], pend = [...state.pend];
  let king = state.king, kown = state.kown;
  pend[chosen.slot]--;
  let captured = 0;
  if (chosen.king) {
    if (chosen.capture) captured = 1;
    king = chosen.to;
  } else {
    if (chosen.capture) captured = 1;
    b[chosen.to] = awake(p); // a sleeping soldier wakes as it goes
    b[chosen.from] = 0;
    if (chosen.recruit) {
      // the king joins this side and is pushed one line ahead; an enemy soldier there is rammed
      const ahead = squareAt(p, nextPos(POSITION[p][chosen.to]));
      if (chosen.ram) { captured += 1; b[ahead] = 0; }
      king = ahead; kown = p + 1;
    }
  }
  if (chosen.king) { b[chosen.to] = 0; }
  const meta = { player: p, move, from: chosen.from, to: chosen.to, captured, woke: Boolean(chosen.wake), recruited: Boolean(chosen.recruit), steps: chosen.n, path: [chosen.to] };
  const next = settle({ ...state, b, king, kown, pend, again: 0, plies, noMove: 0 });
  const done = finish(next);
  return { newState: done.gameOver ? { ...done, currentPlayer: p } : done, meta };
}

// pieces: a soldier 1 / 2, a sleeping one kind 1 (square), the king kind 2 (crowned, his owner) or kind 3 (nobody's)
export const pieces = (state) => state.b.map((v, i) => {
  if (i === state.king) return state.kown === 0 ? 30 : 20 + state.kown - 1;
  if (v === 1 || v === 2) return v;
  if (v === 3 || v === 4) return 10 + v - 3;
  return 0;
});
export const scores = (state) => [soldiersOf(state, 0), soldiersOf(state, 1)];
export const diceView = (state) => ({
  by: state.lastBy, value: state.lastThrow < 0 ? -1 : VALUES[state.lastThrow], noMove: Boolean(state.noMove),
  faces: state.dice.map((v) => v === 1), shape: 'stick',
  pending: VALUES.flatMap((v, i) => Array(state.pend[i]).fill(v)), due: Boolean(state.owe) && !state.gameOver,
});

export function checkInvariants(state) {
  const errors = [];
  for (const p of [0, 1]) if (soldiersOf(state, p) > SOLDIERS) errors.push(`player ${p} has more than ${SOLDIERS} soldiers`);
  if (state.b.length !== SQUARES) errors.push('the board has the wrong size');
  if (state.b[state.king] !== 0) errors.push('the king shares a line with a soldier');
  return errors;
}

// How good a position is for player 0: soldiers (the main thing), awake ones and how far they have come, and who holds the king.
export function evaluate(state) {
  if (state.gameOver) return state.winner === 0 ? 1e5 : state.winner === 1 ? -1e5 : 0;
  let score = 0;
  for (let s = 0; s < SQUARES; s++) {
    const v = state.b[s];
    if (!v) continue;
    const p = (v - 1) % 2, sign = p === 0 ? 1 : -1;
    score += sign * (100 + (v <= 2 ? 6 + POSITION[p][s] * 0.25 : 0));
  }
  if (state.kown) score += (state.kown === 1 ? 1 : -1) * 25;
  return score;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate, chance }, state, level, rng);
}
