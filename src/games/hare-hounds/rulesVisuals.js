// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import layout from './layout.js';
import scenarios from './rulesScenarios.js';
import { graphVisual } from '../scenarioVisual.js';

const draw = (caption, index, after = false) => graphVisual({ caption, scenario: scenarios[index], logic, layout, after });
export default [
  draw(0, 0),         // the start
  draw(1, 1),         // a hound step
  draw(2, 3, true),   // the hare is trapped
  draw(3, 4, true),   // the hare has slipped past
  draw(4, 5),         // the stalling rule
];
