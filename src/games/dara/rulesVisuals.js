// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import layout from './layout.js';
import scenarios from './rulesScenarios.js';
import { graphVisual } from '../scenarioVisual.js';

const draw = (caption, index, after = false) => graphVisual({ caption, scenario: scenarios[index], logic, layout, after });
const at = (label) => layout.nodes.findIndex((n) => n.label === label);
// the forbidden placing: show the board, mark c3
const forbidden = (caption, index) => {
  const v = draw(caption, index);
  return { ...v, marks: { ...v.marks, to: [at('c3')] } };
};
export default [
  draw(0, 0),         // the empty board
  forbidden(1, 1),    // four in a row is not allowed
  draw(2, 3),         // a step
  draw(3, 4),         // a row of three
  draw(4, 6, true),   // two pieces left
  draw(5, 7),         // the draw
];
