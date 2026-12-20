// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 13,
  family: 'board',
  title: 'Awithlaknannai Mosona',
  titleRu: 'Авитлакнаннай мосона',
  titleDe: 'Awithlaknannai Mosona',
  origin: 'Zuni, Southwest of North America',
  originRu: 'Зуни, юго-запад Северной Америки',
  originDe: 'Zuni, Südwesten Nordamerikas',
  area: 'americas', // catalog filter by region (games/catalogFilters.js)
  kind: 'capture', // catalog filter by kind of game
  players: '2',
  duration: '10–20 min',
  glyph: 'serpent', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 1,
  // Culin (1907) as retold by Wikipedia; the board with lines along the outer rows; straight leaps (as in Ludii);
  // compulsory captures and chains (Wikipedia). Culin's account is incomplete, so this is a reconstruction.
  source: 'Culin 1907, via Wikipedia "Awithlaknannai Mosona"; straight leaps as in Ludii',
  reconstructed: true,
  description: {
    en: 'A Zuni game on a long serpent-like board of crossing diagonals. Pieces step along the lines and leap to capture, several times in a row if they can; capturing is compulsory.',
    ru: 'Игра зуни на длинной доске из перекрещённых диагоналей, похожей на змею. Фишки ходят по линиям и берут прыжком, если могут — несколько раз подряд; брать обязательно.',
    de: 'Ein Spiel der Zuni auf einem langen, schlangenartigen Brett aus sich kreuzenden Diagonalen. Steine ziehen entlang der Linien und schlagen durch Sprung, wenn möglich mehrmals hintereinander; Schlagen ist Pflicht.',
  },
  tags: ['strategy', 'capture', 'zuni', 'americas'],
};
