// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import layout from './layout.js';
import scenarios from './rulesScenarios.js';
import { graphVisual } from '../scenarioVisual.js';

const draw = (caption, index, after = false) => graphVisual({ caption, scenario: scenarios[index], logic, layout, after });
export default [
  draw(0, 0),         // the starting position
  draw(1, 1),         // steps in any direction
  draw(2, 2),         // a jump takes a piece
  draw(4, 4),         // the first jump of a chain (the second is shown by the caption of the next step too)
  draw(6, 6),         // the prince cannot take the king
  draw(8, 8, true),   // the last piece is taken
  draw(9, 9, true),   // the quiet draw
];
