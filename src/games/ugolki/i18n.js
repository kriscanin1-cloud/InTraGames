const en = {
  title: 'Ugolki',
  subtitle: 'Corners: the Russian folk form of Halma',
  sides: ['Light', 'Dark'],
  rulesTitle: 'How to Play Ugolki',
  rulesSteps: [
    { title: 'The Board', text: 'Each player starts with nine pieces in a 3 × 3 block in opposite corners of a chessboard. The goal is to move all of them into your opponent’s corner first. Light moves first.' },
    { title: 'Stepping', text: 'Move one piece one square up, down, left or right to an empty square. Never diagonally.' },
    { title: 'Jumping', text: 'Instead, jump one piece over a neighbouring piece of either colour onto the empty square behind it. The same piece may keep jumping, as far as you like, but never back onto a square it has stood on this turn. Nothing is ever captured. A step and a jump never mix in one turn.' },
    { title: 'Leaving Home', text: 'If any of your pieces is still in your own corner after your 40th move, you lose.' },
    { title: 'Winning', text: 'Fill your opponent’s corner first. If Light fills it, Dark gets one last move: if Dark fills the other corner with it, the game is a draw.' },
    { title: 'Move Limit', text: 'After 80 moves each, the game ends: whoever has more pieces in the opponent’s corner wins, and equal numbers are a draw (a rule of this app).' },
  ],
  captions: ['Nine pieces each in opposite corners', 'A piece steps one square', 'A piece jumps over a neighbour, and may jump again', 'A piece is still at home after the 40th move: Dark wins', 'Light has filled the corner: Dark gets one last move', 'After 80 moves each, most pieces in the goal wins'],
  boardLabel: 'Ugolki board',
};
const ru = {
  title: 'Уголки',
  subtitle: 'Русская народная форма гальмы',
  sides: ['Светлые', 'Тёмные'],
  rulesTitle: 'Как играть в Уголки',
  rulesSteps: [
    { title: 'Доска', text: 'У каждого игрока по девять фигур в блоке 3 × 3 в противоположных углах шахматной доски. Цель: первым перевести все фигуры в угол соперника. Первыми ходят светлые.' },
    { title: 'Шаг', text: 'Фигура переходит на одну клетку вверх, вниз, влево или вправо на свободную клетку. По диагонали нельзя.' },
    { title: 'Прыжок', text: 'Вместо шага фигура прыгает через соседнюю фигуру любого цвета на свободную клетку сразу за ней. Та же фигура может прыгать дальше сколько угодно, но не обратно на клетку, где уже стояла в этот ход. Ничего не берётся. Шаг и прыжок в одном ходу не сочетаются.' },
    { title: 'Уход из дома', text: 'Если после вашего 40-го хода в вашем начальном углу осталась хоть одна ваша фигура, вы проигрываете.' },
    { title: 'Победа', text: 'Выигрывает тот, кто первым займёт угол соперника. Если угол заняли светлые, у тёмных ещё один ход: если им удаётся занять другой угол, партия вничью.' },
    { title: 'Предел ходов', text: 'После 80 ходов у каждого партия заканчивается: побеждает тот, у кого больше фигур в углу соперника, при равенстве ничья (правило приложения).' },
  ],
  captions: ['По девять фигур в противоположных углах', 'Фигура делает шаг на одну клетку', 'Фигура прыгает через соседа и может прыгнуть ещё', 'После 40-го хода фигура ещё дома: победа тёмных', 'Светлые заняли угол: у тёмных последний ход', 'После 80 ходов у каждого побеждает тот, у кого больше фигур в цели'],
  boardLabel: 'Доска Уголков',
};
const de = {
  title: 'Ugolki',
  subtitle: 'Ecken: die russische Volksform von Halma',
  sides: ['Hell', 'Dunkel'],
  rulesTitle: 'So spielt man Ugolki',
  rulesSteps: [
    { title: 'Das Brett', text: 'Jeder Spieler beginnt mit neun Steinen in einem 3 × 3-Block in gegenüberliegenden Ecken eines Schachbretts. Ziel ist, als Erster alle Steine in die Ecke des Gegners zu bringen. Hell beginnt.' },
    { title: 'Schritt', text: 'Ein Stein zieht ein Feld nach oben, unten, links oder rechts auf ein freies Feld. Nie diagonal.' },
    { title: 'Sprung', text: 'Statt zu ziehen springt ein Stein über einen benachbarten Stein beider Farben auf das freie Feld direkt dahinter. Derselbe Stein darf beliebig weiterspringen, aber nie zurück auf ein Feld, auf dem er in diesem Zug schon stand. Nichts wird geschlagen. Schritt und Sprung mischen sich in einem Zug nie.' },
    { title: 'Das Heim verlassen', text: 'Steht nach deinem 40. Zug noch ein Stein von dir in deiner eigenen Ecke, hast du verloren.' },
    { title: 'Gewinnen', text: 'Wer zuerst die Ecke des Gegners füllt, gewinnt. Füllt Hell sie, hat Dunkel noch einen letzten Zug: Füllt Dunkel damit die andere Ecke, ist die Partie remis.' },
    { title: 'Zuglimit', text: 'Nach je 80 Zügen endet die Partie: Wer mehr Steine in der gegnerischen Ecke hat, gewinnt, bei Gleichstand ist es remis (Regel dieser App).' },
  ],
  captions: ['Je neun Steine in gegenüberliegenden Ecken', 'Ein Stein zieht ein Feld', 'Ein Stein springt über einen Nachbarn und darf weiterspringen', 'Nach dem 40. Zug steht noch ein Stein zu Hause: Dunkel gewinnt', 'Hell hat die Ecke gefüllt: Dunkel hat einen letzten Zug', 'Nach je 80 Zügen gewinnt, wer mehr Steine im Ziel hat'],
  boardLabel: 'Ugolki-Brett',
};

export const ugolkiTranslations = { en, ru, de };
