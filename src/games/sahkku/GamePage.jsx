import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { sahkkuTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'sahkku', prefix: 'sahkku', translations: sahkkuTranslations, logic, layout, rulesVisuals });
