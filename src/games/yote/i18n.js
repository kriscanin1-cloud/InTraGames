const en = {
  title: 'Yoté',
  subtitle: 'A leaping game of the West African Sahel: every capture takes two pieces',
  sides: ['Light', 'Dark'],
  rulesTitle: 'How to Play Yoté',
  rulesSteps: [
    { title: 'The Board', text: 'The board of 5 × 6 squares starts empty. Each player holds twelve pieces. Light plays first.' },
    { title: 'Your Turn', text: 'Either put a piece from your hand on any empty square, or move one of your pieces one square up, down, left or right. You may keep pieces in hand for as long as you like.' },
    { title: 'Capturing', text: 'Jump over an enemy piece next to yours into the empty square just beyond it, and take it. Then take one more enemy piece of your choice from the board. Capturing is never compulsory, and you jump once per turn.' },
    { title: 'Winning', text: 'Take all of your opponent’s pieces, those in hand included, to win. If you cannot move, the game ends and the player with more pieces wins (a rule of this app).' },
    { title: 'A Draw', text: 'When both players are down to three pieces or fewer, the game is a draw. So is a game with 100 moves in a row without a capture (a rule of this app).' },
  ],
  captions: ['An empty board, twelve pieces each in hand', 'A piece from the hand or a step: both are a move', 'A jump takes a piece, and then another one of your choice', 'The last enemy piece is taken: Light wins', 'Three pieces each: a draw'],
  boardLabel: 'Yoté board',
};
const ru = {
  title: 'Йоте',
  subtitle: 'Игра в прыжки Сахеля Западной Африки: каждое взятие снимает две фишки',
  sides: ['Светлые', 'Тёмные'],
  rulesTitle: 'Как играть в Йоте',
  rulesSteps: [
    { title: 'Доска', text: 'Доска из 5 × 6 клеток вначале пуста. У каждого игрока по двенадцать фишек в руке. Первыми ходят светлые.' },
    { title: 'Ваш ход', text: 'Либо поставьте фишку из руки на любую свободную клетку, либо передвиньте свою фишку на одну клетку вверх, вниз, влево или вправо. Держать фишки в руке можно сколько угодно.' },
    { title: 'Взятие', text: 'Перепрыгните через соседнюю фишку соперника на свободную клетку сразу за ней и снимите её. Затем снимите с доски ещё одну фишку соперника по своему выбору. Брать необязательно, за ход прыгают один раз.' },
    { title: 'Победа', text: 'Чтобы победить, возьмите все фишки соперника, и те, что у него в руке. Если вам некуда ходить, игра заканчивается, и побеждает тот, у кого больше фишек (правило приложения).' },
    { title: 'Ничья', text: 'Когда у обоих игроков осталось по три фишки или меньше, партия заканчивается вничью. Так же заканчиваются 100 ходов подряд без взятия (правило приложения).' },
  ],
  captions: ['Пустая доска, по двенадцать фишек в руке', 'Фишка из руки или шаг: и то и другое ход', 'Прыжок берёт фишку, а затем ещё одну по вашему выбору', 'Взята последняя фишка соперника: победа светлых', 'По три фишки у каждого: ничья'],
  boardLabel: 'Доска Йоте',
};
const de = {
  title: 'Yoté',
  subtitle: 'Ein Sprungspiel aus der westafrikanischen Sahelzone: jeder Schlag nimmt zwei Steine',
  sides: ['Hell', 'Dunkel'],
  rulesTitle: 'So spielt man Yoté',
  rulesSteps: [
    { title: 'Das Brett', text: 'Das Brett aus 5 × 6 Feldern ist am Anfang leer. Jeder Spieler hält zwölf Steine in der Hand. Hell beginnt.' },
    { title: 'Dein Zug', text: 'Setze entweder einen Stein aus der Hand auf ein beliebiges freies Feld oder ziehe einen deiner Steine ein Feld nach oben, unten, links oder rechts. Du darfst Steine beliebig lange in der Hand behalten.' },
    { title: 'Schlagen', text: 'Springe über einen benachbarten gegnerischen Stein auf das freie Feld direkt dahinter und nimm ihn. Nimm dann einen weiteren gegnerischen Stein deiner Wahl vom Brett. Schlagen ist nie Pflicht, und pro Zug springst du einmal.' },
    { title: 'Gewinnen', text: 'Nimm alle Steine deines Gegners, auch die in seiner Hand, um zu gewinnen. Kannst du nicht ziehen, endet das Spiel, und wer mehr Steine hat, gewinnt (Regel dieser App).' },
    { title: 'Remis', text: 'Haben beide Spieler nur noch drei Steine oder weniger, ist das Spiel remis. Ebenso nach 100 Zügen in Folge ohne Schlag (Regel dieser App).' },
  ],
  captions: ['Ein leeres Brett, je zwölf Steine in der Hand', 'Ein Stein aus der Hand oder ein Schritt: beides ist ein Zug', 'Ein Sprung nimmt einen Stein und dann einen weiteren nach Wahl', 'Der letzte gegnerische Stein fällt: Hell gewinnt', 'Je drei Steine: Remis'],
  boardLabel: 'Yoté-Brett',
};

export const yoteTranslations = { en, ru, de };
