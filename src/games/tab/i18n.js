const en = {
  title: 'Tâb',
  subtitle: 'The race-and-war game of the Nile valley, as Edward Lane saw it played',
  sides: ['Light', 'Dark'],
  endTurn: 'Pass',
  rulesTitle: 'How to Play Tâb',
  rulesSteps: [
    { title: 'The Board and the Pieces', text: 'Four rows of nine squares. The tinted rows are the home rows: Light\'s is the bottom one, Dark\'s the top one. Each player has nine pieces, one on every square of the home row. They are asleep (drawn as squares) and wake up one at a time. The two middle rows belong to both. Light throws first (a rule of this app); only a 1 brings the first piece into play.' },
    { title: 'Throwing', text: 'Throw four flat sticks, white on one side. One white side counts 1 (the tâb), two count 2, three count 3, four count 4, and none counts 6. A 1, a 4 and a 6 give another throw. Keep throwing until a 2 or a 3 comes up, then use every throw of the turn for one move each, in any order. The app throws for you; online both players agree each throw so that nobody can choose it.' },
    { title: 'Waking Up and Moving', text: 'A sleeping piece can only be woken by a 1: the sleeping piece at the front of the row (the one nearest the route) steps one square. While you still have sleeping pieces, a 1 must be used to wake one (a rule of this app). An awake piece moves forward by exactly one throw. A piece makes one move per throw; a throw cannot be split. If no throw can be used, the rest of the turn is lost.' },
    { title: 'The Route', text: 'A piece goes along its own home row, back along the second row, along the third row, and at the end of the third row it has a choice: round the two middle rows again as often as you like, or, once only, into the enemy home row, if an enemy piece is still standing there. From that row it can only go on to the third row, and it never comes back to its own home row. A piece in the enemy home row can move on only when your own home row is empty, or when just one stack is left there and you have no 1 to divide it. Light runs to the right in its home row, Dark to the left; in the middle rows both run the same way. This is the route that Lane describes.' },
    { title: 'Capturing and Stacks', text: 'A piece that lands on an enemy piece or stack takes it off the board. A piece that lands on a piece of its own makes a stack that moves together; a 1 moves one piece off a stack. A stack that goes into a row it has already been in is reduced to a single piece, the rest are lost (you may pass instead when every move would do that: a rule of this app).' },
    { title: 'Winning', text: 'Whoever loses all their pieces loses. A game that has lasted 2,000 moves is ended and goes to the player with more pieces left, or is a draw when the numbers are equal (a rule of this app).' },
  ],
  captions: ['Nine sleeping pieces on each home row; the two middle rows are free', 'No white side counts 6 and gives another throw', 'A 1 wakes the piece in front: it steps one square', 'At the end of the third row: into the enemy home row, capturing there, or round the middle again', 'A stack that goes into a row it has been in is reduced to one piece', 'Taking the last enemy piece wins'],
  boardLabel: 'Tâb board',
};
const ru = {
  title: 'Таб',
  subtitle: 'Игра-гонка и война долины Нила, какой её видел Эдвард Лейн',
  sides: ['Светлые', 'Тёмные'],
  endTurn: 'Пропустить',
  rulesTitle: 'Как играть в Таб',
  rulesSteps: [
    { title: 'Доска и фишки', text: 'Четыре ряда по девять клеток. Тонированные ряды это домашние: у светлых нижний, у тёмных верхний. У каждого девять фишек, по одной на каждой клетке домашнего ряда. Они спят (нарисованы квадратами) и просыпаются по одной. Два средних ряда общие. Первыми бросают светлые (правило приложения); первую фишку в игру вводит только 1.' },
    { title: 'Бросок', text: 'Бросьте четыре плоские палочки, у каждой одна сторона белая. Одна белая сторона это 1 (таб), две это 2, три это 3, четыре это 4, а ни одной это 6. После 1, 4 и 6 бросают ещё раз. Бросайте, пока не выпадет 2 или 3, и затем используйте каждый бросок хода для одного хода, в любом порядке. Бросает приложение; в онлайне оба игрока договариваются о каждом броске, так что выбрать его не может никто.' },
    { title: 'Пробуждение и ход', text: 'Спящую фишку будит только 1: спящая фишка впереди ряда (ближайшая к пути) делает шаг на одну клетку. Пока у вас есть спящие фишки, 1 нужно потратить на пробуждение (правило приложения). Проснувшаяся фишка идёт вперёд ровно на один бросок. На один бросок один ход; бросок нельзя делить. Если ни один бросок использовать нельзя, остаток хода пропадает.' },
    { title: 'Путь', text: 'Фишка идёт по своему домашнему ряду, назад по второму ряду, по третьему, а в конце третьего ряда выбирает: снова по двум средним рядам, сколько угодно раз, или один-единственный раз в домашний ряд соперника, если там ещё стоит его фишка. Оттуда она идёт только на третий ряд и в свой домашний ряд не возвращается. Фишка в домашнем ряду соперника идёт дальше, только когда ваш домашний ряд пуст или когда там осталась одна стопка, а броска 1, чтобы её разделить, нет. Светлые бегут по своему ряду вправо, тёмные влево; по средним рядам оба бегут в одну сторону. Этот путь описывает Лейн.' },
    { title: 'Взятие и стопки', text: 'Фишка, попавшая на чужую фишку или стопку, снимает её с доски. Попавшая на свою фишку образует стопку, которая ходит вместе; бросок 1 переносит с неё одну фишку. Стопка, вошедшая в ряд, где уже была, сокращается до одной фишки, остальные пропадают (если каждый ход так кончается, можно пропустить: правило приложения).' },
    { title: 'Победа', text: 'Кто потерял все фишки, проигрывает. Партия, которая длится 2000 ходов, заканчивается: побеждает игрок с большим числом фишек, при равенстве ничья (правило приложения).' },
  ],
  captions: ['Девять спящих фишек в каждом домашнем ряду; средние ряды свободны', 'Ни одной белой стороны: 6 и ещё бросок', 'Бросок 1 будит переднюю фишку: она делает шаг', 'В конце третьего ряда: в домашний ряд соперника с взятием или снова по средним', 'Стопка, вошедшая в ряд, где уже была, сокращается до одной фишки', 'Взять последнюю фишку соперника значит выиграть'],
  boardLabel: 'Доска Таба',
};
const de = {
  title: 'Tâb',
  subtitle: 'Das Lauf- und Kriegsspiel des Niltals, wie Edward Lane es spielen sah',
  sides: ['Hell', 'Dunkel'],
  endTurn: 'Aussetzen',
  rulesTitle: 'So spielt man Tâb',
  rulesSteps: [
    { title: 'Brett und Steine', text: 'Vier Reihen zu neun Feldern. Die getönten Reihen sind die Heimreihen: Hell hat die untere, Dunkel die obere. Jeder Spieler hat neun Steine, einen auf jedem Feld der Heimreihe. Sie schlafen (als Quadrate gezeichnet) und erwachen einer nach dem anderen. Die zwei mittleren Reihen gehören beiden. Hell wirft zuerst (Regel dieser App); erst eine 1 bringt den ersten Stein ins Spiel.' },
    { title: 'Würfeln', text: 'Wirf vier flache Stäbchen, auf einer Seite weiß. Eine weiße Seite zählt 1 (der Tâb), zwei zählen 2, drei zählen 3, vier zählen 4, und keine zählt 6. Nach einer 1, einer 4 und einer 6 wirfst du noch einmal. Wirf, bis eine 2 oder eine 3 fällt, und nutze dann jeden Wurf des Zuges für je einen Zug, in beliebiger Reihenfolge. Die App wirft für dich; online einigen sich beide Spieler auf jeden Wurf, sodass ihn niemand wählen kann.' },
    { title: 'Erwachen und Ziehen', text: 'Einen schlafenden Stein weckt nur eine 1: Der vorderste schlafende Stein der Reihe (der dem Weg nächste) macht einen Schritt. Solange du noch schlafende Steine hast, muss eine 1 zum Wecken genutzt werden (Regel dieser App). Ein wacher Stein zieht genau einen Wurf vorwärts. Pro Wurf gibt es einen Zug; ein Wurf lässt sich nicht teilen. Kann kein Wurf genutzt werden, verfällt der Rest des Zuges.' },
    { title: 'Der Weg', text: 'Ein Stein geht an seiner Heimreihe entlang, zurück an der zweiten Reihe, an der dritten Reihe, und am Ende der dritten Reihe hat er die Wahl: noch einmal um die zwei mittleren Reihen, so oft du willst, oder, nur ein einziges Mal, in die Heimreihe des Gegners, wenn dort noch ein gegnerischer Stein steht. Von dort geht er nur noch auf die dritte Reihe weiter und kehrt nie in die eigene Heimreihe zurück. Ein Stein in der gegnerischen Heimreihe darf nur weiterziehen, wenn deine eigene Heimreihe leer ist oder wenn dort nur noch ein Stapel steht und du keine 1 hast, um ihn zu teilen. Hell läuft in seiner Heimreihe nach rechts, Dunkel nach links; in den mittleren Reihen laufen beide in dieselbe Richtung. Diesen Weg beschreibt Lane.' },
    { title: 'Schlagen und Stapel', text: 'Ein Stein, der auf einen gegnerischen Stein oder Stapel zieht, nimmt ihn vom Brett. Zieht er auf einen eigenen Stein, entsteht ein Stapel, der gemeinsam zieht; mit einer 1 zieht man einen einzelnen Stein vom Stapel ab. Ein Stapel, der in eine Reihe zieht, in der er schon war, wird auf einen Stein verkleinert, die übrigen gehen verloren (man darf stattdessen aussetzen, wenn jeder Zug so endet: Regel dieser App).' },
    { title: 'Gewinnen', text: 'Wer alle seine Steine verliert, verliert. Eine Partie, die 2000 Züge gedauert hat, wird beendet: Es gewinnt, wer mehr Steine hat, bei Gleichstand ist sie remis (Regel dieser App).' },
  ],
  captions: ['Neun schlafende Steine auf jeder Heimreihe; die beiden mittleren Reihen sind frei', 'Keine weiße Seite zählt 6 und gibt einen weiteren Wurf', 'Eine 1 weckt den vordersten Stein: Er macht einen Schritt', 'Am Ende der dritten Reihe: in die gegnerische Heimreihe und schlagen, oder wieder durch die Mitte', 'Ein Stapel, der in eine bekannte Reihe zieht, wird auf einen Stein verkleinert', 'Der letzte gegnerische Stein entscheidet das Spiel'],
  boardLabel: 'Tâb-Brett',
};

export const tabTranslations = { en, ru, de };
