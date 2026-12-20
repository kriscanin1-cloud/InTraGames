// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 17,
  family: 'board',
  title: 'Yoté',
  titleRu: 'Йоте',
  titleDe: 'Yoté',
  origin: 'Sahel peoples, West Africa',
  originRu: 'Народы Сахеля, Западная Африка',
  originDe: 'Völker der Sahelzone, Westafrika',
  area: 'africa', // catalog filter by region (games/catalogFilters.js)
  kind: 'capture', // catalog filter by kind of game
  players: '2',
  duration: '10–20 min',
  glyph: 'grid', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 2,
  // Wikipedia "Yoté" (5 x 6 board, the extra piece comes from the board) and the Ludii reconstruction
  source: 'Wikipedia "Yoté"; Ludii',
  description: {
    en: 'A fast, sharp game: bring pieces into play or step, and leap over an enemy piece to take it, and then take a second one of your choice.',
    ru: 'Быстрая и острая игра: вводите фишки или ходите, перепрыгивайте через фишку соперника и берите её, а затем снимайте ещё одну по своему выбору.',
    de: 'Ein schnelles, scharfes Spiel: Setze Steine ein oder ziehe, springe über einen gegnerischen Stein und nimm ihn, und nimm dann einen zweiten nach Wahl.',
  },
  tags: ['strategy', 'capture', 'sahel', 'africa'],
};
