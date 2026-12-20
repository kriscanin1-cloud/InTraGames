import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';
export const TOTAL_STONES = 162;
export const WIN_THRESHOLD = 82;
export const QUIET_LIMIT = 100; // rule of this app: 50 moves each with no stone going into a kazan ends the game

export function pitOwner(i) {
  return i < 9 ? 0 : 1;
}

// Legal moves: any non-empty pit of the player to move.
export function legalMoves(state) {
  if (state.gameOver) return [];
  const start = state.currentPlayer === 0 ? 0 : 9;
  const out = [];
  for (let i = start; i < start + 9; i++) if (state.pits[i] > 0) out.push(i);
  return out;
}
export function isLegalMove(state, idx) {
  return legalMoves(state).includes(idx);
}

export function initialState() {
  return {
    pits: Array(18).fill(9),
    kazans: [0, 0],
    tuz: [-1, -1],
    currentPlayer: 0,
    gameOver: false,
    winner: null,
    quiet: 0,
  };
}

function applyTuz(pits, kazans, tuz) {
  const p = [...pits];
  const k = [...kazans];
  for (let player = 0; player < 2; player++) {
    if (tuz[player] !== -1 && p[tuz[player]] > 0) {
      k[player] += p[tuz[player]];
      p[tuz[player]] = 0;
    }
  }
  return { pits: p, kazans: k };
}

function resolveWinner(kazans) {
  if (kazans[0] > kazans[1]) return 0;
  if (kazans[1] > kazans[0]) return 1;
  return 'draw';
}

function checkOver(pits, kazans, nextPlayer) {
  if (kazans[0] >= WIN_THRESHOLD) return true;
  if (kazans[1] >= WIN_THRESHOLD) return true;
  if (kazans[0] === 81 && kazans[1] === 81) return true;
  // the player who is to move has nothing to play: game over, each side keeps its own stones
  const side = nextPlayer === 0 ? pits.slice(0, 9) : pits.slice(9);
  return side.reduce((a, b) => a + b, 0) === 0;
}

function finalizePits(pits, kazans) {
  const p = [...pits];
  const k = [...kazans];
  const s0 = p.slice(0, 9).reduce((a, b) => a + b, 0);
  const s1 = p.slice(9).reduce((a, b) => a + b, 0);
  k[0] += s0;
  k[1] += s1;
  for (let i = 0; i < 18; i++) p[i] = 0;
  return { pits: p, kazans: k };
}

export function applyMove(state, pitIdx) {
  // A move that is not on the list (an empty or foreign pit, any other number, a finished game) changes nothing.
  // The online layer relies on this: it re-plays the opponent's moves and must be able to reject impossible ones.
  if (state.gameOver || !isLegalMove(state, pitIdx)) {
    return { newState: state, meta: { pitIdx, player: state.currentPlayer, captured: 0, path: [], illegal: true } };
  }
  const { tuz: tuzIn, currentPlayer } = state;
  let pits = [...state.pits];
  let kazans = [...state.kazans];
  let tuz = [...tuzIn];

  let stones = pits[pitIdx];
  pits[pitIdx] = 0;
  // The first stone is dropped back into the source pit; a lone stone moves to the next pit.
  let cur = stones > 1 ? (pitIdx + 17) % 18 : pitIdx;
  const path = [];

  while (stones > 0) {
    cur = (cur + 1) % 18;
    pits[cur]++;
    path.push(cur);
    stones--;
  }

  ({ pits, kazans } = applyTuz(pits, kazans, tuz));

  let captured = 0;
  let newTuz = false;

  if (pitOwner(cur) !== currentPlayer && pits[cur] % 2 === 0 && pits[cur] > 0) {
    captured = pits[cur];
    kazans[currentPlayer] += captured;
    pits[cur] = 0;
  }

  if (pitOwner(cur) !== currentPlayer && pits[cur] === 3 && tuz[currentPlayer] === -1) {
    const notLastPit = currentPlayer === 0 ? cur !== 17 : cur !== 8;
    const oppTuz = tuz[1 - currentPlayer];
    const notOpponentTuz = oppTuz === -1 || oppTuz % 9 !== cur % 9;
    if (notLastPit && notOpponentTuz) {
      tuz[currentPlayer] = cur;
      kazans[currentPlayer] += 3;
      pits[cur] = 0;
      newTuz = true;
    }
  }

  ({ pits, kazans } = applyTuz(pits, kazans, tuz));

  let gameOver = false;
  let winner = null;

  // Plies since a stone last went into a kazan. Kazans only grow, so this bounds the game.
  const quiet = kazans[0] + kazans[1] > state.kazans[0] + state.kazans[1] ? 0 : (state.quiet || 0) + 1;

  if (checkOver(pits, kazans, 1 - currentPlayer) || quiet >= QUIET_LIMIT) {
    const fin = finalizePits(pits, kazans);
    pits = fin.pits;
    kazans = fin.kazans;
    gameOver = true;
    winner = resolveWinner(kazans);
  }

  const nextPlayer = gameOver ? currentPlayer : 1 - currentPlayer;

  return {
    newState: { pits, kazans, tuz, currentPlayer: nextPlayer, gameOver, winner, quiet },
    meta: { pitIdx, player: currentPlayer, captured, newTuz, lastPit: cur, path: [...new Set(path)] },
  };
}

// How good a position is for player 0 (player 1 is the negative). Kazan stones are won; a tuz keeps paying for the rest of the game.
const TUZ_VALUE = 9;
export function evaluate(state) {
  const tuz = (state.tuz[0] !== -1 ? TUZ_VALUE : 0) - (state.tuz[1] !== -1 ? TUZ_VALUE : 0);
  return state.kazans[0] - state.kazans[1] + tuz;
}

// The computer player: shared search (src/ai/search.js) + this game's evaluate(). level: 'easy' | 'medium' | 'hard'.
export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}
