// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 8,
  family: 'board',
  title: 'Bagh-Chal',
  titleRu: 'Багх-чал',
  titleDe: 'Bagh-Chal',
  origin: 'Himalaya',
  originRu: 'Гималаи',
  originDe: 'Himalaya',
  area: 'asia', // catalog filter by region (games/catalogFilters.js)
  kind: 'hunt', // catalog filter by kind of game
  players: '2',
  duration: '15–30 min',
  glyph: 'alquerque', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 2,
  description: {
    en: 'Four tigers against twenty goats. The tigers jump to eat five goats; the goats close ranks until no tiger can move.',
    ru: 'Четыре тигра против двадцати коз. Тигры прыгают и съедают коз — нужно пять; козы смыкаются, пока ни один тигр не сможет ходить.',
    de: 'Vier Tiger gegen zwanzig Ziegen. Die Tiger springen und fressen fünf Ziegen; die Ziegen rücken zusammen, bis kein Tiger mehr ziehen kann.',
  },
  tags: ['strategy', 'hunt', 'asymmetric', 'himalaya'],
};
