// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import layout from './layout.js';
import scenarios from './rulesScenarios.js';
import { graphVisual } from '../scenarioVisual.js';

const at = (label) => layout.nodes.findIndex((n) => n.label === label);

const draw = (caption, index, after = false) => graphVisual({ caption, scenario: scenarios[index], logic, layout, after });
export default [
  draw(0, 0),         // tigers in the corners
  draw(1, 1, true),   // a goat placed
  draw(2, 2),         // a jump that eats a goat
  draw(3, 4),         // goats move
  // the repeat is not offered: the forbidden step b5 -> a5 is drawn as an arrow with a mark on its point
  { ...draw(4, 5), marks: { arrows: [[at('b5'), at('a5')]], to: [at('a5')] } },
  draw(5, 7, true),   // tigers trapped
  draw(6, 8),         // draw
];
