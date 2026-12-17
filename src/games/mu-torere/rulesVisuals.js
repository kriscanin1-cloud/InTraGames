// One illustration per rules step, drawn from the worked examples so they always match the rules (see ../scenarioVisual.js).
import * as logic from './logic.js';
import layout from './layout.js';
import scenarios from './rulesScenarios.js';
import { graphVisual } from '../scenarioVisual.js';

const pick = (i) => scenarios[i];
export default [
  graphVisual({ caption: 0, scenario: { ...pick(0), move: undefined }, logic, layout }),
  graphVisual({ caption: 1, scenario: pick(1), logic, layout }),
  graphVisual({ caption: 2, scenario: pick(2), logic, layout }),
  graphVisual({ caption: 3, scenario: pick(4), logic, layout, after: true }),
  graphVisual({ caption: 4, scenario: { ...pick(5), move: undefined }, logic, layout }),
];
