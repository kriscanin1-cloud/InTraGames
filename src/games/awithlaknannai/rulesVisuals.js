// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import layout from './layout.js';
import scenarios from './rulesScenarios.js';
import { graphVisual } from '../scenarioVisual.js';

const draw = (caption, index, after = false) => graphVisual({ caption, scenario: scenarios[index], logic, layout, after });
// the leap that must follow: drawn as a second arrow (b3 over c3 to d3)
const at = (label) => layout.nodes.findIndex((n) => n.label === label);
const chain = (caption, index) => {
  const v = draw(caption, index);
  return { ...v, marks: { ...v.marks, arrows: [...(v.marks.arrows ?? []), [at('b3'), at('d3')]] } };
};
export default [
  draw(0, 0),        // the start
  draw(1, 1),        // a step into the centre
  chain(2, 2),       // a leap, and the leap that follows
  draw(3, 4, true),  // the last piece taken
  draw(4, 5),        // the long standstill
];
