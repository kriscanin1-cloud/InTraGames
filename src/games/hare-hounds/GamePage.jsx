import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { hareHoundsTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'hare-hounds', prefix: 'hare-hounds', translations: hareHoundsTranslations, logic, layout, rulesVisuals });
