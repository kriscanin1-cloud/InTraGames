// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 37,
  family: 'board',
  title: 'Senet',
  titleRu: 'Сенет',
  titleDe: 'Senet',
  origin: 'Nile valley, the age of the pharaohs, from about 3100 BC',
  originRu: 'Долина Нила, эпоха фараонов, примерно с 3100 года до н. э.',
  originDe: 'Niltal, Zeit der Pharaonen, ab etwa 3100 v. Chr.',
  area: 'africa', // catalog filter by region (games/catalogFilters.js)
  kind: 'race', // catalog filter by kind of game
  players: '2',
  duration: '15–30 min',
  glyph: 'senet', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 2,
  chance: true, // a game of throws: online they are agreed by both players (src/fair.js)
  // the last houses after Timothy Kendall (1978), the start after the common modern rules; no complete ancient rulebook survives
  reconstructed: true,
  source: 'Wikipedia "Senet" (Kendall\'s reconstruction); J. A. Storer, "The Ancient Egyptian Game of Senet"',
  description: {
    en: 'The pharaohs\' game of passing. Five pawns each race along a snaking path of thirty houses; throw four sticks, swap places with an enemy pawn, and mind the House of Water.',
    ru: 'Игра фараонов о «переходе». По пять пешек у каждого бегут по извилистому пути из тридцати домов; бросайте четыре палочки, меняйтесь местами с чужой пешкой и берегитесь Дома воды.',
    de: 'Das Spiel der Pharaonen vom „Hinübergehen“. Je fünf Steine laufen über einen gewundenen Weg aus dreißig Häusern; wirf vier Stäbchen, tausche den Platz mit einem gegnerischen Stein und hüte dich vor dem Haus des Wassers.',
  },
  tags: ['race', 'dice', 'sticks', 'ancient', 'luck'],
};
