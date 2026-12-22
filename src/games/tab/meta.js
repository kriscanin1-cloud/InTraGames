// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 38,
  family: 'board',
  title: 'Tâb',
  titleRu: 'Таб',
  titleDe: 'Tâb',
  origin: 'Nile valley and the lands of the Arabs, recorded by Lane in the 1830s',
  originRu: 'Долина Нила и земли арабов, описана Лейном в 1830-х годах',
  originDe: 'Niltal und die Länder der Araber, von Lane in den 1830er Jahren beschrieben',
  area: 'africa', // catalog filter by region (games/catalogFilters.js)
  kind: 'race', // catalog filter by kind of game
  players: '2',
  duration: '20–40 min',
  glyph: 'track', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 2,
  chance: true, // a game of throws: online they are agreed by both players (src/fair.js)
  // Lane's text and diagram give the route and most rules; how the game is won and a few details come from later accounts
  reconstructed: true,
  source: 'E. W. Lane, An Account of the Manners and Customs of the Modern Egyptians, chapter "Games"; Wikipedia "Tâb"',
  description: {
    en: 'The old race-and-war game of the Nile valley. Nine sleeping pieces each wake up only on a throw of 1; four sticks give the moves, and a piece that lands on an enemy takes it off the board.',
    ru: 'Старая игра-гонка и война долины Нила. Девять спящих фишек у каждого просыпаются только на броске 1; четыре палочки дают ходы, а фишка, попавшая на чужую, снимает её с доски.',
    de: 'Das alte Lauf- und Kriegsspiel des Niltals. Je neun schlafende Steine erwachen nur mit einer 1; vier Stäbchen geben die Züge, und wer auf einen gegnerischen Stein trifft, nimmt ihn vom Brett.',
  },
  tags: ['race', 'capture', 'sticks', 'ancient', 'luck'],
};
