// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 6,
  family: 'board',
  title: 'Mū Tōrere',
  titleRu: 'Му торере',
  titleDe: 'Mū Tōrere',
  origin: 'Māori, Polynesia',
  originRu: 'Маори, Полинезия',
  originDe: 'Māori, Polynesien',
  area: 'oceania', // catalog filter by region (games/catalogFilters.js)
  kind: 'blocking', // catalog filter by kind of game
  players: '2',
  duration: '5–15 min',
  glyph: 'star', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 1,
  description: {
    en: 'Eight points around a star and a free centre. Nothing is captured: you win by leaving your opponent with no move.',
    ru: 'Восемь лучей звезды и свободный центр. Фигуры не бьют друг друга: побеждает тот, кто лишит соперника хода.',
    de: 'Acht Spitzen eines Sterns und ein freies Zentrum. Nichts wird geschlagen: Wer dem Gegner den Zug nimmt, gewinnt.',
  },
  tags: ['strategy', 'blocking', 'maori'],
};
