import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { alquerqueTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'alquerque', prefix: 'alquerque', translations: alquerqueTranslations, logic, layout, rulesVisuals });
