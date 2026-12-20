// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 36,
  family: 'board',
  title: 'Rithmomachia',
  titleRu: 'Ритмомахия',
  titleDe: 'Rithmomachia',
  origin: 'Medieval Europe',
  originRu: 'Средневековая Европа',
  originDe: 'Mittelalterliches Europa',
  area: 'europe', // catalog filter by region (games/catalogFilters.js)
  kind: 'capture', // catalog filter by kind of game
  players: '2',
  duration: '30–60 min',
  glyph: 'grid', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 3,
  reconstructed: true, // the surviving descriptions differ; this is a simplified, playable version
  source: 'Rithmomachia, Wikipedia and the descriptions of Fulke (1563) and Boissière: the numbers of the pieces (evens 2..289 with the pyramid 91, odds 3..361 with the pyramid 190), the moves of round, triangle and square, and the captures by meeting, assault, ambush and siege; simplified: the pieces leap, captured pieces are removed (not turned), the pyramid is one piece, and the win is the capture of eight pieces (de corpore) instead of the progressions',
  description: {
    en: 'The philosophers\u2019 game of the Middle Ages, a battle of numbers. Every piece carries a number; take enemy pieces by meeting their number, by multiplying, by adding two of yours, or by surrounding them.',
    ru: 'Игра философов Средневековья, битва чисел. У каждой фигуры своё число; берите вражеские фигуры, встретив такое же число, умножением, сложением двух своих чисел или окружением.',
    de: 'Das Philosophenspiel des Mittelalters, eine Schlacht der Zahlen. Jede Figur trägt eine Zahl; schlage gegnerische Figuren durch dieselbe Zahl, durch Multiplikation, durch die Summe zweier eigener Zahlen oder durch Einkreisen.',
  },
  tags: ['strategy', 'math', 'medieval', 'europe'],
};
