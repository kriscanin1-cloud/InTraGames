import createPitGame from '../../components/createPitGame';
import * as logic from './logic';
import { mangalaTranslations } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createPitGame({ prefix: 'mangala', translations: mangalaTranslations, logic, rulesVisuals });
