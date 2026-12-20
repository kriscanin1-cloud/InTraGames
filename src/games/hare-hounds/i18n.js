const en = {
  title: 'Hare and Hounds',
  subtitle: 'The French military game: three hounds hunt a hare',
  sides: ['Hounds', 'Hare'],
  rulesTitle: 'How to Play Hare and Hounds',
  rulesSteps: [
    { title: 'The Board', text: 'Eleven points joined by lines: three columns of three, and one point at each end. Three hounds start at the left end and next to it; the hare stands in the middle. The hounds move first.' },
    { title: 'Moving', text: 'On each turn one piece moves one step along a line to an empty point. The hounds may go forward (towards the right end) or sideways within their column, never back. The hare may go any way. Nobody is captured.' },
    { title: 'The Hounds Win', text: 'by trapping the hare so that it cannot move.' },
    { title: 'The Hare Wins', text: 'by slipping past the hounds, so that no hound is still behind it: the hounds can never turn round.' },
    { title: 'No Stalling', text: 'If the hounds make ten moves in a row within their columns without going forward, the hare wins.' },
  ],
  captions: ['Three hounds on the left, the hare in the middle', 'The hounds close in', 'The hare is trapped: the hounds win', 'The hare has slipped past: it wins', 'Ten sideways moves in a row: the hare wins'],
  boardLabel: 'Hare and Hounds board',
};
const ru = {
  title: 'Заяц и гончие',
  subtitle: 'Французская военная игра: три гончие охотятся на зайца',
  sides: ['Гончие', 'Заяц'],
  rulesTitle: 'Как играть в «Зайца и гончих»',
  rulesSteps: [
    { title: 'Доска', text: 'Одиннадцать точек, соединённых линиями: три столбца по три точки и по одной точке на концах. Три гончие стоят на левом конце и рядом с ним, заяц посередине. Первыми ходят гончие.' },
    { title: 'Ходы', text: 'Каждым ходом одна фигура делает шаг по линии на свободную точку. Гончие идут вперёд (к правому концу) или в стороны внутри своего столбца, но не назад. Заяц ходит как хочет. Никого не берут.' },
    { title: 'Победа гончих', text: 'они загоняют зайца так, что ему некуда ходить.' },
    { title: 'Победа зайца', text: 'он проскальзывает мимо гончих, и позади него не остаётся ни одной гончей: гончие не могут повернуть назад.' },
    { title: 'Без затягивания', text: 'Если гончие делают десять ходов подряд внутри своих столбцов, не продвигаясь вперёд, заяц побеждает.' },
  ],
  captions: ['Три гончие слева, заяц посередине', 'Гончие сжимают кольцо', 'Заяц заперт: победа гончих', 'Заяц проскочил: он победил', 'Десять ходов в сторону подряд: победа зайца'],
  boardLabel: 'Доска «Заяц и гончие»',
};
const de = {
  title: 'Hase und Hunde',
  subtitle: 'Das französische Militärspiel: drei Hunde jagen einen Hasen',
  sides: ['Hunde', 'Hase'],
  rulesTitle: 'So spielt man Hase und Hunde',
  rulesSteps: [
    { title: 'Das Brett', text: 'Elf Punkte, verbunden durch Linien: drei Spalten zu je drei Punkten und ein Punkt an jedem Ende. Drei Hunde starten am linken Ende und daneben; der Hase steht in der Mitte. Die Hunde beginnen.' },
    { title: 'Ziehen', text: 'In jedem Zug zieht eine Figur einen Schritt entlang einer Linie auf einen freien Punkt. Die Hunde gehen vorwärts (zum rechten Ende) oder seitwärts innerhalb ihrer Spalte, nie zurück. Der Hase darf in jede Richtung. Geschlagen wird nie.' },
    { title: 'Die Hunde gewinnen', text: 'indem sie den Hasen so einsperren, dass er nicht mehr ziehen kann.' },
    { title: 'Der Hase gewinnt', text: 'indem er an den Hunden vorbeischlüpft, sodass kein Hund mehr hinter ihm steht: die Hunde können nicht umkehren.' },
    { title: 'Kein Hinhalten', text: 'Machen die Hunde zehn Züge in Folge innerhalb ihrer Spalten, ohne vorzurücken, gewinnt der Hase.' },
  ],
  captions: ['Drei Hunde links, der Hase in der Mitte', 'Die Hunde rücken zusammen', 'Der Hase ist eingesperrt: die Hunde gewinnen', 'Der Hase ist vorbeigeschlüpft: er gewinnt', 'Zehn Seitenzüge in Folge: der Hase gewinnt'],
  boardLabel: 'Hase-und-Hunde-Brett',
};

export const hareHoundsTranslations = { en, ru, de };
