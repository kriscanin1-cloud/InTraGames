// "About the game" (src/games/aboutRegistry.js, AboutModal). People, culture, region and era: no modern states.
export default {
  sources: [
    'Wikipedia, "Sáhkku" (read December 2026): the board and pieces, the dice, the general features, the Lágesvuotna variant, the Vuovdaguoika and Gávkevuotna variant, the disputed points, the name, the earliest descriptions and sets, the decline and the revival, and the theories of origin',
    'Centre for Sámi Studies, UiT The Arctic University of Norway, project Reaidu: "Vuovdaguoika-bircun" and "Sáhkku" by M. Berg-Nordlie (result.uit.no/reaidu, read December 2026): the rules of the variant played here, the road, waking with an X, three X, the king. They rest on the rules of Hans Aslak Guttorm (Oahpt\'ii Hánsa) and on E. Lagercrantz (1931)',
    'Not read in the original: Oahpt\'ii Hánsa\'s own rules, J. A. Friis (1871), the set donated by Isak Saba (1906)',
    'Other Sámi regions and later players have written down rules that differ in the dice, the number of soldiers, the order in which dice must be used and the treatment of the queen; this app follows one recorded variant and names its own choices',
  ],
  en: {
    sections: [
      {
        title: 'A game of soldiers and a king',
        text: `Sáhkku is a board game of the Sámi, the people of Sápmi in the far north of Europe. Two players each lead a line of soldiers along three rows of short lines. Soldiers sleep until a die with an X wakes them; they run along their own row, back along the middle row and along the enemy row, and a soldier that lands on an enemy takes it. In the middle of the board stands the king, who belongs to nobody until a soldier steps onto his line.\n\nThe dice are three four-sided sticks, thrown in a bowl. They are marked X and with other signs, and every set had its own.`,
      },
      {
        title: 'The name, the old accounts and the sets',
        text: `The name is said to be tied to a Sámi word for a fine or penalty, and the game was also called the Devil's Game. The first possible mention is in the book about Lapland by the scholar Johannes Schefferus, from 1673, which describes dice that resemble those of sáhkku but not the game itself. The first clear description is from 1871, by J. A. Friis, of a version from Finnmark, and the oldest complete set known was donated in 1906 by Isak Saba.\n\nThe game was pushed out of use by missionaries and by the assimilation policies of the states that ruled Sápmi, and by the 1950s it had almost gone. Since the 1980s it has been played again, and there are now yearly cups.`,
      },
      {
        title: 'Where it came from, and which rules are right',
        text: `Nobody knows where the game came from. People have connected it with Vikings, with the Varangians, with the Pomors, with the Kven and even with the Vandals, but none of these ideas has been proved. It has relatives: tâb, the Scandinavian game daldøs, and the Sámi game dablo. The article names them as relatives of sáhkku.\n\nThe rules differ from valley to valley and even from player to player: how many soldiers, which faces the dice have, in what order they must be used, whether a sleeping soldier can be captured, whether a queen plays. The variant of the Vuovdaguoika valley and the Gávkevuotna fjord, which reached the present without a break after being written down in the 1970s, is the one used here.`,
      },
    ],
    note: `Known: that Sáhkku is a Sámi game of three rows of lines, soldiers, a king and three stick dice; that it was played over a wide area and fell out of use in the twentieth century; the rules of the Vuovdaguoika and Gávkevuotna variant as Wikipedia gives them: no queen, free order of the dice, another throw only after three X, soldiers waking front first, sleeping soldiers that can be captured, no landing on or jumping over one's own soldiers, a king who is pushed one line ahead and rams, but never onto a soldier of his new side. The rules published by the Centre for Sámi Studies say the same, and add that a soldier goes one line forward as it wakes, that the road leads from the enemy row back into the middle row and round, and that after three X the player chooses between using them and throwing all three dice again. That last rule is known from the inland country between Deatnu and Anár, not from Gávkevuotna. Not known: where and when the game began.\n\nWhere the sources are silent or differ, this app chose: the four faces are equally likely; Light starts (at the table, the first to throw an X begins); a die that can be played must be played; and a game is ended after 3,500 moves in favour of the player with more soldiers. We did not read Oahpt'ii Hánsa's own record.`,
  },
  ru: {
    sections: [
      {
        title: 'Игра о солдатах и короле',
        text: `Сахкку это настольная игра саамов, народа Сапми на крайнем севере Европы. Два игрока ведут по линии солдат по трём рядам коротких линий. Солдаты спят, пока их не разбудит кость с X; они бегут по своему ряду, назад по среднему и по ряду соперника, а солдат, попавший на чужого, берёт его. В середине доски стоит король, который никому не принадлежит, пока на его линию не встанет солдат.\n\nИграют тремя четырёхгранными палочками-костями, которые бросают в чашу. На них нанесены X и другие знаки, и у каждого набора они свои.`,
      },
      {
        title: 'Название, старые описания и наборы',
        text: `Название связывают с саамским словом, означающим штраф или пеню, а игру называли и «Игрой дьявола». Первое возможное упоминание есть в книге учёного Йоханнеса Шеффера о Лапландии 1673 года: там описаны кости, похожие на кости сахкку, но не сама игра. Первое ясное описание сделал в 1871 году Й. А. Фрис, версии из Финнмарка, а самый старый из известных полных наборов был передан в 1906 году Исаком Сабой.\n\nИгру вытесняли миссионеры и политика ассимиляции государств, которым принадлежал Сапми, и к 1950-м она почти исчезла. С 1980-х в неё играют снова, а теперь проводят ежегодные кубки.`,
      },
      {
        title: 'Откуда она и чьи правила верны',
        text: `Откуда пришла игра, не знает никто. Её связывали с викингами, варягами, поморами, квенами и даже с вандалами, но ни одна из этих идей не доказана. У неё есть родственники: таб, скандинавская игра далдёс и саамская игра дабло. Статья называет их родственниками сахкку.\n\nПравила различаются от долины к долине и даже от игрока к игроку: сколько солдат, какие грани у костей, в каком порядке их играть, можно ли взять спящего солдата, участвует ли королева. Здесь взят вариант долины Вуовдагуойка и фьорда Гавкевуотна, который дошёл до наших дней без перерыва и был записан в 1970-х.`,
      },
    ],
    note: `Известно: что сахкку это саамская игра на трёх рядах линий с солдатами, королём и тремя палочками-костями; что в неё играли на большой территории и она вышла из употребления в XX веке; правила варианта Вуовдагуойка и Гавкевуотна в изложении Википедии: без королевы, кости в любом порядке, повторный бросок только после трёх X, солдаты просыпаются спереди, спящих солдат можно брать, нельзя вставать на своего солдата и перепрыгивать через него, короля отодвигают на линию вперёд, и он таранит, но на солдата своей новой стороны его толкнуть нельзя. Правила, изданные Центром саамских исследований, говорят то же и добавляют: просыпаясь, солдат идёт на одну линию вперёд; дорога ведёт из ряда соперника снова в средний ряд и по кругу; после трёх X игрок выбирает, сыграть их или перебросить все три кости. Последнее правило известно из внутренних земель между Деатну и Анаром, а не из Гавкевуотны. Неизвестно: где и когда игра возникла.\n\nГде источники молчат или расходятся, приложение выбрало само: четыре грани равновероятны; первыми ходят светлые (за столом начинает тот, кто первым выбросил X); кость, которую можно сыграть, нужно сыграть; а партия заканчивается через 3500 ходов в пользу игрока с большим числом солдат. Запись самого Оахпт'ии Хансы мы не читали.`,
  },
  de: {
    sections: [
      {
        title: 'Ein Spiel um Soldaten und einen König',
        text: `Sáhkku ist ein Brettspiel der Sámi, des Volkes von Sápmi im hohen Norden Europas. Zwei Spieler führen je eine Reihe von Soldaten über drei Reihen kurzer Linien. Die Soldaten schlafen, bis ein Würfel mit einem X sie weckt; sie laufen an der eigenen Reihe entlang, zurück an der mittleren und an der gegnerischen Reihe, und ein Soldat, der auf einen gegnerischen zieht, schlägt ihn. In der Mitte des Bretts steht der König, der niemandem gehört, bis ein Soldat auf seine Linie zieht.\n\nGewürfelt wird mit drei vierseitigen Stäbchen, die in einer Schale geworfen werden. Sie tragen ein X und andere Zeichen, und jeder Satz hatte seine eigenen.`,
      },
      {
        title: 'Der Name, die alten Berichte und die Sätze',
        text: `Der Name soll mit einem samischen Wort für eine Buße oder Strafe zusammenhängen, und das Spiel hieß auch Spiel des Teufels. Die erste mögliche Erwähnung steht im Buch des Gelehrten Johannes Schefferus über Lappland von 1673, das Würfel beschreibt, die denen des Sáhkku ähneln, aber nicht das Spiel selbst. Die erste klare Beschreibung stammt von 1871, von J. A. Friis, über eine Fassung aus Finnmark, und der älteste bekannte vollständige Satz wurde 1906 von Isak Saba gestiftet.\n\nDas Spiel wurde von Missionaren und von der Assimilationspolitik der Staaten verdrängt, die über Sápmi herrschten, und war in den 1950er Jahren fast verschwunden. Seit den 1980er Jahren wird es wieder gespielt, und es gibt inzwischen jährliche Pokale.`,
      },
      {
        title: 'Woher es kommt, und welche Regeln richtig sind',
        text: `Niemand weiß, woher das Spiel kommt. Man hat es mit den Wikingern, den Warägern, den Pomoren, den Kvenen und sogar den Vandalen verbunden, doch keine dieser Ideen ist bewiesen. Es hat Verwandte: Tâb, das skandinavische Spiel Daldøs und das samische Spiel Dablo. Der Artikel nennt sie als Verwandte des Sáhkku.\n\nDie Regeln unterscheiden sich von Tal zu Tal und sogar von Spieler zu Spieler: wie viele Soldaten, welche Seiten die Würfel haben, in welcher Reihenfolge sie gespielt werden müssen, ob ein schlafender Soldat geschlagen werden darf, ob eine Königin mitspielt. Hier wird die Variante des Tals Vuovdaguoika und des Gávkevuotna-Fjords gespielt, die ohne Unterbrechung bis heute überliefert ist und in den 1970er Jahren aufgezeichnet wurde.`,
      },
    ],
    note: `Bekannt: dass Sáhkku ein samisches Spiel auf drei Reihen von Linien mit Soldaten, einem König und drei Stäbchenwürfeln ist; dass es in einem weiten Gebiet gespielt wurde und im 20. Jahrhundert außer Gebrauch kam; die Regeln der Variante Vuovdaguoika und Gávkevuotna, wie Wikipedia sie gibt: keine Königin, freie Reihenfolge der Würfel, ein erneuter Wurf nur nach drei X, Soldaten, die von vorn geweckt werden, schlafende Soldaten, die geschlagen werden dürfen, kein Ziehen auf oder Springen über eigene Soldaten, ein König, der eine Linie weitergeschoben wird und rammt, aber nie auf einen Soldaten seiner neuen Seite. Die vom Zentrum für samische Studien veröffentlichten Regeln sagen dasselbe und ergänzen: Ein Soldat zieht beim Wecken eine Linie vorwärts, der Weg führt aus der gegnerischen Reihe wieder in die mittlere Reihe und im Kreis, und nach drei X wählt der Spieler, ob er sie nutzt oder alle drei Würfel neu wirft. Diese letzte Regel ist aus dem Binnenland zwischen Deatnu und Anár bekannt, nicht aus Gávkevuotna. Nicht bekannt: wo und wann das Spiel entstand.\n\nWo die Quellen schweigen oder abweichen, hat diese App gewählt: Die vier Seiten sind gleich wahrscheinlich; Hell beginnt (am Tisch beginnt, wer zuerst ein X wirft); ein Würfel, der gespielt werden kann, muss gespielt werden; und nach 3500 Zügen wird die Partie zugunsten dessen beendet, der mehr Soldaten hat. Die Aufzeichnung von Oahpt'ii Hánsa selbst haben wir nicht gelesen.`,
  },
};
