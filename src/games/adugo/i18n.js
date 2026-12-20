const en = {
  title: 'Adugo',
  subtitle: 'The jaguar and the dogs: a hunt game of the Bororo of the rainforest',
  sides: ['Jaguar', 'Dogs'],
  rulesTitle: 'How to Play Adugo',
  rulesSteps: [
    { title: 'The Board', text: 'An alquerque board with a triangular den on one side. The jaguar starts in the centre; fourteen dogs fill the half of the board away from the den. The jaguar moves first.' },
    { title: 'Moving', text: 'On each turn one piece moves one step along a line to an empty point. The jaguar and the dogs move the same way, into the den too.' },
    { title: 'The Jaguar Hunts', text: 'Instead of a step, the jaguar can jump over a dog next to it, along a straight line, onto the empty point right behind it, and eats that dog. One dog per turn. Dogs never capture.' },
    { title: 'Winning', text: 'The jaguar wins when it has eaten five dogs. The dogs win when they trap the jaguar so that it cannot move. If the dogs cannot move on their turn, they lose (a rule of this app).' },
    { title: 'A Draw', text: 'If 60 moves each pass without a dog being eaten, the game is a draw (a rule of this app).' },
  ],
  captions: ['The jaguar in the centre, fourteen dogs, the den below', 'A dog steps forward', 'The jaguar jumps and eats a dog', 'The jaguar is trapped: the dogs win', 'Nothing eaten for a long time: a draw'],
  boardLabel: 'Adugo board',
};
const ru = {
  title: 'Адуго',
  subtitle: 'Ягуар и собаки: охотничья игра бороро из тропических лесов',
  sides: ['Ягуар', 'Собаки'],
  rulesTitle: 'Как играть в Адуго',
  rulesSteps: [
    { title: 'Доска', text: 'Доска алькерке с треугольным логовом с одной стороны. Ягуар стоит в центре, четырнадцать собак занимают половину доски, дальнюю от логова. Первым ходит ягуар.' },
    { title: 'Ходы', text: 'Каждым ходом одна фигура делает шаг по линии на свободную точку. Ягуар и собаки ходят одинаково, в том числе и в логово.' },
    { title: 'Ягуар охотится', text: 'Вместо шага ягуар может перепрыгнуть через соседнюю собаку по прямой линии на свободную точку сразу за ней и съесть эту собаку. Не больше одной собаки за ход. Собаки никого не едят.' },
    { title: 'Победа', text: 'Ягуар побеждает, когда съест пять собак. Собаки побеждают, когда запрут ягуара так, что ему некуда ходить. Если собакам некуда ходить в свой ход, они проигрывают (правило приложения).' },
    { title: 'Ничья', text: 'Если проходит по 60 ходов у каждого и ни одну собаку не съели, партия заканчивается вничью (правило приложения).' },
  ],
  captions: ['Ягуар в центре, четырнадцать собак, внизу логово', 'Собака делает шаг вперёд', 'Ягуар прыгает и съедает собаку', 'Ягуар заперт: победа собак', 'Долго никого не съели: ничья'],
  boardLabel: 'Доска Адуго',
};
const de = {
  title: 'Adugo',
  subtitle: 'Der Jaguar und die Hunde: ein Jagdspiel der Bororo aus dem Regenwald',
  sides: ['Jaguar', 'Hunde'],
  rulesTitle: 'So spielt man Adugo',
  rulesSteps: [
    { title: 'Das Brett', text: 'Ein Alquerque-Brett mit einem dreieckigen Bau an einer Seite. Der Jaguar beginnt in der Mitte; vierzehn Hunde füllen die Hälfte des Bretts, die vom Bau abgewandt ist. Der Jaguar beginnt.' },
    { title: 'Ziehen', text: 'In jedem Zug zieht eine Figur einen Schritt entlang einer Linie auf einen freien Punkt. Jaguar und Hunde ziehen gleich, auch in den Bau.' },
    { title: 'Der Jaguar jagt', text: 'Statt zu ziehen kann der Jaguar über einen benachbarten Hund entlang einer geraden Linie auf den freien Punkt direkt dahinter springen und frisst diesen Hund. Ein Hund pro Zug. Hunde schlagen nie.' },
    { title: 'Gewinnen', text: 'Der Jaguar gewinnt, wenn er fünf Hunde gefressen hat. Die Hunde gewinnen, wenn sie den Jaguar so einsperren, dass er nicht mehr ziehen kann. Können die Hunde am Zug nicht ziehen, verlieren sie (Regel dieser App).' },
    { title: 'Remis', text: 'Vergehen je 60 Züge, ohne dass ein Hund gefressen wird, endet die Partie remis (Regel dieser App).' },
  ],
  captions: ['Der Jaguar in der Mitte, vierzehn Hunde, unten der Bau', 'Ein Hund zieht vor', 'Der Jaguar springt und frisst einen Hund', 'Der Jaguar ist eingesperrt: die Hunde gewinnen', 'Lange nichts gefressen: Remis'],
  boardLabel: 'Adugo-Brett',
};

export const adugoTranslations = { en, ru, de };
