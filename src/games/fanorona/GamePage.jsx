import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { fanoronaTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'fanorona', prefix: 'fanorona', translations: fanoronaTranslations, logic, layout, rulesVisuals });
