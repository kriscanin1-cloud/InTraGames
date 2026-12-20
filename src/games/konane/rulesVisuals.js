// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import layout from './layout.js';
import scenarios from './rulesScenarios.js';
import { graphVisual } from '../scenarioVisual.js';

const draw = (caption, index, after = false) => graphVisual({ caption, scenario: scenarios[index], logic, layout, after });
// the second jump of a chain: also show the first one (a4 -> c4) that led here
const at = (label) => layout.nodes.findIndex((n) => n.label === label);
const chain = (caption, index) => {
  const v = draw(caption, index);
  return { ...v, marks: { ...v.marks, arrows: [[at('a4'), at('c4')], ...(v.marks.arrows ?? [])] } };
};
export default [
  draw(0, 0),        // the starting position
  draw(1, 1),        // Light removes the centre stone
  draw(2, 3),        // a jump
  chain(3, 6),       // the second jump of a chain, going the same way
  draw(4, 8, true),  // no jump left
];
