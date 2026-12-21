/**
 * Texts of the app around the games: navigation, settings, catalog, "Playing now", statistics.
 * (Texts inside a game page live in src/i18n.js; each game's own texts in games/<slug>/i18n.js.)
 * A new language: add a block here with the same keys, in src/i18n.js and in every game, and its name to LANGUAGES.
 */

/** Every interface language: its own name, and how each interface language calls it. */
export const LANGUAGES = {
  ru: { native: 'Русский', in: { ru: 'русский', en: 'Russian', de: 'Russisch' } },
  en: { native: 'English', in: { ru: 'английский', en: 'English', de: 'Englisch' } },
  de: { native: 'Deutsch', in: { ru: 'немецкий', en: 'German', de: 'Deutsch' } },
};

const levelNames = {
  ru: { easy: 'Новичок', medium: 'Игрок', hard: 'Мастер' },
  en: { easy: 'Beginner', medium: 'Player', hard: 'Master' },
  de: { easy: 'Anfänger', medium: 'Spieler', hard: 'Meister' },
};

export const appText = {
  ru: {
    tabs: { games: 'Игры', playing: 'Сейчас играю', stats: 'Статистика' },
    sections: 'Разделы',
    hasGame: 'Есть начатая партия',
    settings: {
      open: 'Настройки: тема и язык', title: 'Настройки', theme: 'Тема', language: 'Язык', close: 'Закрыть',
      themes: { system: 'Как на устройстве', light: 'Светлая', dark: 'Тёмная' },
      systemNote: '«Как на устройстве» — тема меняется вместе с настройкой телефона.',
      moreLanguages: 'Сейчас доступны три языка. Новые будут появляться с обновлениями.',
    },
    catalog: {
      title: 'Игры',
      lead: 'Традиционные интеллектуальные игры разных регионов мира. Играйте с компьютером, вдвоём на одном экране или онлайн.',
      play: 'Играть', rules: 'Правила', about: 'Про игру', players: (p) => `${p} игрока`,
      difficulty: ['легко', 'средне', 'сложно'],
      minutes: (d) => d.replace('min', 'мин'),
      filters: {
        title: 'Фильтры', region: 'Регион', type: 'Тип игры', length: 'Длительность', level: 'Сложность', any: 'Все',
        reset: 'Сбросить', shown: (n, total) => `Показано: ${n} из ${total}`, empty: 'Нет игр с такими фильтрами.',
        values: {
          region: { asia: 'Азия', africa: 'Африка', europe: 'Европа', oceania: 'Океания', americas: 'Америка' },
          type: { sowing: 'Манкала', capture: 'Взятие', hunt: 'Охота', alignment: 'Выстроить ряд', blocking: 'Блокировка', race: 'Гонка', war: 'Война', position: 'Позиционная' },
          length: { short: 'До 15 минут', medium: '15–25 минут', long: 'Дольше 25 минут' },
          level: { 1: 'Легко', 2: 'Средне', 3: 'Сложно' },
        },
      },
    },
    current: {
      unfinished: 'Партия не закончена', resume: 'Продолжить партию',
      mode: { ai: (level) => `С компьютером · ${levelNames.ru[level]}`, pvp: 'Вдвоём на одном экране', online: (code) => `Онлайн · комната ${code}` },
      yourTurn: 'ваш ход',
    },
    playing: {
      title: 'Сейчас играю', started: (when) => `начата ${when}`, moves: 'ходов', resume: 'Продолжить',
      resign: 'Сдаться', leave: 'Выйти из комнаты', rules: 'Правила', cancel: 'Отмена',
      confirmResign: 'Сдаться? Партия будет засчитана как поражение.',
      confirmLeave: 'Выйти из комнаты? Соперник увидит, что вы ушли.',
      note: 'Одновременно идёт одна партия: с компьютером, вдвоём или онлайн. Она сохраняется на этом устройстве и ждёт вас даже после закрытия приложения.',
      emptyTitle: 'Сейчас партии нет', emptyText: 'Выберите игру — начатая партия появится здесь, и её можно будет продолжить в любой момент.', toCatalog: 'К играм',
      score: 'счёт',
    },
    stats: {
      title: 'Статистика', filters: { all: 'Все', ai: 'Против ИИ', online: 'Онлайн' },
      games: 'партий', wins: 'побед', losses: 'поражений', draws: 'ничьих',
      legendWins: 'победы', legendLosses: 'поражения', legendDraws: 'ничьи',
      best: (level) => `Лучший результат: победа над уровнем «${levelNames.ru[level]}»`,
      unfinished: (n) => `Недоиграно: ${n}`,
      pvp: (n) => `Партии вдвоём на одном экране в победы и поражения не входят: непонятно, чьи они. Сыграно вдвоём: ${n}.`,
      local: 'Статистика хранится на этом устройстве, без регистрации.',
      later: 'Позже: аккаунт, чтобы перенести её на другой телефон и играть онлайн с рейтингом.',
      empty: 'Здесь появятся ваши результаты, когда вы доиграете первую партию.',
    },
    replace: {
      title: (game) => `Начать игру «${game}»?`,
      local: (game, moves) => `Партия «${game}» ещё не закончена (ходов: ${moves}). Если начать новую игру, она завершится и попадёт в статистику как недоигранная.`,
      online: (game) => `Вы играете онлайн в игру «${game}». Если начать новую, вы выйдете из комнаты, и соперник увидит, что вы ушли.`,
      start: () => 'Начать новую игру', back: (game) => `Вернуться к игре «${game}»`,
    },
  },
  en: {
    tabs: { games: 'Games', playing: 'Playing now', stats: 'Statistics' },
    sections: 'Sections',
    hasGame: 'A game is in progress',
    settings: {
      open: 'Settings: theme and language', title: 'Settings', theme: 'Theme', language: 'Language', close: 'Close',
      themes: { system: 'Same as device', light: 'Light', dark: 'Dark' },
      systemNote: '“Same as device” follows your phone\'s setting.',
      moreLanguages: 'Three languages for now. More will come with updates.',
    },
    catalog: {
      title: 'Games',
      lead: 'Traditional strategy games from many regions of the world. Play the computer, a friend on the same screen, or someone online.',
      play: 'Play', rules: 'Rules', about: 'About', players: (p) => `${p} players`,
      difficulty: ['easy', 'medium', 'hard'],
      minutes: (d) => d,
      filters: {
        title: 'Filters', region: 'Region', type: 'Kind of game', length: 'Length', level: 'Difficulty', any: 'All',
        reset: 'Reset', shown: (n, total) => `Showing ${n} of ${total}`, empty: 'No games match these filters.',
        values: {
          region: { asia: 'Asia', africa: 'Africa', europe: 'Europe', oceania: 'Oceania', americas: 'Americas' },
          type: { sowing: 'Mancala', capture: 'Capture', hunt: 'Hunt', alignment: 'Make a row', blocking: 'Blocking', race: 'Race', war: 'War game', position: 'Positional' },
          length: { short: 'Up to 15 minutes', medium: '15–25 minutes', long: 'Over 25 minutes' },
          level: { 1: 'Easy', 2: 'Medium', 3: 'Hard' },
        },
      },
    },
    current: {
      unfinished: 'Game in progress', resume: 'Continue the game',
      mode: { ai: (level) => `Against the computer · ${levelNames.en[level]}`, pvp: 'Two players, one screen', online: (code) => `Online · room ${code}` },
      yourTurn: 'your turn',
    },
    playing: {
      title: 'Playing now', started: (when) => `started ${when}`, moves: 'moves', resume: 'Continue',
      resign: 'Resign', leave: 'Leave the room', rules: 'Rules', cancel: 'Cancel',
      confirmResign: 'Resign? The game counts as a loss.',
      confirmLeave: 'Leave the room? Your opponent will see that you left.',
      note: 'One game at a time: against the computer, two players or online. It is saved on this device and waits for you even after the app is closed.',
      emptyTitle: 'No game in progress', emptyText: 'Pick a game: once you start, it shows up here and you can come back to it any time.', toCatalog: 'To the games',
      score: 'score',
    },
    stats: {
      title: 'Statistics', filters: { all: 'All', ai: 'Computer', online: 'Online' },
      games: 'games', wins: 'wins', losses: 'losses', draws: 'draws',
      legendWins: 'wins', legendLosses: 'losses', legendDraws: 'draws',
      best: (level) => `Best: beat the “${levelNames.en[level]}” level`,
      unfinished: (n) => `Unfinished: ${n}`,
      pvp: (n) => `Games of two people on one screen are not counted as wins or losses: whose would they be? Played that way: ${n}.`,
      local: 'Your statistics are kept on this device, no account needed.',
      later: 'Later: an account to take them to another phone and to play online with a rating.',
      empty: 'Your results appear here once you finish your first game.',
    },
    replace: {
      title: (game) => `Start ${game}?`,
      local: (game, moves) => `Your game of ${game} is not finished (${moves} moves). Starting a new game ends it, and it counts as unfinished.`,
      online: (game) => `You are playing ${game} online. Starting a new game takes you out of the room, and your opponent will see that you left.`,
      start: (game) => `Start ${game}`, back: (game) => `Back to ${game}`,
    },
  },
  de: {
    tabs: { games: 'Spiele', playing: 'Aktuelle Partie', stats: 'Statistik' },
    sections: 'Bereiche',
    hasGame: 'Eine Partie läuft',
    settings: {
      open: 'Einstellungen: Design und Sprache', title: 'Einstellungen', theme: 'Design', language: 'Sprache', close: 'Schließen',
      themes: { system: 'Wie das Gerät', light: 'Hell', dark: 'Dunkel' },
      systemNote: '„Wie das Gerät“ folgt der Einstellung deines Telefons.',
      moreLanguages: 'Derzeit drei Sprachen. Weitere kommen mit Updates.',
    },
    catalog: {
      title: 'Spiele',
      lead: 'Traditionelle Denkspiele aus vielen Regionen der Welt. Gegen den Computer, zu zweit an einem Bildschirm oder online.',
      play: 'Spielen', rules: 'Regeln', about: 'Über das Spiel', players: (p) => `${p} Spieler`,
      difficulty: ['leicht', 'mittel', 'schwer'],
      minutes: (d) => d.replace('min', 'Min.'),
      filters: {
        title: 'Filter', region: 'Region', type: 'Spielart', length: 'Dauer', level: 'Schwierigkeit', any: 'Alle',
        reset: 'Zurücksetzen', shown: (n, total) => `${n} von ${total} Spielen`, empty: 'Keine Spiele passen zu diesen Filtern.',
        values: {
          region: { asia: 'Asien', africa: 'Afrika', europe: 'Europa', oceania: 'Ozeanien', americas: 'Amerika' },
          type: { sowing: 'Mancala', capture: 'Schlagspiel', hunt: 'Jagdspiel', alignment: 'Reihenspiel', blocking: 'Blockadespiel', race: 'Wettlaufspiel', war: 'Kriegsspiel', position: 'Stellungsspiel' },
          length: { short: 'Bis 15 Minuten', medium: '15–25 Minuten', long: 'Über 25 Minuten' },
          level: { 1: 'Leicht', 2: 'Mittel', 3: 'Schwer' },
        },
      },
    },
    current: {
      unfinished: 'Partie nicht beendet', resume: 'Partie fortsetzen',
      mode: { ai: (level) => `Gegen den Computer · ${levelNames.de[level]}`, pvp: 'Zu zweit an einem Bildschirm', online: (code) => `Online · Raum ${code}` },
      yourTurn: 'du bist dran',
    },
    playing: {
      title: 'Aktuelle Partie', started: (when) => `begonnen ${when}`, moves: 'Züge', resume: 'Fortsetzen',
      resign: 'Aufgeben', leave: 'Raum verlassen', rules: 'Regeln', cancel: 'Abbrechen',
      confirmResign: 'Aufgeben? Die Partie zählt als verloren.',
      confirmLeave: 'Raum verlassen? Dein Gegner sieht, dass du gegangen bist.',
      note: 'Es läuft immer eine Partie: gegen den Computer, zu zweit oder online. Sie wird auf diesem Gerät gespeichert und wartet auch nach dem Schließen der App.',
      emptyTitle: 'Keine laufende Partie', emptyText: 'Wähle ein Spiel: Sobald du anfängst, erscheint die Partie hier, und du kannst jederzeit weiterspielen.', toCatalog: 'Zu den Spielen',
      score: 'Stand',
    },
    stats: {
      title: 'Statistik', filters: { all: 'Alle', ai: 'Computer', online: 'Online' },
      games: 'Partien', wins: 'Siege', losses: 'Niederlagen', draws: 'Remis',
      legendWins: 'Siege', legendLosses: 'Niederlagen', legendDraws: 'Remis',
      best: (level) => `Bestes Ergebnis: Sieg gegen „${levelNames.de[level]}“`,
      unfinished: (n) => `Nicht beendet: ${n}`,
      pvp: (n) => `Partien zu zweit an einem Bildschirm zählen nicht als Sieg oder Niederlage: Wessen wäre er? So gespielt: ${n}.`,
      local: 'Die Statistik bleibt auf diesem Gerät, ohne Konto.',
      later: 'Später: ein Konto, um sie auf ein anderes Telefon mitzunehmen und online mit Wertung zu spielen.',
      empty: 'Hier erscheinen deine Ergebnisse, sobald du die erste Partie beendet hast.',
    },
    replace: {
      title: (game) => `${game} beginnen?`,
      local: (game, moves) => `Die Partie „${game}“ ist nicht beendet (${moves} Züge). Eine neue Partie beendet sie, und sie zählt als nicht beendet.`,
      online: (game) => `Du spielst ${game} online. Eine neue Partie bringt dich aus dem Raum, und dein Gegner sieht, dass du gegangen bist.`,
      start: (game) => `${game} beginnen`, back: (game) => `Zurück zu ${game}`,
    },
  },
};

/** The game's name in the interface language. */
export const gameTitle = (meta, lang) => (lang === 'ru' ? meta.titleRu : lang === 'de' ? meta.titleDe : meta.title) ?? meta.title;
export const gameRegion = (meta, lang) => (lang === 'ru' ? meta.originRu : lang === 'de' ? meta.originDe : meta.origin) ?? meta.origin;
