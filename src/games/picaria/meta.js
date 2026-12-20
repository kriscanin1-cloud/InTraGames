// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 14,
  family: 'board',
  title: 'Picaria',
  titleRu: 'Пикария',
  titleDe: 'Picaria',
  origin: 'Pueblo peoples, Southwest of North America',
  originRu: 'Народы пуэбло, юго-запад Северной Америки',
  originDe: 'Pueblo-Völker, Südwesten Nordamerikas',
  area: 'americas', // catalog filter by region (games/catalogFilters.js)
  kind: 'alignment', // catalog filter by kind of game
  players: '2',
  duration: '5–15 min',
  glyph: 'picaria', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 1,
  source: 'Wikipedia "Picaria", the 9-point board',
  description: {
    en: 'Three pieces each on a board of nine points. Place them, then slide them along the lines: the first to line up three in a row wins. A five-minute game.',
    ru: 'По три фишки на доске из девяти точек. Сначала их ставят, потом двигают по линиям: кто первым выстроит три в ряд, тот и победил. Партия на пять минут.',
    de: 'Drei Steine pro Spieler auf einem Brett mit neun Punkten. Erst einsetzen, dann entlang der Linien ziehen: Wer zuerst drei in einer Reihe hat, gewinnt. Ein Spiel für fünf Minuten.',
  },
  tags: ['strategy', 'alignment', 'pueblo', 'americas', 'quick'],
};
