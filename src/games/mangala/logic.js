// Mangala, as it is played in Turkey today (the rules of the Turkish tournament regulation).
// Pits 0..5 belong to player 0, 6..11 to player 1; kazans[p] is player p's treasure. 4 stones per pit, 48 in all.
// Sowing runs counter-clockwise: your pits, your treasure, the opponent's pits (their treasure is skipped), your pits again.
// A move is the index of the pit that is played.
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';

export const TOTAL_STONES = 48;
export const QUIET_LIMIT = 100; // rule of this app: 50 moves each with no stone going into a treasure ends the game
const N = 6;
const STORE = -1; // the mover's own treasure in the sowing ring

export function pitOwner(i) {
  return i < N ? 0 : 1;
}
/** The pit across the board: pit 0 faces pit 11, pit 5 faces pit 6. */
export const opposite = (i) => 2 * N - 1 - i;

const side = (p) => Array.from({ length: N }, (_, i) => p * N + i);
const sideSum = (pits, p) => side(p).reduce((sum, i) => sum + pits[i], 0);
// the 13 places a stone of player p can land in, in sowing order
const RING = [0, 1].map((p) => [...side(p), STORE, ...side(1 - p)]);

export function initialState() {
  return { pits: Array(2 * N).fill(4), kazans: [0, 0], currentPlayer: 0, gameOver: false, winner: null, quiet: 0 };
}

// Any of your pits that holds at least one stone.
export function legalMoves(state) {
  if (state.gameOver) return [];
  return side(state.currentPlayer).filter((i) => state.pits[i] > 0);
}
export function isLegalMove(state, idx) {
  return legalMoves(state).includes(idx);
}

function resolveWinner(kazans) {
  if (kazans[0] > kazans[1]) return 0;
  if (kazans[1] > kazans[0]) return 1;
  return 'draw';
}

export function applyMove(state, pitIdx) {
  // A move that is not on the list changes nothing (the online check relies on this).
  if (state.gameOver || !isLegalMove(state, pitIdx)) {
    return { newState: state, meta: { pitIdx, player: state.currentPlayer, captured: 0, path: [], illegal: true } };
  }
  const p = state.currentPlayer;
  const pits = [...state.pits];
  const kazans = [...state.kazans];
  const ring = RING[p];

  // Take every stone. The first goes back into the same pit, the rest one by one onwards;
  // a single stone simply moves on to the next place.
  let stones = pits[pitIdx];
  pits[pitIdx] = 0;
  let pos = ring.indexOf(pitIdx) + (stones === 1 ? 1 : 0);
  const path = [];
  let last = null;
  while (stones > 0) {
    last = ring[pos % ring.length];
    if (last === STORE) kazans[p]++;
    else { pits[last]++; path.push(last); }
    stones--;
    pos++;
  }

  let captured = 0;
  const captureChain = [];
  const extraTurn = last === STORE;
  if (!extraTurn && pitOwner(last) !== p && pits[last] % 2 === 0) {
    // the last stone made an opponent's pit even: all of it goes to your treasure
    captured = pits[last];
    pits[last] = 0;
    captureChain.push(last);
  } else if (!extraTurn && pitOwner(last) === p && pits[last] === 1 && pits[opposite(last)] > 0) {
    // the last stone fell into an empty pit of yours: it takes the stones across, together with itself
    captured = pits[opposite(last)] + 1;
    captureChain.push(opposite(last), last);
    pits[opposite(last)] = 0;
    pits[last] = 0;
  }
  kazans[p] += captured;

  // The game ends as soon as one side is empty: whoever has the empty side takes every stone left on the other.
  let gameOver = false;
  for (const empty of [p, 1 - p]) {
    if (sideSum(pits, empty) > 0) continue;
    for (const i of side(1 - empty)) { kazans[empty] += pits[i]; pits[i] = 0; }
    gameOver = true;
    break;
  }
  // Rule of this app: plies since a stone last went into a treasure. Treasures only grow, so this bounds the game.
  const quiet = kazans[0] + kazans[1] > state.kazans[0] + state.kazans[1] ? 0 : (state.quiet || 0) + 1;
  if (!gameOver && quiet >= QUIET_LIMIT) {
    for (const q of [0, 1]) for (const i of side(q)) { kazans[q] += pits[i]; pits[i] = 0; } // everyone keeps their own side
    gameOver = true;
  }

  return {
    newState: {
      pits,
      kazans,
      currentPlayer: gameOver || extraTurn ? p : 1 - p,
      gameOver,
      winner: gameOver ? resolveWinner(kazans) : null,
      quiet,
    },
    meta: { pitIdx, player: p, captured, extraTurn, special: extraTurn, lastPit: last, path: [...new Set(path)], captureChain },
  };
}

// How good a position is for player 0: stones already in the treasures. Stones on the board can still go either way.
export function evaluate(state) {
  return state.kazans[0] - state.kazans[1];
}

// The computer player: shared search (src/ai/search.js) + this game's evaluate(). level: 'easy' | 'medium' | 'hard'.
export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}
