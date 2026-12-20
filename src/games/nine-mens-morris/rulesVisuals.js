// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import layout from './layout.js';
import scenarios from './rulesScenarios.js';
import { graphVisual } from '../scenarioVisual.js';

const draw = (caption, index, after = false) => graphVisual({ caption, scenario: scenarios[index], logic, layout, after });
export default [
  draw(0, 0),            // the empty board
  draw(1, 1),            // placing
  draw(2, 2, true),      // the mill that was just closed
  draw(3, 3),            // only the loose piece can be taken
  draw(4, 5),            // sliding
  draw(5, 7),            // flying
  draw(6, 8, true),      // two pieces left
  draw(7, 10),           // draw
];
