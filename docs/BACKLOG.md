# Backlog

Ideas and decisions that are agreed but not scheduled yet. When one is taken up it moves into a branch and out of this file.

## Games
- **Next 30 games (plan of 2026-12-19, kept by the owner as "InTraGames: стратегия запуска следующих 30 игр", with a rules specification
  per game).** Four waves: 1) 13 games on the current engine, 2) 7 games that need piece kinds, special squares, a 4-row pit board and
  a hex field, 3) 4 two-player chance games (fair dice online: commit-reveal per throw; **the platform is done**, 2026-12-21: `src/fair.js`,
  `chance(state)`, see ARCHITECTURE.md), 4) 6 games for 3-4 players. One game per branch and per pull request, in the order of the plan.
  **Done: 24 of 30, waves 1-3 complete** (wave 3: 21 Royal Game of Ur and 22 Senet on 2026-12-21, 23 Tâb and 24 Sáhkku on 2026-12-22).
  **Next: wave 4, games 25-30, six games for 3-4 players:** Yut-nori, Chaukhabara, Puluc, Patolli, Zón al, Chaturaji (order and exact
  rules per the plan). Each needs seats 2 and 3 in `database.rules.json` and the transports, and a search for 3-4 sides in the computer
  player (see "Computer player"). The first three can ship first for two players. Check every rule and the board size against the
  named source before the first commit; a reconstructed game is marked as such on its card.
- **Sources still to check for wave 3:** the rules of Ur, Senet, Tâb and Sáhkku are partly reconstructed; the disputed points are named
  on each game's card and wait for a comparison with the sources.
- Games where the app chose a rule of its own: see "a rule of this app" in each game's rules text. The Toguz Korgool tuz is automatic
  (decided 2026-12-20; the text says "it becomes your Tuz").
- **Traditional (historical) Mangala** as a second variant next to the modern tournament rules: capture when the last
  stone makes a pit 2 or 4, chain backwards, captures on both sides (sources: Wikipedia "Mangala (game)", WikiManqala).
  Needs a variant switch in the game page (same board, different logic module).
- Yut-nori (East Asia, a race with stick throws; fair throws are ready, it is in wave 4). Seega (North Africa) is postponed: its custodian capture repeats Hnefatafl's.
- Hnefatafl: measure the strength of the "Master" level (long games did not fit the time budget of the last check).

## Computer player
- **Strength and 3-4 sides.** Wave 3 was checked only against a random player, not for strength. Wave 4 needs a search for several
  sides (for example max^n or paranoid) and a strength check for the new games.
- **Explaining the computer's moves on a question-mark button.** The engine exists (`src/ai/explain.js`, `src/ai/explainText.js`, texts in
  en/ru/de, tests in `explain.test.js`), but the always-visible card above the board and the line under every move in the history were
  too noisy, so they are hidden behind `EXPLAIN_AI_MOVES` in `src/features.js` (off since 2026-12-21; the reasons are still computed
  and kept with each history line). Wanted: a "?" button by the computer's last move (or on a history line) that opens the explanation
  on request, then remove the checkbox and the switch. The computer's 1.2 s pause per move stays.

## Platform
- ~~**Подумать: остаточный риск честного жребия**~~ **Сделано 2026-12-22**: шахматные часы на игрока по длине партии (10/15/20/30 мин), 2 минуты на возвращение
  после отключения, техническое поражение, сдача кнопкой «Выйти из комнаты». Время везде берётся с сервера базы (`now` в правилах). Модель угроз: SECURITY.md,
  "Time: chess clocks and leaving a game". Что осталось: серверная проверка (Cloud Function, тариф Blaze) и рейтинг (сейчас итог партии считают честные клиенты, а не сервер);
  кнопки "предложить ничью" и "пауза" нет.
- **Fair throws, what is left** (platform done 2026-12-21, see SECURITY.md "Fair throws"): (1) ~~the computer player needs expectimax at a throw~~ done with the first chance game: `chooseMove` takes `chance` in its rules and
  averages at a throw (`src/ai/search.js`); (2) ~~the stalling of a player (never showing a value, never writing the throw)~~ done 2026-12-22: the chess clock and the two minutes to come back make a stall a loss; (3) wave 4 (3-4 players): seats 2 and 3 in `database.rules.json`
  and the transports, the check and the driver already take any number of seats; (4) the look of the dice or sticks and a throw animation belong to each game's board.
- **GameShell and the React Compiler rules** (eslint-plugin-react-hooks 7.1): 6 warnings in `GameShell.jsx` (setState
  inside effects, refs read during render, `Date.now()` in render). They work today; rework them (derive state instead of
  syncing it, move ref updates into effects) and then turn the three rules back into errors in `eslint.config.js`.
- **Settings**: move the sound switch from the game page into Settings.
- **More interface languages**: Kazakh, Kyrgyz, Turkish (fonts already cover their letters; each needs a native-speaker check).
- Accounts and online rating: Firebase anonymous auth can be linked to a real account later (keeps the uid and stats).
  App Store rules: account deletion inside the app; Sign in with Apple if any other social login is offered.
- Rematch in online games. (Resign is done 2026-12-22: *Leave room* in a running game writes the loss first, through `forfeit/<seat>` in the rules; a separate "Resign" button that keeps you in the room is still open.)

## iOS / Android
- **Before the App Store submission: contacts in the privacy policy and support page.** Fill in `CONTACT.email` (a support
  address, can be a separate one for the app) and `CONTACT.controller` (name of the person responsible, required by the GDPR)
  in `src/legal/texts.js`, and use the same email in App Store Connect. Until then the only contact is GitHub Issues, which
  needs a GitHub account. Details: [APP_STORE.md](APP_STORE.md).
- **React Native version** (decided 2026-12-19): launch on the App Store with Capacitor first; then build a React Native app in this
  repository that reuses the game logic, the AI and the online layer unchanged (`src/games`, `src/ai`, `src/online`) and has
  its own native UI. Release it as an update of the same app (same bundle ID) once it matches the current one; Android comes
  with it. Main risk: the AI needs its own thread (no Web Worker; Hermes is slower than a browser engine).

## Sharing
- "Share invite" button using the system share sheet (navigator.share) next to "Copy link".

