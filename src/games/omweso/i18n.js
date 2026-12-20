const en = {
  title: 'Omweso',
  subtitle: 'The mancala of Buganda on four rows of pits',
  rulesTitle: 'How to Play Omweso',
  rulesSteps: [
    { title: 'The Board', text: 'Four rows of eight pits. You own the two rows nearest you, and your sowing never leaves them. You start with four seeds in every pit of your back row.' },
    { title: 'Sowing', text: 'Take all the seeds from one of your pits with at least two and drop them one by one, counter-clockwise, around your sixteen pits.' },
    { title: 'Keep Going', text: 'If the last seed lands in a pit with seeds, take them all and keep sowing. Your turn ends in an empty pit.' },
    { title: 'Capturing', text: 'If you end a lap in a pit of your front row that has seeds, and both enemy pits facing it have seeds too, capture both. Sow the captured seeds from the pit where that lap began.' },
    { title: 'Winning', text: 'The last player who can still move wins: you lose when none of your pits holds two seeds.' },
    { title: 'A Draw', text: 'If 80 moves pass without a capture, the game is a draw (a rule of this app).' },
  ],
  captions: ['64 seeds: four in each pit of both back rows', 'The seeds go one by one into the next pits', 'The last seed lands in a full pit: sow on', 'Both facing pits are captured and sown from the first pit of the lap', 'One facing pit is empty: no capture, the lap goes on', 'The opponent cannot move any more: a win', 'Eighty quiet moves: a draw'],
  captionCapture: '→ taken!',
};
const ru = {
  title: 'Омвесо',
  subtitle: 'Манкала Буганды на четырёх рядах лунок',
  rulesTitle: 'Как играть в Омвесо',
  rulesSteps: [
    { title: 'Доска', text: 'Четыре ряда по восемь лунок. Два ближайших к вам ряда ваши, и ваш посев никогда их не покидает. В начале в каждой лунке вашего дальнего ряда по четыре семени.' },
    { title: 'Посев', text: 'Возьмите все семена из одной своей лунки, где их не меньше двух, и раскладывайте по одному против часовой стрелки по своим шестнадцати лункам.' },
    { title: 'Продолжение', text: 'Если последнее семя упало в лунку, где уже были семена, возьмите их все и сейте дальше. Ход заканчивается в пустой лунке.' },
    { title: 'Взятие', text: 'Если круг закончился в непустой лунке вашего ближнего ряда, а обе вражеские лунки напротив тоже не пусты, возьмите обе. Захваченные семена сейте с той лунки, откуда начался этот круг.' },
    { title: 'Победа', text: 'Побеждает тот, кто последним может ходить: вы проигрываете, когда ни в одной вашей лунке нет двух семян.' },
    { title: 'Ничья', text: 'Если 80 ходов подряд нет взятий, это ничья (правило этого приложения).' },
  ],
  captions: ['64 семени: по четыре в каждой лунке обоих дальних рядов', 'Семена идут по одному в следующие лунки', 'Последнее семя упало в полную лунку: сеем дальше', 'Обе лунки напротив взяты и засеяны с первой лунки круга', 'Одна из лунок напротив пуста: взятия нет, круг продолжается', 'У соперника больше нет хода: победа', 'Восемьдесят ходов без взятий: ничья'],
  captionCapture: '→ взято!',
};
const de = {
  title: 'Omweso',
  subtitle: 'Das Mancala von Buganda auf vier Reihen',
  rulesTitle: 'Omweso spielen',
  rulesSteps: [
    { title: 'Das Brett', text: 'Vier Reihen zu je acht Mulden. Dir gehören die zwei Reihen nächst dir, und deine Aussaat verlässt sie nie. Du beginnst mit vier Samen in jeder Mulde deiner hinteren Reihe.' },
    { title: 'Aussäen', text: 'Nimm alle Samen aus einer deiner Mulden mit mindestens zwei und lege sie einzeln gegen den Uhrzeigersinn in deine sechzehn Mulden.' },
    { title: 'Weitersäen', text: 'Fällt der letzte Samen in eine Mulde mit Samen, nimm alle heraus und säe weiter. Dein Zug endet in einer leeren Mulde.' },
    { title: 'Schlagen', text: 'Endet eine Runde in einer gefüllten Mulde deiner vorderen Reihe und enthalten beide gegnerischen Mulden gegenüber Samen, schlage beide. Säe die geschlagenen Samen ab der Mulde, in der diese Runde begann.' },
    { title: 'Gewinnen', text: 'Gewinner ist, wer als Letzter noch ziehen kann: Du verlierst, wenn keine deiner Mulden zwei Samen enthält.' },
    { title: 'Remis', text: 'Vergehen 80 Züge ohne Schlag, ist die Partie remis (eine Regel dieser App).' },
  ],
  captions: ['64 Samen: vier in jeder Mulde beider hinteren Reihen', 'Die Samen kommen einzeln in die nächsten Mulden', 'Der letzte Samen fällt in eine volle Mulde: weitersäen', 'Beide Mulden gegenüber werden geschlagen und ab der ersten Mulde der Runde gesät', 'Eine Mulde gegenüber ist leer: kein Schlag, die Runde geht weiter', 'Der Gegner kann nicht mehr ziehen: Sieg', 'Achtzig ruhige Züge: Remis'],
  captionCapture: '→ geschlagen!',
};

export const omwesoTranslations = { en, ru, de };
