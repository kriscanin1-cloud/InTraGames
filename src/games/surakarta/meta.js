// Catalog entry. Everything the home page and catalog need, without loading the game itself.
export default {
  order: 11,
  family: 'board',
  title: 'Surakarta',
  titleRu: 'Суракарта',
  titleDe: 'Surakarta',
  origin: 'Southeast Asia',
  originRu: 'Юго-Восточная Азия',
  originDe: 'Südostasien',
  area: 'asia', // catalog filter by region (games/catalogFilters.js)
  kind: 'capture', // catalog filter by kind of game
  players: '2',
  duration: '15–30 min',
  glyph: 'surakarta', // small board drawing in the catalog (components/platform/BoardGlyph.jsx)
  difficulty: 2,
  description: {
    en: 'Named after the city of Surakarta on Java. Pieces step one point at a time, but they capture from afar, racing along the circles that loop round the corners of the board.',
    ru: 'Названа по городу Суракарта на острове Ява. Фишки ходят на одну точку, а берут издалека, проносясь по кругам, которые огибают углы доски петлями.',
    de: 'Benannt nach der Stadt Surakarta auf Java. Die Steine ziehen nur einen Punkt weit, schlagen aber aus der Ferne: Sie sausen über die Kreise, die in Schleifen um die Ecken des Bretts führen.',
  },
  tags: ['strategy', 'capture', 'southeast-asia'],
};
