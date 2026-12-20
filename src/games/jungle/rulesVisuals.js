// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import layout from './layout.js';
import scenarios from './rulesScenarios.js';
import { graphVisual } from '../scenarioVisual.js';

const draw = (caption, index, after = false) => graphVisual({ caption, scenario: scenarios[index], logic, layout, after });
export default [
  draw(0, 0),         // the starting position
  draw(1, 1),         // a step; not into the own den
  draw(2, 2),         // the wolf takes the dog
  draw(3, 5),         // the lion leaps across the river
  draw(4, 9),         // a trap
  draw(5, 10, true),  // into the den
  draw(6, 12, true),  // the quiet draw
];
