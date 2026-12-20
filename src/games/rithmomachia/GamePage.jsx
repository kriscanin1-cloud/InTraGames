import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { rithmomachiaTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'rithmomachia', prefix: 'rithmomachia', translations: rithmomachiaTranslations, logic, layout, rulesVisuals });
