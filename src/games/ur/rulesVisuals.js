// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import layout from './layout.js';
import scenarios from './rulesScenarios.js';
import { graphVisual } from '../scenarioVisual.js';

const draw = (caption, index, after = false) => graphVisual({ caption, scenario: scenarios[index], logic, layout, after });
export default [
  draw(0, 0),        // the board with all pieces waiting
  draw(1, 1),        // a throw of 2 and a piece brought in
  draw(2, 3),        // a move of 3 squares
  draw(3, 5),        // a capture in the middle row
  draw(4, 7),        // a rosette
  draw(5, 9, true),  // the seventh piece leaves
];
