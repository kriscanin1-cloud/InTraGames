const en = {
  title: 'Mū Tōrere',
  subtitle: 'A blocking game of Oceania',
  rulesTitle: 'How to Play Mū Tōrere',
  rulesSteps: [
    { title: 'The Board', text: 'The board is an eight-pointed star: eight points around the edge and one in the centre (the pūtahi). Each player has 4 pieces on neighbouring points, the two sides facing each other. The centre starts empty.' },
    { title: 'Moving', text: 'Players take turns. On your turn move one of your pieces along a line to a free neighbouring point on the edge. You cannot jump over pieces, and nothing is ever captured.' },
    { title: 'The Centre', text: 'A piece may step into the centre only if it stands next to an enemy piece on the edge. A piece in the centre may go back out to any free point on the edge.' },
    { title: 'Winning', text: 'Block your opponent so that none of their pieces can move. The player who cannot move loses.' },
    { title: 'A Draw', text: 'With careful play neither side can force a block. If nobody has won after 60 moves each, the game is a draw (a rule of this app).' },
  ],
  captions: ['Start: four pieces each, centre empty', 'A free neighbouring point', 'Next to an enemy: the centre is allowed', 'Blocked: the dark pieces cannot move', 'Nobody can force a win'],
  boardLabel: 'Mū Tōrere board',
};
const ru = {
  title: 'Му торере',
  subtitle: 'Игра на блокировку из Океании',
  rulesTitle: 'Как играть в Му торере',
  rulesSteps: [
    { title: 'Доска', text: 'Доска — звезда с восемью лучами: восемь точек по краю и одна в центре (путахи). У каждого игрока по 4 фигуры на соседних точках, стороны стоят друг напротив друга. Центр в начале пуст.' },
    { title: 'Ход', text: 'Игроки ходят по очереди. Своим ходом передвиньте одну фигуру по линии на свободную соседнюю точку по краю. Перепрыгивать через фигуры нельзя, фигуры не бьются.' },
    { title: 'Центр', text: 'Фигура может зайти в центр, только если на краю рядом с ней стоит фигура соперника. Из центра фигура может вернуться на любую свободную точку края.' },
    { title: 'Победа', text: 'Заблокируйте соперника так, чтобы ни одна его фигура не могла сделать ход. Тот, кто не может ходить, проигрывает.' },
    { title: 'Ничья', text: 'При аккуратной игре никто не может форсировать блокировку. Если за 60 ходов каждого победителя нет, партия заканчивается вничью (правило этого приложения).' },
  ],
  captions: ['Старт: по четыре фигуры, центр пуст', 'Свободная соседняя точка', 'Рядом с соперником: в центр можно', 'Блок: тёмные фигуры не могут ходить', 'Выиграть насильно нельзя'],
  boardLabel: 'Доска Му торере',
};
const de = {
  title: 'Mū Tōrere',
  subtitle: 'Ein Blockadespiel aus Ozeanien',
  rulesTitle: 'So spielt man Mū Tōrere',
  rulesSteps: [
    { title: 'Das Brett', text: 'Das Brett ist ein achtzackiger Stern: acht Punkte am Rand und einer in der Mitte (pūtahi). Jeder Spieler hat 4 Steine auf benachbarten Punkten, die beiden Seiten stehen sich gegenüber. Die Mitte ist anfangs leer.' },
    { title: 'Ziehen', text: 'Die Spieler ziehen abwechselnd. Bewege einen deiner Steine entlang einer Linie auf einen freien Nachbarpunkt am Rand. Springen ist nicht erlaubt, und es wird nie geschlagen.' },
    { title: 'Die Mitte', text: 'Ein Stein darf nur in die Mitte ziehen, wenn am Rand daneben ein gegnerischer Stein steht. Aus der Mitte darf er auf jeden freien Randpunkt zurück.' },
    { title: 'Gewinnen', text: 'Blockiere den Gegner, sodass keiner seiner Steine ziehen kann. Wer nicht ziehen kann, verliert.' },
    { title: 'Remis', text: 'Bei sorgfältigem Spiel kann keine Seite die Blockade erzwingen. Hat nach je 60 Zügen niemand gewonnen, endet die Partie remis (Regel dieser App).' },
  ],
  captions: ['Start: je vier Steine, Mitte leer', 'Ein freier Nachbarpunkt', 'Neben einem Gegner: die Mitte ist erlaubt', 'Blockiert: die dunklen Steine können nicht ziehen', 'Niemand kann den Sieg erzwingen'],
  boardLabel: 'Mū-Tōrere-Brett',
};

export const muTorereTranslations = { en, ru, de };
