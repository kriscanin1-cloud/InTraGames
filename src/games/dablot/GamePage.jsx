import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { dablotTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'dablot', prefix: 'dablot', translations: dablotTranslations, logic, layout, rulesVisuals });
