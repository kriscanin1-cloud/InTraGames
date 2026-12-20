// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 34,
  title: 'Omweso',
  titleRu: 'Омвесо',
  titleDe: 'Omweso',
  origin: 'Baganda, Great Lakes of East Africa',
  originRu: 'Буганда, Великие озёра Восточной Африки',
  originDe: 'Buganda, Große Seen Ostafrikas',
  area: 'africa', // catalog filter by region (games/catalogFilters.js)
  kind: 'sowing', // catalog filter by kind of game
  players: '2',
  duration: '15–30 min',
  glyph: 'pits:8x4', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 3,
  source: 'Omweso, Wikipedia: a fixed start of four seeds in each pit of the back rows (the free arrangement and the reverse sowing are later options); seeds captured at the end of a lap are sown from the pit where the lap began',
  description: {
    en: 'The great game of the Baganda. Sow your seeds round your own two rows, keep going while you land in a full pit, and capture both enemy pits facing the end of your lap.',
    ru: 'Главная игра народа ганда. Сейте семена по своим двум рядам, продолжайте, пока падаете в непустую лунку, и берите обе вражеские лунки напротив конца вашего круга.',
    de: 'Das große Spiel der Baganda. Säe deine Samen um deine zwei Reihen, mach weiter, solange du in einer vollen Mulde landest, und schlage beide gegnerischen Mulden, die dem Ende deiner Runde gegenüberliegen.',
  },
  tags: ['strategy', 'mancala', 'buganda', 'africa'],
};
