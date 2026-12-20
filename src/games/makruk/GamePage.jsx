import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { makrukTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'makruk', prefix: 'makruk', translations: makrukTranslations, logic, layout, rulesVisuals });
