import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { daraTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'dara', prefix: 'dara', translations: daraTranslations, logic, layout, rulesVisuals });
