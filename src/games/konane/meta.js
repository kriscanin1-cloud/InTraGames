// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 10,
  family: 'board',
  title: 'Kōnane',
  titleRu: 'Конане',
  titleDe: 'Kōnane',
  origin: 'Native Hawaiians, Polynesia',
  originRu: 'Гавайцы, Полинезия',
  originDe: 'Hawaiianer, Polynesien',
  area: 'oceania', // catalog filter by region (games/catalogFilters.js)
  kind: 'blocking', // catalog filter by kind of game
  players: '2',
  duration: '10–20 min',
  glyph: 'grid', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 2,
  description: {
    en: 'Light and dark stones fill the board like a chessboard. Every move is a jump over an enemy stone, and the player who can no longer jump loses.',
    ru: 'Светлые и тёмные камни заполняют доску, как шахматную. Каждый ход — прыжок через камень соперника, и проигрывает тот, кто больше не может прыгнуть.',
    de: 'Helle und dunkle Steine füllen das Brett wie ein Schachbrett. Jeder Zug ist ein Sprung über einen gegnerischen Stein; wer nicht mehr springen kann, verliert.',
  },
  tags: ['strategy', 'blocking', 'polynesia', 'oceania'],
};
