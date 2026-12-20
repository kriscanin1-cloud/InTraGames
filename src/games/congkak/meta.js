// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 22,
  title: 'Congkak',
  titleRu: 'Конгкак',
  titleDe: 'Congkak',
  origin: 'Malay world, Maritime Southeast Asia',
  originRu: 'Малайский мир, Морская Юго-Восточная Азия',
  originDe: 'Malaiische Welt, maritimes Südostasien',
  area: 'asia', // catalog filter by region (games/catalogFilters.js)
  kind: 'sowing', // catalog filter by kind of game
  players: '2',
  duration: '10–20 min',
  glyph: 'pits:7:stores', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 1,
  // rules: Wikipedia "Congkak", the seven-hole game; the app plays in turns (the traditional simultaneous first move is not used)
  source: 'Wikipedia "Congkak" (seven holes, 98 seeds); turns alternate from the start',
  description: {
    en: 'Sow seven seeds from each hole round the board and through your own store. Land in an occupied hole and you sow on; land in your store and you move again; land in an empty hole of yours and you take the seeds across.',
    ru: 'Раскладывайте по кругу семена из лунок, проходя через свой склад. Попали в занятую лунку — сеете дальше; попали в склад — ходите снова; в свою пустую лунку — забираете семена напротив.',
    de: 'Säe die Samen aus deinen Mulden rund um das Brett und durch deinen eigenen Speicher. Landest du in einer besetzten Mulde, säst du weiter; im Speicher, ziehst du nochmal; in einer leeren eigenen Mulde, nimmst du die gegenüber.',
  },
  tags: ['strategy', 'mancala', 'malay', 'asia'],
};
