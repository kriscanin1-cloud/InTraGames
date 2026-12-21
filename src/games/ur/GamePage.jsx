import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { urTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'ur', prefix: 'ur', translations: urTranslations, logic, layout, rulesVisuals });
