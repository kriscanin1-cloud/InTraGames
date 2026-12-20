import createPitGame from '../../components/createPitGame';
import * as logic from './logic';
import { pallanguzhiTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createPitGame({ slug: 'pallanguzhi', prefix: 'pallanguzhi', translations: pallanguzhiTranslations, logic, rulesVisuals });
