import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { bugaShadaraTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'buga-shadara', prefix: 'buga', translations: bugaShadaraTranslations, logic, layout, rulesVisuals });
