// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 33,
  family: 'board',
  title: 'Agon',
  titleRu: 'Агон',
  titleDe: 'Agon',
  origin: 'Europe, 19th century',
  originRu: 'Европа, XIX век',
  originDe: 'Europa, 19. Jahrhundert',
  area: 'europe', // catalog filter by region (games/catalogFilters.js)
  kind: 'position', // catalog filter by kind of game
  players: '2',
  duration: '20–40 min',
  glyph: 'hex', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 2,
  reconstructed: true,
  source: 'Agon (game), Wikipedia, England 1842: the alternative opening (queens on opposite corners, guards placed one per turn) because the standard starting cells are not given; relocation of a captured piece is the first move of its owner',
  description: {
    en: 'The first game on a hexagonal board. Bring your queen to the throne in the centre and gather all six guards round her, while the enemy tries to catch your pieces between two of theirs.',
    ru: 'Первая игра на шестиугольной доске. Приведите свою королеву на трон в центре и соберите вокруг неё всех шестерых стражей, пока соперник пытается зажать ваши фигуры между своими.',
    de: 'Das erste Spiel auf einem Sechseckbrett. Bringe deine Königin auf den Thron in der Mitte und versammle alle sechs Wächter um sie, während der Gegner deine Figuren zwischen zwei seiner einklemmt.',
  },
  tags: ['strategy', 'hexagonal', '19th-century', 'europe'],
};
