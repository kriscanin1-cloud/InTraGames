// numbers or letters written on the pieces (Rithmomachia), only for games that have them
const textOf = (logic, state) => (logic.pieceText ? { pieceText: [...logic.pieceText(state)] } : {});

/**
 * Draws a rules illustration straight from a worked example (rulesScenarios.js), so the picture can never disagree with the
 * rules that the tests run. For board games: the position before the move, an arrow for the move, and pieces that disappear
 * (captures) marked.
 *
 *   graphVisual({ caption: 0, scenario, logic, layout })  ->  { type: 'graph', caption, layout, pieces, marks }
 *   graphVisual({ ..., after: true })  shows the position AFTER the move instead (for "the game ends like this" examples)
 */
export function graphVisual({ caption, scenario, logic, layout, after: showAfter = false }) {
  const state = { ...logic.initialState(), ...scenario.state };
  const pieces = [...logic.pieces(state)];
  const marks = {};
  if (scenario.move !== undefined) {
    const { from, to } = logic.decodeMove(scenario.move);
    const after = logic.pieces(logic.applyMove(state, scenario.move).newState);
    marks.to = [to];
    // a capture that travels along the lines (Surakarta) is drawn along its route instead of a straight arrow
    const route = logic.captureRoute ? logic.captureRoute(state, scenario.move) : null;
    if (from !== null) { marks.from = [from]; if (route) marks.routes = [route]; else marks.arrows = [[from, to]]; }
    // taken: gone, or replaced by the capturing piece (Surakarta)
    marks.captured = pieces.map((v, i) => (v !== 0 && after[i] !== v && i !== from ? i : -1)).filter((i) => i >= 0);
  }
  if (showAfter && scenario.move !== undefined) {
    const { to } = logic.decodeMove(scenario.move);
    const shown = logic.applyMove(state, scenario.move).newState;
    return { type: 'graph', caption, layout, pieces: [...logic.pieces(shown)], ...textOf(logic, shown), marks: { to: [to], landed: [to] } };
  }
  return { type: 'graph', caption, layout, pieces, ...textOf(logic, state), marks };
}

import { boardRows4 } from './boardLayout.js';

/**
 * The same for pit games: the position after the move, with the played pit, the pits that received a stone and the
 * pits that were taken marked, and both treasures (kazans) shown. Without a move: the position itself.
 *
 *   pitVisual({ caption: 1, scenario, logic })  ->  { type: 'board', caption, top, bottom, kazans, kazanMark }
 * Rows are drawn as the player sees them: own pits 0..n-1 along the bottom, the opponent's from the right along the top.
 * A four-row game (logic.ROWS === 4) gives `rows` instead of top and bottom: four rows from the top, as player 0 sees them.
 */
export function pitVisual({ caption, scenario, logic }) {
  const before = { ...logic.initialState(), ...scenario.state };
  let shown = before;
  let meta = null;
  if (scenario.move !== undefined) ({ newState: shown, meta } = logic.applyMove(before, scenario.move));
  const n = shown.pits.length / 2;
  const row = (pits) => ({
    values: pits.map((i) => shown.pits[i]),
    source: meta ? pits.flatMap((i, pos) => (i === meta.pitIdx ? [pos] : [])) : [],
    landed: meta ? pits.flatMap((i, pos) => ((meta.path ?? []).includes(i) && i !== meta.pitIdx && !(meta.captureChain ?? []).includes(i) ? [pos] : [])) : [],
    capture: meta ? pits.flatMap((i, pos) => ((meta.captureChain ?? []).includes(i) ? [pos] : [])) : [],
    tuz: (shown.tuz ?? []).flatMap((t) => pits.flatMap((i, pos) => (i === t ? [pos] : []))),
  });
  if (logic.ROWS === 4) {
    // four rows, as player 0 sees them: the opponent's back and front rows on top, your front and back rows below
    const rows = boardRows4(n / 2, 0).map((pits) => row(pits));
    return { type: 'board', caption, rows, ...(shown.hand ? { hand: shown.hand } : {}) };
  }
  const bottomPits = Array.from({ length: n }, (_, i) => i);
  const topPits = Array.from({ length: n }, (_, i) => 2 * n - 1 - i);
  return {
    type: 'board',
    caption,
    top: row(topPits),
    bottom: row(bottomPits),
    kazans: shown.kazans,
    kazanMark: meta && meta.extraTurn ? meta.player : null,
  };
}
