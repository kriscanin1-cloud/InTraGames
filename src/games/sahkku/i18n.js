const en = {
  title: 'Sáhkku',
  subtitle: 'The Sámi game of soldiers and a king, in the Vuovdaguoika and Gávkevuotna variant',
  sides: ['Light', 'Dark'],
  endTurn: 'Throw all three again',
  rulesTitle: 'How to Play Sáhkku',
  rulesSteps: [
    { title: 'The Board and the Pieces', text: 'Three rows of fifteen lines. Light\'s home row is the bottom one, Dark\'s the top one, the middle row is shared. Each player has fifteen soldiers, one on every line of the home row, all asleep (drawn as squares). The king stands alone on the castle, the marked line in the middle of the middle row, and belongs to nobody. This is the variant of the Vuovdaguoika valley and the Gávkevuotna fjord. Light plays first (a rule of this app; at the table the first to throw an X begins).' },
    { title: 'Throwing', text: 'Throw three stick dice, each with four faces: X, II, III and a blank. X counts 1, II counts 2, III counts 3 and a blank counts 4. Each die is played on its own, in any order, as one move. If all three show X, you may use them or throw all three again instead. The app throws for you; online both players agree each throw so that nobody can choose it.' },
    { title: 'Waking and Moving', text: 'A soldier can only move when it is awake. An X wakes the sleeping soldier at the front (the one furthest along the road), which goes one line forward as it wakes; or you use the X to move a piece that is already awake one line. A piece goes forward by exactly the die. A die that can be played must be played (a rule of this app). A sleeping soldier cannot move but can be captured.' },
    { title: 'The Road', text: 'A soldier runs along its own home row to the right, back along the middle row to the left, and along the enemy home row to the right. From the end of that row it goes on into the middle row again and round, as often as you like; it never goes back to its own home row. Each player runs this road from their own side, so the two armies meet head on. A soldier may not land on or jump over a soldier of its own.' },
    { title: 'Capturing', text: 'A soldier that lands on an enemy soldier, awake or asleep, takes it off the board.' },
    { title: 'The King', text: 'The king belongs to nobody until a soldier lands on his line. Then he joins that side and is pushed one line ahead; if an enemy soldier stands there, the king rams and captures it. The other side can win him back the same way. The owner may move him like a soldier, and he may jump over soldiers of his own side. The king can never be captured. A soldier may not win the king if the line ahead holds a soldier of its own, and cannot land on its own king.' },
    { title: 'Winning', text: 'Whoever captures all the enemy soldiers wins. A game that has lasted 3,500 moves is ended and goes to the player with more soldiers left, or is a draw when the numbers are equal (a rule of this app).' },
  ],
  captions: ['Fifteen sleeping soldiers on each home row, the king on the castle', 'An X counts 1; the dice are kept and played in any order', 'An X wakes the front soldier: it goes from o1 to o2', 'At the end of the home row the road turns into the middle row', 'Landing on an enemy soldier takes it', 'A soldier that lands on the king wins him and pushes him one line ahead', 'Taking the last enemy soldier wins'],
  boardLabel: 'Sáhkku board',
};
const ru = {
  title: 'Сахкку',
  subtitle: 'Саамская игра о солдатах и короле, вариант долины Вуовдагуойка и фьорда Гавкевуотна',
  sides: ['Светлые', 'Тёмные'],
  endTurn: 'Перебросить все три',
  rulesTitle: 'Как играть в Сахкку',
  rulesSteps: [
    { title: 'Доска и фигуры', text: 'Три ряда по пятнадцать линий. Домашний ряд светлых нижний, тёмных верхний, средний ряд общий. У каждого игрока пятнадцать солдат, по одному на каждой линии домашнего ряда, все спят (нарисованы квадратами). Король стоит один на замке, отмеченной линии в середине среднего ряда, и никому не принадлежит. Это вариант долины Вуовдагуойка и фьорда Гавкевуотна. Первыми ходят светлые (правило приложения; за столом начинает тот, кто первым выбросил X).' },
    { title: 'Бросок', text: 'Бросьте три палочки-кости, у каждой четыре грани: X, II, III и пустая. X считается за 1, II за 2, III за 3, пустая за 4. Каждая кость играется отдельно, в любом порядке, одним ходом. Если на всех трёх выпал X, их можно сыграть или вместо этого перебросить все три. Бросает приложение; в онлайне оба игрока договариваются о каждом броске, так что выбрать его не может никто.' },
    { title: 'Пробуждение и ход', text: 'Солдат ходит, только когда проснулся. X будит переднего спящего солдата (самого продвинутого по дороге), и тот сразу идёт на одну линию вперёд; либо X тратят на ход уже проснувшейся фигуры на одну линию. Фигура идёт вперёд ровно на кость. Кость, которую можно сыграть, нужно сыграть (правило приложения). Спящий солдат не ходит, но его можно взять.' },
    { title: 'Дорога', text: 'Солдат бежит по своему домашнему ряду вправо, назад по среднему ряду влево и по домашнему ряду соперника вправо. С конца этого ряда он идёт снова в средний ряд и по кругу, сколько угодно; в свой домашний ряд он не возвращается. Каждый игрок идёт по этой дороге со своей стороны, так что армии сходятся лоб в лоб. Солдат не может встать на своего солдата или перепрыгнуть через него.' },
    { title: 'Взятие', text: 'Солдат, попавший на чужого солдата, проснувшегося или спящего, снимает его с доски.' },
    { title: 'Король', text: 'Король никому не принадлежит, пока на его линию не встанет солдат. Тогда он переходит на сторону этого солдата и его отодвигают на одну линию вперёд; если там стоит чужой солдат, король таранит и берёт его. Другая сторона может так же вернуть короля. Владелец ходит им, как солдатом, и король может перепрыгивать через солдат своей стороны. Короля нельзя взять. Солдат не может завоевать короля, если на линии впереди стоит его собственный солдат, и не может встать на своего короля.' },
    { title: 'Победа', text: 'Побеждает тот, кто возьмёт всех солдат соперника. Партия, которая длится 3500 ходов, заканчивается: побеждает игрок с большим числом солдат, при равенстве ничья (правило приложения).' },
  ],
  captions: ['По пятнадцать спящих солдат в домашних рядах, король на замке', 'X считается за 1; кости откладываются и играются в любом порядке', 'X будит переднего солдата: он идёт с o1 на o2', 'В конце домашнего ряда дорога поворачивает в средний ряд', 'Встать на чужого солдата значит взять его', 'Солдат, встав на короля, получает его и отодвигает на линию вперёд', 'Взять последнего солдата соперника значит выиграть'],
  boardLabel: 'Доска Сахкку',
};
const de = {
  title: 'Sáhkku',
  subtitle: 'Das Spiel der Sámi um Soldaten und einen König, in der Variante von Vuovdaguoika und Gávkevuotna',
  sides: ['Hell', 'Dunkel'],
  endTurn: 'Alle drei neu werfen',
  rulesTitle: 'So spielt man Sáhkku',
  rulesSteps: [
    { title: 'Brett und Figuren', text: 'Drei Reihen zu fünfzehn Linien. Die Heimreihe von Hell ist die untere, die von Dunkel die obere, die mittlere Reihe gehört beiden. Jeder Spieler hat fünfzehn Soldaten, einen auf jeder Linie der Heimreihe, alle schlafen (als Quadrate gezeichnet). Der König steht allein auf der Burg, der markierten Linie in der Mitte der mittleren Reihe, und gehört niemandem. Das ist die Variante des Tals Vuovdaguoika und des Gávkevuotna-Fjords. Hell beginnt (Regel dieser App; am Tisch beginnt, wer zuerst ein X wirft).' },
    { title: 'Würfeln', text: 'Wirf drei Stäbchenwürfel mit je vier Seiten: X, II, III und leer. X zählt 1, II zählt 2, III zählt 3 und leer zählt 4. Jeder Würfel wird einzeln gespielt, in beliebiger Reihenfolge, als ein Zug. Zeigen alle drei X, darfst du sie nutzen oder stattdessen alle drei neu werfen. Die App wirft für dich; online einigen sich beide Spieler auf jeden Wurf, sodass ihn niemand wählen kann.' },
    { title: 'Wecken und Ziehen', text: 'Ein Soldat kann nur ziehen, wenn er wach ist. Ein X weckt den vordersten schlafenden Soldaten (den am weitesten auf dem Weg), der dabei eine Linie vorwärts zieht; oder du ziehst mit dem X eine schon wache Figur um eine Linie. Eine Figur zieht genau um den Würfel vorwärts. Ein Würfel, der gespielt werden kann, muss gespielt werden (Regel dieser App). Ein schlafender Soldat kann nicht ziehen, aber geschlagen werden.' },
    { title: 'Der Weg', text: 'Ein Soldat läuft an der eigenen Heimreihe nach rechts, zurück an der mittleren Reihe nach links und an der gegnerischen Heimreihe nach rechts. Vom Ende dieser Reihe geht er wieder in die mittlere Reihe und im Kreis, so oft du willst; in die eigene Heimreihe kehrt er nicht zurück. Jeder Spieler läuft diesen Weg von seiner Seite aus, sodass die Heere frontal aufeinandertreffen. Ein Soldat darf nicht auf einen eigenen Soldaten ziehen oder über ihn springen.' },
    { title: 'Schlagen', text: 'Ein Soldat, der auf einen gegnerischen Soldaten zieht, wach oder schlafend, nimmt ihn vom Brett.' },
    { title: 'Der König', text: 'Der König gehört niemandem, bis ein Soldat auf seine Linie zieht. Dann wechselt er zu dieser Seite und wird eine Linie weitergeschoben; steht dort ein gegnerischer Soldat, rammt der König ihn und schlägt ihn. Die andere Seite kann ihn auf dieselbe Weise zurückgewinnen. Der Besitzer zieht ihn wie einen Soldaten, und er darf über Soldaten der eigenen Seite springen. Der König kann nie geschlagen werden. Ein Soldat darf den König nicht gewinnen, wenn auf der Linie dahinter ein eigener Soldat steht, und nicht auf den eigenen König ziehen.' },
    { title: 'Gewinnen', text: 'Wer alle gegnerischen Soldaten schlägt, gewinnt. Eine Partie, die 3500 Züge gedauert hat, wird beendet: Es gewinnt, wer mehr Soldaten hat, bei Gleichstand ist sie remis (Regel dieser App).' },
  ],
  captions: ['Je fünfzehn schlafende Soldaten auf den Heimreihen, der König auf der Burg', 'Ein X zählt 1; die Würfel werden aufgehoben und in beliebiger Reihenfolge gespielt', 'Ein X weckt den vordersten Soldaten: Er zieht von o1 nach o2', 'Am Ende der Heimreihe biegt der Weg in die mittlere Reihe ab', 'Der Zug auf einen gegnerischen Soldaten schlägt ihn', 'Ein Soldat, der auf den König zieht, gewinnt ihn und schiebt ihn eine Linie weiter', 'Der letzte gegnerische Soldat entscheidet das Spiel'],
  boardLabel: 'Sáhkku-Brett',
};

export const sahkkuTranslations = { en, ru, de };
