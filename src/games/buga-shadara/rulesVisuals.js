// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import layout from './layout.js';
import scenarios from './rulesScenarios.js';
import { graphVisual } from '../scenarioVisual.js';

const draw = (caption, index, after = false) => graphVisual({ caption, scenario: scenarios[index], logic, layout, after });
export default [
  draw(0, 0),        // the starting position
  draw(1, 1),        // a dog is placed
  draw(2, 2),        // a deer steps
  draw(3, 3),        // a deer jumps and takes a dog
  draw(4, 5, true),  // both deer penned
  draw(5, 6),        // a draw
];
