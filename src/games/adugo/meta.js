// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 12,
  family: 'board',
  title: 'Adugo',
  titleRu: 'Адуго',
  titleDe: 'Adugo',
  origin: 'Bororo, South American rainforest',
  originRu: 'Бороро, тропические леса Южной Америки',
  originDe: 'Bororo, Regenwald Südamerikas',
  area: 'americas', // catalog filter by region (games/catalogFilters.js)
  kind: 'hunt', // catalog filter by kind of game
  players: '2',
  duration: '10–20 min',
  glyph: 'alquerque', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 1,
  // rules: Lima (2004) as summarised by Wikipedia ("Adugo") and the Ludii reconstruction; five dogs eaten win
  source: 'Lima 2004, via Wikipedia "Adugo" and Ludii',
  description: {
    en: 'One jaguar against fourteen dogs on an alquerque board with a triangular den. The jaguar jumps to eat five dogs; the dogs try to corner it until it cannot move.',
    ru: 'Один ягуар против четырнадцати собак на доске алькерке с треугольным логовом. Ягуар прыгает и ест собак — нужно пять; собаки загоняют его, пока ему некуда будет ходить.',
    de: 'Ein Jaguar gegen vierzehn Hunde auf einem Alquerque-Brett mit dreieckigem Bau. Der Jaguar springt und frisst fünf Hunde; die Hunde treiben ihn in die Enge, bis er nicht mehr ziehen kann.',
  },
  tags: ['strategy', 'hunt', 'asymmetric', 'bororo', 'americas'],
};
