// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 7,
  family: 'board',
  title: "Nine Men's Morris",
  titleRu: 'Мельница',
  titleDe: 'Mühle',
  origin: 'Europe, since Roman times',
  originRu: 'Европа, со времён Рима',
  originDe: 'Europa, seit der Römerzeit',
  area: 'europe', // catalog filter by region (games/catalogFilters.js)
  kind: 'alignment', // catalog filter by kind of game
  players: '2',
  duration: '10–25 min',
  glyph: 'morris', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 2,
  description: {
    en: 'Place nine pieces, then slide them to line up three in a row. Every mill takes one of your opponent\'s pieces.',
    ru: 'Расставьте девять фигур, затем двигайте их, чтобы выстроить три в ряд. Каждая «мельница» забирает фигуру соперника.',
    de: 'Setze neun Steine, dann schiebe sie, bis drei in einer Reihe stehen. Jede Mühle nimmt dem Gegner einen Stein.',
  },
  tags: ['strategy', 'mills', 'europe'],
};
