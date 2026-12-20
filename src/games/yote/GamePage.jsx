import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { yoteTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'yote', prefix: 'yote', translations: yoteTranslations, logic, layout, rulesVisuals });
