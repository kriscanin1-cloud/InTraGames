// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 23,
  title: 'Pallanguzhi',
  titleRu: 'Палланкули',
  titleDe: 'Pallanguzhi',
  origin: 'South India (Tamil Nadu)',
  originRu: 'Южная Индия (Тамилнад)',
  originDe: 'Südindien (Tamil Nadu)',
  area: 'asia', // catalog filter by region (games/catalogFilters.js)
  kind: 'sowing', // catalog filter by kind of game
  players: '2',
  duration: '15–30 min',
  glyph: 'pits:7', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 2,
  // Sources disagree: Wikipedia "Pallanguzhi" gives 12 seeds a pit and a bonus ("pasu") pit of 6, folk descriptions give 6 seeds
  // (or 5) and 4. This version plays 6 seeds and pasu at 4, one round, without the "rubbish" pits of the multi-round game.
  source: 'Wikipedia "Pallanguzhi" and folk descriptions; variant chosen: 6 seeds per pit, pasu at 4, a single round',
  description: {
    en: 'Sow six seeds from each pit round two rows of seven. Land before an empty pit and you take the pit beyond it; a pit that reaches exactly four is a prize for its owner.',
    ru: 'Раскладывайте по шесть семян из лунок вокруг двух рядов по семь. Остановились перед пустой лункой — берёте следующую за ней; лунка, в которой стало ровно четыре, достаётся хозяину.',
    de: 'Säe je sechs Samen aus den Mulden rund um zwei Reihen zu sieben. Endest du vor einer leeren Mulde, nimmst du die dahinter; eine Mulde mit genau vier Samen gehört als Preis ihrem Besitzer.',
  },
  tags: ['strategy', 'mancala', 'india', 'asia'],
};
