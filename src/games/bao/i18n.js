const en = {
  title: 'Bao la Kiswahili',
  subtitle: 'The mancala of the Swahili coast with the nyumba and the kichwa',
  rulesTitle: 'How to Play Bao',
  choices: { 100: '↺ Counter-clockwise', 101: '↻ Clockwise', 102: 'Safari: sow on', 103: 'Stop here' },
  rulesSteps: [
    { title: 'The Board', text: 'Four rows of eight pits; you own the two rows nearest you. Pit 5 of your inner row is the nyumba, your house, and the pits at both ends of the inner row are the kichwa. You start with six seeds in the nyumba, two in each of the next two pits and 22 in hand.' },
    { title: 'Bringing Seeds In', text: 'While you still have seeds in hand, you play one into a non-empty pit of your inner row. If the pit does not face an enemy seed, you take its seeds and sow them one by one in a direction you choose.' },
    { title: 'Capturing', text: 'A seed that lands in a pit facing enemy seeds captures them. Sow them from a kichwa: you choose which one, unless the pit is next to a kichwa (a kimbi), where the nearer one is used. You must capture whenever you can.' },
    { title: 'Sowing On', text: 'If your last seed falls in a pit that already has seeds, take them all and keep sowing. Your turn ends in an empty pit.' },
    { title: 'The Nyumba', text: 'While the nyumba holds six or more seeds, you may only sow two of them when you start from it. If a capturing sowing ends in the nyumba, you may sow it on (safari) or stop; once the nyumba is sown it loses its powers.' },
    { title: 'Later On', text: 'When your hand is empty, you start from any pit with two or more seeds, in either direction. A sowing that ends in a pit facing seeds captures them and sows them from a kichwa.' },
    { title: 'Winning', text: 'You lose when your inner row is empty or you cannot move.' },
    { title: 'A Draw', text: 'If 100 moves pass without a capture, the game is a draw (a rule of this app).' },
  ],
  captions: ['64 seeds: 22 in hand, 6 in the nyumba, 2 in each of two pits', 'The seeds go one by one into the next pits', 'The captured seeds are sown from a kichwa', 'The last seed lands in a full pit: sow on', 'Safari: the nyumba is sown on and loses its powers', 'Without seeds in hand a capture comes from the sowing itself', 'The opponent has no seeds in the inner row: a win', 'One hundred quiet moves: a draw'],
  captionCapture: '→ taken!',
};
const ru = {
  title: 'Бао ла кисвахили',
  subtitle: 'Манкала суахилийского побережья с ньюмой и кичва',
  rulesTitle: 'Как играть в Бао',
  choices: { 100: '↺ Против часовой', 101: '↻ По часовой', 102: 'Сафари: сеять дальше', 103: 'Остановиться' },
  rulesSteps: [
    { title: 'Доска', text: 'Четыре ряда по восемь лунок; два ближайших к вам ряда ваши. Пятая лунка вашего внутреннего ряда это ньюма, ваш дом, а лунки по краям внутреннего ряда это кичва. В начале шесть семян в ньюме, по два в двух следующих лунках и 22 в руке.' },
    { title: 'Ввод семян', text: 'Пока в руке есть семена, вы кладёте по одному в непустую лунку своего внутреннего ряда. Если напротив нет вражеских семян, вы берёте семена этой лунки и сеете их по одному в выбранную сторону.' },
    { title: 'Взятие', text: 'Семя, упавшее в лунку напротив вражеских семян, берёт их. Сейте взятое с кичва: вы выбираете какого, но если лунка рядом с кичва (кимби), берётся ближайший. Если можно взять, вы обязаны брать.' },
    { title: 'Продолжение', text: 'Если последнее семя упало в лунку, где уже были семена, возьмите их все и сейте дальше. Ход заканчивается в пустой лунке.' },
    { title: 'Ньюма', text: 'Пока в ньюме шесть и больше семян, начиная ход с неё, вы сеете только два. Если взятие заканчивается в ньюме, можно сеять дальше (сафари) или остановиться; засеянная ньюма теряет свои особые свойства.' },
    { title: 'Дальше', text: 'Когда рука пуста, вы начинаете с любой лунки, где два и больше семян, в любую сторону. Посев, закончившийся в лунке напротив семян, берёт их и сеет с кичва.' },
    { title: 'Победа', text: 'Вы проигрываете, когда ваш внутренний ряд пуст или вы не можете ходить.' },
    { title: 'Ничья', text: 'Если 100 ходов подряд нет взятий, это ничья (правило этого приложения).' },
  ],
  captions: ['64 семени: 22 в руке, 6 в ньюме, по 2 в двух лунках', 'Семена идут по одному в следующие лунки', 'Взятые семена сеют с кичва', 'Последнее семя упало в полную лунку: сеем дальше', 'Сафари: ньюма засеяна дальше и теряет свойства', 'Без семян в руке взятие даёт сам посев', 'У соперника пуст внутренний ряд: победа', 'Сто ходов без взятий: ничья'],
  captionCapture: '→ взято!',
};
const de = {
  title: 'Bao la Kiswahili',
  subtitle: 'Das Mancala der Swahili-Küste mit Nyumba und Kichwa',
  rulesTitle: 'Bao spielen',
  choices: { 100: '↺ Gegen den Uhrzeigersinn', 101: '↻ Im Uhrzeigersinn', 102: 'Safari: weitersäen', 103: 'Hier anhalten' },
  rulesSteps: [
    { title: 'Das Brett', text: 'Vier Reihen zu je acht Mulden; dir gehören die zwei Reihen nächst dir. Die fünfte Mulde deiner inneren Reihe ist das Nyumba, dein Haus, und die Mulden an beiden Enden der inneren Reihe sind das Kichwa. Du beginnst mit sechs Samen im Nyumba, zwei in den nächsten zwei Mulden und 22 in der Hand.' },
    { title: 'Samen einsetzen', text: 'Solange du Samen in der Hand hast, legst du einen in eine volle Mulde deiner inneren Reihe. Liegen gegenüber keine gegnerischen Samen, nimmst du die Samen der Mulde und säst sie einzeln in eine gewählte Richtung.' },
    { title: 'Schlagen', text: 'Ein Samen, der in einer Mulde gegenüber gegnerischen Samen landet, schlägt sie. Säe sie von einem Kichwa aus: Du wählst, von welchem, außer die Mulde liegt neben einem Kichwa (Kimbi), dann gilt das nähere. Wer schlagen kann, muss schlagen.' },
    { title: 'Weitersäen', text: 'Fällt der letzte Samen in eine Mulde mit Samen, nimm alle heraus und säe weiter. Dein Zug endet in einer leeren Mulde.' },
    { title: 'Das Nyumba', text: 'Solange das Nyumba sechs oder mehr Samen enthält, säst du beim Start daraus nur zwei. Endet eine schlagende Aussaat im Nyumba, darfst du weitersäen (Safari) oder anhalten; ein ausgesätes Nyumba verliert seine Sonderrechte.' },
    { title: 'Später', text: 'Ist deine Hand leer, beginnst du mit jeder Mulde mit mindestens zwei Samen, in beliebiger Richtung. Eine Aussaat, die in einer Mulde gegenüber Samen endet, schlägt sie und säst sie vom Kichwa aus.' },
    { title: 'Gewinnen', text: 'Du verlierst, wenn deine innere Reihe leer ist oder du nicht ziehen kannst.' },
    { title: 'Remis', text: 'Vergehen 100 Züge ohne Schlag, ist die Partie remis (eine Regel dieser App).' },
  ],
  captions: ['64 Samen: 22 in der Hand, 6 im Nyumba, je 2 in zwei Mulden', 'Die Samen kommen einzeln in die nächsten Mulden', 'Die geschlagenen Samen werden vom Kichwa aus gesät', 'Der letzte Samen fällt in eine volle Mulde: weitersäen', 'Safari: das Nyumba wird weitergesät und verliert seine Rechte', 'Ohne Samen in der Hand schlägt die Aussaat selbst', 'Der Gegner hat keine Samen in der inneren Reihe: Sieg', 'Hundert ruhige Züge: Remis'],
  captionCapture: '→ geschlagen!',
};

export const baoTranslations = { en, ru, de };
