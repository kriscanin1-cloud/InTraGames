// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 10,
  family: 'board',
  title: 'Hnefatafl',
  titleRu: 'Хнефатафл',
  titleDe: 'Hnefatafl',
  origin: 'Vikings, Northern Europe',
  originRu: 'Викинги, Северная Европа',
  originDe: 'Wikinger, Nordeuropa',
  area: 'europe', // catalog filter by region (games/catalogFilters.js)
  kind: 'hunt', // catalog filter by kind of game
  players: '2',
  duration: '20–40 min',
  glyph: 'tafl', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 3,
  description: {
    en: 'The Viking board game. The king and his twelve defenders break out towards a corner, twenty-four attackers close in to trap him.',
    ru: 'Настольная игра викингов. Король с двенадцатью защитниками прорывается к углу доски, двадцать четыре нападающих смыкают кольцо, чтобы его поймать.',
    de: 'Das Brettspiel der Wikinger. Der König und seine zwölf Verteidiger brechen zu einer Ecke durch, vierundzwanzig Angreifer schließen ihn ein.',
  },
  tags: ['strategy', 'hunt', 'asymmetric', 'europe'],
};
