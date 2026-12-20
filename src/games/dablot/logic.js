// Dablot Prejjesne (Sápmi, the South Sámi game): pure rules. board[i]: 0 empty, otherwise kind * 10 + player,
// kind 1 soldier, 2 prince, 3 king (see layout.js for the 72 points). Player 0 sits at the bottom and moves first.
// A move is from * 100 + to: a step along a line to an empty point (any direction), or a jump over an adjacent enemy
// piece along a straight line onto the empty point just beyond it (the jumped piece is removed).
//   - a piece takes only an enemy of the same or a lower kind: soldier takes soldier, prince takes prince and soldier,
//     king takes anything
//   - capturing is compulsory when any capture exists; the player chooses which one
//   - after a jump the same piece must go on jumping while it can, and may change direction (state.chainFrom)
// The player who takes all enemy pieces, or leaves the opponent without a move, wins.
// A draw after QUIET_LIMIT plies without a capture (a rule of this app).
import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';
import { POINTS, coords, DIRS, neighborOf, indexOf } from './layout.js';

export const QUIET_LIMIT = 60;
export const SOLDIER = 1, PRINCE = 2, KING = 3;
export const code = (kind, player) => kind * 10 + player;
export const kindOf = (v) => Math.floor(v / 10);
export const ownerOf = (v) => v % 10;
export const encodeMove = (from, to) => from * 100 + to;
export const decodeMove = (move) => ({ from: Math.floor(move / 100), to: move % 100 });

// for every point and direction: the point next to it, and the point just beyond (or -1)
const NEXT = coords.map(([x, y]) => DIRS.map((_, d) => neighborOf(x, y, d)));
const BEYOND = NEXT.map((row) => row.map((n, d) => (n < 0 ? -1 : NEXT[n][d])));

export function initialState() {
  const board = Array(POINTS).fill(0);
  const put = (x, y, kind) => {
    board[indexOf(x, y)] = code(kind, 0);
    board[indexOf(10 - x, 12 - y)] = code(kind, 1); // the other side: the same set turned by 180 degrees
  };
  // player 0: the five rows nearest to them (y 12 down to 8) are full of soldiers, the prince is on the far-right point of
  // the next row, the king on the right edge of the row after that
  for (let y = 8; y <= 12; y++) for (let x = y % 2; x <= 10; x += 2) if (indexOf(x, y) >= 0) put(x, y, SOLDIER);
  put(9, 7, PRINCE);
  put(10, 6, KING);
  return { board, currentPlayer: 0, gameOver: false, winner: null, chainFrom: -1, quiet: 0, plies: 0 };
}

/** May the piece v take the piece w? */
const takes = (v, w) => w !== 0 && ownerOf(v) !== ownerOf(w) && kindOf(v) >= kindOf(w);

function jumpsFrom(board, from) {
  const v = board[from];
  const out = [];
  for (let d = 0; d < 8; d++) {
    const over = NEXT[from][d], to = BEYOND[from][d];
    if (over >= 0 && to >= 0 && board[to] === 0 && takes(v, board[over])) out.push(encodeMove(from, to));
  }
  return out;
}
function stepsFrom(board, from) {
  const out = [];
  for (let d = 0; d < 8; d++) {
    const to = NEXT[from][d];
    if (to >= 0 && board[to] === 0) out.push(encodeMove(from, to));
  }
  return out;
}
function movesOf(board, player) {
  const jumps = [], steps = [];
  for (let i = 0; i < POINTS; i++) {
    if (board[i] && ownerOf(board[i]) === player) { jumps.push(...jumpsFrom(board, i)); steps.push(...stepsFrom(board, i)); }
  }
  return (jumps.length ? jumps : steps).sort((a, b) => a - b);
}

export function legalMoves(state) {
  if (state.gameOver) return [];
  if (state.chainFrom >= 0) return jumpsFrom(state.board, state.chainFrom).sort((a, b) => a - b);
  return movesOf(state.board, state.currentPlayer);
}
export const isLegalMove = (state, move) => Number.isInteger(move) && legalMoves(state).includes(move);

export function applyMove(state, move) {
  const p = state.currentPlayer;
  if (!isLegalMove(state, move)) return { newState: state, meta: { illegal: true, player: p, move } };
  const { from, to } = decodeMove(move);
  const board = [...state.board];
  const over = jumpedOver(from, to);
  board[to] = board[from];
  board[from] = 0;
  const meta = { player: p, move, from, to, captured: 0 };
  if (over >= 0) { board[over] = 0; meta.captured = 1; meta.over = over; }
  const plies = state.plies + 1;
  const quiet = over >= 0 ? 0 : state.quiet + 1;
  if (over >= 0 && jumpsFrom(board, to).length > 0) {
    // the same piece must jump on
    return { newState: { board, currentPlayer: p, gameOver: false, winner: null, chainFrom: to, quiet, plies }, meta };
  }
  const next = 1 - p;
  let winner = null;
  if (!board.some((v) => v && ownerOf(v) === next)) winner = p;
  else if (movesOf(board, next).length === 0) winner = p;
  else if (quiet >= QUIET_LIMIT) winner = 'draw';
  const gameOver = winner !== null;
  return { newState: { board, currentPlayer: gameOver ? p : next, gameOver, winner, chainFrom: -1, quiet, plies }, meta };
}

/** The point that a move from `from` to `to` jumps over, or -1 for a step. */
function jumpedOver(from, to) {
  for (let d = 0; d < 8; d++) {
    const n = NEXT[from][d];
    if (n >= 0 && BEYOND[from][d] === to) return n;
  }
  return -1;
}

export const pieces = (state) => state.board;

const VALUE = [0, 100, 450, 900];
// How good a position is for player 0: material by kind, and a little for how far each piece has advanced.
export function evaluate(state) {
  let score = 0;
  state.board.forEach((v, i) => {
    if (!v) return;
    const p = ownerOf(v);
    const advance = p === 0 ? 12 - coords[i][1] : coords[i][1];
    // every piece is drawn towards the enemy: without a capture in sight the quiet-move draw would come first
    const s = VALUE[kindOf(v)] + advance * (kindOf(v) === SOLDIER ? 8 : 4);
    score += p === 0 ? s : -s;
    if (v) score += (p === 0 ? 1 : -1) * 40 * jumpsFrom(state.board, i).length; // a threat to take something
  });
  return score;
}

export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}

export function checkInvariants(state) {
  const errors = [];
  for (const p of [0, 1]) {
    const own = state.board.filter((v) => v && ownerOf(v) === p);
    if (own.filter((v) => kindOf(v) === KING).length > 1) errors.push(`two kings for player ${p}`);
    if (own.filter((v) => kindOf(v) === PRINCE).length > 1) errors.push(`two princes for player ${p}`);
    if (own.length > 30) errors.push(`more than 30 pieces for player ${p}`);
  }
  if (state.chainFrom >= 0 && ownerOf(state.board[state.chainFrom]) !== state.currentPlayer) errors.push('the chain belongs to a piece of the player to move');
  return errors;
}
