// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 15,
  family: 'board',
  title: 'Alquerque',
  titleRu: 'Алькерке',
  titleDe: 'Alquerque',
  origin: 'Medieval Iberia and the Maghreb',
  originRu: 'Средневековая Иберия и Магриб',
  originDe: 'Mittelalterliches Iberien und Maghreb',
  area: 'europe', // catalog filter by region (games/catalogFilters.js)
  kind: 'capture', // catalog filter by kind of game
  players: '2',
  duration: '10–20 min',
  glyph: 'alquerque', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 1,
  // Libro de los juegos (1283), as on Wikipedia "Alquerque": compulsory captures with chains; R. C. Bell's rule that pieces
  // never move backwards (steps only; jumps go any way)
  source: 'Libro de los juegos 1283, with R. C. Bell\'s no-backward-step rule (Wikipedia "Alquerque")',
  description: {
    en: 'The ancestor of draughts, described in the Castilian Book of Games of 1283. Twelve pieces each step forward and jump to capture, in chains; capturing is compulsory.',
    ru: 'Предок шашек, описанный в кастильской «Книге игр» 1283 года. По двенадцать фишек: они ходят вперёд и берут прыжком, сериями; брать обязательно.',
    de: 'Der Vorfahr des Damespiels, beschrieben im kastilischen Buch der Spiele von 1283. Je zwölf Steine ziehen vorwärts und schlagen im Sprung, auch in Ketten; Schlagen ist Pflicht.',
  },
  tags: ['strategy', 'capture', 'draughts', 'medieval', 'europe'],
};
