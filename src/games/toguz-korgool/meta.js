// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 1,
  title: 'Toguz Korgool',
  titleRu: 'Тогуз Коргоол',
  titleDe: 'Toguz Korgool',
  origin: 'Nomadic peoples, Central Asia',
  originRu: 'Кочевые народы, Центральная Азия',
  originDe: 'Nomadenvölker, Zentralasien',
  area: 'asia', // catalog filter by region (games/catalogFilters.js)
  kind: 'sowing', // catalog filter by kind of game
  players: '2',
  duration: '20–40 min',
  glyph: 'pits:9', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 2,
  description: {
    en: 'Nine pits each. An even number in your opponent\'s pit is yours, and a tuzdyk keeps bringing you stones until the end.',
    ru: 'По девять лунок у каждого. Чётное число в лунке соперника — ваше, а туздык приносит камни до конца партии.',
    de: 'Je neun Mulden. Eine gerade Zahl in der Mulde des Gegners gehört dir, und ein Tuzdyk bringt dir Steine bis zum Schluss.',
  },
  tags: [
    'strategy',
    'mancala',
    'central-asia'
  ]
};
