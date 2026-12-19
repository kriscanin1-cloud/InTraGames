import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { surakartaTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'surakarta', prefix: 'surakarta', translations: surakartaTranslations, logic, layout, rulesVisuals });
