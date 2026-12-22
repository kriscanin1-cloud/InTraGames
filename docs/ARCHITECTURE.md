# Architecture

## Principle

A game is a folder. Rules are pure functions. Everything else (catalog entry, route, lazy loading, board, online play, rules dialog, tests) is derived from that folder.

```
src/games/<slug>/
  meta.js          catalog entry (required)                     -> home page + catalog
  logic.js         pure rules                                   -> AI, hot-seat, online, tests
  i18n.js          { en, ru, de } rules text and captions
  about.js         "About the game": history, meaning, cultural context (en/ru/de) + sources   -> About dialog, loaded on demand
  rulesVisuals.js  illustrations as data
  GamePage.jsx     createPitGame({ prefix, translations, logic, rulesVisuals })   (~5 lines)
```

A folder that has only `meta.js` appears in the catalog as "coming soon".

## Add a game in about an hour

```bash
npm run new-game -- bao "Bao"      # scaffolds a working placeholder game; npm test already passes
```

1. Edit `logic.js` and implement the real rules. Keep `applyMove(state, move) -> { newState, meta }` pure (no randomness, no mutation; a throw of dice is a move too, see "Games with chance").
2. Fill in `meta.js`, `i18n.js` (en/ru/de), `about.js` and `rulesVisuals.js` (one illustration per rules step).
3. Fill in `rulesScenarios.js`: a worked example for each rule you describe (a start position, a move, what must happen). `npm test` replays them against `logic.js`, so the rules text, the illustrations and the real rules cannot drift apart.
4. `npm test`. The contract tests tell you precisely what is wrong. Play it with `npm run dev`.

No edits to the router, the registry, the shell, the database rules, or the online code are needed.

## The logic contract (`src/games/defineGame.js`)

A **move is one integer** (0 to 99999). For a pit game it is the pit index; for a board game the game encodes "from" and "to" in one number (for example `from * 100 + to`). The shell, the online layer and the database rules know nothing else about moves.

| Export | Meaning |
|--------|---------|
| `initialState()` | plain JSON; `currentPlayer: 0, gameOver: false, winner: null` plus whatever the game needs |
| `applyMove(state, move)` | returns `{ newState, meta }`; `meta` drives sound and animation (`captured`, `path`, `newTuz`, ...); for an illegal move return `{ newState: state, meta: { illegal: true } }` |
| `legalMoves(state)` / `isLegalMove(state, move)` | the single source of truth for what the player may do; also used by the AI, the shell and the tests |
| `evaluate(state)` | how good a position is for player 0 (bigger = better for player 0); the only game-specific part of the computer player |
| `aiChooseMove(state, level, rng)` | one line: `chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng)` from `src/ai/search.js` |
| `pitOwner(idx)`, `TOTAL_STONES` | pit family only (`meta.family` omitted or `'pits'`): owner of a pit, and the stone total that is checked for conservation |

A move may be one step of a longer turn: closing a mill in Nine Men's Morris keeps the same player to move with `state.removing`, and the next move is the removal. The shell and the computer player handle this (the player to move is always `state.currentPlayer`). Encode kinds of moves in different number ranges (Nine Men's Morris: place < 100, slide 100-999, remove 1000+; Kōnane: jump `from * 100 + to`, opening removal 10000 + point, "end the sequence" 20000; Fanorona: step 100 + (from * 45 + to) * 3 + kind, stop 99). A sequence that the player may cut short gets a move of its own (`STOP`), which `decodeMove` reports as `{ from: null, to: null }`; `createBoardGame` then shows it as an "End turn" button (`endTurn` in the game's `i18n.js`). A removal is `{ from: null, to, remove: true }` and highlights the piece. A board game sets `family: 'board'` in `meta.js` and exports instead `pieces(state)` (one number per point: 0 empty, 1 = player 0, 2 = player 1) and `decodeMove(move) -> { from, to }` (`from: null` when a piece is placed). It may export `scores(state)`; without it no score is shown. The Firebase Realtime Database drops `null`, empty arrays and empty objects, and turns arrays with holes into objects; state must survive that (use `0`/`-1` for empty cells, never `null`, and never an empty array). The contract test checks this with `findStateHazards` / `firebaseNormalize` from `security.js`.

Why strict purity: the online layer does not trust the other player. Every synced state carries the log of all moves; each client re-plays the log from `initialState()` (`verifySyncedState` in `security.js`) and stops the game if the result differs. That is why `applyMove` must reject every move that is not in `legalMoves` (with `meta.illegal`) and must report `meta.player`.

## Games with chance: dice and throwing sticks (`chance`, `src/fair.js`)

`applyMove` stays pure and deterministic, so a throw is not random inside the rules: it is a **move** that nobody chooses. A game with chance exports one more function:

```js
// null where nobody throws; otherwise the move base + k happens with probability weights[k] / sum(weights)
export const chance = (state) => (state.rolled < 0 ? { base: 10, weights: [1, 4, 6, 4, 1] } : null);  // four sticks: 0..4 marked sides up
```

- At a throw, `legalMoves(state)` is exactly `base .. base + weights.length - 1` (so the contract tests and the log check work unchanged), `meta.player` is the player on turn (the "roller"), and `applyMove` stores the result in the state (`rolled`, `dice`, ...). After the throw the player makes ordinary moves. Several throws in a row (an extra throw after a special result) are just several chance nodes. `chance(state)` must depend on the state only.
- **Online** the result comes from commit-reveal (`src/fair.js`, `src/online/fairPlay.js`, threat model in SECURITY.md): every seat commits to a hash chain when it sits down, the other players show their next value as soon as a throw is due, the roller shows his last and writes the computed result into the move log, and each client re-plays the log and refuses a throw that is not the agreed one (`verifySyncedState(next, rules, known, fair)` with `rules.chance`). The hook `useOnlineGame(..., chance)` does all of it; the screen gets `online.chance` (`{ index, roller, mine, ready, iThrow, base, weights }`) and `online.throwDice()`. `GameShell` shows a **Throw** button (enabled when everyone else has shown their value) and hides the legal moves while a throw is due; nobody picks an outcome from the board.
- **Locally** (two people at one screen, or the computer) `GameShell` draws the throw on the device after a short pause (`localThrow`, `crypto.getRandomValues`); no protocol is needed.
- The board only draws what the state says (the dice or sticks that were thrown); it does not decide anything.
- **The computer player** is expectimax for a game that passes `chance` in the rules of `chooseMove` (`aiChooseMove: chooseMove({ legalMoves, applyMove, evaluate, chance }, ...)`): at a throw the value is the average of the outcomes by `weights`, and a throw costs half a unit of depth. Without `chance` the search would pick the best outcome for itself at a throw. At a throw `chooseMove` itself draws an outcome by its weights (the shell never asks the computer to throw). The reasons of `src/ai/explain.js` are not produced for a game with chance.
- **What the board shows** (`createBoardGame`): a game exports `diceView(state) -> { by, value, faces: [boolean], noMove, due }` and the board draws the last throw under the pieces (`components/board/ThrowDice.jsx`, texts `t.dice`); a throw is a history line `Name · 🎲 n` (`meta.thrown`, `meta.noMove`). A throw after which nothing can move passes the turn at once and is written as "no move", so nobody has to click a pass. Places that only count pieces (the pieces waiting, the pieces home, in Ur) are layout points with `special: 'tray'` and a `pieceText` number.
- **A race with no "own side"** (Senet: both players run the same path) sets `fixedView: true` in its layout, so the board is not turned for the second seat. A game whose view turns shows the sticks as `shape: 'stick'` in `diceView`.
- **Several throws in one turn** (Tâb, Sáhkku: a set of three dice, `owe` counts the dice still to throw): the throws are kept in the state (`pend`, one count per value) until they are played, in any order; `chance(state)` stays non-null while a throw is owed (after a 1, a 4 or a 6), so every throw is a separate move of the log and a separate commit-reveal online. `diceView` may add `pending: [values]`, which `ThrowDice` writes as a second line. A throw that nothing can use is dropped, and when none is left the turn passes. A move that declines the rest of the turn (Tâb's `SKIP`) or throws a set again (Sáhkku's `RETHROW`, after three X) decodes to `to: null` and is the button of the board (`endTurn` text).
- **Take back** with chance (`src/undo.js`): the game goes back to just before the person's last move that was not a throw, with the throw still in the log, so taking back never gives a new throw.
- A game with chance adds `chance` to `createPitGame`/`createBoardGame`'s `logic` (they pass `logic.chance` to the shell); a custom `GamePage` passes `chance={logic.chance}` to `GameShell`.
- Tests: `contract.test.js` runs, for every game that exports `chance`, `checkChanceMoves` (well formed, pure, a throw is exactly the legal moves) and `checkFairGames` (whole games between two clients with commit-reveal through the in-memory backend, which enforces the database rules); both live in `src/fair.testkit.js`, together with `diceRace`, a small fixture game with sticks. `attacks.test.js` plays games without commitments, so for a chance game add the attacks of `src/online/fairPlay.test.js` that apply (a rigged throw, missing or swapped reveals).
- Three or four players (wave 4): the check, the hash and the driver take any number of seats (`anchors` and `reveals` have one entry per seat; all other seats show before the roller). Still to do then: seats 2 and 3 in `database.rules.json` and in the transports, and the roller rule for more than one "other".

## What the contract tests check, for every game folder, automatically

- the catalog entry is complete (titles, origin, three descriptions, difficulty, tags)
- the origin and the descriptions name no present-day country (`modernCountryIn` in `defineGame.js`): games are presented by people, culture, region and era, e.g. "Swahili coast, East Africa", not "Tanzania"
- translations exist in en/ru/de with identical structure, and there is one illustration per rules step
- `about.js` is complete in en/ru/de (same number of sections, a `note`, at least one source, no section over 1600 characters) and names no modern state (`about.test.js`, `MODERN_STATES` in `defineGame.js`)
- initial state is well formed, safe for Firebase, and (pit family) conserves stones
- every rules scenario in `rulesScenarios.js` gives exactly the result it claims
- `applyMove` does not mutate its input (the state is deep-frozen), is deterministic, and is JSON-safe
- 150 random games per game finish, never leave the player without a legal move, conserve stones, and every move passes online verification after a JSON round trip (the way Firebase stores it)
- moves are integers in range; every move outside `legalMoves` is rejected and changes nothing
- a whole game survives the online check after a Firebase round trip, also when several moves arrive at once
- the AI always chooses a legal move

Beyond the contract tests, every game should have its own `logic.test.js` for the rules that the worked examples do not cover (see `src/games/*/logic.test.js`), and a rule that is the app's own decision (a draw after a quiet stretch, who wins when nobody can move) is named "a rule of this app" in the rules text in all three languages. Every game must have a proven upper bound on its length: a counter in the state (`quiet`, plies since a capture or since a stone went into a treasury) ends it, or each move removes something permanently.

## "About the game" (`about.js`)

Every game has a dialog with its history, meaning and cultural context, opened from the catalog (an "About" link on each game's card, without leaving the list), by the "About" button next to "Rules" on the game page, or with `?about=1`. The text is `src/games/<slug>/about.js`:

```js
export default {
  sources: ['Author, title (year): what it was used for'],
  en: { sections: [{ title, text }, ...], note },   // ru and de the same
};
```

- It is **not** part of the game's chunk: `games/aboutRegistry.js` discovers the files and `components/AboutModal.jsx` loads one when the dialog opens. A game without `about.js` simply has no button.
- Paragraphs inside a `text` are separated by a blank line; everything is rendered as text, never as HTML.
- Write about the **people, culture, region and era**, not a modern state: the game is "of the Zuni" or "of the Swahili coast", not "from <country>". `npm test` refuses state names (`about.test.js`).
- `note` says honestly what is known, what is reconstructed and what is disputed. A rule that is only the app's decision is named as such. Do not repeat claims that no source supports (a great age, a famous inventor); say they are unproven instead.
- `sources` lists what the text rests on. A claim should be traceable to one of them.

## Layers

```
registry.js (import.meta.glob)  ->  Catalog / Home (meta)      main.jsx routes (lazy GamePage per game)
                                                |
createPitGame(config)  ->  GameShell  ->  useOnlineGame  ->  OnlineTransport  ->  Firebase RTDB (+ database.rules.json)
   board from rules          modes, score,    game flow         src/online/          security.js: sanitising, room ids, move verification
                             history, sound
```

- **`GameShell`** owns everything that is the same across games: modes (two players, AI, online), score, history, sound, dialogs.
  The game page keeps one row of controls (Rules, About, Settings, New game); the mode, side, level, board view and sound live in the settings sheet (`GameSettings.jsx`), so they take no room on the page.
- **`createPitGame`** renders the two-row board from the rules module (pits per side from `initialState()`, tuz markers if the state has `tuz`).
- **Graph boards** (Mu Torere, Nine Men's Morris, Bagh-Chal, Fanorona, Surakarta, Kōnane; grids such as Hnefatafl are graphs too): `createBoardGame` + `components/board/GraphBoard.jsx`. A game folder adds `layout.js` (`{ size, nodes: [{x, y, label}], edges, center? }`); the same component draws the live board (click a piece, then a highlighted target) and the rules illustrations. `games/scenarioVisual.js` builds an illustration from a worked example in `rulesScenarios.js`, so pictures cannot disagree with the rules. A new board game is: `logic.js`, `layout.js`, `meta.js`, `i18n.js`, `rulesScenarios.js`, `rulesVisuals.js` (with `graphVisual(...)`), a three-line `GamePage.jsx`. Lines with corner loops (Surakarta) are `layout.circuits: [{ route: [{ p, around? }], tone }]`; a capture that travels along them is drawn as a route when `logic.captureRoute(state, move)` exists. A target point holding an enemy piece (capture by replacement) highlights that piece.
- **Kinds of pieces** (`games/pieces.js`): `pieces(state)` gives 0 (empty), 1 and 2 (a plain piece of player 0 / 1), 3 and 4 (a king of player 1 / 0, drawn with a crown), or `kind * 10 + side` for games with several kinds of pieces (Jungle's animals, Makruk's khun, met, khon ...). The game's `layout.js` says how each kind looks: `pieceKinds: { [kind]: { text?, shape?: 'round' | 'triangle' | 'square' | 'hex', crown? } }`, and its `i18n.js` may name them for screen readers (`pieceNames: { [kind]: 'Elephant' }`). A game whose pieces carry a number (Rithmomachia) exports `pieceText(state)`, a short string per point, which is drawn on the piece. The contract test refuses a code that the layout cannot draw, in the starting position and during a game.
- **Special points** (`layout.special: { [point]: kind }`): `throne`, `refuge`, `river`, `trap`, `den`, `rosette`, `castle`, `mountain`, each with its own colour on the live board and in the rules illustrations (`SPECIALS` in `defineGame.js`; an unknown kind fails the contract test).
- **Hexagonal boards** (`games/hexGrid.js`): `hexBoard(rings)` numbers the cells ring by ring from the centre, gives the neighbour in each of six directions (`d` and `(d + 3) % 6` are opposite, so a straight line keeps `d`) and builds the layout (`shape: 'hex'`) that GraphBoard draws as hexagonal cells.
- **Four-row pit boards** (Bao, Omweso): the rules module exports `ROWS = 4`; each player owns `2n` pits numbered round their own two rows in the sowing direction (back row left to right, then the front row right to left, as the owner sees it). `boardRows4` (`games/boardLayout.js`) puts your two rows at the bottom. Optional for any pit game: `scores(state)` (default: the kazans), `pitBadges(state)` (`{ [pit]: 'N' }`, a badge such as Bao's nyumba), and `state.hand` (seeds not yet brought in, shown instead of the kazans and counted in the stone total).
- **Other custom boards**: write a `GamePage.jsx` that renders `GameShell` with its own `renderBoard({ state, seat, legalMoves, onMove, animating, landed, names, t })`. The board turns a click into one move number and calls `onMove`; the shell checks it against `legalMoves` and handles AI, online and history. History entries are plain data from the game's `describeMove`, drawn through `formatEntry`, so a language switch updates old lines.
- **OnlineTransport** (`src/online/transport.js`): the only thing `useOnlineGame` knows about the backend (sign in, create/join/get room, push state, subscribe, presence, lobby cleanup, leave). `firebaseTransport.js` is the current implementation, loaded on the first online action through `lazyTransport.js` (so offline play never downloads Firebase, and runs even when Firebase is not configured); `memoryTransport.js` is an in-memory one for tests. A new backend (for example Supabase) is one more file that passes `runTransportContract` (`transport.contract.js`), plus one line in `src/online/index.js`. Games and `GameShell` do not change.
- **Online**: rooms live at `rooms/<prefix>/<code>`. The prefix is the game's `prefix`; the database rules are generic, so a new game needs no rules change.

## The computer player (`src/ai/search.js`)

One engine for every game: iterative-deepening minimax with alpha-beta pruning and a wall-clock budget. It runs in the browser, costs nothing and works offline. A game contributes only `evaluate(state)`. Levels: `easy` (depth 2, sometimes plays the 2nd or 3rd best move), `medium` (depth 5, 0.3 s), `hard` (up to depth 14, 0.7 s). The choice is saved in `prefs` and shown in `GameShell` only against the computer. `node scripts/ai-strength.mjs <slug> [games per side = 50] [level = hard]` measures a game's computer player against a random player from each side (passes with at least 90% from each side; about 10-20 minutes per game at `hard`). Measured on 2026-12-20: 50 of 50 from each side in all ten games. `npm test` checks that the engine finds forced wins and respects the time budget, and that it beats a random player in every game; measured: hard beats medium beats easy.

### Why the computer played a move (`src/ai/explain.js`)

Against the computer the shell shows a short line for each of its moves ("Takes 3 stones · Leaves you nothing to capture"): in a card above the board, and under the move in the history. It is the same engine for every game and needs nothing from a game folder: from `legalMoves`, `applyMove` and the `meta` that `applyMove` returns it works out (1) what the move does at once (`captured`, `turned`, `mill`, `den`, `check`, `promoted`, `newTuz`, `extraTurn`, the win), (2) what it leaves the opponent (their best immediate capture, compared with what the other moves would leave, and with what they were threatening before: "parries your threat", "leaves you nothing to capture"), (3) what it prepares (a capture next turn; how few moves the opponent is left with). Without a reason that stands out the line is "Improves its position". The result is language-free (`[{ id: 'capture', n: 3 }, ...]`, at most two reasons) and is computed in the worker next to the move; the words are `explain` in `src/i18n.js` (en/ru/de, `src/ai/explainText.js`).

A game may add its own reason with an optional `explainExtra(state, move, meta, newState) -> [{ id }]` export and word it (or any generic reason) in its `i18n.js`: `explain: { grandSlam: () => '...' }`, in all three languages (Oware does this for the grand slam). Pit games count captures in stones, board games in pieces (`explainUnit` of the shell). The explanation never decides a move and is not part of the online protocol; a "Explain AI moves" checkbox (saved in `prefs`) hides it. **Currently hidden for everyone:** `EXPLAIN_AI_MOVES` in `src/features.js` is `false`, so the card, the history line and the checkbox are not drawn (the engine still runs); the planned form is a "?" button, see `docs/BACKLOG.md`. The computer's reply takes at least 1.2 s (`AI_PACE_MS` in `GameShell`), so the player can see their own move land and then read what the computer did.

## Preferences and resilience

- `src/prefs.js`: language (saved choice, else the browser's, else English), player name, sound, which games' rules have been shown (the rules of a game open by themselves the first time it is opened, `hasSeenRules` / `markRulesSeen`), and the running online seat, all in `localStorage` behind a safe wrapper (storage can be blocked) and validated on read.
- Online resume: the seat `{code, seat}` is stored; after a reload `resume()` checks that the stored seat's uid is still yours (the anonymous uid persists in the browser) and re-attaches. Connection loss is shown from `.info/connected`; the SDK reconnects by itself.
- Presence: each player has an `online` flag that the server flips to `false` on disconnect (`onDisconnect`), so the other side sees "opponent is offline".
- **Time online** (`src/online/clock.js`, threat model in SECURITY.md "Time: chess clocks and leaving a game"): a chess clock for each player (10/15/20/30 min by the game's longest `meta.duration`, `clockLimitFor`), written into the room as `limit`; two minutes to come back after dropping off (`REJOIN_MS`); a loss by leaving or by *Leave room*. The clocks are not stored anywhere: every move carries `state.stamps[i]`, the database server's time (`SERVER_TIME` placeholder from `src/online/serverTime.js`, demanded by the rules as `=== now`), the guest's seat carries `joinedAt`, and at a throw each seat stamps the moment it showed its value (`fair/<i>/a<seat>`); `deriveClock` works out the clocks, the running one and how the game ended from those numbers, the same on both screens. `useOnlineGame` returns `clock` (`{ limit, left, running, rejoin }`) and puts `gameOver`, `winner` and `endedBy` (`time`, `left`, `resign`) into the state it returns when the game ended this way; `GameShell` draws the clocks on the player cards and the text in the status line. The transport has `claimForfeit(room, seat)` (the other player's client, after two minutes) and `leaveRoom({ ..., resign })`; the in-memory backend takes a fake clock (`createMemoryBackend({ now })`) so the tests can move time.
- `GameShell` is independent of how a game scores: it uses `getScores(state)`, `legalMoves` and `isLegalMove`, and rebuilds the online history from the verified move log (it survives a reload) instead of diffing pits and kazans.
- The board is drawn from the viewer's seat (`games/boardLayout.js`): your own row is always at the bottom and numbered 1..N from your left, on the board and in the history.
  The viewer's seat (`GameShell`): online, your seat; against the computer, the side you chose; two players at one screen, the player to move
  (a "Board: turns with the move / fixed" switch, saved in `prefs`, on by default). Every game uses it through `renderBoard({ seat })`, so a game
  needs nothing of its own; `games/orientation.test.js` checks that player 0 starts at the bottom of every board game's layout.

## Performance

Each game is a separate lazy chunk (about 6-8 kB); the shared board code is loaded once, when a game page is opened. Firebase (about 49 kB gzip, plus about 23 kB for sign-in) is loaded only by the first online action: creating, joining or resuming a room. Home and catalog load only the `meta.js` files. The service worker still caches every chunk in the background, so an open page and its files stay from the same version after a deploy.

## Decisions worth remembering

- Rules live in plain JS with no React or Firebase imports, so they run under `node --test` and could later run in a Cloud Function as the authoritative server without changes.
- Metadata is split from rules so the catalog does not download every game.
- Rules illustrations are data so a new game does not need a new React component, and a missing illustration is a failing test rather than a wrong picture.

## Building for the App Store (Capacitor)

The iOS app is the same web app inside a native shell (Capacitor 8, Swift Package Manager, iOS 15+). `ios/` is the Xcode project and is
committed; the web build is copied into it by `cap sync` (`ios/App/App/public`, not committed).

- `npm run build:native` sets `VITE_NATIVE=1` (`src/native.js`, `vite.config.js`): the app lives at the root (`capacitor://localhost/`),
  has no service worker and no update banner (WKWebView does not run service workers for a custom scheme; the App Store delivers
  updates), invite links point at the website (`VITE_PUBLIC_URL`, default `https://kriscanin1-cloud.github.io/InTraGames`), and App
  Check is left out (reCAPTCHA works only on the website's domain; the app would need App Attest). The website build is unchanged and
  contains no native code.
- The iOS status bar follows the app's theme (`src/theme.js`, `@capacitor/status-bar`, loaded only in the native build).
- Sign-in uses `initializeAuth` with local persistence only: `getAuth` would also load the popup/redirect iframe, which anonymous
  sign-in never needs and which hangs inside the iOS app.
- `ios/App/App/Info.plist`: languages en/ru/de (`CFBundleLocalizations`; without it WKWebView reports English to the page and the
  app would ignore the phone's language), no non-exempt encryption (HTTPS only, so no export question on each upload), portrait on
  iPhone, all orientations on iPad.
- Icon and launch screen: `npm run ios:assets` draws them from `public/favicon.svg` (`scripts/ios-assets.mjs`).
- Bundle ID: `io.github.kriscanin1cloud.intragames` (`capacitor.config.json` and the Xcode project). Change both before the app is
  registered in App Store Connect; after that it cannot change.
- Versions: Capacitor 9 needs Node 24; the project stays on Capacitor 8 with Node 22 until it moves to Node 24 (Dependabot skips
  major versions).

On a Mac with Xcode: `npm ci`, then `npm run ios` (native build, `cap sync ios`, opens Xcode). Online play needs the
`VITE_FIREBASE_*` values in `.env.local`, as for the website.

## The app around the games

- **Sections**: `/` games catalog (also `/games`), `/playing` the game in progress, `/stats` statistics (`src/pages`). On a phone the
  sections are a tab bar at the bottom (`components/platform/Navbar.jsx`), on a wide screen they sit in the top bar.
- **Privacy policy and support** (`/privacy`, `/support`, `pages/Legal.jsx`, texts in `src/legal/texts.js`): linked from Settings; the build copies `index.html` to `dist/privacy/` and `dist/support/` so the addresses App Store Connect links to answer 200 on GitHub Pages. See [APP_STORE.md](APP_STORE.md).
- **Settings** (`components/platform/SettingsSheet.jsx`): theme and language. The theme follows the device unless the person picks
  light or dark (`src/theme.js` sets `html[data-theme]`); every colour is a token in `src/index.css`, defined for both themes.
  Interface texts: `src/appText.js` (app), `src/i18n.js` (game page), `games/<slug>/i18n.js` (each game).
- **One game at a time** (`src/progress.js`): a local game is saved after every move as its list of moves and rebuilt by re-playing
  them; an online room is saved as its code and seat. Opening another game asks first ("Start X? Your game of Y is not finished").
- **Statistics** (`src/progress.js`): per game, against the computer and online: won, lost, drawn, unfinished, and the strongest
  level beaten. Two players at one screen only count as played. Everything stays on the device (no account yet).
- **Games whose sides differ** (Bagh-Chal: goats and tigers): the game's `i18n.js` gives `sides: [player 0, player 1]`. Against the
  computer the player then chooses a side (the computer opens if it has the first side); the score boxes show the side names.
- A game's `meta.js` may give `glyph` (`pits:9`, `pits:6:stores`, `pits:8x4`, `star`, `morris`, `alquerque`, `fanorona`, `tafl`, `surakarta`, `grid`, `hex`, `serpent`, `picaria`, `hare`, `jungle`, `buga`), the small board drawing in the catalog.
- Every game also gives `area` (asia, africa, europe, oceania, americas) and `kind` (sowing, capture, hunt, alignment, blocking, race), and `duration` as "10–20 min": the catalog filters by them (`src/games/catalogFilters.js`; filters live in the address, e.g. `?region=asia&type=sowing&length=short&level=2`, unknown values are ignored).
