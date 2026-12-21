/**
 * One computer player for every game: iterative-deepening minimax with alpha-beta pruning and a time budget.
 * It runs entirely in the browser (no network, no cost) and uses only what the rules module already exports,
 * plus one function per game that says how good a position is:
 *
 *   rules = { legalMoves(state), applyMove(state, move) -> { newState, meta }, evaluate(state) }
 *
 * evaluate(state) is a number from PLAYER 0's point of view: bigger is better for player 0, smaller for player 1.
 * Finished games are scored here (win/loss/draw), so evaluate only has to judge unfinished positions.
 *
 * The side to move is taken from state.currentPlayer, so games where a player moves twice in a row work too.
 *
 * Games with chance (dice, sticks) also pass `chance(state)` (see src/fair.js): where it is not null a throw is due and the
 * node is an average over the outcomes, weighted by `weights` (expectimax), not a choice of the player on turn. A throw uses up half a
 * unit of depth (so a run of throws that pass the turn still ends).
 */

export const LEVELS = {
  // beginner: looks two plies ahead and now and then plays the second or third best move
  easy:   { depth: 2,  timeMs: 120, blunder: 0.3 },
  // regular: a solid club player
  medium: { depth: 5,  timeMs: 300, blunder: 0 },
  // master: as deep as the time allows
  hard:   { depth: 14, timeMs: 700, blunder: 0 },
};
export const LEVEL_IDS = Object.keys(LEVELS);
export const DEFAULT_LEVEL = 'medium';

const WIN = 1e6;
const OUT_OF_TIME = Symbol('out of time');

const resolveLevel = (level) => (typeof level === 'object' && level ? { ...LEVELS.medium, ...level } : LEVELS[level] ?? LEVELS[DEFAULT_LEVEL]);

/** An index drawn with probability weights[k] / sum(weights). */
function weightedIndex(weights, rng) {
  const total = weights.reduce((a, b) => a + b, 0);
  let x = rng() * total;
  for (let k = 0; k < weights.length; k++) { x -= weights[k]; if (x < 0) return k; }
  return weights.length - 1;
}

function shuffled(items, rng) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Choose a move for the side to move. `level` is 'easy' | 'medium' | 'hard' or { depth, timeMs, blunder }.
 * `rng` is injectable so tests are repeatable. Always returns a legal move (or -1 if there is none).
 */
export function chooseMove(rules, state, level = DEFAULT_LEVEL, rng = Math.random) {
  const { depth: maxDepth, timeMs, blunder } = resolveLevel(level);
  const moves = rules.legalMoves(state);
  const throwNow = rules.chance?.(state);
  if (throwNow) return throwNow.base + weightedIndex(throwNow.weights, rng); // nobody chooses a throw: an outcome by its probability
  if (moves.length <= 1) return moves.length ? moves[0] : -1;

  const deadline = Date.now() + timeMs;
  let nodes = 0;

  const terminal = (s, ply) => {
    if (s.winner === 'draw') return 0;
    return s.winner === 0 ? WIN - ply : -WIN + ply; // prefer quick wins, slow losses
  };

  function search(s, depth, alpha, beta, ply) {
    if (s.gameOver) return terminal(s, ply);
    if (depth <= 0) return rules.evaluate(s);
    if ((++nodes & 255) === 0 && Date.now() > deadline) throw OUT_OF_TIME;

    const throwDue = rules.chance?.(s);
    if (throwDue) {
      // expectimax: the average of the outcomes (no pruning through an average, so each branch gets the full window)
      const total = throwDue.weights.reduce((a, b) => a + b, 0);
      let sum = 0;
      throwDue.weights.forEach((w, k) => {
        if (w > 0) sum += (w / total) * search(rules.applyMove(s, throwDue.base + k).newState, depth - 0.5, -Infinity, Infinity, ply + 1);
      });
      return sum;
    }

    const maximizing = s.currentPlayer === 0;
    const children = rules.legalMoves(s).map((m) => ({ s: rules.applyMove(s, m).newState }));
    if (children.length === 0) return rules.evaluate(s);
    // best-looking replies first: pruning works far better
    for (const c of children) c.v = c.s.gameOver ? terminal(c.s, ply + 1) : rules.evaluate(c.s);
    children.sort((a, b) => (maximizing ? b.v - a.v : a.v - b.v));

    let best = maximizing ? -Infinity : Infinity;
    for (const c of children) {
      const v = search(c.s, depth - 1, alpha, beta, ply + 1);
      if (maximizing) { if (v > best) best = v; if (best > alpha) alpha = best; }
      else { if (v < best) best = v; if (best < beta) beta = best; }
      if (alpha >= beta) break;
    }
    return best;
  }

  const maximizing = state.currentPlayer === 0;
  let order = shuffled(moves, rng); // random order = random choice among equally good moves
  let ranked = order.map((move) => ({ move, score: 0 }));

  for (let depth = 1; depth <= maxDepth; depth++) {
    try {
      const scored = [];
      let alpha = -Infinity;
      let beta = Infinity;
      for (const move of order) {
        const child = rules.applyMove(state, move).newState;
        // a beginner needs every move's real score; the others can prune at the root as well
        const v = child.gameOver ? terminal(child, 1)
          : blunder > 0 ? search(child, depth - 1, -Infinity, Infinity, 1)
          : search(child, depth - 1, alpha, beta, 1);
        scored.push({ move, score: v });
        if (blunder === 0) { if (maximizing) alpha = Math.max(alpha, v); else beta = Math.min(beta, v); }
      }
      ranked = scored.sort((a, b) => (maximizing ? b.score - a.score : a.score - b.score)); // stable: ties keep the random order
      order = ranked.map((r) => r.move);
      if (Math.abs(ranked[0].score) > WIN / 2) break; // a forced win or loss is already known
    } catch (e) {
      if (e === OUT_OF_TIME) break;
      throw e;
    }
  }

  if (blunder > 0 && ranked.length > 1 && rng() < blunder) {
    return ranked[1 + Math.floor(rng() * Math.min(2, ranked.length - 1))].move;
  }
  return ranked[0].move;
}
