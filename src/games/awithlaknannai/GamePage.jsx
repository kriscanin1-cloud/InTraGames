import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { awithlaknannaiTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'awithlaknannai', prefix: 'awithlaknannai', translations: awithlaknannaiTranslations, logic, layout, rulesVisuals });
