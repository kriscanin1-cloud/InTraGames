// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import scenarios from './rulesScenarios.js';
import { pitVisual } from '../scenarioVisual.js';

const draw = (caption, index) => pitVisual({ caption, scenario: scenarios[index], logic });
export default [
  draw(0, 0),  // the starting position
  draw(1, 1),  // sowing
  draw(2, 2),  // the next pit has seeds: sow on
  draw(3, 3),  // capture
  draw(4, 4),  // a pit of four goes to its owner
  draw(5, 5),  // the end
];
