// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import layout from './layout.js';
import scenarios from './rulesScenarios.js';
import { graphVisual } from '../scenarioVisual.js';

const draw = (caption, index, after = false) => graphVisual({ caption, scenario: scenarios[index], logic, layout, after });
const at = (label) => layout.nodes.findIndex((n) => n.label === label);
// the jump that has to follow, over d2 to e1... drawn as a second arrow
const chain = (caption, index) => {
  const v = draw(caption, index);
  return { ...v, marks: { ...v.marks, arrows: [...(v.marks.arrows ?? []), [at('c3'), at('e1')]] } };
};
export default [
  draw(0, 0),        // the start
  draw(1, 1),        // the five steps
  chain(2, 2),       // a jump and the jump that follows
  draw(3, 4, true),  // no move left
  draw(4, 5),        // the long standstill
];
