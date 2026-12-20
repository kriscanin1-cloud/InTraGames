/**
 * Filters of the game catalog: by region, by kind of game, by length and by difficulty. Pure, so it is tested in node.
 * The values come from the address bar (?region=asia&type=sowing&length=short&level=2), which anyone can edit:
 * everything unknown is simply ignored.
 */
export const AREAS = ['asia', 'africa', 'europe', 'oceania', 'americas'];
/** What a game is about, the way game historians group them. */
export const KINDS = ['sowing', 'capture', 'hunt', 'alignment', 'blocking', 'race', 'war', 'position'];
export const LENGTHS = ['short', 'medium', 'long'];
export const LEVELS = ['1', '2', '3'];
export const FILTERS = { region: AREAS, type: KINDS, length: LENGTHS, level: LEVELS };

/** meta.duration is "10–20 min": the middle of the range decides. Up to 15 minutes short, up to 25 medium, longer is long. */
export function lengthOf(meta) {
  const m = /^(\d{1,3})–(\d{1,3}) min$/.exec(meta?.duration ?? '');
  if (!m) return null;
  const mid = (Number(m[1]) + Number(m[2])) / 2;
  return mid <= 15 ? 'short' : mid <= 25 ? 'medium' : 'long';
}

const valueOf = {
  region: (g) => g.area,
  type: (g) => g.kind,
  length: (g) => lengthOf(g),
  level: (g) => String(g.difficulty),
};

/** The filters set in the address bar, only known values: { region?: 'asia', ... } */
export function readFilters(params) {
  const out = {};
  for (const [key, allowed] of Object.entries(FILTERS)) {
    const v = params.get(key);
    if (v && allowed.includes(v)) out[key] = v;
  }
  return out;
}

export const matches = (game, filters) => Object.entries(filters).every(([key, v]) => valueOf[key](game) === v);
export const filterGames = (games, filters) => games.filter((g) => matches(g, filters));

/**
 * The choices of one filter, in their fixed order, each with how many games it would show together with the OTHER
 * filters already set. Choices no game has at all are left out (a region without games yet is not offered).
 */
export function optionsOf(games, key, filters) {
  const others = Object.fromEntries(Object.entries(filters).filter(([k]) => k !== key));
  const pool = filterGames(games, others);
  return FILTERS[key]
    .filter((v) => games.some((g) => valueOf[key](g) === v))
    .map((v) => ({ value: v, count: pool.filter((g) => valueOf[key](g) === v).length }));
}
