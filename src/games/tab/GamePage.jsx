import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { tabTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'tab', prefix: 'tab', translations: tabTranslations, logic, layout, rulesVisuals });
