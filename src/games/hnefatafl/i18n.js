const en = {
  title: 'Hnefatafl',
  subtitle: 'The king’s escape: the Viking board game, Copenhagen rules',
  sides: ['Attackers', 'Defenders'],
  rulesTitle: 'How to Play Hnefatafl',
  rulesSteps: [
    { title: 'The Board', text: 'The board has 11 × 11 squares. The king stands on the throne in the centre with his 12 defenders around him; 24 attackers wait in groups at the middle of each edge. The four corners are the king’s refuges. The attackers move first.' },
    { title: 'Moving', text: 'Every piece, the king included, moves any number of empty squares in a straight line along a row or a column, like a rook in chess. Only the king may stop on the throne or a corner; any piece may pass over the empty throne.' },
    { title: 'Capturing', text: 'A piece is taken when an enemy move traps it between two enemy pieces on a row or a column, never diagonally. A corner also traps, and so does the throne: always for attackers, for defenders only while it is empty. The king captures too. Moving in between two enemies yourself is safe.' },
    { title: 'Shieldwall', text: 'Two or more pieces in a row along the edge, each with an enemy piece right in front of it, are taken all at once when the enemy closes both ends of the row; a corner can be one end. A king in such a row stays on the board.' },
    { title: 'The Defenders Win', text: 'The defenders win when the king reaches a corner, or when he stands on the edge in an exit fort: he can still move, and the defenders walling him in can never be captured.' },
    { title: 'The Attackers Win', text: 'The attackers win by capturing the king: surrounded on all four sides, or on three next to the throne. On the edge he cannot be captured. They also win by closing an unbroken ring around all the defenders. A side that cannot move loses; a position repeated for the third time loses for the defenders. 100 moves each without a capture is a draw (a rule of this app).' },
  ],
  captions: ['The starting position', 'A piece slides like a rook, over the empty throne', 'Trapped between two attackers: taken', 'A shieldwall: three defenders taken at once', 'An exit fort: the defenders win', 'Next to the throne, three attackers take the king'],
  boardLabel: 'Hnefatafl board',
};
const ru = {
  title: 'Хнефатафл',
  subtitle: 'Побег короля: игра викингов, копенгагенские правила',
  sides: ['Нападающие', 'Защитники'],
  rulesTitle: 'Как играть в Хнефатафл',
  rulesSteps: [
    { title: 'Доска', text: 'Доска — 11 × 11 клеток. Король стоит на троне в центре, вокруг него 12 защитников; 24 нападающих стоят группами посередине каждого края. Четыре угла — убежища короля. Первыми ходят нападающие.' },
    { title: 'Ходы', text: 'Любая фишка, и король тоже, ходит по прямой вдоль ряда или столбца на любое число свободных клеток, как ладья в шахматах. Останавливаться на троне и в углах может только король; через пустой трон проходить можно всем.' },
    { title: 'Взятие', text: 'Фишку берут, когда ход соперника зажимает её между двумя его фишками по ряду или столбцу, но не по диагонали. Зажимает и угол, и трон: нападающих всегда, защитников — только пока трон пуст. Король тоже берёт. Самому встать между двумя врагами безопасно.' },
    { title: 'Стена у края', text: 'Две и больше фишки в ряд вдоль края, перед каждой из которых стоит фишка соперника, снимаются разом, когда соперник закрывает оба конца ряда; одним концом может быть угол. Король в таком ряду остаётся на доске.' },
    { title: 'Победа защитников', text: 'Защитники побеждают, когда король доходит до угла или стоит на краю в «крепости»: он ещё может ходить, а защитников, которые закрывают его, взять уже невозможно.' },
    { title: 'Победа нападающих', text: 'Нападающие побеждают, взяв короля: его окружают с четырёх сторон, а рядом с троном — с трёх. На краю доски короля взять нельзя. Ещё нападающие побеждают, замкнув сплошное кольцо вокруг всех защитников. Кто не может сделать ход, проигрывает; если позиция повторяется в третий раз, проигрывают защитники. По 100 ходов без взятий — ничья (правило приложения).' },
  ],
  captions: ['Начальная позиция', 'Фишка ходит как ладья, через пустой трон', 'Зажата между двумя нападающими — снята', 'Стена у края: три защитника сняты разом', 'Крепость на краю: защитники победили', 'Рядом с троном короля берут трое'],
  boardLabel: 'Доска Хнефатафла',
};
const de = {
  title: 'Hnefatafl',
  subtitle: 'Die Flucht des Königs: das Brettspiel der Wikinger, Kopenhagener Regeln',
  sides: ['Angreifer', 'Verteidiger'],
  rulesTitle: 'So spielt man Hnefatafl',
  rulesSteps: [
    { title: 'Das Brett', text: 'Das Brett hat 11 × 11 Felder. Der König steht auf dem Thron in der Mitte, um ihn seine 12 Verteidiger; 24 Angreifer stehen in Gruppen in der Mitte jedes Randes. Die vier Ecken sind die Zufluchten des Königs. Die Angreifer beginnen.' },
    { title: 'Ziehen', text: 'Jede Figur, auch der König, zieht beliebig viele freie Felder geradeaus entlang einer Reihe oder Spalte, wie ein Turm im Schach. Nur der König darf auf dem Thron oder einer Ecke stehen bleiben; über den leeren Thron dürfen alle ziehen.' },
    { title: 'Schlagen', text: 'Eine Figur ist geschlagen, wenn ein gegnerischer Zug sie zwischen zwei gegnerischen Figuren in einer Reihe oder Spalte einschließt, nie diagonal. Auch eine Ecke schließt ein, ebenso der Thron: Angreifer immer, Verteidiger nur, solange er leer ist. Auch der König schlägt. Selbst zwischen zwei Gegner zu ziehen ist sicher.' },
    { title: 'Schildwall', text: 'Zwei oder mehr Figuren in einer Reihe am Rand, vor jeder eine gegnerische Figur, werden auf einmal geschlagen, wenn der Gegner beide Enden der Reihe schließt; eine Ecke kann ein Ende sein. Ein König in so einer Reihe bleibt stehen.' },
    { title: 'Die Verteidiger gewinnen', text: 'Die Verteidiger gewinnen, wenn der König eine Ecke erreicht oder am Rand in einer Randfestung steht: Er kann noch ziehen, und die Verteidiger, die ihn umschließen, können nie geschlagen werden.' },
    { title: 'Die Angreifer gewinnen', text: 'Die Angreifer gewinnen, wenn sie den König schlagen: von allen vier Seiten umstellt, neben dem Thron von drei. Am Rand kann er nicht geschlagen werden. Sie gewinnen auch, wenn sie einen geschlossenen Ring um alle Verteidiger bilden. Wer nicht ziehen kann, verliert; wiederholt sich eine Stellung zum dritten Mal, verlieren die Verteidiger. Je 100 Züge ohne Schlag sind ein Remis (Regel dieser App).' },
  ],
  captions: ['Die Anfangsstellung', 'Eine Figur zieht wie ein Turm, über den leeren Thron', 'Zwischen zwei Angreifern eingeschlossen: geschlagen', 'Ein Schildwall: drei Verteidiger auf einmal geschlagen', 'Eine Randfestung: die Verteidiger gewinnen', 'Neben dem Thron schlagen drei Angreifer den König'],
  boardLabel: 'Hnefatafl-Brett',
};

export const hnefataflTranslations = { en, ru, de };
