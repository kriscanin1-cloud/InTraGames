const en = {
  title: 'Alquerque',
  subtitle: 'The ancestor of draughts, from the Book of Games of 1283',
  sides: ['Light', 'Dark'],
  rulesTitle: 'How to Play Alquerque',
  rulesSteps: [
    { title: 'The Board', text: 'Twelve pieces each on a board of 25 points joined by lines and diagonals. Each side fills the two rows nearest to it and two points of the middle row; only the centre is empty. Light moves first.' },
    { title: 'Moving', text: 'Move one piece one step along a line to an empty point, forward or sideways, never back.' },
    { title: 'Capturing', text: 'Jump over an enemy piece next to yours, in a straight line in any direction, onto the empty point just beyond it, and take it. If you can capture, you must; with several captures you choose. The same piece keeps jumping while it can, changing direction if it likes.' },
    { title: 'Winning', text: 'You win when your opponent has no pieces left or cannot move.' },
    { title: 'A Draw', text: 'If 40 moves pass without a capture, the game is a draw (a rule of this app).' },
  ],
  captions: ['Twelve pieces each; only the centre is empty', 'A step forward', 'A jump takes a piece, and the same piece jumps on, turning', 'The opponent cannot move: Light wins', 'Forty moves without a capture: a draw'],
  boardLabel: 'Alquerque board',
};
const ru = {
  title: 'Алькерке',
  subtitle: 'Предок шашек из «Книги игр» 1283 года',
  sides: ['Светлые', 'Тёмные'],
  rulesTitle: 'Как играть в Алькерке',
  rulesSteps: [
    { title: 'Доска', text: 'По двенадцать фишек на доске из 25 точек, соединённых линиями и диагоналями. Каждая сторона занимает два ближних ряда и две точки среднего ряда; пуст только центр. Первыми ходят светлые.' },
    { title: 'Ходы', text: 'Передвиньте одну фишку на шаг по линии на свободную точку — вперёд или в сторону, но не назад.' },
    { title: 'Взятие', text: 'Перепрыгните через соседнюю фишку соперника по прямой в любом направлении на свободную точку сразу за ней и снимите её. Если можно взять, брать обязательно; если взятий несколько, выбираете вы. Та же фишка прыгает дальше, пока может, и может менять направление.' },
    { title: 'Победа', text: 'Вы побеждаете, когда у соперника не осталось фишек или ему некуда ходить.' },
    { title: 'Ничья', text: 'Если проходит 40 ходов без взятия, партия заканчивается вничью (правило приложения).' },
  ],
  captions: ['По двенадцать фишек; пуст только центр', 'Шаг вперёд', 'Прыжок берёт фишку, и та же фишка прыгает дальше, поворачивая', 'Сопернику некуда ходить: победа светлых', 'Сорок ходов без взятия: ничья'],
  boardLabel: 'Доска Алькерке',
};
const de = {
  title: 'Alquerque',
  subtitle: 'Der Vorfahr des Damespiels, aus dem Buch der Spiele von 1283',
  sides: ['Hell', 'Dunkel'],
  rulesTitle: 'So spielt man Alquerque',
  rulesSteps: [
    { title: 'Das Brett', text: 'Je zwölf Steine auf einem Brett mit 25 Punkten, verbunden durch Linien und Diagonalen. Jede Seite füllt die beiden nächsten Reihen und zwei Punkte der mittleren Reihe; nur die Mitte ist frei. Hell beginnt.' },
    { title: 'Ziehen', text: 'Ziehe einen Stein einen Schritt entlang einer Linie auf einen freien Punkt, vorwärts oder seitwärts, nie zurück.' },
    { title: 'Schlagen', text: 'Springe über einen benachbarten gegnerischen Stein, geradlinig in jede Richtung, auf den freien Punkt direkt dahinter und nimm ihn. Wer schlagen kann, muss; bei mehreren Möglichkeiten wählst du. Derselbe Stein springt weiter, solange er kann, und darf die Richtung wechseln.' },
    { title: 'Gewinnen', text: 'Du gewinnst, wenn dein Gegner keine Steine mehr hat oder nicht ziehen kann.' },
    { title: 'Remis', text: 'Vergehen 40 Züge ohne Schlagen, endet die Partie remis (Regel dieser App).' },
  ],
  captions: ['Je zwölf Steine; nur die Mitte ist frei', 'Ein Schritt vorwärts', 'Ein Sprung schlägt einen Stein, und derselbe Stein springt weiter und biegt ab', 'Der Gegner kann nicht ziehen: Hell gewinnt', 'Vierzig Züge ohne Schlagen: Remis'],
  boardLabel: 'Alquerque-Brett',
};

export const alquerqueTranslations = { en, ru, de };
