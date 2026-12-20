import createPitGame from '../../components/createPitGame';
import * as logic from './logic';
import { omwesoTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createPitGame({ slug: 'omweso', prefix: 'omweso', translations: omwesoTranslations, logic, rulesVisuals });
