const en = {
  title: "Nine Men's Morris",
  subtitle: 'The mill game, played across Europe for centuries',
  rulesTitle: "How to Play Nine Men's Morris",
  rulesSteps: [
    { title: 'The Board', text: 'The board has 24 points on three nested squares, joined by lines through the middle of each side. Each player has nine pieces, light and dark. The board starts empty.' },
    { title: 'Placing', text: 'Players take turns putting one piece on any empty point, until all nine pieces of each player are on the board. Nothing moves yet.' },
    { title: 'Mills', text: 'Three of your pieces in a row along a line make a mill. Whenever you close a mill, by placing or by moving, you remove one of your opponent\'s pieces from the board for good.' },
    { title: 'Which Piece to Remove', text: 'Take a piece that is not part of a mill. Pieces in a mill are safe, unless all of your opponent\'s pieces are in mills: then you may take any of them. If you close two mills at once, you still take only one piece (a rule of this app).' },
    { title: 'Moving', text: 'After all pieces are placed, players take turns sliding one piece along a line to an empty neighbouring point. You cannot jump. Opening a mill and closing it again takes another piece each time.' },
    { title: 'Flying', text: 'A player who is down to three pieces may fly: move any piece to any empty point. The other player keeps moving normally.' },
    { title: 'Winning', text: 'You win when your opponent is down to two pieces, or when none of your opponent\'s pieces can move.' },
    { title: 'A Draw', text: 'If 40 moves each pass in the moving phase without a mill, the game is a draw (a rule of this app, so that a game cannot go on forever).' },
  ],
  captions: ['The empty board', 'Placing a piece', 'A mill: three in a row', 'Only pieces outside a mill can be taken', 'Sliding to a neighbouring point', 'With three pieces: fly anywhere', 'Two pieces left: the game is lost', 'No mill for a long time: a draw'],
  boardLabel: "Nine Men's Morris board",
};
const ru = {
  title: 'Мельница',
  subtitle: 'Игра-мельница: в Европе играют веками',
  rulesTitle: 'Как играть в Мельницу',
  rulesSteps: [
    { title: 'Доска', text: 'На доске 24 точки на трёх вложенных квадратах, их соединяют линии через середины сторон. У каждого игрока по девять фигур: светлые и тёмные. В начале доска пуста.' },
    { title: 'Расстановка', text: 'Игроки по очереди ставят по одной фигуре на любую свободную точку, пока все девять фигур каждого не окажутся на доске. Пока никто не двигается.' },
    { title: 'Мельницы', text: 'Три ваши фигуры в ряд по одной линии — это мельница. Каждый раз, когда вы замыкаете мельницу (постановкой или ходом), вы снимаете с доски одну фигуру соперника навсегда.' },
    { title: 'Какую фигуру снять', text: 'Снимайте фигуру, которая не входит в мельницу. Фигуры в мельнице защищены, если только все фигуры соперника не стоят в мельницах: тогда можно взять любую. Если вы замкнули две мельницы сразу, снимаете всё равно одну фигуру (правило приложения).' },
    { title: 'Ходы', text: 'Когда все фигуры расставлены, игроки по очереди передвигают одну фигуру по линии на свободную соседнюю точку. Прыгать нельзя. Каждое размыкание и повторное замыкание мельницы снова забирает фигуру.' },
    { title: 'Полёт', text: 'Игрок, у которого осталось три фигуры, может «летать»: переставлять любую фигуру на любую свободную точку. Соперник ходит как обычно.' },
    { title: 'Победа', text: 'Вы выигрываете, когда у соперника остались две фигуры или когда ни одна его фигура не может ходить.' },
    { title: 'Ничья', text: 'Если в фазе ходов проходит по 40 ходов у каждого без мельницы, партия заканчивается вничью (правило приложения, чтобы игра не тянулась бесконечно).' },
  ],
  captions: ['Пустая доска', 'Постановка фигуры', 'Мельница: три в ряд', 'Снять можно только фигуру вне мельницы', 'Ход на соседнюю точку', 'Три фигуры: летать куда угодно', 'Осталось две фигуры: партия проиграна', 'Долго нет мельниц: ничья'],
  boardLabel: 'Доска Мельницы',
};
const de = {
  title: 'Mühle',
  subtitle: 'Das Mühlespiel, seit Jahrhunderten in ganz Europa gespielt',
  rulesTitle: 'So spielt man Mühle',
  rulesSteps: [
    { title: 'Das Brett', text: 'Das Brett hat 24 Punkte auf drei ineinanderliegenden Quadraten, verbunden durch Linien über die Seitenmitten. Jeder Spieler hat neun Steine, hell und dunkel. Das Brett ist anfangs leer.' },
    { title: 'Setzen', text: 'Die Spieler setzen abwechselnd einen Stein auf einen beliebigen freien Punkt, bis alle neun Steine jedes Spielers auf dem Brett stehen. Bewegt wird noch nicht.' },
    { title: 'Mühlen', text: 'Drei eigene Steine in einer Reihe entlang einer Linie bilden eine Mühle. Wer eine Mühle schließt, durch Setzen oder Ziehen, nimmt einen Stein des Gegners dauerhaft vom Brett.' },
    { title: 'Welchen Stein nehmen', text: 'Nimm einen Stein, der nicht in einer Mühle steht. Steine in einer Mühle sind geschützt, außer alle Steine des Gegners stehen in Mühlen: dann darfst du jeden nehmen. Schließt du zwei Mühlen zugleich, nimmst du trotzdem nur einen Stein (Regel dieser App).' },
    { title: 'Ziehen', text: 'Sind alle Steine gesetzt, ziehen die Spieler abwechselnd einen Stein entlang einer Linie auf einen freien Nachbarpunkt. Springen ist nicht erlaubt. Jedes Öffnen und erneute Schließen einer Mühle nimmt wieder einen Stein.' },
    { title: 'Springen', text: 'Wer nur noch drei Steine hat, darf springen: einen beliebigen Stein auf einen beliebigen freien Punkt setzen. Der Gegner zieht weiter normal.' },
    { title: 'Gewinnen', text: 'Du gewinnst, wenn der Gegner nur noch zwei Steine hat oder keiner seiner Steine mehr ziehen kann.' },
    { title: 'Remis', text: 'Vergehen in der Zugphase je 40 Züge ohne Mühle, endet die Partie remis (Regel dieser App, damit ein Spiel nicht ewig dauert).' },
  ],
  captions: ['Das leere Brett', 'Einen Stein setzen', 'Eine Mühle: drei in einer Reihe', 'Nur Steine außerhalb einer Mühle dürfen genommen werden', 'Auf einen Nachbarpunkt ziehen', 'Mit drei Steinen: überallhin springen', 'Nur noch zwei Steine: die Partie ist verloren', 'Lange keine Mühle: Remis'],
  boardLabel: 'Mühle-Brett',
};

export const nineMensMorrisTranslations = { en, ru, de };
