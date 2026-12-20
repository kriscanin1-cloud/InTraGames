// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import scenarios from './rulesScenarios.js';
import { pitVisual } from '../scenarioVisual.js';

const draw = (caption, index) => pitVisual({ caption, scenario: scenarios[index], logic });
export default [
  draw(0, 0),   // the starting position
  draw(1, 2),   // bringing a seed in and sowing
  draw(2, 4),   // capturing
  draw(3, 6),   // sowing on
  draw(4, 8),   // the nyumba and safari
  draw(5, 9),   // the mtaji phase
  draw(6, 11),  // winning
  draw(7, 12),  // the quiet draw
];
