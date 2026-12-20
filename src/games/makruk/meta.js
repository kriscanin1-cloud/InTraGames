// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 32,
  family: 'board',
  title: 'Makruk',
  titleRu: 'Макрук',
  titleDe: 'Makruk',
  origin: 'Tai peoples, Southeast Asia',
  originRu: 'Тайские народы, Юго-Восточная Азия',
  originDe: 'Tai-Völker, Südostasien',
  area: 'asia', // catalog filter by region (games/catalogFilters.js)
  kind: 'war', // catalog filter by kind of game
  players: '2',
  duration: '20–40 min',
  glyph: 'grid', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 3,
  source: 'Makruk, Wikipedia (Thai chess): standard set-up with the khun facing the enemy met; the traditional counting rules are replaced by a draw after 64 plies without a capture or a bia move',
  description: {
    en: 'The chess of the Tai peoples, still played in everyday life. The pieces move slowly and the pawns start on the third rank, so the fight comes to a long, careful middlegame; checkmate the khun to win.',
    ru: 'Шахматы тайских народов, в которые играют и сегодня. Фигуры ходят медленно, а пешки начинают с третьего ряда, так что бой переходит в долгий и осторожный миттельшпиль; победа — мат хуну.',
    de: 'Das Schach der Tai-Völker, noch heute lebendig. Die Figuren ziehen langsam und die Bauern beginnen auf der dritten Reihe, so wird das Mittelspiel lang und vorsichtig; gewinnen tust du durch Matt gegen den Khun.',
  },
  tags: ['strategy', 'chess', 'tai', 'asia'],
};
