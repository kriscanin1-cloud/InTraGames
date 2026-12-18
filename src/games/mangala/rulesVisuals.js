// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import scenarios from './rulesScenarios.js';
import { pitVisual } from '../scenarioVisual.js';

const draw = (caption, index) => pitVisual({ caption, scenario: scenarios[index], logic });
export default [
  draw(0, 0),  // the starting position
  draw(1, 1),  // sowing: first stone back into the pit
  draw(2, 4),  // last stone in the treasure: another turn
  draw(3, 5),  // even capture
  draw(4, 7),  // empty-pit capture
  draw(5, 9),  // empty side: the game ends
];
