// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import layout from './layout.js';
import scenarios from './rulesScenarios.js';
import { graphVisual } from '../scenarioVisual.js';

const draw = (caption, index, after = false) => graphVisual({ caption, scenario: scenarios[index], logic, layout, after });
export default [
  draw(0, 0),         // the starting position
  draw(1, 1),         // placing a guard
  draw(4, 4),         // a gap: not allowed
  draw(5, 5),         // a capture
  draw(6, 6, true),   // the piece goes back
  draw(7, 7, true),   // the win
  draw(9, 9, true),   // the quiet draw
];
