/**
 * The contract every game module must satisfy. Pure and dependency-free, so both the app and
 * `node --test` (contract.test.js) can use it.
 *
 * A game lives in src/games/<slug>/ :
 *   meta.js      catalog entry (required)
 *   logic.js     pure rules (required for playable games)
 *   i18n.js      translations: { en, ru, de } with rulesSteps + captions
 *   rulesVisuals.js  data-driven illustrations for the rules dialog
 *   GamePage.jsx the page (for pit games: createPitGame(...), ~10 lines)
 * A folder with only meta.js shows up in the catalog as "coming soon".
 */

export const LANGS = ['en', 'ru', 'de'];

export const REQUIRED_LOGIC = ['initialState', 'applyMove', 'aiChooseMove', 'pitOwner', 'legalMoves', 'isLegalMove', 'TOTAL_STONES'];

const isStr = (v) => typeof v === 'string' && v.trim().length > 0;

export function validateMeta(meta, slug) {
  const errors = [];
  if (!meta || typeof meta !== 'object') return [`${slug}/meta.js: default export must be an object`];
  for (const k of ['title', 'titleRu', 'titleDe', 'origin', 'originRu', 'originDe', 'players', 'duration']) {
    if (!isStr(meta[k])) errors.push(`${slug}/meta.js: "${k}" is required (non-empty string)`);
  }
  if (![1, 2, 3].includes(meta.difficulty)) errors.push(`${slug}/meta.js: "difficulty" must be 1, 2 or 3`);
  for (const l of LANGS) {
    if (!isStr(meta.description?.[l])) errors.push(`${slug}/meta.js: description.${l} is required`);
  }
  if (!Array.isArray(meta.tags) || meta.tags.length === 0) errors.push(`${slug}/meta.js: "tags" must be a non-empty array`);
  if (!/^[a-z0-9-]{2,24}$/.test(slug)) errors.push(`${slug}: folder name must match [a-z0-9-]{2,24} (it is also the online room key)`);
  return errors;
}

export function validateLogic(logic, slug) {
  const errors = [];
  for (const k of REQUIRED_LOGIC) {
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
