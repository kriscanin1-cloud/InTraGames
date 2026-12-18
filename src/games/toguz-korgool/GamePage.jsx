import createPitGame from '../../components/createPitGame';
import * as logic from './logic';
import { toguzTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createPitGame({ slug: 'toguz-korgool', prefix: 'toguz', translations: toguzTranslations, logic, rulesVisuals });
