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
    if (from !== null) { marks.from = [from]; marks.arrows = [[from, to]]; }
    marks.captured = pieces.map((v, i) => (v !== 0 && after[i] === 0 && i !== from ? i : -1)).filter((i) => i >= 0);
  }
  if (showAfter && scenario.move !== undefined) {
    const { to } = logic.decodeMove(scenario.move);
    return { type: 'graph', caption, layout, pieces: [...logic.pieces(logic.applyMove(state, scenario.move).newState)], marks: { to: [to], landed: [to] } };
  }
  return { type: 'graph', caption, layout, pieces, marks };
}
