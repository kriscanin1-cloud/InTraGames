// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import layout from './layout.js';
import scenarios from './rulesScenarios.js';
import { graphVisual } from '../scenarioVisual.js';

const draw = (caption, index, after = false) => graphVisual({ caption, scenario: scenarios[index], logic, layout, after });
export default [
  draw(0, 0),        // the board with the pawns on houses 1-10
  draw(1, 1),        // the throw
  draw(2, 2),        // a step
  draw(3, 4),        // a swap
  draw(4, 7, true),  // the house of water
  draw(5, 10, true), // the fifth pawn leaves
];
