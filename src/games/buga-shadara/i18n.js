const en = {
  title: 'Buga-shadara',
  subtitle: 'Deer and dogs: a hunt game of the Tuvans',
  sides: ['Deer', 'Dogs'],
  rulesTitle: 'How to Play Buga-shadara',
  rulesSteps: [
    { title: 'The Board', text: 'An alquerque board with a small square board on two opposite sides. Two deer stand where the side boards meet the main board; eight dogs surround the empty centre. Sixteen more dogs wait in hand. The deer move first.' },
    { title: 'Dogs Come In', text: 'On each of their turns the dogs place one dog on any empty point. Dogs on the board may move only after all sixteen have been placed.' },
    { title: 'Moving', text: 'One piece moves one step along a line to an empty point.' },
    { title: 'The Deer Fight Back', text: 'A deer can jump over a dog next to it, in a straight line, onto the empty point behind it, and take that dog. One dog per turn; jumping is never compulsory. Dogs never capture.' },
    { title: 'Winning', text: 'The deer win when only ten dogs or fewer are left. The dogs win when neither deer can move. If the dogs cannot move on their turn, they lose (a rule of this app).' },
    { title: 'A Draw', text: 'If 30 moves each pass without a dog being taken once all the dogs are down, the game is a draw (a rule of this app).' },
  ],
  captions: ['Two deer, eight dogs round the centre, sixteen in hand', 'A dog is placed on any empty point', 'A deer steps one point', 'A deer jumps over a dog and takes it', 'Both deer are penned in: the dogs win', 'Nothing taken for a long time: a draw'],
  boardLabel: 'Buga-shadara board',
};
const ru = {
  title: 'Буга-шадара',
  subtitle: 'Олени и собаки: охотничья игра тувинцев',
  sides: ['Олени', 'Собаки'],
  rulesTitle: 'Как играть в Буга-шадару',
  rulesSteps: [
    { title: 'Доска', text: 'Доска алькерке с маленькой квадратной доской по двум противоположным сторонам. Два оленя стоят там, где боковые доски примыкают к основной; восемь собак окружают пустой центр. Ещё шестнадцать собак ждут в запасе. Первыми ходят олени.' },
    { title: 'Собаки выходят', text: 'Каждым ходом собаки ставят одну собаку на любую свободную точку. Собаки на доске могут ходить, только когда все шестнадцать поставлены.' },
    { title: 'Ходы', text: 'Фигура делает один шаг по линии на свободную точку.' },
    { title: 'Олени отбиваются', text: 'Олень может перепрыгнуть через соседнюю собаку по прямой линии на свободную точку сразу за ней и взять эту собаку. Не больше одной собаки за ход; прыгать необязательно. Собаки никого не берут.' },
    { title: 'Победа', text: 'Олени побеждают, когда остаётся десять собак или меньше. Собаки побеждают, когда ни один олень не может ходить. Если собакам некуда ходить в свой ход, они проигрывают (правило приложения).' },
    { title: 'Ничья', text: 'Если после того, как все собаки поставлены, проходит по 30 ходов у каждого и ни одну собаку не взяли, партия заканчивается вничью (правило приложения).' },
  ],
  captions: ['Два оленя, восемь собак вокруг центра, шестнадцать в запасе', 'Собака ставится на любую свободную точку', 'Олень делает шаг', 'Олень перепрыгивает собаку и берёт её', 'Оба оленя заперты: победа собак', 'Долго никого не брали: ничья'],
  boardLabel: 'Доска Буга-шадары',
};
const de = {
  title: 'Buga-Shadara',
  subtitle: 'Hirsche und Hunde: ein Jagdspiel der Tuwiner',
  sides: ['Hirsche', 'Hunde'],
  rulesTitle: 'So spielt man Buga-Shadara',
  rulesSteps: [
    { title: 'Das Brett', text: 'Ein Alquerque-Brett mit einem kleinen quadratischen Brett an zwei gegenüberliegenden Seiten. Zwei Hirsche stehen dort, wo die Seitenbretter an das Hauptbrett grenzen; acht Hunde umgeben die leere Mitte. Sechzehn weitere Hunde warten in der Hand. Die Hirsche beginnen.' },
    { title: 'Die Hunde kommen herein', text: 'In jedem Zug setzen die Hunde einen Hund auf einen beliebigen freien Punkt. Hunde auf dem Brett dürfen erst ziehen, wenn alle sechzehn gesetzt sind.' },
    { title: 'Ziehen', text: 'Eine Figur zieht einen Schritt entlang einer Linie auf einen freien Punkt.' },
    { title: 'Die Hirsche wehren sich', text: 'Ein Hirsch kann über einen benachbarten Hund entlang einer geraden Linie auf den freien Punkt direkt dahinter springen und nimmt diesen Hund. Ein Hund pro Zug; Springen ist nie Pflicht. Hunde schlagen nie.' },
    { title: 'Gewinnen', text: 'Die Hirsche gewinnen, wenn nur noch zehn Hunde oder weniger übrig sind. Die Hunde gewinnen, wenn kein Hirsch mehr ziehen kann. Können die Hunde am Zug nicht ziehen, verlieren sie (Regel dieser App).' },
    { title: 'Remis', text: 'Vergehen, sobald alle Hunde gesetzt sind, je 30 Züge, ohne dass ein Hund genommen wird, endet die Partie remis (Regel dieser App).' },
  ],
  captions: ['Zwei Hirsche, acht Hunde um die Mitte, sechzehn in der Hand', 'Ein Hund wird auf einen freien Punkt gesetzt', 'Ein Hirsch zieht einen Punkt', 'Ein Hirsch springt über einen Hund und nimmt ihn', 'Beide Hirsche sind eingeschlossen: die Hunde gewinnen', 'Lange nichts genommen: Remis'],
  boardLabel: 'Buga-Shadara-Brett',
};

export const bugaShadaraTranslations = { en, ru, de };
