import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { ugolkiTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'ugolki', prefix: 'ugolki', translations: ugolkiTranslations, logic, layout, rulesVisuals });
