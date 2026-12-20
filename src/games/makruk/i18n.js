const en = {
  title: 'Makruk',
  subtitle: 'Chess of the Tai peoples: slower pieces, pawns on the third rank',
  sides: ['White', 'Black'],
  rulesTitle: 'How to Play Makruk',
  rulesSteps: [
    { title: 'The Board', text: 'Makruk, the chess of the Tai peoples, on an 8 × 8 board. Each side has a king (khun), a counsellor (met), two bishops (khon), two horses (ma), two boats (ruea) and eight pawns (bia), which start on the third row. Each khun faces the enemy met. White plays first.' },
    { title: 'The Pieces', text: 'The khun steps one square any way. The met steps one square diagonally. The khon steps one square diagonally or one straight ahead. The ma moves like a chess knight. The ruea moves like a rook.' },
    { title: 'Pawns', text: 'A bia steps one square forward and captures one square diagonally forward. On reaching the sixth row it becomes a met.' },
    { title: 'Winning', text: 'Checkmate the enemy khun: attack it so that it cannot escape. You may never leave your own khun attacked.' },
    { title: 'A Draw', text: 'If the player to move has no legal move but is not in check, the game is a draw. If 64 moves pass without a capture or a pawn move, it is a draw as well (a rule of this app; traditional counting rules are a later option).' },
  ],
  captions: ['The starting position; White advances a bia', 'The khon steps diagonally or straight ahead', 'The bia reaches the sixth row and becomes a met', 'Checkmate: the khun on h8 cannot escape', 'Stalemate: Black has no move, and it is a draw'],
  pieceNames: { 1: 'bia', 2: 'met', 3: 'khon', 4: 'ma', 5: 'ruea', 6: 'khun' },
  boardLabel: 'Makruk board',
};
const ru = {
  title: 'Макрук',
  subtitle: 'Шахматы тайских народов: медленные фигуры, пешки на третьем ряду',
  sides: ['Белые', 'Чёрные'],
  rulesTitle: 'Как играть в Макрук',
  rulesSteps: [
    { title: 'Доска', text: 'Макрук, шахматы тайских народов, на доске 8 × 8. У каждой стороны король (хун), советник (мет), два слона (хон), два коня (ма), две ладьи (руа) и восемь пешек (бия), которые стоят на третьем ряду. Каждый хун стоит напротив мета соперника. Белые ходят первыми.' },
    { title: 'Фигуры', text: 'Хун ходит на одну клетку в любую сторону. Мет — на одну клетку по диагонали. Хон — на одну клетку по диагонали или на одну прямо вперёд. Ма ходит конём, руа — ладьёй.' },
    { title: 'Пешки', text: 'Бия ходит на одну клетку вперёд, а бьёт на одну клетку по диагонали вперёд. Дойдя до шестого ряда, она становится метом.' },
    { title: 'Победа', text: 'Поставьте мат хуну соперника: атакуйте его так, чтобы он не мог уйти. Оставлять свой хун под боем нельзя.' },
    { title: 'Ничья', text: 'Если у игрока, чей ход, нет хода, но шаха нет, это ничья. Если 64 хода подряд нет взятий и ходов пешками, тоже ничья (правило этого приложения; традиционный счёт ходов может появиться позже).' },
  ],
  captions: ['Начальная позиция; белые двигают бию', 'Хон ходит по диагонали или прямо вперёд', 'Бия дошла до шестого ряда и стала метом', 'Мат: хун на h8 не может уйти', 'Пат: у чёрных нет хода, это ничья'],
  pieceNames: { 1: 'бия', 2: 'мет', 3: 'хон', 4: 'ма', 5: 'руа', 6: 'хун' },
  boardLabel: 'Доска для Макрука',
};
const de = {
  title: 'Makruk',
  subtitle: 'Schach der Tai-Völker: langsamere Figuren, Bauern auf der dritten Reihe',
  sides: ['Weiß', 'Schwarz'],
  rulesTitle: 'Makruk spielen',
  rulesSteps: [
    { title: 'Das Brett', text: 'Makruk, das Schach der Tai-Völker, auf einem 8 × 8-Brett. Jede Seite hat einen König (Khun), einen Berater (Met), zwei Läufer (Khon), zwei Pferde (Ma), zwei Boote (Ruea) und acht Bauern (Bia), die auf der dritten Reihe stehen. Jeder Khun steht dem gegnerischen Met gegenüber. Weiß beginnt.' },
    { title: 'Die Figuren', text: 'Der Khun zieht ein Feld in jede Richtung. Der Met zieht ein Feld diagonal. Der Khon zieht ein Feld diagonal oder eines geradeaus. Das Ma zieht wie ein Springer, die Ruea wie ein Turm.' },
    { title: 'Bauern', text: 'Eine Bia zieht ein Feld vor und schlägt ein Feld diagonal vorwärts. Erreicht sie die sechste Reihe, wird sie zum Met.' },
    { title: 'Gewinnen', text: 'Setze den gegnerischen Khun matt: Greife ihn so an, dass er nicht entkommen kann. Den eigenen Khun darfst du nie im Schach lassen.' },
    { title: 'Remis', text: 'Hat der Spieler am Zug keinen legalen Zug und steht nicht im Schach, ist die Partie remis. Auch nach 64 Zügen ohne Schlag und ohne Bauernzug ist sie remis (eine Regel dieser App; die traditionelle Zählregel kann später folgen).' },
  ],
  captions: ['Die Anfangsstellung; Weiß rückt eine Bia vor', 'Der Khon zieht diagonal oder geradeaus', 'Die Bia erreicht die sechste Reihe und wird zum Met', 'Schachmatt: der Khun auf h8 kann nicht entkommen', 'Patt: Schwarz hat keinen Zug, die Partie ist remis'],
  pieceNames: { 1: 'Bia', 2: 'Met', 3: 'Khon', 4: 'Ma', 5: 'Ruea', 6: 'Khun' },
  boardLabel: 'Makruk-Brett',
};

export const makrukTranslations = { en, ru, de };
