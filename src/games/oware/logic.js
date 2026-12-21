import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';
export const TOTAL_STONES = 48;
export const WIN_THRESHOLD = 25;
export const QUIET_LIMIT = 60; // endless endgames: no capture for this many plies ends the game

export function pitOwner(i) {
  return i < 6 ? 0 : 1;
}

export function initialState() {
  return {
    pits: Array(12).fill(4),
    kazans: [0, 0],
    currentPlayer: 0,
    gameOver: false,
    winner: null,
    quiet: 0, // plies since the last capture
  };
}

function sow(pits, pitIdx) {
  const p = [...pits];
  let stones = p[pitIdx];
  p[pitIdx] = 0;
  let cur = pitIdx;
  const path = [];
  while (stones > 0) {
    cur = (cur + 1) % 12;
    if (cur === pitIdx) continue; // 12+ stones: the source pit is skipped
    p[cur]++;
    path.push(cur);
    stones--;
  }
  return { pits: p, last: cur, path };
}

function sideSum(pits, player) {
  const start = player === 0 ? 0 : 6;
  let t = 0;
  for (let i = start; i < start + 6; i++) t += pits[i];
  return t;
}

// Legal moves: any non-empty own pit; if the opponent has no stones the move must give them some.
export function legalMoves(state) {
  if (state.gameOver) return [];
  const { pits, currentPlayer } = state;
  const start = currentPlayer === 0 ? 0 : 6;
  const opponent = 1 - currentPlayer;
  const moves = [];
  for (let i = start; i < start + 6; i++) {
    if (pits[i] === 0) continue;
    if (sideSum(pits, opponent) === 0 && sideSum(sow(pits, i).pits, opponent) === 0) continue;
    moves.push(i);
  }
  return moves;
}

export function isLegalMove(state, idx) {
  return legalMoves(state).includes(idx);
}

function checkOver(pits, kazans, nextState, quiet) {
  if (quiet >= QUIET_LIMIT) return true;
  if (kazans[0] >= WIN_THRESHOLD) return true;
  if (kazans[1] >= WIN_THRESHOLD) return true;
  if (kazans[0] === 24 && kazans[1] === 24) return true;
  // the player to move has no legal move (no stones, or cannot feed an empty opponent)
  return legalMoves(nextState).length === 0;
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
  const { currentPlayer } = state;
  if (!isLegalMove(state, pitIdx)) {
    // the UI never offers illegal moves; ignore the call
    return {
      newState: state,
      meta: { pitIdx, player: currentPlayer, captured: 0, isGrandSlam: false, lastPit: pitIdx, path: [], captureChain: [], illegal: true },
    };
  }

  const sown = sow(state.pits, pitIdx);
  let pits = sown.pits;
  const cur = sown.last;
  let kazans = [...state.kazans];

  // Chain capture backwards from the last pit while opponent pits hold 2 or 3
  const chain = [];
  let captured = 0;
  let idx = cur;
  while (pitOwner(idx) !== currentPlayer && (pits[idx] === 2 || pits[idx] === 3)) {
    chain.push(idx);
    captured += pits[idx];
    idx = (idx - 1 + 12) % 12;
  }

  // Grand slam: a capture that would take every stone the opponent has captures nothing
  const isGrandSlam = captured > 0 && captured === sideSum(pits, 1 - currentPlayer);
  let captureChain = [];
  if (isGrandSlam) {
    captured = 0;
  } else {
    pits = [...pits];
    for (const i of chain) pits[i] = 0;
    captureChain = chain;
  }
  kazans[currentPlayer] += captured;

  const nextPlayer = 1 - currentPlayer;
  const nextState = { pits, kazans, currentPlayer: nextPlayer };
  const quiet = captured > 0 ? 0 : (state.quiet || 0) + 1;

  let gameOver = false;
  let winner = null;
  if (checkOver(pits, kazans, nextState, quiet)) {
    const fin = finalizePits(pits, kazans);
    pits = fin.pits;
    kazans = fin.kazans;
    gameOver = true;
    winner = resolveWinner(kazans);
  }

  return {
    newState: { pits, kazans, currentPlayer: gameOver ? currentPlayer : nextPlayer, gameOver, winner, quiet },
    meta: { pitIdx, player: currentPlayer, captured, isGrandSlam, lastPit: cur, path: [...new Set(sown.path)], captureChain },
  };
}

/** Why the computer played a move, beyond what the engine sees by itself (src/ai/explain.js): a grand slam captures nothing. */
export function explainExtra(state, move, meta) {
  return meta.isGrandSlam ? [{ id: 'grandSlam' }] : [];
}

// How good a position is for player 0: seeds captured, plus a little for seeds kept at home (they give choices and may be collected at the end).
export function evaluate(state) {
  const side0 = state.pits.slice(0, 6).reduce((a, b) => a + b, 0);
  const side1 = state.pits.slice(6).reduce((a, b) => a + b, 0);
  return state.kazans[0] - state.kazans[1] + 0.25 * (side0 - side1);
}

// The computer player: shared search (src/ai/search.js) + this game's evaluate(). level: 'easy' | 'medium' | 'hard'.
export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}
