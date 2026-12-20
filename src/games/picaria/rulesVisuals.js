// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import layout from './layout.js';
import scenarios from './rulesScenarios.js';
import { graphVisual } from '../scenarioVisual.js';

const draw = (caption, index, after = false) => graphVisual({ caption, scenario: scenarios[index], logic, layout, after });
export default [
  draw(0, 0),        // the empty board
  draw(1, 1, true),  // a piece placed
  draw(2, 2),        // a step
  draw(3, 3, true),  // three in a row
  draw(4, 5),        // the third repetition
];
