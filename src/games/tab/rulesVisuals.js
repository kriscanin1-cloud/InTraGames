// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import layout from './layout.js';
import scenarios from './rulesScenarios.js';
import { graphVisual } from '../scenarioVisual.js';

const draw = (caption, index, after = false) => graphVisual({ caption, scenario: scenarios[index], logic, layout, after });
export default [
  draw(0, 0),        // the board with the sleeping pieces
  draw(1, 1),        // the throw
  draw(2, 3),        // the first piece wakes up
  draw(3, 6),        // the end of the third row
  draw(4, 10),       // the stack that is reduced
  draw(5, 12, true), // the last piece taken
];
