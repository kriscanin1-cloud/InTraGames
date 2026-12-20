import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { agonTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'agon', prefix: 'agon', translations: agonTranslations, logic, layout, rulesVisuals });
