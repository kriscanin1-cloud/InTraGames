// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 19,
  family: 'board',
  title: 'Cờ gánh',
  titleRu: 'Ко гань',
  titleDe: 'Cờ gánh',
  origin: 'Việt people, Southeast Asia',
  originRu: 'Вьеты, Юго-Восточная Азия',
  originDe: 'Việt, Südostasien',
  area: 'asia', // catalog filter by region (games/catalogFilters.js)
  kind: 'capture', // catalog filter by kind of game
  players: '2',
  duration: '10–20 min',
  glyph: 'alquerque', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 2,
  // folk game: Vietnamese descriptions (FPT Shop "Cách chơi cờ gánh") agree on gánh and vây; the starting position follows the plan
  source: 'Vietnamese folk game, after FPT Shop "Cách chơi cờ gánh"; starting position of the launch plan',
  reconstructed: true,
  description: {
    en: 'Eight pieces each, one step at a time. Step between two enemy pieces, or shut an enemy group in, and they turn to your side: pieces never leave the board, they change colour.',
    ru: 'По восемь фишек, ходят по одному шагу. Встаньте между двумя фишками соперника или заприте его группу, и они перейдут на вашу сторону: фишки не уходят с доски, а меняют цвет.',
    de: 'Je acht Steine, ein Schritt pro Zug. Tritt zwischen zwei gegnerische Steine oder sperre eine gegnerische Gruppe ein, und sie wechseln auf deine Seite: Steine verlassen das Brett nie, sie wechseln die Farbe.',
  },
  tags: ['strategy', 'capture', 'conversion', 'viet', 'asia'],
};
