// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import layout from './layout.js';
import scenarios from './rulesScenarios.js';
import { graphVisual } from '../scenarioVisual.js';

const draw = (caption, index, after = false) => graphVisual({ caption, scenario: scenarios[index], logic, layout, after });
// the sequence: also show the step that came before (c2 -> c3, which took c1), so the change of direction is visible
const chain = (caption, index) => {
  const v = draw(caption, index);
  const [last] = scenarios[index].state.chain.visited;
  return { ...v, marks: { ...v.marks, arrows: [[last, scenarios[index].state.chain.at], ...v.marks.arrows] } };
};
export default [
  draw(0, 0),        // the starting position
  draw(1, 1),        // capture by approach
  draw(2, 2),        // capture by withdrawal
  draw(3, 4),        // a capture must be made
  chain(4, 7),       // the sequence goes on in a new direction
  draw(5, 8, true),  // the last piece taken
];
