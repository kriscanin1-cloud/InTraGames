import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { adugoTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'adugo', prefix: 'adugo', translations: adugoTranslations, logic, layout, rulesVisuals });
