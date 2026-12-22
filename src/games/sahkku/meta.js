// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 39,
  family: 'board',
  title: 'Sáhkku',
  titleRu: 'Сахкку',
  titleDe: 'Sáhkku',
  origin: 'Sápmi, the land of the Sámi: the Vuovdaguoika valley and the Gávkevuotna fjord, recorded in the 1970s',
  originRu: 'Сапми, земля саамов: долина Вуовдагуойка и фьорд Гавкевуотна, записана в 1970-х годах',
  originDe: 'Sápmi, das Land der Sámi: das Tal Vuovdaguoika und der Gávkevuotna-Fjord, aufgezeichnet in den 1970er Jahren',
  area: 'europe', // catalog filter by region (games/catalogFilters.js)
  kind: 'race', // catalog filter by kind of game
  players: '2',
  duration: '20–40 min',
  glyph: 'sahkku', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 2,
  chance: true, // a game of throws: online they are agreed by both players (src/fair.js)
  // the rules differ between the Sámi regions and no old rulebook exists; this is one recorded variant
  reconstructed: true,
  source: 'Centre for Sámi Studies, UiT, Reaidu: "Vuovdaguoika-bircun" (M. Berg-Nordlie, after Oahpt\'ii Hánsa); Wikipedia "Sáhkku"',
  description: {
    en: 'The Sámi game of soldiers and a king. Fifteen sleeping soldiers each run along three rows of lines; three stick dice give the moves, and a soldier that lands on an enemy takes it. Win the king to push him into the fight.',
    ru: 'Саамская игра о солдатах и короле. Пятнадцать спящих солдат у каждого бегут по трём рядам линий; три палочки-кости дают ходы, а солдат, попавший на чужого, берёт его. Завоюйте короля и толкните его в бой.',
    de: 'Das Spiel der Sámi um Soldaten und einen König. Je fünfzehn schlafende Soldaten laufen über drei Reihen von Linien; drei Stäbchenwürfel geben die Züge, und wer auf einen gegnerischen Soldaten trifft, schlägt ihn. Gewinne den König und stoße ihn in den Kampf.',
  },
  tags: ['race', 'capture', 'dice', 'sticks', 'ancient', 'luck'],
};
