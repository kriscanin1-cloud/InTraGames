// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 21,
  family: 'board',
  title: 'Ugolki',
  titleRu: 'Уголки',
  titleDe: 'Ugolki',
  origin: 'Eastern Europe, 19th century',
  originRu: 'Восточная Европа, XIX век',
  originDe: 'Osteuropa, 19. Jahrhundert',
  area: 'europe', // catalog filter by region (games/catalogFilters.js)
  kind: 'race', // catalog filter by kind of game
  players: '2',
  duration: '10–20 min',
  glyph: 'grid', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 1,
  // rules: the Russian folk form of Halma (1880s) on an 8 x 8 board; the number of moves allowed before the home corner
  // must be empty is 40 here (30 and 40 are both used in practice)
  source: 'Russian folk form of Halma, 8 x 8 board, nine pieces each; home-corner limit of 40 moves',
  description: {
    en: 'A folk form of Halma from the 1880s, played across Eastern Europe: nine pieces each in opposite corners of a chessboard. Step or jump over pieces to be first to fill the opponent’s corner. Nothing is captured.',
    ru: 'Народная форма гальмы, появившаяся в 1880-х и распространённая в Восточной Европе: по девять фигур в противоположных углах шахматной доски. Ходите шагом или прыжками через фигуры и первым займите угол соперника. Ничего не берётся.',
    de: 'Eine Volksform von Halma aus den 1880er Jahren, verbreitet in Osteuropa: je neun Steine in gegenüberliegenden Ecken eines Schachbretts. Mit Schritten oder Sprüngen über Steine als Erster die Ecke des Gegners füllen. Nichts wird geschlagen.',
  },
  tags: ['strategy', 'race', 'halma', 'folk', 'europe'],
};
