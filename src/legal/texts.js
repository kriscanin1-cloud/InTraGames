/**
 * Privacy policy and support page, in every interface language. Plain data: the page (src/pages/Legal.jsx) renders it as
 * text, so nothing here is HTML. Keep the facts in step with the code: what prefs.js / progress.js store, what a room holds
 * (database.rules.json), and how long rooms live (src/roomCleanup.js, LIMITS).
 *
 * A section is { h: heading, p: [paragraphs], list: [items] } (p and list optional).
 */

/** Who answers questions and data requests. Fill in `email` (and `controller`) before the App Store release. */
export const CONTACT = {
  controller: '',
  email: '',
  issues: 'https://github.com/kriscanin1-cloud/InTraGames/issues',
};

export const UPDATED = '2026-12-19';

export const legalText = {
  en: {
    links: { privacy: 'Privacy policy', support: 'Support' },
    updated: 'Last updated',
    contact: {
      h: 'Contact',
      controller: 'Responsible for this app:',
      email: 'Email:',
      issues: 'Or open an issue on GitHub:',
    },
    privacy: {
      title: 'Privacy policy',
      intro: [
        'InTraGames is a collection of traditional strategy games, available as a website and as an iOS app. It has no ads, no analytics and no tracking, and it never asks for your name, email address or an account.',
        'This policy explains what little data the app handles, where, and for how long.',
      ],
      sections: [
        {
          h: 'Stored on your device',
          p: ['The app keeps the following on your device only. It never leaves the device, and deleting the app (or this website\'s data in your browser) erases it:'],
          list: [
            'your settings: language, theme, sound, the computer player\'s level;',
            'the player name you typed for online games;',
            'the game in progress (its list of moves) and your statistics;',
            'during an online game, the room code and your seat, so the game can resume after a reload.',
          ],
        },
        {
          h: 'Online play',
          p: [
            'Only when you create or join an online room does the app connect to Google Firebase. Playing against the computer or with a friend at one screen sends nothing anywhere.',
          ],
          list: [
            'Firebase Authentication gives your device a random anonymous ID. It contains no name, email address or phone number.',
            'The room is stored in Firebase Realtime Database: the room code, the names both players typed, their anonymous IDs, whether each player is connected, the moves and the position, and the times they were made.',
            'Anyone who knows the room code can see the room while it exists; rooms are not listed anywhere.',
            'Like any internet service, Google receives your device\'s IP address when it connects.',
          ],
        },
        {
          h: 'How long online data is kept',
          p: [
            'Rooms are deleted automatically: a room nobody joined as soon as its creator leaves it (at the latest after 2 hours), a finished game after 1 hour, and a game without a move for 24 hours. The cleanup runs once a day, so a room can remain up to a day longer. Leaving a room removes your seat at once.',
            'The anonymous ID stays in Firebase Authentication. It is not linked to you or to anything else once the rooms are gone, and it is not used for any other purpose.',
          ],
        },
        {
          h: 'Service providers',
          list: [
            'Google (Firebase): Google Ireland Limited for users in the EEA and Switzerland, Google LLC elsewhere. Google processes the online data on our behalf under the Firebase data processing terms. Data may be processed outside your country, including in the USA, with the safeguards required by EU law (standard contractual clauses).',
            'GitHub (website only): the website is hosted on GitHub Pages. GitHub records visitors\' IP addresses to operate and protect the service.',
            'Apple (iOS app only): the app is distributed through the App Store. Apple shares usage and crash statistics with developers only if you allowed it in your device settings, and only without identifying you.',
          ],
        },
        {
          h: 'Legal basis (GDPR)',
          p: [
            'Online play is processed because you ask for it (Art. 6(1)(b) GDPR); connection data such as the IP address, for the legitimate interest of running a secure service (Art. 6(1)(f) GDPR). Data that stays on your device is not processed by us.',
          ],
        },
        {
          h: 'Children',
          p: [
            'The games are for all ages. The app does not ask for personal data and has no chat; the only free text is the player name, so please choose a nickname rather than your real name.',
          ],
        },
        {
          h: 'Your rights',
          p: [
            'You may ask for access to your data, its correction or deletion, restrict or object to its processing, and complain to a data protection authority.',
            'The app has no accounts, so we cannot tell who is behind an anonymous ID. To remove online data at once, leave the room, or send us the room code. Data on your device is yours to delete: delete the app or the website\'s data.',
          ],
        },
        {
          h: 'Changes',
          p: ['If this policy changes, the new version appears here with a new date.'],
        },
      ],
    },
    support: {
      title: 'Support',
      intro: ['InTraGames: traditional strategy games from around the world. Play against the computer, with a friend at one screen, or online.'],
      sections: [
        {
          h: 'How do I play online?',
          p: ['Open a game, choose Online, then Create room. Send the code or the link to your opponent: the link opens the game with the code already filled in; with the code alone they choose Online, then Join room, and enter it. Online play needs an internet connection; everything else works offline.'],
        },
        {
          h: 'My opponent lost the connection',
          p: ['When they come back to the room, the game continues where it stopped. A game without a move for 24 hours is removed.'],
        },
        {
          h: 'Where are my statistics?',
          p: ['On this device only. Deleting the app erases them.'],
        },
        {
          h: 'How do I change the language or the theme?',
          p: ['Open Settings with the button at the top right.'],
        },
        {
          h: 'I think a rule is wrong',
          p: ['The rules follow traditional sources; where the app adds a rule of its own, the rules say so. Write to us with the game and, if you can, the position, and we will check it.'],
        },
      ],
    },
  },

  ru: {
    links: { privacy: 'Политика конфиденциальности', support: 'Поддержка' },
    updated: 'Обновлено',
    contact: {
      h: 'Связь',
      controller: 'Ответственный за приложение:',
      email: 'Эл. почта:',
      issues: 'Или создайте обращение (issue) на GitHub:',
    },
    privacy: {
      title: 'Политика конфиденциальности',
      intro: [
        'InTraGames — собрание традиционных интеллектуальных игр, доступное как сайт и как приложение для iOS. В нём нет рекламы, аналитики и отслеживания, и оно никогда не спрашивает ваше имя, адрес почты или аккаунт.',
        'Здесь описано, какие немногие данные обрабатывает приложение, где и как долго.',
      ],
      sections: [
        {
          h: 'Что хранится на вашем устройстве',
          p: ['Следующие данные приложение хранит только на вашем устройстве. Они никуда не передаются, а удаление приложения (или данных этого сайта в браузере) стирает их:'],
          list: [
            'настройки: язык, тема, звук, уровень компьютерного соперника;',
            'имя игрока, которое вы ввели для онлайн-игры;',
            'начатая партия (список ходов) и ваша статистика;',
            'во время онлайн-игры — код комнаты и ваше место, чтобы партию можно было продолжить после перезагрузки.',
          ],
        },
        {
          h: 'Онлайн-игра',
          p: [
            'Приложение подключается к Google Firebase только когда вы создаёте онлайн-комнату или входите в неё. Игра с компьютером или вдвоём на одном экране никуда ничего не отправляет.',
          ],
          list: [
            'Firebase Authentication выдаёт устройству случайный анонимный идентификатор. В нём нет имени, адреса почты или номера телефона.',
            'Комната хранится в Firebase Realtime Database: код комнаты, имена, которые ввели оба игрока, их анонимные идентификаторы, подключён ли каждый игрок, ходы и позиция, а также время ходов.',
            'Комнату может увидеть любой, кто знает её код, пока она существует; комнаты нигде не публикуются списком.',
            'Как и любой интернет-сервис, Google получает IP-адрес вашего устройства при подключении.',
          ],
        },
        {
          h: 'Как долго хранятся онлайн-данные',
          p: [
            'Комнаты удаляются автоматически: комната, в которую никто не вошёл, — как только создатель её покидает (не позже чем через 2 часа), законченная партия — через 1 час, партия без ходов — через 24 часа. Очистка запускается раз в сутки, поэтому комната может храниться до суток дольше. При выходе из комнаты ваше место удаляется сразу.',
            'Анонимный идентификатор остаётся в Firebase Authentication. После удаления комнат он ни с вами, ни с чем-либо ещё не связан и ни для чего другого не используется.',
          ],
        },
        {
          h: 'Поставщики услуг',
          list: [
            'Google (Firebase): Google Ireland Limited для пользователей в ЕЭЗ и Швейцарии, Google LLC в остальных странах. Google обрабатывает онлайн-данные по нашему поручению на условиях обработки данных Firebase. Данные могут обрабатываться за пределами вашей страны, в том числе в США, с гарантиями, которых требует право ЕС (стандартные договорные условия).',
            'GitHub (только сайт): сайт размещён на GitHub Pages. GitHub записывает IP-адреса посетителей, чтобы обеспечивать работу и защиту сервиса.',
            'Apple (только приложение для iOS): приложение распространяется через App Store. Apple передаёт разработчикам статистику использования и сбоев только если вы разрешили это в настройках устройства, и только без данных, по которым вас можно узнать.',
          ],
        },
        {
          h: 'Правовое основание (GDPR)',
          p: [
            'Данные онлайн-игры обрабатываются, потому что вы сами о ней просите (ст. 6(1)(b) GDPR); данные подключения, такие как IP-адрес, — в законном интересе обеспечить безопасную работу сервиса (ст. 6(1)(f) GDPR). Данные, которые остаются на вашем устройстве, мы не обрабатываем.',
          ],
        },
        {
          h: 'Дети',
          p: [
            'Игры подходят для любого возраста. Приложение не спрашивает личные данные, в нём нет чата; единственный свободный текст — имя игрока, поэтому лучше выбрать псевдоним, а не настоящее имя.',
          ],
        },
        {
          h: 'Ваши права',
          p: [
            'Вы можете запросить доступ к своим данным, их исправление или удаление, ограничить их обработку или возразить против неё, а также подать жалобу в орган по защите данных.',
            'В приложении нет аккаунтов, поэтому мы не можем узнать, кто стоит за анонимным идентификатором. Чтобы сразу удалить онлайн-данные, выйдите из комнаты или пришлите нам её код. Данные на устройстве вы удаляете сами: удалите приложение или данные сайта.',
          ],
        },
        {
          h: 'Изменения',
          p: ['Если политика изменится, новая версия появится здесь с новой датой.'],
        },
      ],
    },
    support: {
      title: 'Поддержка',
      intro: ['InTraGames — традиционные интеллектуальные игры разных регионов мира. Играйте с компьютером, вдвоём на одном экране или онлайн.'],
      sections: [
        {
          h: 'Как играть онлайн?',
          p: ['Откройте игру, выберите «Онлайн», затем «Создать комнату». Отправьте сопернику код или ссылку: ссылка откроет игру с уже введённым кодом, а с одним кодом он выбирает «Онлайн», затем «Войти в комнату» и вводит его. Для онлайн-игры нужен интернет, всё остальное работает без сети.'],
        },
        {
          h: 'У соперника пропала связь',
          p: ['Когда он вернётся в комнату, партия продолжится с того же места. Партия без ходов удаляется через 24 часа.'],
        },
        {
          h: 'Где моя статистика?',
          p: ['Только на этом устройстве. При удалении приложения она стирается.'],
        },
        {
          h: 'Как сменить язык или тему?',
          p: ['Откройте настройки кнопкой справа вверху.'],
        },
        {
          h: 'Кажется, правило неверное',
          p: ['Правила следуют традиционным источникам; если приложение добавляет своё правило, в правилах это сказано. Напишите нам, о какой игре речь, и, если можете, опишите позицию — мы проверим.'],
        },
      ],
    },
  },

  de: {
    links: { privacy: 'Datenschutzerklärung', support: 'Hilfe' },
    updated: 'Stand',
    contact: {
      h: 'Kontakt',
      controller: 'Verantwortlich für diese App:',
      email: 'E-Mail:',
      issues: 'Oder eröffne ein Issue auf GitHub:',
    },
    privacy: {
      title: 'Datenschutzerklärung',
      intro: [
        'InTraGames ist eine Sammlung traditioneller Strategiespiele, als Website und als iOS-App. Es gibt keine Werbung, keine Analyse und kein Tracking, und die App fragt nie nach deinem Namen, deiner E-Mail-Adresse oder einem Konto.',
        'Hier steht, welche wenigen Daten die App verarbeitet, wo und wie lange.',
      ],
      sections: [
        {
          h: 'Auf deinem Gerät gespeichert',
          p: ['Folgendes speichert die App nur auf deinem Gerät. Es verlässt das Gerät nie; wenn du die App (oder die Daten dieser Website im Browser) löschst, ist es gelöscht:'],
          list: [
            'deine Einstellungen: Sprache, Design, Ton, die Stärke des Computergegners;',
            'der Spielername, den du für Online-Spiele eingegeben hast;',
            'das laufende Spiel (seine Zugliste) und deine Statistik;',
            'während eines Online-Spiels der Raumcode und dein Platz, damit das Spiel nach einem Neuladen weitergeht.',
          ],
        },
        {
          h: 'Online spielen',
          p: [
            'Nur wenn du einen Online-Raum eröffnest oder betrittst, verbindet sich die App mit Google Firebase. Spiele gegen den Computer oder zu zweit an einem Bildschirm senden nichts.',
          ],
          list: [
            'Firebase Authentication gibt deinem Gerät eine zufällige anonyme Kennung. Sie enthält keinen Namen, keine E-Mail-Adresse und keine Telefonnummer.',
            'Der Raum wird in der Firebase Realtime Database gespeichert: der Raumcode, die Namen, die beide Spieler eingegeben haben, ihre anonymen Kennungen, ob jeder Spieler verbunden ist, die Züge und die Stellung sowie die Zeitpunkte.',
            'Wer den Raumcode kennt, kann den Raum sehen, solange es ihn gibt; Räume werden nirgends aufgelistet.',
            'Wie jeder Internetdienst erhält Google beim Verbinden die IP-Adresse deines Geräts.',
          ],
        },
        {
          h: 'Wie lange Online-Daten bleiben',
          p: [
            'Räume werden automatisch gelöscht: ein Raum, den niemand betreten hat, sobald sein Ersteller ihn verlässt (spätestens nach 2 Stunden), ein beendetes Spiel nach 1 Stunde und ein Spiel ohne Zug nach 24 Stunden. Die Bereinigung läuft einmal am Tag, daher kann ein Raum bis zu einem Tag länger bleiben. Wenn du einen Raum verlässt, wird dein Platz sofort gelöscht.',
            'Die anonyme Kennung bleibt in Firebase Authentication. Sobald die Räume gelöscht sind, ist sie weder mit dir noch mit etwas anderem verknüpft und wird für nichts anderes verwendet.',
          ],
        },
        {
          h: 'Dienstleister',
          list: [
            'Google (Firebase): Google Ireland Limited für Nutzer im EWR und in der Schweiz, sonst Google LLC. Google verarbeitet die Online-Daten in unserem Auftrag nach den Firebase-Bedingungen zur Datenverarbeitung. Daten können außerhalb deines Landes verarbeitet werden, auch in den USA, mit den vom EU-Recht verlangten Garantien (Standardvertragsklauseln).',
            'GitHub (nur Website): Die Website liegt auf GitHub Pages. GitHub speichert die IP-Adressen der Besucher, um den Dienst zu betreiben und zu schützen.',
            'Apple (nur iOS-App): Die App wird über den App Store verteilt. Apple teilt Nutzungs- und Absturzstatistiken mit Entwicklern nur, wenn du es in den Geräteeinstellungen erlaubt hast, und nur ohne dich zu identifizieren.',
          ],
        },
        {
          h: 'Rechtsgrundlage (DSGVO)',
          p: [
            'Das Online-Spiel wird verarbeitet, weil du es anforderst (Art. 6 Abs. 1 lit. b DSGVO); Verbindungsdaten wie die IP-Adresse aufgrund des berechtigten Interesses an einem sicheren Betrieb (Art. 6 Abs. 1 lit. f DSGVO). Daten, die auf deinem Gerät bleiben, verarbeiten wir nicht.',
          ],
        },
        {
          h: 'Kinder',
          p: [
            'Die Spiele sind für jedes Alter. Die App fragt nicht nach persönlichen Daten und hat keinen Chat; der einzige freie Text ist der Spielername, wähle also besser einen Spitznamen als deinen echten Namen.',
          ],
        },
        {
          h: 'Deine Rechte',
          p: [
            'Du kannst Auskunft über deine Daten, ihre Berichtigung oder Löschung verlangen, ihre Verarbeitung einschränken lassen oder ihr widersprechen und dich bei einer Datenschutzbehörde beschweren.',
            'Die App hat keine Konten, daher können wir nicht wissen, wer hinter einer anonymen Kennung steht. Um Online-Daten sofort zu entfernen, verlasse den Raum oder schick uns den Raumcode. Die Daten auf deinem Gerät löschst du selbst: Lösche die App oder die Daten der Website.',
          ],
        },
        {
          h: 'Änderungen',
          p: ['Ändert sich diese Erklärung, steht die neue Fassung hier mit neuem Datum.'],
        },
      ],
    },
    support: {
      title: 'Hilfe',
      intro: ['InTraGames: traditionelle Strategiespiele aus aller Welt. Spiel gegen den Computer, zu zweit an einem Bildschirm oder online.'],
      sections: [
        {
          h: 'Wie spiele ich online?',
          p: ['Öffne ein Spiel, wähle „Online“, dann „Raum erstellen“. Schick deinem Gegner den Code oder den Link: Der Link öffnet das Spiel mit dem Code schon eingetragen; mit dem Code allein wählt er „Online“, dann „Raum beitreten“, und gibt ihn ein. Online spielen braucht eine Internetverbindung; alles andere geht auch offline.'],
        },
        {
          h: 'Mein Gegner hat die Verbindung verloren',
          p: ['Kommt er in den Raum zurück, geht das Spiel dort weiter, wo es stand. Ein Spiel ohne Zug wird nach 24 Stunden gelöscht.'],
        },
        {
          h: 'Wo ist meine Statistik?',
          p: ['Nur auf diesem Gerät. Wenn du die App löschst, ist sie gelöscht.'],
        },
        {
          h: 'Wie ändere ich Sprache oder Design?',
          p: ['Öffne die Einstellungen mit dem Knopf oben rechts.'],
        },
        {
          h: 'Eine Regel scheint falsch zu sein',
          p: ['Die Regeln folgen traditionellen Quellen; wo die App eine eigene Regel ergänzt, steht das in den Regeln. Schreib uns, um welches Spiel es geht und wenn möglich die Stellung, dann prüfen wir es.'],
        },
      ],
    },
  },
};
