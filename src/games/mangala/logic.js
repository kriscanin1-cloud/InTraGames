import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';
export const TOTAL_STONES = 48;
export const WIN_THRESHOLD = 25;

export function pitOwner(i) {
  return i < 6 ? 0 : 1;
}

// Legal moves: a pit needs at least 2 stones (one always stays behind).
export function legalMoves(state) {
  if (state.gameOver) return [];
  const start = state.currentPlayer === 0 ? 0 : 6;
  const out = [];
  for (let i = start; i < start + 6; i++) if (state.pits[i] > 1) out.push(i);
  return out;
}
export function isLegalMove(state, idx) {
  return legalMoves(state).includes(idx);
}

export function initialState() {
  return {
    pits: Array(12).fill(4),
    kazans: [0, 0],
    currentPlayer: 0,
    gameOver: false,
    winner: null,
  };
}

function checkOver(pits, kazans) {
  if (kazans[0] >= WIN_THRESHOLD) return true;
  if (kazans[1] >= WIN_THRESHOLD) return true;
  if (kazans[0] === 24 && kazans[1] === 24) return true;
  // The game ends when neither player can move (every pit holds 0 or 1 stone)
  const p0CanMove = pits.slice(0, 6).some(p => p > 1);
  const p1CanMove = pits.slice(6).some(p => p > 1);
  return !p0CanMove && !p1CanMove;
}

function finalizePits(pits, kazans) {
  const p = [...pits];
  const k = [...kazans];
  const s0 = p.slice(0, 6).reduce((a, b) => a + b, 0);
  const s1 = p.slice(6).reduce((a, b) => a + b, 0);
  k[0] += s0;
  k[1] += s1;
  for (let i = 0; i < 12; i++) p[i] = 0;
  return { pits: p, kazans: k };
}

function resolveWinner(kazans) {
  if (kazans[0] > kazans[1]) return 0;
  if (kazans[1] > kazans[0]) return 1;
  return 'draw';
}

export function applyMove(state, pitIdx) {
  // A move that is not on the list (an empty or foreign pit, any other number, a finished game) changes nothing.
  // The online layer relies on this: it re-plays the opponent's moves and must be able to reject impossible ones.
  if (state.gameOver || !isLegalMove(state, pitIdx)) {
    return { newState: state, meta: { pitIdx, player: state.currentPlayer, captured: 0, path: [], illegal: true } };
  }
  const { currentPlayer } = state;
  let pits = [...state.pits];
  let kazans = [...state.kazans];

  let stones = pits[pitIdx] - 1;
  pits[pitIdx] = 1;
  let cur = pitIdx;
  const path = [];

  while (stones > 0) {
    cur = (cur + 1) % 12;
    if (cur === pitIdx) continue;
    pits[cur]++;
    path.push(cur);
    stones--;
  }

  let captured = 0;
  let captureChain = [];
  let checkIdx = cur;

  while (
    pitOwner(checkIdx) !== currentPlayer &&
    (pits[checkIdx] === 2 || pits[checkIdx] === 4)
  ) {
    captureChain.push(checkIdx);
    captured += pits[checkIdx];
    pits[checkIdx] = 0;
    checkIdx = (checkIdx - 1 + 12) % 12;
    if (checkIdx === pitIdx) break;
  }

  kazans[currentPlayer] += captured;

  let gameOver = false;
  let winner = null;

  if (checkOver(pits, kazans)) {
    const fin = finalizePits(pits, kazans);
    pits = fin.pits;
    kazans = fin.kazans;
    gameOver = true;
    winner = resolveWinner(kazans);
  }

let nextPlayer;
  if (gameOver) {
    nextPlayer = currentPlayer;
  } else {
    const opponent = 1 - currentPlayer;
    const opponentStart = opponent === 0 ? 0 : 6;
    const opponentCanMove = pits.slice(opponentStart, opponentStart + 6).some(p => p > 1);
    if (opponentCanMove) {
      nextPlayer = opponent;
    } else {
      // opponent can't move — current player continues
      const currentStart = currentPlayer === 0 ? 0 : 6;
      const currentCanMove = pits.slice(currentStart, currentStart + 6).some(p => p > 1);
      nextPlayer = currentCanMove ? currentPlayer : opponent;
    }
  }
  return {
    newState: {
      pits,
      kazans,
      currentPlayer: nextPlayer,
      gameOver,
      winner,
    },
    meta: {
      pitIdx,
      player: currentPlayer,
      captured,
      lastPit: cur,
      path: [...new Set(path)],
      captureChain,
    },
  };
}

// How good a position is for player 0. Stones left on your own side count for you when the game ends, but can still be captured: half weight.
export function evaluate(state) {
  const side0 = state.pits.slice(0, 6).reduce((a, b) => a + b, 0);
  const side1 = state.pits.slice(6).reduce((a, b) => a + b, 0);
  return state.kazans[0] - state.kazans[1] + 0.5 * (side0 - side1);
}

// The computer player: shared search (src/ai/search.js) + this game's evaluate(). level: 'easy' | 'medium' | 'hard'.
export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}
