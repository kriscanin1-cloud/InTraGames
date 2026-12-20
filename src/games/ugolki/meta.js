// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 21,
  family: 'board',
  title: 'Ugolki',
  titleRu: 'Уголки',
  titleDe: 'Ugolki',
  origin: 'Russia',
  originRu: 'Россия',
  originDe: 'Russland',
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
    en: 'A Russian folk form of Halma from the 1880s: nine pieces each in opposite corners of a chessboard. Step or jump over pieces to be first to fill the opponent’s corner. Nothing is captured.',
    ru: 'Русская народная форма гальмы, появившаяся в 1880-х: по девять фигур в противоположных углах шахматной доски. Ходите шагом или прыжками через фигуры и первым займите угол соперника. Ничего не берётся.',
    de: 'Eine russische Volksform von Halma aus den 1880er Jahren: je neun Steine in gegenüberliegenden Ecken eines Schachbretts. Mit Schritten oder Sprüngen über Steine als Erster die Ecke des Gegners füllen. Nichts wird geschlagen.',
  },
  tags: ['strategy', 'race', 'halma', 'russia', 'europe'],
};
