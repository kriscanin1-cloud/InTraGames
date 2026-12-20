// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 16,
  family: 'board',
  title: 'Dara',
  titleRu: 'Дара',
  titleDe: 'Dara',
  origin: 'Sahel peoples, West Africa',
  originRu: 'Народы Сахеля, Западная Африка',
  originDe: 'Völker der Sahelzone, Westafrika',
  area: 'africa', // catalog filter by region (games/catalogFilters.js)
  kind: 'alignment', // catalog filter by kind of game
  players: '2',
  duration: '15–30 min',
  glyph: 'grid', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 2,
  // Wikipedia "Dara (game)" and Ludii ("Basic" rules): rows of four never allowed, rows of three made while placing do not count
  source: 'Wikipedia "Dara (game)"; Ludii "Basic" rules',
  description: {
    en: 'Place twelve pieces each on a board of 5 × 6, then slide them to make exactly three in a row. Every row of three takes an enemy piece; a row of four is forbidden.',
    ru: 'Расставьте по двенадцать фишек на доске 5 × 6, затем двигайте их, чтобы выстроить ровно три в ряд. Каждая тройка снимает фишку соперника; четыре в ряд запрещены.',
    de: 'Setze je zwölf Steine auf ein Brett von 5 × 6 und schiebe sie dann so, dass genau drei in einer Reihe stehen. Jede Dreierreihe nimmt einen gegnerischen Stein; vier in einer Reihe sind verboten.',
  },
  tags: ['strategy', 'alignment', 'sahel', 'africa'],
};
