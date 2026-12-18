import createPitGame from '../../components/createPitGame';
import * as logic from './logic';
import { owareTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createPitGame({ slug: 'oware', prefix: 'oware', translations: owareTranslations, logic, rulesVisuals });
