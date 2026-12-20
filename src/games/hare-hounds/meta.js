// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 18,
  family: 'board',
  title: 'Hare and Hounds',
  titleRu: 'Заяц и гончие',
  titleDe: 'Hase und Hunde',
  origin: 'Europe, 19th century',
  originRu: 'Европа, XIX век',
  originDe: 'Europa, 19. Jahrhundert',
  area: 'europe', // catalog filter by region (games/catalogFilters.js)
  kind: 'hunt', // catalog filter by kind of game
  players: '2',
  duration: '5–15 min',
  glyph: 'hare', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 1,
  // the 19th-century French military game as described by Lucas and in Wikipedia "Hare games"; the board of the Ludii reconstruction
  source: 'Lucas 1895 (jeu militaire), via Wikipedia "Hare games" and Ludii',
  reconstructed: true,
  description: {
    en: 'Three hounds against one hare on a small board of eleven points. The hounds only advance and try to corner the hare; the hare tries to slip past them.',
    ru: 'Три гончие против одного зайца на маленькой доске из одиннадцати точек. Гончие только идут вперёд и стараются загнать зайца; заяц пытается проскользнуть мимо них.',
    de: 'Drei Hunde gegen einen Hasen auf einem kleinen Brett mit elf Punkten. Die Hunde rücken nur vor und wollen den Hasen einkreisen; der Hase versucht, an ihnen vorbeizuschlüpfen.',
  },
  tags: ['strategy', 'hunt', 'asymmetric', 'military-game', 'europe', 'quick'],
};
