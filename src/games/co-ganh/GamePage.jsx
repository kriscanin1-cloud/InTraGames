import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { coGanhTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'co-ganh', prefix: 'co-ganh', translations: coGanhTranslations, logic, layout, rulesVisuals });
