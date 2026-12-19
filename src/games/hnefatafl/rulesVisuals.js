// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import layout from './layout.js';
import scenarios from './rulesScenarios.js';
import { graphVisual } from '../scenarioVisual.js';

const draw = (caption, index, after = false) => graphVisual({ caption, scenario: scenarios[index], logic, layout, after });
export default [
  draw(0, 0),         // the starting position
  draw(1, 1),         // a rook move over the throne
  draw(2, 3),         // a capture between two attackers
  draw(3, 8),         // a shieldwall
  draw(4, 10, true),  // an exit fort
  draw(5, 13),        // the king taken next to the throne
];
