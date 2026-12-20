const en = {
  title: 'Dara',
  subtitle: 'Rows of three from Nigeria and Niger',
  sides: ['Light', 'Dark'],
  rulesTitle: 'How to Play Dara',
  rulesSteps: [
    { title: 'The Board', text: 'A board of 5 × 6 squares. Each player has twelve pieces in hand. Light plays first.' },
    { title: 'Placing', text: 'Take turns putting one piece on any empty square until all 24 are down. Rows of three made now do not count. Four in a row is never allowed.' },
    { title: 'Moving', text: 'Then move one piece one square up, down, left or right to an empty square.' },
    { title: 'Making a Row', text: 'When your move makes exactly three of your pieces in a straight line, across or down, take one enemy piece that is not in a row of three (any piece, if all of them are). A row of four or more is not allowed; diagonals do not count.' },
    { title: 'Winning', text: 'A player who is down to two pieces, or cannot move, loses.' },
    { title: 'A Draw', text: 'If 50 moves pass without a piece being taken, the game is a draw (a rule of this app).' },
  ],
  captions: ['An empty board, twelve pieces each in hand', 'Four in a row is not allowed, even while placing', 'A piece moves one square', 'A row of three: take an enemy piece', 'Only two pieces left: Light wins', 'Fifty moves without a capture: a draw'],
  boardLabel: 'Dara board',
};
const ru = {
  title: 'Дара',
  subtitle: 'Тройки в ряд из Нигерии и Нигера',
  sides: ['Светлые', 'Тёмные'],
  rulesTitle: 'Как играть в Дару',
  rulesSteps: [
    { title: 'Доска', text: 'Доска из 5 × 6 клеток. У каждого игрока по двенадцать фишек в руке. Первыми ходят светлые.' },
    { title: 'Расстановка', text: 'По очереди ставьте по одной фишке на любую свободную клетку, пока не будут выставлены все 24. Тройки, собранные сейчас, не считаются. Четыре в ряд никогда нельзя.' },
    { title: 'Ходы', text: 'Затем передвигайте одну фишку на одну клетку вверх, вниз, влево или вправо на свободную клетку.' },
    { title: 'Тройка', text: 'Когда ваш ход собирает ровно три ваши фишки в прямую линию, по горизонтали или вертикали, снимите одну фишку соперника, которая не стоит в тройке (любую, если все стоят в тройках). Четыре и больше в ряд нельзя; диагонали не считаются.' },
    { title: 'Победа', text: 'Игрок, у которого осталось две фишки или которому некуда ходить, проигрывает.' },
    { title: 'Ничья', text: 'Если проходит 50 ходов без снятия фишки, партия заканчивается вничью (правило приложения).' },
  ],
  captions: ['Пустая доска, по двенадцать фишек в руке', 'Четыре в ряд нельзя, даже при расстановке', 'Фишка идёт на одну клетку', 'Тройка: снимите фишку соперника', 'Осталось две фишки: светлые победили', 'Пятьдесят ходов без взятия: ничья'],
  boardLabel: 'Доска Дары',
};
const de = {
  title: 'Dara',
  subtitle: 'Dreierreihen aus Nigeria und Niger',
  sides: ['Hell', 'Dunkel'],
  rulesTitle: 'So spielt man Dara',
  rulesSteps: [
    { title: 'Das Brett', text: 'Ein Brett aus 5 × 6 Feldern. Jeder Spieler hat zwölf Steine in der Hand. Hell beginnt.' },
    { title: 'Einsetzen', text: 'Setzt abwechselnd je einen Stein auf ein beliebiges freies Feld, bis alle 24 liegen. Dreierreihen, die jetzt entstehen, zählen nicht. Vier in einer Reihe sind nie erlaubt.' },
    { title: 'Ziehen', text: 'Dann ziehe einen Stein ein Feld nach oben, unten, links oder rechts auf ein freies Feld.' },
    { title: 'Eine Reihe bilden', text: 'Bildet dein Zug genau drei deiner Steine in einer geraden Linie, quer oder längs, nimm einen gegnerischen Stein, der nicht in einer Dreierreihe steht (irgendeinen, wenn alle in Reihen stehen). Vier oder mehr in einer Reihe sind nicht erlaubt; Diagonalen zählen nicht.' },
    { title: 'Gewinnen', text: 'Wer nur noch zwei Steine hat oder nicht ziehen kann, verliert.' },
    { title: 'Remis', text: 'Vergehen 50 Züge, ohne dass ein Stein genommen wird, endet die Partie remis (Regel dieser App).' },
  ],
  captions: ['Ein leeres Brett, je zwölf Steine in der Hand', 'Vier in einer Reihe sind nicht erlaubt, auch beim Einsetzen nicht', 'Ein Stein zieht ein Feld', 'Eine Dreierreihe: nimm einen gegnerischen Stein', 'Nur noch zwei Steine: Hell gewinnt', 'Fünfzig Züge ohne Schlagen: Remis'],
  boardLabel: 'Dara-Brett',
};

export const daraTranslations = { en, ru, de };
