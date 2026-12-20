const en = {
  title: 'Rithmomachia',
  subtitle: 'The battle of numbers, the philosophers\u2019 game',
  rulesTitle: 'How to Play Rithmomachia',
  pieceNames: { 1: 'Round', 2: 'Triangle', 3: 'Square', 4: 'Pyramid' },
  rulesSteps: [
    { title: 'The Pieces', text: 'Each side has 24 pieces on an 8 by 16 board: eight rounds, eight triangles, seven squares and a pyramid. Every piece carries a number. You play the evens (bottom), the opponent the odds.' },
    { title: 'Moving', text: 'A round moves one square diagonally, a triangle exactly two squares in a straight line, a square exactly three. The pyramid may move as any of the three. Pieces may leap over others.' },
    { title: 'Meeting', text: 'If you land on an enemy piece with the same number, you capture it.' },
    { title: 'Assault', text: 'If your piece stands in a straight line with an enemy piece and only empty squares lie between them, at least one, and your number times the count of empty squares equals the enemy number, the enemy piece is captured.' },
    { title: 'Ambush', text: 'If the number of the piece you moved plus the number of another piece of yours equals the number of an enemy piece, and both of your pieces could move onto it, it is captured.' },
    { title: 'Siege', text: 'An enemy piece next to the piece you moved is captured when all four squares around it hold your pieces.' },
    { title: 'Winning', text: 'Capture eight enemy pieces to win. You also win if the opponent cannot move.' },
    { title: 'A Draw', text: 'If 100 moves pass without a capture, the game is a draw (a rule of this app).' },
  ],
  captions: ['24 pieces each: rounds in front, triangles, then squares and the pyramid', 'The triangle moves exactly two squares', 'Meeting: the 8 lands on the 8', 'Assault: 3 x 3 empty squares = 9', 'Ambush: 4 + 5 = 9', 'Siege: four pieces around the 13', 'The eighth captured piece wins', 'One hundred quiet moves: a draw'],
  endTurn: 'End turn',
};
const ru = {
  title: 'Ритмомахия',
  subtitle: 'Битва чисел, игра философов',
  rulesTitle: 'Как играть в Ритмомахию',
  pieceNames: { 1: 'Круг', 2: 'Треугольник', 3: 'Квадрат', 4: 'Пирамида' },
  rulesSteps: [
    { title: 'Фигуры', text: 'У каждого по 24 фигуры на доске 8 на 16: восемь кругов, восемь треугольников, семь квадратов и пирамида. На каждой фигуре число. Вы играете чётными (снизу), соперник нечётными.' },
    { title: 'Ходы', text: 'Круг ходит на одну клетку по диагонали, треугольник ровно на две клетки по прямой, квадрат ровно на три. Пирамида ходит как любая из этих трёх. Фигуры могут перепрыгивать через другие.' },
    { title: 'Встреча', text: 'Если вы встали на вражескую фигуру с таким же числом, вы её берёте.' },
    { title: 'Штурм', text: 'Если ваша фигура стоит на одной прямой с вражеской, между ними только пустые клетки (хотя бы одна), и ваше число, умноженное на число пустых клеток, равно числу врага, вражеская фигура берётся.' },
    { title: 'Засада', text: 'Если число сделавшей ход фигуры плюс число другой вашей фигуры равно числу вражеской, и обе ваши фигуры могли бы стать на её клетку, она берётся.' },
    { title: 'Осада', text: 'Вражеская фигура рядом с вашей, сделавшей ход, берётся, когда на всех четырёх соседних клетках стоят ваши фигуры.' },
    { title: 'Победа', text: 'Возьмите восемь вражеских фигур, чтобы победить. Вы побеждаете и тогда, когда у соперника нет хода.' },
    { title: 'Ничья', text: 'Если 100 ходов подряд нет взятий, это ничья (правило этого приложения).' },
  ],
  captions: ['По 24 фигуры: впереди круги, потом треугольники, затем квадраты и пирамида', 'Треугольник ходит ровно на две клетки', 'Встреча: 8 встаёт на 8', 'Штурм: 3 x 3 пустые клетки = 9', 'Засада: 4 + 5 = 9', 'Осада: четыре фигуры вокруг 13', 'Восьмая взятая фигура даёт победу', 'Сто ходов без взятий: ничья'],
  endTurn: 'Завершить ход',
};
const de = {
  title: 'Rithmomachia',
  subtitle: 'Die Schlacht der Zahlen, das Philosophenspiel',
  rulesTitle: 'Rithmomachia spielen',
  pieceNames: { 1: 'Kreis', 2: 'Dreieck', 3: 'Quadrat', 4: 'Pyramide' },
  rulesSteps: [
    { title: 'Die Figuren', text: 'Jede Seite hat 24 Figuren auf einem Brett von 8 mal 16: acht Kreise, acht Dreiecke, sieben Quadrate und eine Pyramide. Jede Figur trägt eine Zahl. Du spielst die geraden Zahlen (unten), der Gegner die ungeraden.' },
    { title: 'Ziehen', text: 'Ein Kreis zieht ein Feld diagonal, ein Dreieck genau zwei Felder geradeaus, ein Quadrat genau drei. Die Pyramide zieht wie jede der drei. Figuren dürfen andere überspringen.' },
    { title: 'Begegnung', text: 'Landest du auf einer gegnerischen Figur mit derselben Zahl, schlägst du sie.' },
    { title: 'Sturm', text: 'Steht deine Figur in gerader Linie mit einer gegnerischen und liegen dazwischen nur leere Felder, mindestens eins, und deine Zahl mal die Zahl der leeren Felder ergibt die gegnerische Zahl, wird sie geschlagen.' },
    { title: 'Hinterhalt', text: 'Ergeben die Zahl der gezogenen Figur und die einer anderen deiner Figuren zusammen die Zahl einer gegnerischen, und beide könnten auf deren Feld ziehen, wird sie geschlagen.' },
    { title: 'Belagerung', text: 'Eine gegnerische Figur neben deiner gezogenen Figur wird geschlagen, wenn auf allen vier Feldern um sie deine Figuren stehen.' },
    { title: 'Gewinnen', text: 'Schlage acht gegnerische Figuren, um zu gewinnen. Du gewinnst auch, wenn der Gegner nicht ziehen kann.' },
    { title: 'Remis', text: 'Vergehen 100 Züge ohne Schlag, ist die Partie remis (eine Regel dieser App).' },
  ],
  captions: ['Je 24 Figuren: vorn Kreise, dann Dreiecke, dann Quadrate und die Pyramide', 'Das Dreieck zieht genau zwei Felder', 'Begegnung: die 8 landet auf der 8', 'Sturm: 3 x 3 leere Felder = 9', 'Hinterhalt: 4 + 5 = 9', 'Belagerung: vier Figuren um die 13', 'Die achte geschlagene Figur gewinnt', 'Hundert ruhige Züge: Remis'],
  endTurn: 'Zug beenden',
};

export const rithmomachiaTranslations = { en, ru, de };
