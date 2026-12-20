// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import layout from './layout.js';
import scenarios from './rulesScenarios.js';
import { graphVisual } from '../scenarioVisual.js';

const draw = (caption, index, after = false) => graphVisual({ caption, scenario: scenarios[index], logic, layout, after });
export default [
  draw(0, 0),         // the starting position
  draw(1, 1),         // the khon
  draw(2, 4, true),   // promotion
  draw(3, 5, true),   // checkmate
  draw(4, 6, true),   // stalemate
];
