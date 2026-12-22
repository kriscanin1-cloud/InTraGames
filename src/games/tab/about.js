// "About the game" (src/games/aboutRegistry.js, AboutModal). People, culture, region and era: no modern states.
export default {
  sources: [
    'E. W. Lane, An Account of the Manners and Customs of the Modern Egyptians (written 1833-1835; Project Gutenberg text, chapter "Games", read December 2026): the board with its lettered diagram, the sticks and throws, waking, the route, stacks, captures and the enemy row',
    'Wikipedia, "Tâb" (read December 2026): the same game, and that the player without pieces loses',
    'A modern rule sheet for the nine-square board (Tabletopia, "Tâb rules", read December 2026): that a 1 has to wake a piece while any sleeps; and the Ludii database entry "At-Tab wa-d-Dukk", which names Hyde 1694 for a related game with other rules',
  ],
  en: {
    sections: [
      {
        title: 'A race that is also a war',
        text: `Tâb is a game of the Arabic-speaking world in which a race and a battle are one. Two players each have a line of pieces on the row nearest to them. The pieces sleep until a throw of 1 wakes them, they run along their own row, back along the next, and on into the middle of the board, where the two armies meet. A piece that lands on an enemy takes it off the board, and the player who loses every piece loses the game.\n\nFour split sticks do the throwing. A throw of 1, the tâb that gives the game its name, wakes a piece, and the throws that count most (1, 4 and 6) give another turn at the sticks, so a lucky player can move far in one turn.`,
      },
      {
        title: 'Lane and the sticks',
        text: `The game is known best from the English scholar Edward William Lane, who lived in Cairo in the 1820s and 1830s and described the life around him in his Manners and Customs of the Modern Egyptians. He calls tâb a very common game of the poorer people. He describes the four sticks cut from a palm branch and explains the play on a board of four rows of nine, with a letter for every square. The pieces were called dogs; a piece that had not yet moved was a Christian, and a throw of 1 made it a Muslim.\n\nThe game was played on a board, or on rows of holes in the ground or in a flat stone, usually with seven, nine, eleven, thirteen or fifteen squares in a row. In this app the rows have nine, as in Lane's example.`,
      },
      {
        title: 'What is known, and what is not',
        text: `The game as it was played in the nineteenth century is well known; how old it is, and where it came from, is not. A related game, Tâb wa-Dukk, was described by Thomas Hyde in 1694 with its own rules, and the many boards and names of this family of games across the Arab world show that it was played widely, but they do not give us a date.\n\nFor the nineteenth-century game Lane is clear on nearly everything: the front piece wakes first, the rows alternate direction, a piece may enter the enemy row only once and then goes back to circulate in the middle rows. He does not say how the game is won; later accounts say that the player who loses every piece loses.`,
      },
    ],
    note: `Known: that Tâb was played on a board of four rows with nine, or another odd number of, squares in a row; that the pieces started on the first and the last row; that four sticks were thrown, with the values 1, 2, 3, 4 and 6; that a piece had to be woken by a throw of 1; that captures remove the enemy piece and that the player left without pieces loses. The route, the waking of the front piece, the stacks that only a 1 divides and that shrink to one piece in a row they have been in, and the wait in the enemy row are all in Lane's own text and diagram.\n\nWhere the sources are silent or differ, this app chose: Light throws first; while sleeping pieces remain, a 1 must be used to wake one (Lane says that players generally do so, a modern rule sheet that they must); from the end of the enemy row a piece goes on to the third row, the next square on the board, which Lane does not spell out; the player may pass only when every move would reduce a stack; and a game is ended after 2,000 moves in favour of the player with more pieces left.`,
  },
  ru: {
    sections: [
      {
        title: 'Гонка, которая одновременно война',
        text: `Таб это игра арабоязычного мира, в которой гонка и сражение слиты в одно. У каждого из двух игроков ряд фишек на ближайшей к нему линии доски. Фишки спят, пока их не разбудит бросок 1, потом бегут по своему ряду, назад по следующему и дальше в середину доски, где два войска встречаются. Фишка, попавшая на чужую, снимает её с доски, а кто потерял все фишки, тот проиграл.\n\nБросают четыре расколотые палочки. Бросок 1, таб, давший игре название, будит фишку, а самые ценные броски (1, 4 и 6) дают ещё один бросок, так что удачливый игрок за один ход уходит далеко.`,
      },
      {
        title: 'Лейн и палочки',
        text: `Лучше всего игру знают по английскому учёному Эдварду Уильяму Лейну, который жил в Каире в 1820-х и 1830-х годах и описал жизнь вокруг в книге «Нравы и обычаи современных египтян». Таб он называет очень распространённой игрой простых людей. Он описывает четыре палочки из пальмовой ветви и объясняет игру на доске из четырёх рядов по девять, где у каждой клетки своя буква. Фишки называли собаками; ещё не ходившая фишка была христианином, а бросок 1 делал её мусульманином.\n\nИграли на доске или на рядах лунок в земле или в плоском камне, обычно по семь, девять, одиннадцать, тринадцать или пятнадцать клеток в ряду. В приложении их девять, как в примере Лейна.`,
      },
      {
        title: 'Что известно, а что нет',
        text: `Игра, какой в неё играли в XIX веке, известна хорошо; сколько ей лет и откуда она пришла, неизвестно. Родственную игру, Таб-ва-Дукк, описал Томас Хайд в 1694 году, со своими правилами, а множество досок и названий этого семейства игр по всему арабскому миру говорит о том, что в неё играли широко, но дат не даёт.\n\nДля игры XIX века Лейн ясен почти во всём: первой просыпается передняя фишка, ряды чередуют направление, в ряд соперника фишка входит один раз, а потом возвращается кружить по средним рядам. Как выигрывают, он не говорит; по более поздним описаниям проигрывает тот, кто потерял все фишки.`,
      },
    ],
    note: `Известно: что в Таб играли на доске из четырёх рядов с девятью или другим нечётным числом клеток в ряду; что фишки стояли в первом и последнем ряду; что бросали четыре палочки со значениями 1, 2, 3, 4 и 6; что фишку нужно было будить броском 1; что взятие снимает чужую фишку, а оставшийся без фишек проигрывает. Путь, пробуждение передней фишки, стопки, которые делит только 1 и которые в уже пройденном ряду сокращаются до одной фишки, и ожидание в ряду соперника есть в тексте и на схеме самого Лейна.\n\nГде источники молчат или расходятся, приложение выбрало само: первыми бросают светлые; пока остаются спящие фишки, 1 нужно тратить на пробуждение (Лейн пишет, что так обычно делают, современное описание правил, что так нужно); с конца ряда соперника фишка идёт на третий ряд, на соседнюю клетку доски, прямо Лейн этого не говорит; пропустить ход можно, только если каждый ход сокращает стопку; а партия заканчивается через 2000 ходов в пользу игрока с большим числом фишек.`,
  },
  de: {
    sections: [
      {
        title: 'Ein Wettlauf, der zugleich ein Krieg ist',
        text: `Tâb ist ein Spiel der arabischsprachigen Welt, in dem Wettlauf und Schlacht eins sind. Jeder der beiden Spieler hat eine Reihe von Steinen auf der ihm nächsten Linie des Bretts. Die Steine schlafen, bis eine 1 sie weckt, dann laufen sie an ihrer Reihe entlang, zurück an der nächsten und weiter in die Mitte des Bretts, wo die beiden Heere aufeinandertreffen. Ein Stein, der auf einen gegnerischen zieht, nimmt ihn vom Brett, und wer alle Steine verliert, hat verloren.\n\nGeworfen werden vier gespaltene Stäbchen. Eine 1, der Tâb, der dem Spiel den Namen gibt, weckt einen Stein, und die wertvollsten Würfe (1, 4 und 6) geben einen weiteren Wurf, sodass ein glücklicher Spieler in einem Zug weit kommt.`,
      },
      {
        title: 'Lane und die Stäbchen',
        text: `Am besten kennt man das Spiel durch den englischen Gelehrten Edward William Lane, der in den 1820er und 1830er Jahren in Kairo lebte und das Leben um sich herum in seinem Werk Manners and Customs of the Modern Egyptians beschrieb. Tâb nennt er ein sehr verbreitetes Spiel der einfachen Leute. Er beschreibt die vier Stäbchen aus einem Palmzweig und erklärt das Spiel auf einem Brett aus vier Reihen zu neun, mit einem Buchstaben für jedes Feld. Die Steine hießen Hunde; ein Stein, der noch nicht gezogen hatte, war ein Christ, und eine 1 machte ihn zum Muslim.\n\nGespielt wurde auf einem Brett oder auf Reihen von Löchern im Boden oder in einem flachen Stein, meist mit sieben, neun, elf, dreizehn oder fünfzehn Feldern in der Reihe. In dieser App sind es neun, wie in Lanes Beispiel.`,
      },
      {
        title: 'Was bekannt ist, und was nicht',
        text: `Das Spiel, wie es im 19. Jahrhundert gespielt wurde, ist gut bekannt; wie alt es ist und woher es kommt, ist es nicht. Ein verwandtes Spiel, Tâb wa-Dukk, beschrieb Thomas Hyde 1694 mit eigenen Regeln, und die vielen Bretter und Namen dieser Spielfamilie in der arabischen Welt zeigen, dass es weit verbreitet war, geben aber kein Datum.\n\nFür das Spiel des 19. Jahrhunderts ist Lane fast überall klar: Der vorderste Stein erwacht zuerst, die Reihen wechseln die Richtung, ein Stein darf nur einmal in die gegnerische Reihe und kreist danach wieder durch die mittleren Reihen. Wie man gewinnt, sagt er nicht; nach späteren Berichten verliert, wer alle Steine verloren hat.`,
      },
    ],
    note: `Bekannt: dass Tâb auf einem Brett mit vier Reihen und neun oder einer anderen ungeraden Zahl von Feldern je Reihe gespielt wurde; dass die Steine auf der ersten und der letzten Reihe begannen; dass vier Stäbchen mit den Werten 1, 2, 3, 4 und 6 geworfen wurden; dass ein Stein durch eine 1 geweckt werden musste; dass Schlagen den gegnerischen Stein entfernt und verliert, wer keine Steine mehr hat. Der Weg, das Wecken des vordersten Steins, die Stapel, die nur eine 1 teilt und die in einer bekannten Reihe auf einen Stein schrumpfen, und das Warten in der gegnerischen Reihe stehen in Lanes eigenem Text und seiner Zeichnung.\n\nWo die Quellen schweigen oder abweichen, hat diese App gewählt: Hell wirft zuerst; solange schlafende Steine übrig sind, muss eine 1 zum Wecken genutzt werden (Lane schreibt, dass man es meist tut, ein modernes Regelblatt, dass man es muss); vom Ende der gegnerischen Reihe geht ein Stein auf die dritte Reihe, das nächste Feld des Bretts, was Lane nicht ausdrücklich sagt; aussetzen darf man nur, wenn jeder Zug einen Stapel verkleinert; und nach 2000 Zügen wird die Partie zugunsten dessen beendet, der mehr Steine hat.`,
  },
};
