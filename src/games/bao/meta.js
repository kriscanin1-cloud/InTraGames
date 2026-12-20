// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 35,
  title: 'Bao la Kiswahili',
  titleRu: 'Бао ла кисвахили',
  titleDe: 'Bao la Kiswahili',
  origin: 'Swahili coast, East Africa',
  originRu: 'Суахилийское побережье, Восточная Африка',
  originDe: 'Swahili-Küste, Ostafrika',
  area: 'africa', // catalog filter by region (games/catalogFilters.js)
  kind: 'sowing', // catalog filter by kind of game
  players: '2',
  duration: '20–40 min',
  glyph: 'pits:8x4', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 3,
  reconstructed: true, // the rules come from written descriptions; local variants differ
  source: 'Bao la Kiswahili, Wikipedia and the Zanzibari rules (de Voogt, Townshend): 32 seeds each, the nyumba, namua and mtaji phases, kimbi, kichwa choice and safari; simplified: the nyumba is always the fifth pit of the inner row and taxing is applied only in the namua phase',
  description: {
    en: 'The mancala of the Swahili coast. Bring your seeds in one by one, capture the pits that face you, sow the captured seeds along your own two rows and guard the nyumba, your house.',
    ru: 'Манкала суахилийского побережья. Вводите семена по одному, берите лунки напротив, засевайте захваченное по своим двум рядам и берегите ньюму, свой дом.',
    de: 'Das Mancala der Swahili-Küste. Bring deine Samen einzeln ins Spiel, schlage die Mulden gegenüber, säe die geschlagenen Samen um deine zwei Reihen und hüte das Nyumba, dein Haus.',
  },
  tags: ['strategy', 'mancala', 'swahili', 'africa'],
};
