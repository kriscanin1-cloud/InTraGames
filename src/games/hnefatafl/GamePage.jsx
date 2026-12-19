import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { hnefataflTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'hnefatafl', prefix: 'hnefatafl', translations: hnefataflTranslations, logic, layout, rulesVisuals });
