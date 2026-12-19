// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 3,
  title: 'Oware',
  titleRu: 'Овари',
  titleDe: 'Oware',
  origin: 'West Africa',
  originRu: 'Западная Африка',
  originDe: 'Westafrika',
  area: 'africa', // catalog filter by region (games/catalogFilters.js)
  kind: 'sowing', // catalog filter by kind of game
  players: '2',
  duration: '15–30 min',
  glyph: 'pits:6', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 2,
  description: {
    en: 'Ancient West African strategy game. Capture stones by landing on pits of 2 or 3. Beware the Grand Slam!',
    ru: 'Древняя стратегическая игра Западной Африки. Захватывай камешки попадая на лунки с 2 или 3 камешками. Остерегайся Гранд Слэма!',
    de: 'Altes westafrikanisches Strategiespiel. Steine durch Landen auf Mulden mit 2 oder 3 erbeuten. Vorsicht vor dem Grand Slam!'
  },
  tags: [
    'strategy',
    'mancala',
    'africa'
  ]
};
