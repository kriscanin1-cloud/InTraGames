// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import layout from './layout.js';
import scenarios from './rulesScenarios.js';
import { graphVisual } from '../scenarioVisual.js';

const draw = (caption, index, after = false) => graphVisual({ caption, scenario: scenarios[index], logic, layout, after });
export default [
  draw(0, 0),        // the starting position
  draw(1, 1),        // moving
  draw(2, 2, true),  // meeting
  draw(3, 3, true),  // assault
  draw(4, 4, true),  // ambush
  draw(5, 5, true),  // siege
  draw(6, 6, true),  // the win
  draw(7, 7, true),  // the draw
];
