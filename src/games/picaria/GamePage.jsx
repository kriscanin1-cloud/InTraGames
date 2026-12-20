import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { picariaTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'picaria', prefix: 'picaria', translations: picariaTranslations, logic, layout, rulesVisuals });
