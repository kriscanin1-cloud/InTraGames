import createPitGame from '../../components/createPitGame';
import * as logic from './logic';
import { baoTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createPitGame({ slug: 'bao', prefix: 'bao', translations: baoTranslations, logic, rulesVisuals });
