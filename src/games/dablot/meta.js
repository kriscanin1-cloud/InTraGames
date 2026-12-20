// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 31,
  family: 'board',
  title: 'Dablot Prejjesne',
  titleRu: 'Даблот прейесне',
  titleDe: 'Dablot Prejjesne',
  origin: 'Sápmi (South Sámi)',
  originRu: 'Саамы',
  originDe: 'Sápmi (Südsamen)',
  area: 'europe', // catalog filter by region (games/catalogFilters.js)
  kind: 'capture', // catalog filter by kind of game
  players: '2',
  duration: '20–40 min',
  glyph: 'dablot', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 2,
  reconstructed: true,
  source: 'Dablot Prejjesne, Wikipedia (one South Sámi version, not all variants): 6 x 7 points with the diagonals, 30 pieces a side, compulsory capture, chains may turn; a chain must be completed',
  description: {
    en: 'A Sámi game from the Arctic. Soldiers, a prince and a king jump one another over a board with diagonals; a piece may only take an equal or lower rank.',
    ru: 'Игра саамов с Крайнего Севера. Солдаты, князь и король берут друг друга прыжком на доске с диагоналями; бить можно только равного или младшего по рангу.',
    de: 'Ein samisches Spiel aus der Arktis. Soldaten, ein Prinz und ein König schlagen einander durch Sprünge auf einem Brett mit Diagonalen; geschlagen wird nur gleicher oder niedrigerer Rang.',
  },
  tags: ['strategy', 'capture', 'sami', 'europe', 'arctic'],
};
