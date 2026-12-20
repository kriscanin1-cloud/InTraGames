// Congkak (Malaysia, Indonesia), the seven-hole game after Wikipedia: pure rules. Pits 0..6 belong to player 0, 7..13 to
// player 1; kazans[p] is player p's store. 7 seeds in every hole, 98 in all. The app plays in turns from the start.
// Sowing runs clockwise, one seed per place: your holes, your own store, the opponent's holes (their store is skipped).
// A move is the index of the hole that is played. The seeds are sown from the NEXT place on. After the last seed:
//   an occupied hole (either side)  take all its seeds and sow on (the relay), at most 1,000 drops in a turn;
//   your store                      the same player moves again (state.currentPlayer stays);
//   an empty hole of yours          that seed and the seeds in the hole across go to your store, the turn ends;
//   an empty hole of the opponent   the turn ends.
// When the player to move has no seeds in their holes, the other player adds what is left on their own side to their
// store and the game ends; more seeds in the store wins. Every turn puts at least one seed into the mover's store (a sowing
// from your holes reaches your store within one lap, and a capture banks a seed), so a game has at most 98 turns.
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';

export const TOTAL_STONES = 98;
export const DROP_LIMIT = 1000; // seeds dropped in one turn, so that applyMove always returns
const N = 7;
const STORE = -1; // the mover's own store in the sowing ring

export const pitOwner = (i) => (i < N ? 0 : 1);
/** The hole across the board: hole 0 faces hole 13, hole 6 faces hole 7. */
export const opposite = (i) => 2 * N - 1 - i;

const side = (p) => Array.from({ length: N }, (_, i) => p * N + i);
const sideSum = (pits, p) => side(p).reduce((sum, i) => sum + pits[i], 0);
// the 15 places a seed of player p can land in, in sowing order
const RING = [0, 1].map((p) => [...side(p), STORE, ...side(1 - p)]);

export function initialState() {
  return { pits: Array(2 * N).fill(7), kazans: [0, 0], currentPlayer: 0, gameOver: false, winner: null };
}

export function legalMoves(state) {
  if (state.gameOver) return [];
  return side(state.currentPlayer).filter((i) => state.pits[i] > 0);
}
export const isLegalMove = (state, idx) => legalMoves(state).includes(idx);

function resolveWinner(kazans) {
  if (kazans[0] > kazans[1]) return 0;
  if (kazans[1] > kazans[0]) return 1;
  return 'draw';
}

export function applyMove(state, pitIdx) {
  if (state.gameOver || !isLegalMove(state, pitIdx)) {
    return { newState: state, meta: { pitIdx, player: state.currentPlayer, captured: 0, path: [], illegal: true } };
  }
  const p = state.currentPlayer;
  const pits = [...state.pits];
  const kazans = [...state.kazans];
  const ring = RING[p];

  const path = [];
  const captureChain = [];
  let from = pitIdx, drops = 0, last = null, captured = 0, extraTurn = false;
  for (;;) {
    let seeds = pits[from];
    pits[from] = 0;
    let pos = ring.indexOf(from);
    while (seeds > 0) {
      pos = (pos + 1) % ring.length;
      last = ring[pos];
      if (last === STORE) kazans[p]++;
      else { pits[last]++; path.push(last); }
      seeds--;
      drops++;
    }
    if (last === STORE) { extraTurn = true; break; }
    if (pits[last] > 1) {              // an occupied hole: pick it up and sow on
      if (drops >= DROP_LIMIT) break;
      from = last;
      continue;
    }
    if (pitOwner(last) === p) {        // an empty hole of yours: it and the hole across go to the store
      const across = opposite(last);
      captured = pits[last] + pits[across];
      captureChain.push(across, last);
      pits[last] = 0;
      pits[across] = 0;
      kazans[p] += captured;
    }
    break;
  }

  // the player to move next; with no seeds in their holes the round ends and the other player keeps their own side
  const next = extraTurn ? p : 1 - p;
  let gameOver = false;
  if (sideSum(pits, next) === 0) {
    const other = 1 - next;
    kazans[other] += sideSum(pits, other);
    for (const i of side(other)) pits[i] = 0;
    gameOver = true;
  }
  return {
    newState: { pits, kazans, currentPlayer: gameOver ? p : next, gameOver, winner: gameOver ? resolveWinner(kazans) : null },
    meta: { pitIdx, player: p, captured, extraTurn, special: extraTurn, lastPit: last, path: [...new Set(path)], captureChain },
  };
}

// How good a position is for player 0: the seeds in the stores (seeds on the board can still go either way).
export function evaluate(state) {
  return state.kazans[0] - state.kazans[1];
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}
