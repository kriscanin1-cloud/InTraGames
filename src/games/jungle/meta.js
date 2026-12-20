// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 30,
  family: 'board',
  title: 'Jungle',
  titleRu: 'Доу шоу ци («Джунгли»)',
  titleDe: 'Dschungel',
  origin: 'Han tradition, East Asia',
  originRu: 'Ханьская традиция, Восточная Азия',
  originDe: 'Han-Tradition, Ostasien',
  area: 'asia', // catalog filter by region (games/catalogFilters.js)
  kind: 'capture', // catalog filter by kind of game
  players: '2',
  duration: '15–25 min',
  glyph: 'jungle', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 1,
  source: 'Jungle (board game), Wikipedia; the lion and the tiger both leap across the river in both directions, the elephant cannot take the rat',
  description: {
    en: 'Dou Shou Qi, the game of fighting animals: the elephant beats the lion, the lion beats the tiger, and the tiny rat beats the elephant. Cross the rivers, avoid the traps and walk into the enemy den.',
    ru: 'Доу шоу ци, «битва зверей»: слон сильнее льва, лев сильнее тигра, а крошечная крыса побеждает слона. Переправьтесь через реки, обойдите ловушки и войдите в логово соперника.',
    de: 'Dou Shou Qi, das Spiel der kämpfenden Tiere: Der Elefant schlägt den Löwen, der Löwe den Tiger, und die winzige Ratte den Elefanten. Überquere die Flüsse, meide die Fallen und betritt die Höhle des Gegners.',
  },
  tags: ['strategy', 'capture', 'han', 'asia', 'kids'],
};
