import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { konaneTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'konane', prefix: 'konane', translations: konaneTranslations, logic, layout, rulesVisuals });
