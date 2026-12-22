// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import layout from './layout.js';
import scenarios from './rulesScenarios.js';
import { graphVisual } from '../scenarioVisual.js';

const draw = (caption, index, after = false) => graphVisual({ caption, scenario: scenarios[index], logic, layout, after });
export default [
  draw(0, 0),        // the board with the sleeping soldiers and the king
  draw(1, 1),        // the first die
  draw(2, 3),        // the front soldier wakes and goes one line
  draw(3, 5),        // the turn of the road
  draw(4, 8),        // a capture
  draw(5, 9),        // the king is won
  draw(6, 11, true), // the last soldier is taken
];
