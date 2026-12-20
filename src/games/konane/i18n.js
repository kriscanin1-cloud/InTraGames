const en = {
  title: 'Kōnane',
  subtitle: 'A jumping game of the Hawaiians: every move is a capture',
  sides: ['Light', 'Dark'],
  endTurn: 'End turn',
  rulesTitle: 'How to Play Kōnane',
  rulesSteps: [
    { title: 'The Board', text: 'Every point holds a stone, light and dark alternating like a chessboard. Light plays first.' },
    { title: 'Opening', text: 'Light removes one light stone from the centre or a corner. Dark then removes a dark stone next to that hole, so two holes now sit side by side.' },
    { title: 'Jumping', text: 'On your turn, jump one of your stones over an enemy stone next to it into the empty point just beyond: up, down, left or right, never diagonally. The stone you jump over is captured. Every move is a capture.' },
    { title: 'Jumping On', text: 'The same stone may keep jumping in the same direction, one enemy stone at a time. Stop whenever you like (“End turn”), but never turn.' },
    { title: 'Winning', text: 'If you cannot capture on your turn, you lose. There are no draws.' },
  ],
  captions: ['The starting position: Light begins by removing a stone', 'Light takes the centre, Dark must take a stone next to the hole', 'A jump over one enemy stone', 'Two jumps in a row, both to the right', 'Dark has no jump left: Light wins'],
  boardLabel: 'Kōnane board',
};
const ru = {
  title: 'Конане',
  subtitle: 'Игра гавайцев в прыжки: каждый ход — взятие',
  sides: ['Светлые', 'Тёмные'],
  endTurn: 'Закончить ход',
  rulesTitle: 'Как играть в Конане',
  rulesSteps: [
    { title: 'Доска', text: 'На каждой точке стоит камень, светлые и тёмные чередуются, как на шахматной доске. Первыми ходят светлые.' },
    { title: 'Начало', text: 'Светлые снимают один свой камень в центре или в углу. Затем тёмные снимают свой камень рядом с этой дыркой, и теперь две дырки стоят рядом.' },
    { title: 'Прыжок', text: 'В свой ход перепрыгните своим камнем через соседний камень соперника на пустую точку сразу за ним: вверх, вниз, влево или вправо, но не по диагонали. Камень, через который вы прыгнули, снимается. Каждый ход — взятие.' },
    { title: 'Серия прыжков', text: 'Тот же камень может прыгать дальше в том же направлении, через один камень соперника за другим. Остановиться можно в любой момент («Закончить ход»), но поворачивать нельзя.' },
    { title: 'Победа', text: 'Если в свой ход вы не можете взять, вы проиграли. Ничьих нет.' },
  ],
  captions: ['Начальная позиция: светлые начинают со снятия камня', 'Светлые сняли камень в центре, тёмные снимают камень рядом с дыркой', 'Прыжок через один камень соперника', 'Два прыжка подряд, оба вправо', 'У тёмных не осталось прыжков: светлые победили'],
  boardLabel: 'Доска для Конане',
};
const de = {
  title: 'Kōnane',
  subtitle: 'Ein Sprungspiel der Hawaiianer: Jeder Zug ist ein Schlag',
  sides: ['Hell', 'Dunkel'],
  endTurn: 'Zug beenden',
  rulesTitle: 'Kōnane spielen',
  rulesSteps: [
    { title: 'Das Brett', text: 'Auf jedem Punkt liegt ein Stein, hell und dunkel im Wechsel wie auf einem Schachbrett. Hell beginnt.' },
    { title: 'Eröffnung', text: 'Hell nimmt einen hellen Stein aus der Mitte oder einer Ecke weg. Dann nimmt Dunkel einen dunklen Stein neben diesem Loch weg, sodass nun zwei Löcher nebeneinander liegen.' },
    { title: 'Springen', text: 'Spring in deinem Zug mit einem deiner Steine über einen benachbarten gegnerischen Stein auf den freien Punkt direkt dahinter: nach oben, unten, links oder rechts, nie diagonal. Der übersprungene Stein wird geschlagen. Jeder Zug ist ein Schlag.' },
    { title: 'Weiterspringen', text: 'Derselbe Stein darf in derselben Richtung weiterspringen, über einen gegnerischen Stein nach dem anderen. Du kannst jederzeit aufhören („Zug beenden“), aber nie abbiegen.' },
    { title: 'Gewinnen', text: 'Kannst du in deinem Zug nicht schlagen, hast du verloren. Es gibt kein Remis.' },
  ],
  captions: ['Die Anfangsstellung: Hell beginnt mit dem Wegnehmen eines Steins', 'Hell nimmt die Mitte, Dunkel muss einen Stein neben dem Loch nehmen', 'Ein Sprung über einen gegnerischen Stein', 'Zwei Sprünge hintereinander, beide nach rechts', 'Dunkel hat keinen Sprung mehr: Hell gewinnt'],
  boardLabel: 'Kōnane-Brett',
};

export const konaneTranslations = { en, ru, de };
