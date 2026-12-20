const en = {
  title: 'Cờ gánh',
  subtitle: 'The Vietnamese game where captured pieces change sides',
  sides: ['Light', 'Dark'],
  rulesTitle: 'How to Play Cờ gánh',
  rulesSteps: [
    { title: 'The Board', text: 'Each player has eight pieces along their own edge of a board of 25 points joined by lines and diagonals: the back row, the two ends of the next row and one end of the middle row. Light moves first.' },
    { title: 'Moving', text: 'Move one piece one step along a line to an empty point.' },
    { title: 'Carrying (gánh)', text: 'If your piece steps in between two enemy pieces on one line, both of them change colour and become yours.' },
    { title: 'Enclosing (vây)', text: 'If your move leaves enemy pieces with no way to move, whether one piece or a whole group joined together, they change colour and become yours.' },
    { title: 'Winning', text: 'Pieces never leave the board; they only change sides. You win when every piece is yours.' },
    { title: 'A Draw', text: 'If 60 moves pass without a piece changing colour, the game is a draw. After 100 moves each, whoever holds more pieces wins, and equal numbers are a draw (rules of this app).' },
  ],
  captions: ['Eight pieces each along their own edge', 'A piece steps to an empty point', 'The piece lands between two enemies: both turn', 'The corner piece is shut in: it turns', 'Every piece is Light’s: Light wins', 'Sixty moves without a change of colour: a draw'],
  boardLabel: 'Cờ gánh board',
};
const ru = {
  title: 'Ко гань',
  subtitle: 'Вьетнамская игра, где взятые фишки переходят на другую сторону',
  sides: ['Светлые', 'Тёмные'],
  rulesTitle: 'Как играть в Ко гань',
  rulesSteps: [
    { title: 'Доска', text: 'У каждого игрока по восемь фишек вдоль его края доски из 25 точек, соединённых линиями и диагоналями: ближний ряд, два края следующего ряда и один край среднего ряда. Первыми ходят светлые.' },
    { title: 'Ходы', text: 'Передвиньте одну фишку на один шаг по линии на свободную точку.' },
    { title: 'Гань (подхват)', text: 'Если ваша фишка встаёт между двумя фишками соперника на одной линии, обе меняют цвет и становятся вашими.' },
    { title: 'Vây (окружение)', text: 'Если после вашего хода у фишек соперника не остаётся ходов, будь то одна фишка или целая цепочка соединённых фишек, они меняют цвет и становятся вашими.' },
    { title: 'Победа', text: 'Фишки не покидают доску, они только переходят на другую сторону. Вы побеждаете, когда все фишки ваши.' },
    { title: 'Ничья', text: 'Если проходит 60 ходов без смены цвета фишек, партия заканчивается вничью. После 100 ходов у каждого побеждает тот, у кого больше фишек, при равенстве — ничья (правила приложения).' },
  ],
  captions: ['По восемь фишек вдоль своего края', 'Фишка идёт на свободную точку', 'Фишка встаёт между двумя соперниками: оба переходят', 'Угловая фишка заперта: она переходит', 'Все фишки светлых: победа светлых', 'Шестьдесят ходов без смены цвета: ничья'],
  boardLabel: 'Доска Ко гань',
};
const de = {
  title: 'Cờ gánh',
  subtitle: 'Das vietnamesische Spiel, bei dem geschlagene Steine die Seite wechseln',
  sides: ['Hell', 'Dunkel'],
  rulesTitle: 'So spielt man Cờ gánh',
  rulesSteps: [
    { title: 'Das Brett', text: 'Jeder Spieler hat acht Steine an seinem Rand eines Bretts mit 25 Punkten, verbunden durch Linien und Diagonalen: die hintere Reihe, die beiden Enden der nächsten Reihe und ein Ende der mittleren Reihe. Hell beginnt.' },
    { title: 'Ziehen', text: 'Ziehe einen Stein einen Schritt entlang einer Linie auf einen freien Punkt.' },
    { title: 'Tragen (gánh)', text: 'Tritt dein Stein auf einer Linie zwischen zwei gegnerische Steine, wechseln beide die Farbe und gehören dir.' },
    { title: 'Einschließen (vây)', text: 'Bleibt gegnerischen Steinen nach deinem Zug kein Zug mehr, ob ein einzelner Stein oder eine ganze zusammenhängende Gruppe, wechseln sie die Farbe und gehören dir.' },
    { title: 'Gewinnen', text: 'Steine verlassen das Brett nie, sie wechseln nur die Seite. Du gewinnst, wenn alle Steine dir gehören.' },
    { title: 'Remis', text: 'Vergehen 60 Züge, ohne dass ein Stein die Farbe wechselt, endet die Partie remis. Nach je 100 Zügen gewinnt, wer mehr Steine hat; bei Gleichstand ist es remis (Regeln dieser App).' },
  ],
  captions: ['Je acht Steine am eigenen Rand', 'Ein Stein zieht auf einen freien Punkt', 'Der Stein landet zwischen zwei Gegnern: beide wechseln', 'Der Eckstein ist eingesperrt: er wechselt', 'Alle Steine gehören Hell: Hell gewinnt', 'Sechzig Züge ohne Farbwechsel: Remis'],
  boardLabel: 'Cờ-gánh-Brett',
};

export const coGanhTranslations = { en, ru, de };
