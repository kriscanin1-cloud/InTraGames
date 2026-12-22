// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 31,
  family: 'board',
  title: 'Royal Game of Ur',
  titleRu: 'Царская игра Ура',
  titleDe: 'Das Königliche Spiel von Ur',
  origin: 'Sumer and Babylon, Mesopotamia, from about 2600 BC',
  originRu: 'Шумер и Вавилон, Месопотамия, примерно с 2600 года до н. э.',
  originDe: 'Sumer und Babylon, Mesopotamien, ab etwa 2600 v. Chr.',
  area: 'asia', // catalog filter by region (games/catalogFilters.js)
  kind: 'race', // catalog filter by kind of game
  players: '2',
  duration: '10–20 min',
  glyph: 'ur', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 1,
  chance: true, // a game of dice: online the throws are agreed by both players (src/fair.js)
  // a modern game built on the finds from Ur and Irving Finkel's work; the tablet of 177-176 BC describes a later form, the path is disputed
  reconstructed: true,
  source: 'I. L. Finkel, "On the Rules for the Royal Game of Ur" (2007); Wikipedia "Royal Game of Ur"',
  description: {
    en: 'One of the oldest board games known. Throw four dice, race seven pieces down your own path and the shared middle row, knock out the enemy and land on rosettes to throw again.',
    ru: 'Одна из древнейших известных настольных игр. Бросайте четыре кости, ведите семь фишек по своей дорожке и общему среднему ряду, выбивайте чужие фишки и вставайте на розетки, чтобы бросить ещё раз.',
    de: 'Eines der ältesten bekannten Brettspiele. Wirf vier Würfel, führe sieben Steine über deinen Weg und die gemeinsame Mittelreihe, wirf gegnerische Steine hinaus und lande auf Rosetten, um nochmals zu werfen.',
  },
  tags: ['race', 'dice', 'mesopotamia', 'ancient', 'luck'],
};
