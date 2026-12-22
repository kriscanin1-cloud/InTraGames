/**
 * The contract every game module must satisfy. Pure and dependency-free, so both the app and
 * `node --test` (contract.test.js) can use it.
 *
 * A game lives in src/games/<slug>/ :
 *   meta.js      catalog entry (required)
 *   logic.js     pure rules (required for playable games)
 *   i18n.js      translations: { en, ru, de } with rulesSteps + captions
 *   rulesVisuals.js  data-driven illustrations for the rules dialog
 *   rulesScenarios.js  worked examples of the rules, run against logic.js by the tests (see below)
 *   GamePage.jsx the page (for pit games: createPitGame(...), ~10 lines)
 * A folder with only meta.js shows up in the catalog as "coming soon".
 */

import { AREAS, KINDS, lengthOf } from './catalogFilters.js';
import { validatePieceKinds } from './pieces.js';

export const LANGS = ['en', 'ru', 'de'];

/** Every game, whatever its board: a move is a non-negative integer (a pit, or an encoded from/to pair). */
export const REQUIRED_LOGIC = ['initialState', 'applyMove', 'aiChooseMove', 'legalMoves', 'isLegalMove', 'evaluate'];
/** Extra exports of the "pits" family (Toguz Korgool, Mangala, Oware, ...): two rows of pits and a kazan each. */
export const PIT_LOGIC = ['pitOwner', 'TOTAL_STONES'];
/** Extra exports of the "board" family (graph boards drawn by GraphBoard): the pieces per point, and what a move means. */
export const BOARD_LOGIC = ['pieces', 'decodeMove'];
export const FAMILIES = ['pits', 'board'];
export const familyOf = (meta) => meta?.family ?? 'pits';
/** How a board draws its points (GraphBoard): small circles on lines, squares of a grid, or hexagonal cells. */
export const SHAPES = ['point', 'square', 'hex'];
/** Marked points or cells a layout may name in `special` (each has its own colour in GraphBoard.module.css). */
export const SPECIALS = ['throne', 'refuge', 'river', 'trap', 'den', 'rosette', 'castle', 'mountain', 'tray'];

const isStr = (v) => typeof v === 'string' && v.trim().length > 0;

/**
 * The app presents games by people, culture, region and era, never by a present-day country (a game is older than the
 * state that happens to hold its land today). These stems are matched at the start of a word, in en / ru / de.
 */
const MODERN_COUNTRY = new RegExp(
  '(?<![\\p{L}])(' + [
    'united states', 'usa', 'canada', 'mexic', 'brazil', 'brasil', 'argentin', 'peru\\b', 'chile\\b', 'colombia',
    'england', 'english', 'britain', 'british', 'scotland', 'ireland', 'france', 'french', 'german(?:y|\\b)', 'spain', 'spanish', 'ital(?:y|ian)',
    'portugal', 'netherlands', 'dutch', 'sweden', 'swedish', 'norway', 'norwegian', 'denmark', 'danish', 'finland', 'finnish', 'poland', 'polish',
    'russia', 'ukrain', 'turkey', 'turkish', 'greece', 'greek', 'egypt', 'iran\\b', 'iraq', 'syria', 'israel', 'india\\b', 'indian(?! ocean)\\b',
    'pakistan', 'nepal', 'sri lanka', 'china', 'chinese', 'japan', 'korea', 'vietnam', 'thailand', 'indonesia', 'malaysia', 'philippine',
    'myanmar', 'burma', 'cambodia', 'laos', 'mongolia', 'kazakh', 'kyrgyz', 'uzbek', 'nigeria', 'niger\\b', 'ghana', 'senegal', 'mali\\b',
    'uganda', 'kenya', 'tanzania', 'ethiopia', 'sudan', 'madagascar', 'south africa', 'morocco', 'algeria', 'tunisia', 'hawaii\\b',
    'росси', 'русск', 'англи', 'британ', 'франц', 'герман', 'немецк', 'испани', 'испанск', 'итали', 'турци', 'турецк', 'греци', 'греческ', 'египет',
    'индия', 'индийск(?!ий океан)', 'китай', 'япони', 'коре', 'вьетнам', 'таиланд', 'индонез', 'малайзи', 'бразил', 'мексик', 'сша', 'нигери', 'уганд',
    'кени', 'танзани', 'сенегал', 'мадагаскар', 'гавайи(?!\\p{L})', 'гавайев', 'казахстан', 'киргиз', 'кыргыз', 'тыва(?!\\p{L})', 'тува(?!\\p{L})',
    'frankreich', 'französisch', 'england', 'englisch', 'deutschland', 'spanien', 'spanisch', 'italien', 'türkei', 'türkisch', 'griechenland',
    'ägypten', 'indien', 'indisch(?!er ozean)', 'china', 'chinesisch', 'japan', 'korea', 'vietnam', 'thailand', 'thailändisch', 'indonesien', 'malaysia',
    'brasilien', 'mexiko', 'russland', 'russisch', 'tansania', 'senegal', 'madagaskar', 'hawaii\\b', 'tuwa\\b',
  ].join('|') + ')', 'iu');
export const modernCountryIn = (text) => (typeof text === 'string' ? MODERN_COUNTRY.exec(text)?.[1] ?? null : null);

export function validateMeta(meta, slug) {
  const errors = [];
  if (!meta || typeof meta !== 'object') return [`${slug}/meta.js: default export must be an object`];
  for (const k of ['title', 'titleRu', 'titleDe', 'origin', 'originRu', 'originDe', 'players', 'duration']) {
    if (!isStr(meta[k])) errors.push(`${slug}/meta.js: "${k}" is required (non-empty string)`);
  }
  for (const k of ['origin', 'originRu', 'originDe', ...LANGS.map((l) => `description.${l}`)]) {
    const text = k.startsWith('description.') ? meta.description?.[k.slice(12)] : meta[k];
    const hit = modernCountryIn(text);
    if (hit) errors.push(`${slug}/meta.js: "${k}" names a present-day country ("${hit}"): describe the people, culture, region and era instead`);
  }
  if (meta.family !== undefined && !FAMILIES.includes(meta.family)) errors.push(`${slug}/meta.js: "family" must be one of ${FAMILIES.join(', ')}`);
  if (!AREAS.includes(meta.area)) errors.push(`${slug}/meta.js: "area" must be one of ${AREAS.join(', ')}`);
  if (!KINDS.includes(meta.kind)) errors.push(`${slug}/meta.js: "kind" must be one of ${KINDS.join(', ')}`);
  if (!lengthOf(meta)) errors.push(`${slug}/meta.js: "duration" must look like "10–20 min"`);
  if (![1, 2, 3].includes(meta.difficulty)) errors.push(`${slug}/meta.js: "difficulty" must be 1, 2 or 3`);
  if (meta.glyph !== undefined && !/^(pits:\d{1,2}(:stores)?|star|morris|alquerque|fanorona|tafl|surakarta|grid|pits:8x4|hex|serpent|picaria|hare|jungle|buga|dablot|ur|senet|track|sahkku)$/.test(meta.glyph)) errors.push(`${slug}/meta.js: "glyph" is not a known board drawing (see components/platform/BoardGlyph.jsx)`);
  for (const l of LANGS) {
    if (!isStr(meta.description?.[l])) errors.push(`${slug}/meta.js: description.${l} is required`);
  }
  if (!Array.isArray(meta.tags) || meta.tags.length === 0) errors.push(`${slug}/meta.js: "tags" must be a non-empty array`);
  if (!/^[a-z0-9-]{2,24}$/.test(slug)) errors.push(`${slug}: folder name must match [a-z0-9-]{2,24} (it is also the online room key)`);
  return errors;
}

export function validateLogic(logic, slug, family = 'pits') {
  const errors = [];
  for (const k of [...REQUIRED_LOGIC, ...(family === 'pits' ? PIT_LOGIC : BOARD_LOGIC)]) {
    if (logic[k] === undefined) errors.push(`${slug}/logic.js: missing export "${k}"`);
  }
  return errors;
}

export function validateTranslations(tr, slug, visuals) {
  const errors = [];
  if (!tr) return [`${slug}/i18n.js: no translations`];
  const base = tr.en;
  for (const l of LANGS) {
    const x = tr[l];
    if (!x) { errors.push(`${slug}/i18n.js: language "${l}" is missing`); continue; }
    for (const k of Object.keys(base || {})) {
      if (x[k] === undefined) errors.push(`${slug}/i18n.js: ${l}.${k} is missing`);
    }
    if (x.rulesSteps?.length !== base?.rulesSteps?.length) {
      errors.push(`${slug}/i18n.js: ${l}.rulesSteps has ${x.rulesSteps?.length} steps, en has ${base?.rulesSteps?.length}`);
    }
    (x.rulesSteps || []).forEach((s, i) => {
      if (!isStr(s.title) || !isStr(s.text)) errors.push(`${slug}/i18n.js: ${l}.rulesSteps[${i}] needs title and text`);
    });
    if (x.captions?.length !== base?.captions?.length) {
      errors.push(`${slug}/i18n.js: ${l}.captions length differs from en`);
    }
  }
  if (visuals && visuals.length !== base?.rulesSteps?.length) {
    errors.push(`${slug}/rulesVisuals.js: ${visuals.length} visuals for ${base?.rulesSteps?.length} rule steps`);
  }
  return errors;
}

/**
 * rulesScenarios.js: every game proves what its rules text says. A scenario is a position, a move and what must happen:
 *   { step, name, state: {overrides of initialState()}, move?, expect: {...} }
 * `step` is the index in rulesSteps that the example illustrates. `expect` may hold:
 *   pits: { index: value }   kazans: [a, b]   tuz: [a, b]   currentPlayer   gameOver   winner      (checked on the new state)
 *   captured   isGrandSlam   newTuz                                                                   (checked on applyMove's meta)
 *   state: { key: value }   meta: { key: value }   (any other fields of the new state / of applyMove's meta)
 *   legalMoves: [..]                                                                                  (checked on the position before the move)
 * If a rule is changed in the text but not in the code (or the other way round), a scenario fails.
 */
export function validateScenarios(scenarios, slug, stepCount) {
  const errors = [];
  if (!Array.isArray(scenarios) || scenarios.length === 0) return [`${slug}/rulesScenarios.js: needs at least one scenario`];
  scenarios.forEach((sc, i) => {
    const where = `${slug}/rulesScenarios.js[${i}]`;
    if (!isStr(sc.name)) errors.push(`${where}: "name" is required`);
    if (!Number.isInteger(sc.step) || sc.step < 0 || sc.step >= stepCount) errors.push(`${where}: "step" must be an index of rulesSteps (0..${stepCount - 1})`);
    if (!sc.expect || typeof sc.expect !== 'object') errors.push(`${where}: "expect" is required`);
  });
  return errors;
}

/**
 * about.js: the "About the game" dialog (history, meaning, cultural context), loaded on demand by AboutModal.
 *   { sources: ['Author, title (year)', ...],
 *     en: { sections: [{ title, text }], note },  ru: {...},  de: {...} }
 * `text` may hold several paragraphs separated by a blank line. `note` says honestly what is known and what is
 * reconstructed or disputed (every game has something). Games are described by the people, culture, region and era
 * they belong to, never by a modern state (see MODERN_STATES), so no text ties a game to a country of today.
 */
export const ABOUT_MIN_SECTIONS = 2;
export const ABOUT_MAX_SECTION_CHARS = 1600;
// A modern state is not where a game "comes from": name the people, the region and the time instead. Language by language.
export const MODERN_STATES = {
  en: /(?<!\p{L})(Russia|Russian Federation|England|Britain|Indonesia|Malaysia|Tanzania|Uganda|Nigeria|Senegal|Vietnam|Thailand|China|Spain|France|Brazil|Mexico|India|Germany|Ghana|Kenya|Turkey|Iran|Iraq|Syria|Mongolia|Kazakhstan|Kyrgyzstan|USA|United States|Sweden|Norway|Finland|Italy|Egypt|Morocco|Algeria|Tunisia|Libya|Japan|Korea|Cambodia|Laos|Myanmar|Burma|Sri Lanka|Pakistan|Nepal|Bhutan|Philippines|Australia|New Zealand|Canada)(?!\p{L})/iu,
  ru: /(?<!\p{L})(росси[яиюе]|англи[яиюе]|великобритани[яиюе]|индонези[яиюе]|малайзи[яиюе]|танзани[яиюе]|уганд[аыеу]|нигери[яиюе]|сенегал(?:е|а|у|ом)?|вьетнам(?:е|а|у|ом)?|таиланд(?:е|а|у|ом)?|китай|китая|китае|китаю|китаем|испани[яиюе]|франци[яиюе]|бразили[яиюе]|мексик[аиеу]|инди[яиюе]|германи[яиюе]|ган[аыеу]|кени[яиюе]|турци[яиюе]|иран(?:е|а|у|ом)?|ирак(?:е|а|у|ом)?|сири[яиюе]|монголи[яиюе]|казахстан(?:е|а|у|ом)?|киргизи[яиюе]|сша|швеци[яиюе]|норвеги[яиюе]|финлянди[яиюе]|итали[яиюе]|египт(?:е|а|у|ом)?|марокко|алжир(?:е|а|у|ом)?|тунис(?:е|а|у|ом)?|ливи[яиюе]|япони[яиюе]|коре[яиюе]|камбодж[аиеу]|лаос(?:е|а|у|ом)?|мьянм[аыеу]|бирм[аыеу]|шри-ланк[аиеу]|пакистан(?:е|а|у|ом)?|непал(?:е|а|у|ом)?|бутан(?:е|а|у|ом)?|филиппин(?:ы|ах|ам|ов)|австрали[яиюе]|новая зеланди[яиюе]|канад[аыеу])(?!\p{L})/iu,
  de: /(?<!\p{L})(russland|england|großbritannien|indonesien|malaysia|tansania|uganda|nigeria|senegal|vietnam|thailand|china|spanien|frankreich|brasilien|mexiko|indien|deutschland|ghana|kenia|türkei|iran|irak|syrien|mongolei|kasachstan|kirgisistan|usa|vereinigten staaten|schweden|norwegen|finnland|italien|ägypten|marokko|algerien|tunesien|libyen|japan|korea|kambodscha|laos|myanmar|birma|sri lanka|pakistan|nepal|bhutan|philippinen|australien|neuseeland|kanada)(?!\p{L})/iu,
};

export function validateAbout(about, slug) {
  const errors = [];
  const where = `${slug}/about.js`;
  if (!about || typeof about !== 'object') return [`${where}: default export must be an object`];
  if (!Array.isArray(about.sources) || about.sources.length === 0 || !about.sources.every(isStr)) errors.push(`${where}: "sources" must be a non-empty list of strings`);
  const base = about.en;
  for (const l of LANGS) {
    const x = about[l];
    if (!x) { errors.push(`${where}: language "${l}" is missing`); continue; }
    if (!isStr(x.note)) errors.push(`${where}: ${l}.note is required (what is known, what is reconstructed or disputed)`);
    if (!Array.isArray(x.sections) || x.sections.length < ABOUT_MIN_SECTIONS) { errors.push(`${where}: ${l}.sections needs at least ${ABOUT_MIN_SECTIONS} sections`); continue; }
    if (base?.sections && x.sections.length !== base.sections.length) errors.push(`${where}: ${l} has ${x.sections.length} sections, en has ${base.sections.length}`);
    const seen = new Set();
    x.sections.forEach((s, i) => {
      if (!isStr(s?.title) || !isStr(s?.text)) { errors.push(`${where}: ${l}.sections[${i}] needs title and text`); return; }
      if (seen.has(s.title)) errors.push(`${where}: ${l}.sections[${i}] repeats the title "${s.title}"`);
      seen.add(s.title);
      if (s.text.length > ABOUT_MAX_SECTION_CHARS) errors.push(`${where}: ${l}.sections[${i}] is ${s.text.length} characters (at most ${ABOUT_MAX_SECTION_CHARS}); split it`);
    });
    const all = [x.note, ...x.sections.flatMap((s) => [s?.title, s?.text])].filter(isStr).join('\n');
    const hit = all.match(MODERN_STATES[l]);
    if (hit) errors.push(`${where}: ${l} names a modern state ("${hit[0]}"); describe the people, culture, region and era instead`);
  }
  return errors;
}

/** layout.js of a board game: points with positions inside `size`, and edges between existing points. */
export function validateLayout(layout, slug) {
  const errors = [];
  const where = `${slug}/layout.js`;
  if (!layout || !Array.isArray(layout.size) || layout.size.length !== 2) return [`${where}: "size" must be [width, height]`];
  const [w, h] = layout.size;
  if (!Array.isArray(layout.nodes) || layout.nodes.length === 0) return [`${where}: "nodes" is required`];
  layout.nodes.forEach((n, i) => {
    if (!(n.x >= 0 && n.x <= w && n.y >= 0 && n.y <= h)) errors.push(`${where}: node ${i} lies outside the board`);
  });
  const ok = (i) => Number.isInteger(i) && i >= 0 && i < layout.nodes.length;
  (layout.edges ?? []).forEach(([a, b], i) => { if (!ok(a) || !ok(b) || a === b) errors.push(`${where}: edge ${i} joins unknown points`); });
  if (layout.shape !== undefined && !SHAPES.includes(layout.shape)) errors.push(`${where}: "shape" must be one of ${SHAPES.join(', ')}`);
  for (const [node, kind] of Object.entries(layout.special ?? {})) {
    if (!ok(Number(node))) errors.push(`${where}: special point ${node} does not exist`);
    if (!SPECIALS.includes(kind)) errors.push(`${where}: special "${kind}" is not one of ${SPECIALS.join(', ')}`);
  }
  errors.push(...validatePieceKinds(layout.pieceKinds, where));
  return errors;
}
