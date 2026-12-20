// Ugolki (Russian "corners", a folk form of Halma): pure rules. board[i]: 0 empty, 1 = player 0 (moves first), 2 = player 1
// (64 points, see layout.js). Player 0 starts in the 3 x 3 block at the bottom left (a1-c3), player 1 at the top right (f8-h6).
// A move is one number:
//   from * 100 + to   one step to an empty neighbouring point, or a jump over one neighbouring piece (either colour) onto the
//                     empty point just beyond; nothing is captured
//   20000             stop a chain of jumps that could go on
// After a jump the same piece may jump again, never back onto a point it has stood on this turn (state.chain lists them, [-1]
// when no chain is going on); steps and jumps never mix in one turn.
// Home rule: a player who still has a piece in their own starting corner after their 40th move loses.
// The first player to fill the opponent's corner wins; if player 0 does it, player 1 has one more turn, and filling their
// corner then makes it a draw (state.finish = 1 during that last turn).
// A rule of this app: after 80 moves each the game ends, the player with more pieces in the opponent's corner wins (else a draw).
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';

export const N = 8;
export const POINTS = N * N;
export const STOP_MOVE = 20000;
export const HOME_LIMIT = 40;
export const MOVE_LIMIT = 80; // rule of this app, so that every game ends
const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

export const encodeMove = (from, to) => from * 100 + to;
export function decodeMove(move) {
  if (move === STOP_MOVE) return { from: null, to: null, stop: true };
  return { from: Math.floor(move / 100), to: move % 100 };
}
const rowOf = (i) => Math.floor(i / N);
const colOf = (i) => i % N;
const inside = (r, c) => r >= 0 && r < N && c >= 0 && c < N;

/** The nine points of a player's starting corner (player 0: bottom left, player 1: top right). */
export const corner = (player) => {
  const out = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) out.push(player === 0 ? (N - 1 - r) * N + c : r * N + (N - 1 - c));
  return out.sort((a, b) => a - b);
};
const CORNERS = [corner(0), corner(1)];

export function initialState() {
  const board = Array(POINTS).fill(0);
  for (const p of [0, 1]) for (const i of CORNERS[p]) board[i] = p + 1;
  return { board, turns: [0, 0], chain: [-1], finish: 0, currentPlayer: 0, gameOver: false, winner: null, plies: 0 };
}

const steps = (board, from) => DIRS.flatMap(([dr, dc]) => {
  const r = rowOf(from) + dr, c = colOf(from) + dc;
  return inside(r, c) && board[r * N + c] === 0 ? [encodeMove(from, r * N + c)] : [];
});
/** Jumps of the piece on `from` onto points not in `seen`. */
const jumps = (board, from, seen = []) => DIRS.flatMap(([dr, dc]) => {
  const r = rowOf(from), c = colOf(from);
  if (!inside(r + 2 * dr, c + 2 * dc)) return [];
  const over = from + dr * N + dc, to = from + 2 * (dr * N + dc);
  return board[over] !== 0 && board[to] === 0 && !seen.includes(to) ? [encodeMove(from, to)] : [];
});

export function legalMoves(state) {
  if (state.gameOver) return [];
  const { board } = state;
  if (state.chain[0] >= 0) {
    const at = state.chain[state.chain.length - 1];
    return [STOP_MOVE, ...jumps(board, at, state.chain)].sort((a, b) => a - b);
  }
  return movesOf(board, state.currentPlayer);
}
function movesOf(board, player) {
  const out = [];
  for (let i = 0; i < POINTS; i++) if (board[i] === player + 1) out.push(...steps(board, i), ...jumps(board, i));
  return out.sort((a, b) => a - b);
}
export const isLegalMove = (state, move) => legalMoves(state).includes(move);

const filled = (board, p) => CORNERS[1 - p].every((i) => board[i] === p + 1);
const inTarget = (board, p) => CORNERS[1 - p].filter((i) => board[i] === p + 1).length;
const homeLeft = (board, p) => CORNERS[p].some((i) => board[i] === p + 1);

export function applyMove(state, move) {
  const p = state.currentPlayer;
  if (state.gameOver || !isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player: p, move } };
  const board = [...state.board];
  const plies = state.plies + 1;

  const endTurn = (meta) => {
    const turns = [...state.turns];
    turns[p]++;
    let winner = null;
    if (state.finish) winner = filled(board, p) ? 'draw' : 1 - p; // player 1's last turn after player 0 has filled the corner
    else if (p === 1 && filled(board, 1)) winner = 1;
    const finish = !state.finish && p === 0 && filled(board, 0) ? 1 : 0;
    if (winner === null && turns[p] === HOME_LIMIT && homeLeft(board, p)) winner = 1 - p;
    if (winner === null && p === 1 && turns[1] >= MOVE_LIMIT) {
      const a = inTarget(board, 0), b = inTarget(board, 1);
      winner = a > b ? 0 : b > a ? 1 : 'draw';
    }
    if (winner === null && movesOf(board, 1 - p).length === 0) winner = 'draw'; // blocked: practically never happens
    const next = 1 - p;
    const gameOver = winner !== null;
    return {
      newState: { board, turns, chain: [-1], finish, currentPlayer: gameOver ? p : next, gameOver, winner, plies },
      meta: { ...meta, finished: gameOver },
    };
  };

  if (move === STOP_MOVE) return endTurn({ player: p, move, stop: true, from: null, to: null, captured: 0, path: [] });

  const { from, to } = decodeMove(move);
  const isJump = Math.abs(from - to) > 1 && Math.abs(from - to) !== N;
  board[to] = board[from];
  board[from] = 0;
  const meta = { player: p, move, from, to, captured: 0, path: [to] };
  if (isJump) {
    const chain = state.chain[0] >= 0 ? [...state.chain, to] : [from, to];
    if (jumps(board, to, chain).length > 0) {
      return { newState: { board, turns: state.turns, chain, finish: state.finish, currentPlayer: p, gameOver: false, winner: null, plies }, meta };
    }
  }
  return endTurn(meta);
}

export const pieces = (state) => state.board;
/** Shown as the score: pieces each player already has in the opponent's corner. */
export const scores = (state) => [inTarget(state.board, 0), inTarget(state.board, 1)];

export function checkInvariants(state) {
  const errors = [];
  for (const p of [0, 1]) if (state.board.filter((v) => v === p + 1).length !== 9) errors.push(`player ${p} always has nine pieces`);
  if (state.chain[0] >= 0 && state.board[state.chain[state.chain.length - 1]] !== state.currentPlayer + 1) errors.push('the chain belongs to a piece of the player to move');
  return errors;
}

// How good a position is for player 0: the opponent's total distance to their goal corner minus its own (each piece's
// distance to the far point of the target corner).
const GOAL = [0 * N + (N - 1), (N - 1) * N + 0];
const distance = (i, g) => Math.abs(rowOf(i) - rowOf(g)) + Math.abs(colOf(i) - colOf(g));
export function evaluate(state) {
  const { board } = state;
  const sum = [0, 0];
  for (let i = 0; i < POINTS; i++) if (board[i]) sum[board[i] - 1] += distance(i, GOAL[board[i] - 1]);
  return sum[1] - sum[0] + (inTarget(board, 0) - inTarget(board, 1)) * 3;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}
