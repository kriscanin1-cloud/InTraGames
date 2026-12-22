import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { senetTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'senet', prefix: 'senet', translations: senetTranslations, logic, layout, rulesVisuals });
