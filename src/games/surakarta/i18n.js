const en = {
  title: 'Surakarta',
  subtitle: 'Captures along the circles: a game named after the city on Java',
  rulesTitle: 'How to Play Surakarta',
  rulesSteps: [
    { title: 'The Board', text: 'The board has 6 × 6 points. Two circuits run along its inner lines and turn round the corners in loops: the small one along lines b, e, 2 and 5, the large one along c, d, 3 and 4; each has its own colour. Each player has 12 pieces on the two rows nearest to them. The player at the bottom moves first.' },
    { title: 'Moving', text: 'On your turn you move one piece one step to a free neighbouring point: forward, back, sideways or diagonally. A step never captures.' },
    { title: 'Capturing', text: 'To capture, a piece travels along a circuit, straight along its lines and round its loops, passes at least one loop and lands on an enemy piece, which leaves the board. It may travel any distance and through several loops. Capturing is never compulsory.' },
    { title: 'The Path', text: 'The path leads over empty points only: any piece on the way, yours or your opponent’s, blocks it. The point the capturing piece started from counts as empty, so the path may cross it. Without a loop there is no capture, even with an enemy piece on the same line. The four corners lie on no circuit: a piece there can neither capture nor be captured.' },
    { title: 'Winning', text: 'You win by capturing all your opponent’s pieces. If 50 moves each go by without a capture, or a player cannot move, the game ends and the player with more pieces wins; equal numbers are a draw (rules of this app).' },
  ],
  captions: ['The starting position', 'A step, here diagonally', 'Round the loop at a1: d2 is taken', 'Over its own starting point: b4 is taken', 'The last enemy piece taken: the game is won'],
  boardLabel: 'Surakarta board',
};
const ru = {
  title: 'Суракарта',
  subtitle: 'Взятия по кругам: игра, названная по городу на Яве',
  rulesTitle: 'Как играть в Суракарту',
  rulesSteps: [
    { title: 'Доска', text: 'На доске 6 × 6 точек. По её внутренним линиям проходят два круга, которые огибают углы петлями: малый — по линиям b, e, 2 и 5, большой — по c, d, 3 и 4; у каждого свой цвет. У каждого игрока 12 фишек на двух ближних к нему рядах. Первым ходит игрок снизу.' },
    { title: 'Ходы', text: 'За ход одна фишка делает один шаг на свободную соседнюю точку: вперёд, назад, вбок или по диагонали. Шагом брать нельзя.' },
    { title: 'Взятие', text: 'Чтобы взять, фишка идёт по кругу — прямо по его линиям и по его петлям, — проходит хотя бы одну петлю и встаёт на фишку соперника, которая уходит с доски. Пройти можно любое расстояние и несколько петель. Брать не обязательно.' },
    { title: 'Путь', text: 'Путь идёт только по пустым точкам: любая фишка на пути, своя или чужая, его закрывает. Точка, с которой фишка начала взятие, считается пустой, так что путь может пройти через неё. Без петли взятия нет, даже если фишка соперника стоит на той же линии. Четыре угла не лежат ни на одном круге: фишка в углу не может ни взять, ни быть взятой.' },
    { title: 'Победа', text: 'Побеждает тот, кто взял все фишки соперника. Если по 50 ходов каждого прошли без взятия или игроку некуда ходить, партия заканчивается, и побеждает тот, у кого больше фишек; при равенстве — ничья (правила приложения).' },
  ],
  captions: ['Начальная позиция', 'Шаг, здесь по диагонали', 'Через петлю у a1: d2 взята', 'Через свою стартовую точку: b4 взята', 'Взята последняя фишка соперника: победа'],
  boardLabel: 'Доска Суракарты',
};
const de = {
  title: 'Surakarta',
  subtitle: 'Schlagen über die Kreise: ein Spiel, benannt nach der Stadt auf Java',
  rulesTitle: 'So spielt man Surakarta',
  rulesSteps: [
    { title: 'Das Brett', text: 'Das Brett hat 6 × 6 Punkte. Über seine inneren Linien laufen zwei Kreise, die in Schleifen um die Ecken führen: der kleine über die Linien b, e, 2 und 5, der große über c, d, 3 und 4; jeder hat seine eigene Farbe. Jeder Spieler hat 12 Steine auf den beiden Reihen, die ihm am nächsten sind. Der Spieler unten beginnt.' },
    { title: 'Ziehen', text: 'Wer am Zug ist, zieht einen Stein einen Schritt auf einen freien Nachbarpunkt: vorwärts, rückwärts, seitwärts oder diagonal. Ein Schritt schlägt nie.' },
    { title: 'Schlagen', text: 'Zum Schlagen fährt ein Stein auf einem Kreis, gerade über seine Linien und um seine Schleifen, durchläuft mindestens eine Schleife und landet auf einem gegnerischen Stein, der vom Brett geht. Er darf beliebig weit und durch mehrere Schleifen fahren. Schlagen ist nie Pflicht.' },
    { title: 'Der Weg', text: 'Der Weg führt nur über leere Punkte: Jeder Stein unterwegs, eigener oder gegnerischer, versperrt ihn. Der Punkt, von dem der schlagende Stein aufbricht, gilt als leer, der Weg darf ihn also kreuzen. Ohne Schleife wird nicht geschlagen, auch wenn ein gegnerischer Stein auf derselben Linie steht. Die vier Ecken liegen auf keinem Kreis: Ein Stein dort kann weder schlagen noch geschlagen werden.' },
    { title: 'Gewinnen', text: 'Wer alle Steine des Gegners schlägt, gewinnt. Vergehen je 50 Züge ohne Schlag oder kann ein Spieler nicht ziehen, endet die Partie, und wer mehr Steine hat, gewinnt; bei gleicher Zahl ist es ein Remis (Regeln dieser App).' },
  ],
  captions: ['Die Anfangsstellung', 'Ein Schritt, hier diagonal', 'Durch die Schleife bei a1: d2 ist geschlagen', 'Über den eigenen Ausgangspunkt: b4 ist geschlagen', 'Der letzte gegnerische Stein geschlagen: gewonnen'],
  boardLabel: 'Surakarta-Brett',
};

export const surakartaTranslations = { en, ru, de };
