import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { jungleTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'jungle', prefix: 'jungle', translations: jungleTranslations, logic, layout, rulesVisuals });
