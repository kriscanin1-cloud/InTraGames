const en = {
  title: 'Agon',
  subtitle: 'A hexagonal board, a queen to crown and six guards',
  sides: ['Red', 'Blue'],
  rulesTitle: 'How to Play Agon',
  rulesSteps: [
    { title: 'The Board', text: 'A board of hexagons in five rings round the throne in the centre. Each player has a queen and six guards. The queens start on opposite corners of the outer ring.' },
    { title: 'Placing the Guards', text: 'Take turns putting one guard from your hand on any empty cell except the throne. When all twelve guards are down, the pieces start to move.' },
    { title: 'Moving', text: 'Move one piece one cell along its ring or one ring inward, never outward. Only a queen may stand on the throne. You may never step into a gap between two enemy pieces in a straight line.' },
    { title: 'Capturing', text: 'A piece that has enemy pieces on two opposite sides, in a straight line, is captured. You capture by moving or placing a piece next to it.' },
    { title: 'After a Capture', text: 'The owner of a captured piece must use their next turn to put it back: a guard on any empty cell of the outer ring, the queen on any empty cell. If several wait, the queen goes first.' },
    { title: 'Winning', text: 'Be the first to put your queen on the throne with all six of your guards around her. Surrounding an empty throne with your guards loses the game. A player who cannot move loses.' },
    { title: 'A Draw', text: 'If 60 moves pass without a capture, a placement or a step inward, or if the game reaches 600 moves, it is a draw (a rule of this app).' },
  ],
  captions: ['The starting position: the queens on opposite corners', 'A guard is placed on any empty cell', 'A guard steps one cell inward', 'Only a queen may step onto the throne', 'The cell between two enemy guards is forbidden', 'A guard placed opposite another captures the one between', 'The captured guard returns to the outer ring', 'The queen on the throne, six guards round her: a win', 'Six guards round an empty throne: a loss', 'Sixty quiet moves: a draw'],
  pieceNames: { 1: 'guard', 2: 'queen' },
  boardLabel: 'Agon board',
};
const ru = {
  title: 'Агон',
  subtitle: 'Шестиугольная доска, королева для трона и шесть стражей',
  sides: ['Красные', 'Синие'],
  rulesTitle: 'Как играть в Агон',
  rulesSteps: [
    { title: 'Доска', text: 'Доска из шестиугольников в пять колец вокруг трона в центре. У каждого игрока королева и шесть стражей. Королевы стоят на противоположных углах внешнего кольца.' },
    { title: 'Расстановка стражей', text: 'По очереди ставьте по одному стражу из руки на любую пустую клетку, кроме трона. Когда все двенадцать стражей выставлены, фигуры начинают ходить.' },
    { title: 'Ход', text: 'Передвиньте одну фигуру на одну клетку по её кольцу или на одно кольцо внутрь, наружу нельзя. Стоять на троне может только королева. В промежуток между двумя вражескими фигурами на одной прямой входить нельзя.' },
    { title: 'Взятие', text: 'Фигура, у которой с двух противоположных сторон на одной прямой стоят вражеские фигуры, считается взятой. Вы берёте, поставив или передвинув свою фигуру рядом с ней.' },
    { title: 'После взятия', text: 'Владелец взятой фигуры обязан потратить следующий ход на то, чтобы вернуть её: стража на любую пустую клетку внешнего кольца, королеву на любую пустую клетку. Если ждут несколько, первой идёт королева.' },
    { title: 'Победа', text: 'Первым поставьте королеву на трон и всех шестерых стражей вокруг неё. Если окружить стражами пустой трон, вы проигрываете. Кто не может ходить, проигрывает.' },
    { title: 'Ничья', text: 'Если 60 ходов подряд нет взятий, выставлений и шагов внутрь, или партия дошла до 600 ходов, это ничья (правило этого приложения).' },
  ],
  captions: ['Начальная позиция: королевы на противоположных углах', 'Страж ставится на любую пустую клетку', 'Страж делает шаг внутрь', 'На трон может ступить только королева', 'Клетка между двумя вражескими стражами запрещена', 'Страж, поставленный напротив, берёт зажатого', 'Взятый страж возвращается на внешнее кольцо', 'Королева на троне, шесть стражей вокруг: победа', 'Шесть стражей вокруг пустого трона: поражение', 'Шестьдесят тихих ходов: ничья'],
  pieceNames: { 1: 'страж', 2: 'королева' },
  boardLabel: 'Доска для Агона',
};
const de = {
  title: 'Agon',
  subtitle: 'Ein Sechseckbrett, eine Königin für den Thron und sechs Wächter',
  sides: ['Rot', 'Blau'],
  rulesTitle: 'Agon spielen',
  rulesSteps: [
    { title: 'Das Brett', text: 'Ein Brett aus Sechsecken in fünf Ringen um den Thron in der Mitte. Jeder Spieler hat eine Königin und sechs Wächter. Die Königinnen beginnen auf gegenüberliegenden Ecken des äußeren Rings.' },
    { title: 'Wächter setzen', text: 'Setzt abwechselnd je einen Wächter aus der Hand auf ein beliebiges freies Feld außer dem Thron. Sind alle zwölf Wächter gesetzt, beginnen die Figuren zu ziehen.' },
    { title: 'Ziehen', text: 'Ziehe eine Figur ein Feld entlang ihres Rings oder einen Ring nach innen, nie nach außen. Nur eine Königin darf auf dem Thron stehen. In eine Lücke zwischen zwei gegnerischen Figuren auf einer Geraden darfst du nie ziehen.' },
    { title: 'Schlagen', text: 'Eine Figur, die auf zwei gegenüberliegenden Seiten in einer Geraden von gegnerischen Figuren flankiert wird, ist geschlagen. Du schlägst, indem du eine Figur daneben setzt oder ziehst.' },
    { title: 'Nach dem Schlag', text: 'Der Besitzer einer geschlagenen Figur muss seinen nächsten Zug dafür nutzen, sie zurückzusetzen: einen Wächter auf ein beliebiges freies Feld des äußeren Rings, die Königin auf ein beliebiges freies Feld. Warten mehrere, kommt die Königin zuerst.' },
    { title: 'Gewinnen', text: 'Setze als Erster deine Königin auf den Thron und alle sechs Wächter um sie. Umstellst du einen leeren Thron mit deinen Wächtern, verlierst du. Wer nicht ziehen kann, verliert.' },
    { title: 'Remis', text: 'Vergehen 60 Züge ohne Schlag, Setzen oder Schritt nach innen, oder erreicht die Partie 600 Züge, ist sie remis (eine Regel dieser App).' },
  ],
  captions: ['Die Anfangsstellung: die Königinnen auf gegenüberliegenden Ecken', 'Ein Wächter wird auf ein freies Feld gesetzt', 'Ein Wächter zieht ein Feld nach innen', 'Nur eine Königin darf auf den Thron', 'Das Feld zwischen zwei gegnerischen Wächtern ist verboten', 'Ein gegenüber gesetzter Wächter schlägt den eingeklemmten', 'Der geschlagene Wächter kommt auf den äußeren Ring zurück', 'Die Königin auf dem Thron, sechs Wächter um sie: Sieg', 'Sechs Wächter um einen leeren Thron: Niederlage', 'Sechzig ruhige Züge: Remis'],
  pieceNames: { 1: 'Wächter', 2: 'Königin' },
  boardLabel: 'Agon-Brett',
};

export const agonTranslations = { en, ru, de };
