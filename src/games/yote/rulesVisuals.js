// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import layout from './layout.js';
import scenarios from './rulesScenarios.js';
import { graphVisual } from '../scenarioVisual.js';

const draw = (caption, index, after = false) => graphVisual({ caption, scenario: scenarios[index], logic, layout, after });
export default [
  draw(0, 0),         // the empty board
  draw(1, 1),         // a step
  draw(2, 3),         // a jump
  draw(3, 5, true),   // the last piece taken
  draw(4, 6, true),   // three pieces each
];
