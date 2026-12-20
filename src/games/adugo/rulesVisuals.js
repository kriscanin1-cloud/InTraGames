// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import layout from './layout.js';
import scenarios from './rulesScenarios.js';
import { graphVisual } from '../scenarioVisual.js';

const draw = (caption, index, after = false) => graphVisual({ caption, scenario: scenarios[index], logic, layout, after });
export default [
  draw(0, 0),        // the starting position
  draw(1, 1),        // a dog steps
  draw(2, 3),        // the jaguar jumps and eats
  draw(3, 6, true),  // the jaguar is trapped
  draw(4, 7),        // a draw
];
