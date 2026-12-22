// "About the game" (src/games/aboutRegistry.js, AboutModal). People, culture, region and era: no modern states.
export default {
  sources: [
    'Wikipedia, "Tâb" (read December 2026): the board of four rows, the throws and what they count, how a piece wakes up, the route, stacks and captures, and the account that Edward Lane gave in the 1820s',
    'E. W. Lane, An Account of the Manners and Customs of the Modern Egyptians (1836; 5th ed. 1860): the original description; its own pages and diagram were not read, only what Wikipedia and rule sheets take from it',
    'A modern rule sheet for the nine-square board (Tabletopia, "Tâb rules", read December 2026) and the Ludii database entry "At-Tab wa-d-Dukk" (it names Hyde 1694, Murray 1951 and Depaulis 2001): the route along the rows, the stacks, and the related game with another set of rules',
  ],
  en: {
    sections: [
      {
        title: 'A race that is also a war',
        text: `Tâb is a game of the Arabic-speaking world in which a race and a battle are one. Two players each have a line of pieces on the row nearest to them. The pieces sleep until a throw of 1 wakes them, they run along their own row, back along the next, and on into the middle of the board, where the two armies meet. A piece that lands on an enemy takes it off the board, and the player who loses every piece loses the game.\n\nFour split sticks do the throwing. A throw of 1, the tâb that gives the game its name, wakes a piece, and the throws that count most (1, 4 and 6) give another turn at the sticks, so a lucky player can move far in one turn.`,
      },
      {
        title: 'Lane and the sticks',
        text: `The game is known best from the English scholar Edward William Lane, who lived in Cairo in the 1820s and 1830s and wrote down what he saw in the streets and coffee-houses in his Manners and Customs of the Modern Egyptians. He describes four rows of squares, nine pieces for each side and the throws of the sticks that give 1, 2, 3, 4 and 6.\n\nThe board was made in whatever way was at hand, and its length differed from place to place: an odd number of squares in a row, from seven to fifteen according to Wikipedia. In this app the rows have nine squares.`,
      },
      {
        title: 'What is known, and what is not',
        text: `The game as it was played in the nineteenth century is well known; how old it is, and where it came from, is not. A related game, Tâb wa-Dukk, was described by Thomas Hyde in 1694 with its own rules, and the many boards and names of this family of games across the Arab world show that it was played widely, but they do not give us a date.\n\nEven for the nineteenth-century game, accounts differ on small matters: which piece wakes up, how a stack behaves, and above all the exact route. Modern rule sheets agree that the rows alternate direction, that a piece may enter the enemy row only once, and that it goes back to circulate in the middle rows.`,
      },
    ],
    note: `Known: that Tâb was played on a board of four rows with nine, or another odd number of, squares in a row; that the pieces started on the first and the last row; that four sticks were thrown, with the values 1, 2, 3, 4 and 6; that a piece had to be woken by a throw of 1; that captures remove the enemy piece and that the player left without pieces loses. Reconstructed: the details of the route, which we took from Wikipedia and a modern rule sheet, not from Lane's own diagram, which we did not see.\n\nWhere the sources are silent or differ, this app chose: Light starts; the sleeping piece nearest the route is the one to wake and steps one square; while sleeping pieces remain, a 1 must be used to wake one; a stack is split by a 1; a stack that goes into a row it has been in is reduced to one piece, and the player may pass when every move would do that; Light runs to the right in the home row and Dark to the left, both the same way in the middle rows; and a game is ended after 2,000 moves in favour of the player with more pieces left.`,
  },
  ru: {
    sections: [
      {
        title: 'Гонка, которая одновременно война',
        text: `Таб это игра арабоязычного мира, в которой гонка и сражение слиты в одно. У каждого из двух игроков ряд фишек на ближайшей к нему линии доски. Фишки спят, пока их не разбудит бросок 1, потом бегут по своему ряду, назад по следующему и дальше в середину доски, где два войска встречаются. Фишка, попавшая на чужую, снимает её с доски, а кто потерял все фишки, тот проиграл.\n\nБросают четыре расколотые палочки. Бросок 1, таб, давший игре название, будит фишку, а самые ценные броски (1, 4 и 6) дают ещё один бросок, так что удачливый игрок за один ход уходит далеко.`,
      },
      {
        title: 'Лейн и палочки',
        text: `Лучше всего игру знают по английскому учёному Эдварду Уильяму Лейну, который жил в Каире в 1820-х и 1830-х годах и записал увиденное на улицах и в кофейнях в книге «Нравы и обычаи современных египтян». Он описывает четыре ряда клеток, по девять фишек у каждой стороны и броски палочек, дающие 1, 2, 3, 4 и 6.\n\nДоску делали как придётся, и длина её была разной: нечётное число клеток в ряду, от семи до пятнадцати по Википедии. В приложении в ряду девять клеток.`,
      },
      {
        title: 'Что известно, а что нет',
        text: `Игра, какой в неё играли в XIX веке, известна хорошо; сколько ей лет и откуда она пришла, неизвестно. Родственную игру, Таб-ва-Дукк, описал Томас Хайд в 1694 году, со своими правилами, а множество досок и названий этого семейства игр по всему арабскому миру говорит о том, что в неё играли широко, но дат не даёт.\n\nДаже для игры XIX века описания расходятся в мелочах: какая фишка просыпается, как ведёт себя стопка и, главное, каков точный путь. Современные описания правил сходятся в том, что ряды чередуют направление, что в ряд соперника фишка входит один раз и что потом она возвращается кружить по средним рядам.`,
      },
    ],
    note: `Известно: что в Таб играли на доске из четырёх рядов с девятью или другим нечётным числом клеток в ряду; что фишки стояли в первом и последнем ряду; что бросали четыре палочки со значениями 1, 2, 3, 4 и 6; что фишку нужно было будить броском 1; что взятие снимает чужую фишку, а оставшийся без фишек проигрывает. Реконструировано: подробности пути, которые мы взяли из Википедии и современного описания правил, а не из собственной схемы Лейна, которую мы не видели.\n\nГде источники молчат или расходятся, приложение выбрало само: первыми ходят светлые; будить нужно спящую фишку, ближайшую к пути, она делает один шаг; пока остаются спящие фишки, 1 нужно тратить на пробуждение; стопку делит бросок 1; стопка, вошедшая в уже пройденный ряд, сокращается до одной фишки, и можно пропустить ход, если каждый ход так кончается; светлые бегут по домашнему ряду вправо, тёмные влево, по средним рядам оба в одну сторону; а партия заканчивается через 2000 ходов в пользу игрока с большим числом фишек.`,
  },
  de: {
    sections: [
      {
        title: 'Ein Wettlauf, der zugleich ein Krieg ist',
        text: `Tâb ist ein Spiel der arabischsprachigen Welt, in dem Wettlauf und Schlacht eins sind. Jeder der beiden Spieler hat eine Reihe von Steinen auf der ihm nächsten Linie des Bretts. Die Steine schlafen, bis eine 1 sie weckt, dann laufen sie an ihrer Reihe entlang, zurück an der nächsten und weiter in die Mitte des Bretts, wo die beiden Heere aufeinandertreffen. Ein Stein, der auf einen gegnerischen zieht, nimmt ihn vom Brett, und wer alle Steine verliert, hat verloren.\n\nGeworfen werden vier gespaltene Stäbchen. Eine 1, der Tâb, der dem Spiel den Namen gibt, weckt einen Stein, und die wertvollsten Würfe (1, 4 und 6) geben einen weiteren Wurf, sodass ein glücklicher Spieler in einem Zug weit kommt.`,
      },
      {
        title: 'Lane und die Stäbchen',
        text: `Am besten kennt man das Spiel durch den englischen Gelehrten Edward William Lane, der in den 1820er und 1830er Jahren in Kairo lebte und festhielt, was er auf den Straßen und in den Kaffeehäusern sah, in seinem Werk Manners and Customs of the Modern Egyptians. Er beschreibt vier Reihen von Feldern, neun Steine für jede Seite und die Würfe der Stäbchen, die 1, 2, 3, 4 und 6 ergeben.\n\nDas Brett machte man, wie es sich ergab, und seine Länge war verschieden: eine ungerade Zahl von Feldern in der Reihe, nach Wikipedia von sieben bis fünfzehn. In dieser App haben die Reihen neun Felder.`,
      },
      {
        title: 'Was bekannt ist, und was nicht',
        text: `Das Spiel, wie es im 19. Jahrhundert gespielt wurde, ist gut bekannt; wie alt es ist und woher es kommt, ist es nicht. Ein verwandtes Spiel, Tâb wa-Dukk, beschrieb Thomas Hyde 1694 mit eigenen Regeln, und die vielen Bretter und Namen dieser Spielfamilie in der arabischen Welt zeigen, dass es weit verbreitet war, geben aber kein Datum.\n\nSelbst für das Spiel des 19. Jahrhunderts weichen die Berichte in Kleinigkeiten ab: welcher Stein erwacht, wie sich ein Stapel verhält und vor allem, wie genau der Weg verläuft. Moderne Regelblätter stimmen darin überein, dass die Reihen die Richtung wechseln, dass ein Stein nur einmal in die gegnerische Reihe darf und dass er danach wieder durch die mittleren Reihen kreist.`,
      },
    ],
    note: `Bekannt: dass Tâb auf einem Brett mit vier Reihen und neun oder einer anderen ungeraden Zahl von Feldern je Reihe gespielt wurde; dass die Steine auf der ersten und der letzten Reihe begannen; dass vier Stäbchen mit den Werten 1, 2, 3, 4 und 6 geworfen wurden; dass ein Stein durch eine 1 geweckt werden musste; dass Schlagen den gegnerischen Stein entfernt und verliert, wer keine Steine mehr hat. Rekonstruiert: die Einzelheiten des Weges, die wir aus Wikipedia und einem modernen Regelblatt übernommen haben, nicht aus Lanes eigener Zeichnung, die wir nicht gesehen haben.\n\nWo die Quellen schweigen oder abweichen, hat diese App gewählt: Hell beginnt; geweckt wird der schlafende Stein, der dem Weg am nächsten ist, und er macht einen Schritt; solange schlafende Steine übrig sind, muss eine 1 zum Wecken genutzt werden; ein Stapel wird mit einer 1 geteilt; ein Stapel, der in eine bekannte Reihe zieht, wird auf einen Stein verkleinert, und man darf aussetzen, wenn jeder Zug so endet; Hell läuft in der Heimreihe nach rechts, Dunkel nach links, in den mittleren Reihen beide gleich; und nach 2000 Zügen wird die Partie zugunsten dessen beendet, der mehr Steine hat.`,
  },
};
