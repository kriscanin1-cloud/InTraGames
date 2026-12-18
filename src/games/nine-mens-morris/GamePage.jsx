import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { nineMensMorrisTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'nine-mens-morris', prefix: 'nine-mens-morris', translations: nineMensMorrisTranslations, logic, layout, rulesVisuals });
