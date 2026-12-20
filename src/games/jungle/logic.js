// Jungle (Dou Shou Qi, China): pure rules. board[i]: 0 empty, otherwise rank * 10 + player (see layout.js for the squares).
// Ranks: 1 rat, 2 cat, 3 dog, 4 wolf, 5 leopard, 6 tiger, 7 lion, 8 elephant. Player 0 sits at the bottom and moves first.
// A move is from * 100 + to: one square up, down, left or right, or a lion's or tiger's leap across a river.
//   - nobody enters their own den; only the rat enters the water
//   - a piece takes an enemy of the same or a lower rank by moving onto it; the rat takes the elephant (from land),
//     the elephant never takes the rat
//   - a piece in the water and a piece on land never take each other (a rat in the water is caught only by a rat in the water)
//   - an enemy standing in one of your traps has rank 0: any of your pieces takes it
//   - the lion and the tiger leap straight across a river, along a column or a row, unless a rat is in the water on the way
// Walking into the enemy den, or taking all enemy pieces, wins. A player with no move loses (a rule of this app; it is rare).
// A draw after QUIET_LIMIT plies without a capture (a rule of this app).
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';
import { W, H, RIVER, DEN, TRAPS } from './layout.js';

export const SQUARES = W * H;
export const QUIET_LIMIT = 60;
export const RAT = 1, CAT = 2, DOG = 3, WOLF = 4, LEOPARD = 5, TIGER = 6, LION = 7, ELEPHANT = 8;
/** Many Chinese sets let the tiger leap across a river sideways too, like the lion. */
export const TIGER_LEAPS_SIDEWAYS = true;
const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]]; // up, down, left, right
const WATER = new Set(RIVER);

export const code = (rank, player) => rank * 10 + player;
export const rankOf = (v) => Math.floor(v / 10);
export const ownerOf = (v) => v % 10;
export const encodeMove = (from, to) => from * 100 + to;
export const isWater = (i) => WATER.has(i);
const rowOf = (i) => Math.floor(i / W);
const colOf = (i) => i % W;

// [square, rank] of player 1 (top); player 0 has the same set turned by 180 degrees
const START_TOP = [[0, LION], [6, TIGER], [8, DOG], [12, CAT], [14, RAT], [16, LEOPARD], [18, WOLF], [20, ELEPHANT]];

export function initialState() {
  const board = Array(SQUARES).fill(0);
  for (const [i, rank] of START_TOP) {
    board[i] = code(rank, 1);
    board[SQUARES - 1 - i] = code(rank, 0);
  }
  return { board, currentPlayer: 0, gameOver: false, winner: null, quiet: 0, plies: 0 };
}

export function decodeMove(move) {
  return { from: Math.floor(move / 100), to: move % 100 };
}

/** May the piece on `from` take the enemy piece on `to`? */
export function canTake(board, from, to) {
  const a = board[from], d = board[to];
  if (!a || !d || ownerOf(a) === ownerOf(d)) return false;
  if (isWater(from) !== isWater(to)) return false; // water and land never take each other
  if (TRAPS[ownerOf(a)].includes(to)) return true; // an enemy in your trap has rank 0
  const ka = rankOf(a), kd = rankOf(d);
  if (ka === RAT && kd === ELEPHANT) return true;
  if (ka === ELEPHANT && kd === RAT) return false;
  return ka >= kd;
}

/** The square where a piece entering the water at `next` going (dr, dc) lands on the far bank, or -1 if a rat is in the way. */
function leap(board, next, dr, dc) {
  let r = rowOf(next), c = colOf(next);
  while (r >= 0 && r < H && c >= 0 && c < W && isWater(r * W + c)) {
    if (board[r * W + c]) return -1; // only a rat can be in the water
    r += dr; c += dc;
  }
  return r * W + c; // rivers never touch the edge, so the far bank is on the board
}

function movesFrom(board, from) {
  const v = board[from], p = ownerOf(v), rank = rankOf(v);
  const out = [];
  DIRS.forEach(([dr, dc]) => {
    const r = rowOf(from) + dr, c = colOf(from) + dc;
    if (r < 0 || r >= H || c < 0 || c >= W) return;
    let to = r * W + c;
    if (isWater(to)) {
      const leaps = rank === LION || (rank === TIGER && (dr !== 0 || TIGER_LEAPS_SIDEWAYS));
      if (rank === RAT) { /* swims */ } else if (leaps) to = leap(board, to, dr, dc);
      else return;
      if (to < 0) return;
    }
    if (to === DEN[p]) return;
    if (board[to] && !canTake(board, from, to)) return;
    out.push(encodeMove(from, to));
  });
  return out;
}

function movesOf(board, player) {
  const out = [];
  for (let i = 0; i < SQUARES; i++) if (board[i] && ownerOf(board[i]) === player) out.push(...movesFrom(board, i));
  return out.sort((a, b) => a - b);
}

export function legalMoves(state) {
  if (state.gameOver) return [];
  return movesOf(state.board, state.currentPlayer);
}
export const isLegalMove = (state, move) => Number.isInteger(move) && legalMoves(state).includes(move);

export function applyMove(state, move) {
  const p = state.currentPlayer;
  if (!isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player: p, move } };
  const { from, to } = decodeMove(move);
  const board = [...state.board];
  const captured = board[to] ? 1 : 0;
  board[to] = board[from];
  board[from] = 0;
  const quiet = captured ? 0 : state.quiet + 1;
  const next = 1 - p;
  let winner = null;
  if (to === DEN[next]) winner = p;
  else if (!board.some((v) => v && ownerOf(v) === next)) winner = p;
  else if (movesOf(board, next).length === 0) winner = p;
  else if (quiet >= QUIET_LIMIT) winner = 'draw';
  const gameOver = winner !== null;
  return {
    newState: { board, currentPlayer: gameOver ? p : next, gameOver, winner, quiet, plies: state.plies + 1 },
    meta: { player: p, move, from, to, captured, den: to === DEN[next] },
  };
}

export const pieces = (state) => state.board;

/** Material per piece, in hundredths of a pawn; the rat is worth more than its rank because it can take the elephant. */
const VALUE = [0, 450, 200, 250, 350, 450, 800, 900, 1000];

// How good a position is for player 0: material, and how close each side's pieces are to the enemy den.
export function evaluate(state) {
  let score = 0;
  state.board.forEach((v, i) => {
    if (!v) return;
    const p = ownerOf(v);
    const den = DEN[1 - p];
    const dist = Math.abs(rowOf(i) - rowOf(den)) + Math.abs(colOf(i) - colOf(den));
    const s = VALUE[rankOf(v)] + (14 - dist) * 6 + (dist === 1 ? 150 : 0);
    score += p === 0 ? s : -s;
  });
  return score;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}

export function checkInvariants(state) {
  const errors = [];
  state.board.forEach((v, i) => {
    if (!v) return;
    if (isWater(i) && rankOf(v) !== RAT) errors.push(`a piece other than a rat in the water at ${i}`);
    if (i === DEN[ownerOf(v)]) errors.push(`a piece in its own den at ${i}`);
  });
  for (const p of [0, 1]) for (let k = 1; k <= 8; k++) {
    if (state.board.filter((v) => v === code(k, p)).length > 1) errors.push(`two pieces of rank ${k} for player ${p}`);
  }
  return errors;
}
