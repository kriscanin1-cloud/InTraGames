// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 9,
  family: 'board',
  title: 'Fanorona',
  titleRu: 'Фанорона',
  titleDe: 'Fanorona',
  origin: 'Malagasy peoples, Indian Ocean',
  originRu: 'Малагасийцы, Индийский океан',
  originDe: 'Malagasy, Indischer Ozean',
  area: 'africa', // catalog filter by region (games/catalogFilters.js)
  kind: 'capture', // catalog filter by kind of game
  players: '2',
  duration: '15–30 min',
  glyph: 'fanorona', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 3,
  description: {
    en: 'Twenty-two pieces each on a crowded board. You capture by stepping towards an enemy line or away from it, and one piece can sweep on through several captures.',
    ru: 'По двадцать две фишки на тесной доске. Берут, подходя к вражеской линии или отходя от неё, а одна фишка может взять несколько раз подряд.',
    de: 'Je zweiundzwanzig Steine auf einem vollen Brett. Man schlägt, indem man auf eine gegnerische Reihe zuzieht oder von ihr wegzieht, und ein Stein kann mehrmals hintereinander schlagen.',
  },
  tags: ['strategy', 'capture', 'malagasy'],
};
