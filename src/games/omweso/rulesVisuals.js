// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import scenarios from './rulesScenarios.js';
import { pitVisual } from '../scenarioVisual.js';

const draw = (caption, index) => pitVisual({ caption, scenario: scenarios[index], logic });
export default [
  draw(0, 0),  // the starting position
  draw(1, 1),  // sowing
  draw(2, 3),  // relay
  draw(3, 4),  // capture
  draw(5, 6),  // no move left
  draw(6, 7),  // the quiet draw
];
