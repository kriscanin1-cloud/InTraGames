import createPitGame from '../../components/createPitGame';
import * as logic from './logic';
import { congkakTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createPitGame({ slug: 'congkak', prefix: 'congkak', translations: congkakTranslations, logic, rulesVisuals });
