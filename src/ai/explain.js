/**
 * Why did the computer play that move? One explanation engine for every game, built only on what the rules module
 * already exports (`legalMoves`, `applyMove`) and on the `meta` that `applyMove` returns. It is language free: it returns
 * short reason codes, and the words live in src/i18n.js (`explain`) and, where a game needs its own, in the game's i18n.js.
 *
 *   explainMove(rules, state, move) -> [{ id: 'capture', n: 3 }, { id: 'safe' }]      (most important first, at most MAX_REASONS)
 *
 * It looks at three things, each a few plies at most:
 *   1. what the move does at once (the meta flags: a capture, a mill, a promotion, a new tuz, another turn, the win ...);
 *   2. what the move leaves the opponent (their best immediate capture, compared with what the other moves would leave,
 *      and with what the opponent was threatening before the move: "parries your threat", "leaves you no capture");
 *   3. what the move prepares (a capture the mover would have next turn, how few replies the opponent is left with).
 * When nothing stands out, the reason is `position`: the search liked the move for its evaluation alone.
 *
 * A game can add reasons of its own with an optional `explainExtra(state, move, meta, newState) -> [{ id }]` export, and its
 * i18n.js can word any reason differently (`explain: { id: text | (n) => text }`).
 *
 * This is for the player's eyes only: the explanation never decides a move and never reaches the online layer. A guess that
 * goes wrong (a game whose state does not like the "what if it were the other side's turn" probe) simply drops that reason.
 */

/** Every code the engine can return, most important first. The tests check that each has words in en, ru and de. */
export const REASONS = [
  'win', 'draw', 'capture', 'flip', 'mill', 'den', 'check', 'promote', 'tuz', 'again',
  'defend', 'threat', 'safe', 'limits', 'forced', 'restrict', 'home', 'position',
];
export const MAX_REASONS = 2;

/** Work budget for the comparison with the other moves (milliseconds); past it that comparison is skipped. */
const BUDGET_MS = 120;
const MAX_ALTERNATIVES = 40;

const gain = (meta) => (Number.isInteger(meta?.captured) && meta.captured > 0 ? meta.captured : 0);

/** The best immediate capture `player` has in `state` (0 when none), or null if it cannot be worked out. */
function bestCapture(rules, state, player) {
  try {
    if (state.gameOver) return 0;
    const probe = state.currentPlayer === player ? state : { ...state, currentPlayer: player };
    let best = 0;
    for (const m of rules.legalMoves(probe)) {
      const r = rules.applyMove(probe, m);
      if (r.meta?.illegal) return null;
      best = Math.max(best, gain(r.meta));
    }
    return best;
  } catch {
    return null;
  }
}

/** The best capture the opponent has as a reply to `after` (a position where the opponent is to move). */
function bestReply(rules, after, opp) {
  if (after.gameOver || after.currentPlayer !== opp) return null;
  let best = 0;
  for (const m of rules.legalMoves(after)) best = Math.max(best, gain(rules.applyMove(after, m).meta));
  return best;
}

export function explainMove(rules, state, move) {
  const mover = state.currentPlayer;
  const { newState, meta } = rules.applyMove(state, move);
  if (meta?.illegal) return [{ id: 'position' }];
  const found = [];
  const add = (id, n) => found.push(n === undefined ? { id } : { id, n });

  // 1. what the move does at once
  if (newState.gameOver) {
    if (newState.winner === mover) add('win');
    else if (newState.winner === 'draw') add('draw');
  }
  const got = gain(meta);
  if (got > 0) add('capture', got);
  if (Array.isArray(meta?.turned) && meta.turned.length > 0) add('flip', meta.turned.length);
  if (meta?.mill) add('mill');
  if (meta?.den) add('den');
  if (meta?.check) add('check');
  if (meta?.promoted) add('promote');
  if (meta?.newTuz) add('tuz');
  if (meta?.extraTurn) add('again');
  // sowing games: the last stone lands in the mover's own pit (nothing is handed over, nothing is left to take there)
  if (got === 0 && Number.isInteger(meta?.lastPit) && typeof rules.pitOwner === 'function' && rules.pitOwner(meta.lastPit) === mover) add('home');
  try {
    for (const extra of rules.explainExtra?.(state, move, meta, newState) ?? []) found.push(extra);
  } catch { /* a game's own hook must never break the move */ }

  // 2 and 3. what is left for the opponent, and what is prepared for the next turn
  const opp = 1 - mover;
  if (!newState.gameOver && newState.currentPlayer === opp) {
    const started = Date.now();
    const replies = rules.legalMoves(newState);
    const reply = bestReply(rules, newState, opp);

    // the opponent's threat before the move (what they could have taken if it had been their turn)
    const threatBefore = bestCapture(rules, state, opp);
    if (threatBefore > 0 && reply !== null && reply < threatBefore) add('defend', threatBefore);

    // compare with the other moves: do they leave the opponent more?
    let worstAlt = 0;
    let badAlt = 0; // how many of the other moves would leave the opponent a capture
    let altReplies = 0;
    let compared = 0;
    const others = rules.legalMoves(state).filter((m) => m !== move);
    const step = Math.max(1, Math.ceil(others.length / MAX_ALTERNATIVES));
    for (let i = 0; i < others.length && Date.now() - started < BUDGET_MS; i += step) {
      const alt = rules.applyMove(state, others[i]);
      if (alt.meta?.illegal || alt.newState.gameOver || alt.newState.currentPlayer !== opp) continue;
      const leaves = bestReply(rules, alt.newState, opp) ?? 0;
      worstAlt = Math.max(worstAlt, leaves);
      if (leaves > 0) badAlt++;
      altReplies += rules.legalMoves(alt.newState).length;
      compared++;
    }
    const comparedAll = compared > 0 && Date.now() - started < BUDGET_MS;
    if (reply !== null && comparedAll) {
      // "safe" only says something when a fair share of the other moves would have lost something
      if (reply === 0 && badAlt * 3 >= compared) add('safe');
      else if (reply > 0 && reply < worstAlt) add('limits', reply);
    }

    // what it prepares: a capture available next turn if the opponent did nothing (a threat the opponent must answer)
    if (got === 0) {
      const mine = bestCapture(rules, newState, mover);
      if (mine > 0) add('threat', mine);
    }

    // how few moves the opponent is left with
    if (replies.length === 1 && rules.legalMoves(state).length > 1) add('forced');
    else if (comparedAll && replies.length <= 6 && replies.length * 5 <= (altReplies / compared) * 3) add('restrict', replies.length);
  }

  // most important first, no duplicates, and never more than a short line
  // a game's own reason (not in REASONS) ranks just after a plain capture
  const rank = (e) => { const i = REASONS.indexOf(e.id); return i === -1 ? REASONS.indexOf('capture') + 0.5 : i; };
  const seen = new Set();
  const top = found
    .filter((e) => (seen.has(e.id) ? false : seen.add(e.id)))
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, MAX_REASONS);
  return top.length ? top : [{ id: 'position' }];
}

/** Accepts only well-formed reasons (the explanation may come from a worker message or from a saved game). */
export function cleanWhy(why) {
  if (!Array.isArray(why)) return null;
  const out = [];
  for (const e of why.slice(0, 4)) {
    if (!e || typeof e.id !== 'string' || !/^[a-zA-Z]{2,20}$/.test(e.id)) continue;
    out.push(Number.isInteger(e.n) && e.n >= 0 && e.n < 1000 ? { id: e.id, n: e.n } : { id: e.id });
  }
  return out.length ? out : null;
}
