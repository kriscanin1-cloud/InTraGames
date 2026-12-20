// Pallanguzhi (South India), one round, 6 seeds a pit: pure rules. Pits 0..6 belong to player 0, 7..13 to player 1 (two rows
// of seven, no stores). kazans[p] counts the seeds player p has won; they are off the board. 84 seeds in all.
// Sowing runs round the 14 pits in order (0, 1, ... 13, 0, ...), one seed per pit, starting at the pit after the one lifted.
// A move is the index of the pit that is lifted. After the last seed, look at the next pit:
//   it holds seeds             lift them all and sow on (the relay), at most 1,000 drops in a turn;
//   it is empty and the one after it holds seeds   the mover takes that pit and the turn ends;
//   both are empty             the turn ends with nothing taken.
// Pasu: whenever a drop makes a pit hold exactly 4, the owner of that pit takes the 4 at once.
// When the player to move has no seeds, the round ends: seeds left on the board go to their owners; more seeds wins.
// A rule of this app: 50 moves each without a seed won ends the round the same way, so a game cannot go on forever.
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';

export const TOTAL_STONES = 84;
export const SEEDS = 6;
export const PASU = 4;
export const DROP_LIMIT = 1000; // seeds dropped in one turn, so that applyMove always returns
export const QUIET_LIMIT = 100; // rule of this app: plies without a seed won
const N = 7, PITS = 2 * N;

export const pitOwner = (i) => (i < N ? 0 : 1);
const side = (p) => Array.from({ length: N }, (_, i) => p * N + i);
const sideSum = (pits, p) => side(p).reduce((sum, i) => sum + pits[i], 0);

export function initialState() {
  return { pits: Array(PITS).fill(SEEDS), kazans: [0, 0], currentPlayer: 0, gameOver: false, winner: null, quiet: 0 };
}

export function legalMoves(state) {
  if (state.gameOver) return [];
  return side(state.currentPlayer).filter((i) => state.pits[i] > 0);
}
export const isLegalMove = (state, idx) => legalMoves(state).includes(idx);

const resolveWinner = (kazans) => (kazans[0] > kazans[1] ? 0 : kazans[1] > kazans[0] ? 1 : 'draw');

export function applyMove(state, pitIdx) {
  if (state.gameOver || !isLegalMove(state, pitIdx)) {
    return { newState: state, meta: { pitIdx, player: state.currentPlayer, captured: 0, path: [], illegal: true } };
  }
  const p = state.currentPlayer;
  const pits = [...state.pits];
  const kazans = [...state.kazans];
  const path = [];
  const captureChain = [];
  let from = pitIdx, drops = 0, won = 0, pasu = 0;

  for (;;) {
    let seeds = pits[from];
    pits[from] = 0;
    let at = from;
    while (seeds > 0) {
      at = (at + 1) % PITS;
      pits[at]++;
      path.push(at);
      seeds--;
      drops++;
      if (pits[at] === PASU) { // a prize for the owner of the pit
        kazans[pitOwner(at)] += PASU;
        if (pitOwner(at) === p) won += PASU;
        pits[at] = 0;
        pasu++;
        captureChain.push(at);
      }
    }
    const next = (at + 1) % PITS, beyond = (at + 2) % PITS;
    if (pits[next] > 0) {
      if (drops >= DROP_LIMIT) break;
      from = next;
      continue;
    }
    if (pits[beyond] > 0) {
      kazans[p] += pits[beyond];
      won += pits[beyond];
      captureChain.push(beyond);
      pits[beyond] = 0;
    }
    break;
  }

  // the round ends when the player to move next has no seeds, or after a long time without a seed won
  const next = 1 - p;
  const total = kazans[0] + kazans[1];
  const quiet = total > state.kazans[0] + state.kazans[1] ? 0 : state.quiet + 1;
  let gameOver = false;
  if (sideSum(pits, next) === 0 || quiet >= QUIET_LIMIT) {
    for (const q of [0, 1]) { kazans[q] += sideSum(pits, q); for (const i of side(q)) pits[i] = 0; }
    gameOver = true;
  }
  return {
    newState: { pits, kazans, currentPlayer: gameOver ? p : next, gameOver, winner: gameOver ? resolveWinner(kazans) : null, quiet },
    meta: { pitIdx, player: p, captured: won, pasu, lastPit: path[path.length - 1], path: [...new Set(path)], captureChain },
  };
}

// How good a position is for player 0: the seeds each has won.
export function evaluate(state) {
  return state.kazans[0] - state.kazans[1];
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}
