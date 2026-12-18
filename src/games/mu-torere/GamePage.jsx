import createBoardGame from '../../components/createBoardGame';
import * as logic from './logic';
import layout from './layout';
import { muTorereTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createBoardGame({ slug: 'mu-torere', prefix: 'mu-torere', translations: muTorereTranslations, logic, layout, rulesVisuals });
