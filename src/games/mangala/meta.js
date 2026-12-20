// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 2,
  title: 'Mangala',
  titleRu: 'Мангала',
  titleDe: 'Mangala',
  origin: 'Ottoman world, Middle East',
  originRu: 'Османский мир, Ближний Восток',
  originDe: 'Osmanische Welt, Naher Osten',
  area: 'asia', // catalog filter by region (games/catalogFilters.js)
  kind: 'sowing', // catalog filter by kind of game
  players: '2',
  duration: '10–20 min',
  glyph: 'pits:6:stores', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 1,
  description: {
    en: 'Sow stones into your treasure and win extra turns. An even pit on the other side, or an empty one on yours, wins you stones.',
    ru: 'Раскладывайте камни, кладите их в свой казан и получайте лишний ход. Чётная лунка соперника или пустая своя приносят камни.',
    de: 'Säe Steine in deine Schatzmulde und hol dir Extrazüge. Eine gerade Mulde drüben oder eine leere auf deiner Seite bringt Steine.'
  },
  tags: [
    'strategy',
    'mancala',
    'middle-east'
  ]
};
