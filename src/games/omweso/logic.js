// Omweso (Uganda): pure rules. pits[i]: seeds in pit i. Player 0 owns pits 0..15, player 1 owns pits 16..31. Each player's 16 pits
// form a loop numbered in the sowing direction (counter-clockwise as the owner sees the board): the back row from the owner's
// left to right (own pits 0..7), then the front row from right to left (own pits 8..15). See games/boardLayout.js (boardRows4).
// A move is the pit to lift (an own pit with at least 2 seeds). Its seeds are sown one by one into the next own pits.
//   - if the last seed falls into a pit that already held seeds, all of them are lifted and sown on (a relay); the lap ends in
//     an empty pit
//   - if a lap ends in an occupied pit of the front row and both enemy pits facing it (the front pit and the back pit of that
//     column) hold seeds, both are captured and their seeds are sown, starting from the pit where that lap began
//   - a turn may sow at most MAX_DROPS seeds in all (a known limitation: the turn simply ends there)
// The last player who can still move wins. A draw after QUIET_LIMIT plies without a capture (a rule of this app).
// First version: the fixed start of 4 seeds in every pit of each back row; no free arrangement and no reverse sowing.
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';

export const ROWS = 4;
export const PER_ROW = 8;
export const OWN = 2 * PER_ROW;           // pits per player
export const TOTAL_STONES = 64;
export const MAX_DROPS = 2000;
export const QUIET_LIMIT = 80;

export const pitOwner = (i) => (i < OWN ? 0 : 1);
export const baseOf = (p) => p * OWN;

export function initialState() {
  const pits = Array(2 * OWN).fill(0);
  for (let p = 0; p < 2; p++) for (let i = 0; i < PER_ROW; i++) pits[baseOf(p) + i] = 4;
  return { pits, currentPlayer: 0, gameOver: false, winner: null, quiet: 0 };
}

/** The two enemy pits facing the own front pit `idx`: [front, back] of the same column, or null if idx is not a front pit. */
export function facing(idx) {
  const p = pitOwner(idx), j = idx - baseOf(p) - PER_ROW; // 0..7 along the front row, right to left
  if (j < 0) return null;
  const c = PER_ROW - 1 - j, opp = baseOf(1 - p);
  return [opp + PER_ROW + c, opp + PER_ROW - 1 - c];
}

export function legalMoves(state) {
  if (state.gameOver) return [];
  const b = baseOf(state.currentPlayer);
  const out = [];
  for (let i = b; i < b + OWN; i++) if (state.pits[i] >= 2) out.push(i);
  return out;
}
export const isLegalMove = (state, move) => Number.isInteger(move) && legalMoves(state).includes(move);

function play(pitsIn, p, start) {
  const pits = [...pitsIn];
  const b = baseOf(p);
  const next = (i) => b + ((i - b + 1) % OWN);
  const path = [];
  let captured = 0, drops = 0, capturedPits = [];
  let lapStart = start;
  let hand = pits[start];
  pits[start] = 0;
  let at = start; // the pit before the first seed is dropped
  for (;;) {
    // sow the seeds in hand, one by one, from the pit after `at`
    while (hand > 0 && drops < MAX_DROPS) {
      at = next(at);
      pits[at]++; hand--; drops++;
      path.push(at);
    }
    if (drops >= MAX_DROPS) { pits[at] += hand; hand = 0; break; } // the guard: the seeds still in hand stay where the turn ends
    if (pits[at] <= 1) break; // the lap ended in an empty pit: the turn is over
    const f = facing(at);
    if (f && pits[f[0]] > 0 && pits[f[1]] > 0) {
      // capture both facing pits and sow the captured seeds from the pit where this lap began
      hand = pits[f[0]] + pits[f[1]];
      captured += hand;
      capturedPits.push(f[0], f[1]);
      pits[f[0]] = 0; pits[f[1]] = 0;
      at = b + ((lapStart - b - 1 + OWN) % OWN); // the pit before it, so that the first captured seed lands on the lap's first pit
      continue;
    }
    // relay: lift the pit and sow on from there
    hand = pits[at];
    pits[at] = 0;
    lapStart = at;
  }
  return { pits, path, captured, capturedPits, drops };
}

export function applyMove(state, move) {
  const p = state.currentPlayer;
  if (!isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player: p, move } };
  const { pits, path, captured, capturedPits } = play(state.pits, p, move);
  const next = 1 - p;
  const quiet = captured > 0 ? 0 : state.quiet + 1;
  const draft = { pits, currentPlayer: next, gameOver: false, winner: null, quiet };
  let winner = null;
  if (legalMoves(draft).length === 0) winner = p;
  else if (quiet >= QUIET_LIMIT) winner = 'draw';
  const gameOver = winner !== null;
  return {
    newState: { ...draft, currentPlayer: gameOver ? p : next, gameOver, winner },
    meta: { player: p, move, pitIdx: move, captured, path, captureChain: capturedPits },
  };
}

const side = (pits, p) => pits.slice(baseOf(p), baseOf(p) + OWN).reduce((a, b) => a + b, 0);
export const scores = (state) => [side(state.pits, 0), side(state.pits, 1)];

// How good a position is for player 0: seeds on the own side, and pits that can still be played.
export function evaluate(state) {
  let score = 0;
  for (let p = 0; p < 2; p++) {
    const b = baseOf(p);
    let s = 0;
    for (let i = b; i < b + OWN; i++) {
      const n = state.pits[i];
      s += n * 10 + (n >= 2 ? 6 : 0) + (i >= b + PER_ROW && n > 0 ? 4 : 0);
    }
    score += p === 0 ? s : -s;
  }
  return score;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}
