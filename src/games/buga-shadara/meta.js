// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 20,
  family: 'board',
  title: 'Buga-shadara',
  titleRu: 'Буга-шадара',
  titleDe: 'Buga-Shadara',
  origin: 'Tuvans, Inner Asia',
  originRu: 'Тувинцы, Внутренняя Азия',
  originDe: 'Tuwiner, Innerasien',
  area: 'asia', // catalog filter by region (games/catalogFilters.js)
  kind: 'hunt', // catalog filter by kind of game
  players: '2',
  duration: '15–30 min',
  glyph: 'buga', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 2,
  // rules: Wikipedia "Buga-shadara", after M. Winther and P. Michaelsen. The side boards' exact drawing is not available
  // as text, so their shape (a 3 x 3 point square on each side) is a reconstruction.
  reconstructed: true,
  source: 'Wikipedia "Buga-shadara" after M. Winther and P. Michaelsen; side boards reconstructed',
  description: {
    en: 'A game of the Tuvans: two deer against twenty-four dogs on an alquerque board with a small square board at each side. The dogs come in one by one and try to pen the deer in; the deer jump over dogs to thin them out.',
    ru: 'Игра тувинцев: два оленя против двадцати четырёх собак на доске алькерке с маленькой квадратной доской по бокам. Собаки выходят по одной и стараются запереть оленей; олени прыгают через собак и прореживают их.',
    de: 'Ein Spiel der Tuwiner: zwei Hirsche gegen vierundzwanzig Hunde auf einem Alquerque-Brett mit einem kleinen quadratischen Brett an jeder Seite. Die Hunde kommen einzeln herein und wollen die Hirsche einschließen; die Hirsche springen über Hunde und lichten sie.',
  },
  tags: ['strategy', 'hunt', 'asymmetric', 'tuvan', 'asia'],
};
