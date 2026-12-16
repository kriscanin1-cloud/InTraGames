# Architecture

## Principle

A game is a folder. Rules are pure functions. Everything else (catalog entry, route, lazy loading, board, online play, rules dialog, tests) is derived from that folder.

```
src/games/<slug>/
  meta.js          catalog entry (required)                     -> home page + catalog
  logic.js         pure rules                                   -> AI, hot-seat, online, tests
  i18n.js          { en, ru, de } rules text and captions
  rulesVisuals.js  illustrations as data
  GamePage.jsx     createPitGame({ prefix, translations, logic, rulesVisuals })   (~5 lines)
```

A folder that has only `meta.js` appears in the catalog as "coming soon".

## Add a game in about an hour

```bash
npm run new-game -- bao "Bao"      # scaffolds a working placeholder game; npm test already passes
```

1. Edit `logic.js` and implement the real rules. Keep `applyMove(state, pit) -> { newState, meta }` pure (no randomness, no mutation).
2. Fill in `meta.js`, `i18n.js` (en/ru/de) and `rulesVisuals.js` (one illustration per rules step).
3. `npm test`. The contract tests tell you precisely what is wrong. Play it with `npm run dev`.

No edits to the router, the registry, the shell, the database rules, or the online code are needed.

## The logic contract (`src/games/defineGame.js`)

| Export | Meaning |
|--------|---------|
| `initialState()` | `{ pits, kazans: [a, b], currentPlayer: 0, gameOver: false, winner: null, ... }` |
| `applyMove(state, pitIdx)` | returns `{ newState, meta: { pitIdx, player, captured, lastPit, path, ... } }`; for an illegal move return `{ newState: state, meta: { illegal: true, ... } }` |
| `legalMoves(state)` / `isLegalMove(state, idx)` | the single source of truth for what the player may click; also used by the AI and the tests |
| `aiChooseMove(state)` | a legal move for player 1 |
| `pitOwner(idx)` | 0 or 1 |
| `TOTAL_STONES` | constant, checked for conservation after every move |

Why strict purity: the online layer does not trust the other player. It re-plays each move locally (`verifyRemoteMove`) and stops the game if the result differs.

## What the contract tests check, for every game folder, automatically

- the catalog entry is complete (titles, origin, three descriptions, difficulty, tags)
- translations exist in en/ru/de with identical structure, and there is one illustration per rules step
- initial state is well formed and conserves stones
- `applyMove` does not mutate its input (the state is deep-frozen), is deterministic, and is JSON-safe
- 150 random games per game finish, never leave the player without a legal move, conserve stones, and every move passes online verification after a JSON round trip (the way Firebase stores it)
- the AI always chooses a legal move

## Layers

```
registry.js (import.meta.glob)  ->  Catalog / Home (meta)      main.jsx routes (lazy GamePage per game)
                                                |
createPitGame(config)  ->  GameShell  ->  useOnlineGame  ->  OnlineTransport  ->  Firebase RTDB (+ database.rules.json)
   board from rules          modes, score,    game flow         src/online/          security.js: sanitising, room ids, move verification
                             history, sound
```

- **`GameShell`** owns everything that is the same across games: modes (two players, AI, online), score, history, sound, dialogs.
- **`createPitGame`** renders the two-row board from the rules module (pits per side from `initialState()`, tuz markers if the state has `tuz`).
- **Grid or custom boards** (Seega, Hnefatafl, Fanorona): write a `GamePage.jsx` that renders `GameShell` with its own `renderBoard`. The shell needs only the contract above; `legalMoves`/`applyMove` take an action instead of a pit index if you pass objects, and the online layer treats the move as opaque.
- **OnlineTransport** (`src/online/transport.js`): the only thing `useOnlineGame` knows about the backend (sign in, create/join/get room, push state, subscribe, presence, lobby cleanup, leave). `firebaseTransport.js` is the current implementation; `memoryTransport.js` is an in-memory one for tests. A new backend (for example Supabase) is one more file that passes `runTransportContract` (`transport.contract.js`), plus one line in `src/online/index.js`. Games and `GameShell` do not change.
- **Online**: rooms live at `rooms/<prefix>/<code>`. The prefix is the game's `prefix`; the database rules are generic, so a new game needs no rules change.

## Preferences and resilience

- `src/prefs.js`: language (saved choice, else the browser's, else English), player name, sound, and the running online seat, all in `localStorage` behind a safe wrapper (storage can be blocked) and validated on read.
- Online resume: the seat `{code, seat}` is stored; after a reload `resume()` checks that the stored seat's uid is still yours (the anonymous uid persists in the browser) and re-attaches. Connection loss is shown from `.info/connected`; the SDK reconnects by itself.
- Presence: each player has an `online` flag that the server flips to `false` on disconnect (`onDisconnect`), so the other side sees "opponent is offline".
- `GameShell` is independent of how a game scores: it uses `getScores(state)` and `isLegalMove`, and describes online moves by re-playing `state.lastMove` instead of diffing pits and kazans.
- The board is drawn from the viewer's seat (`games/boardLayout.js`): your own row is always at the bottom and numbered 1..N from your left, on the board and in the history.

## Performance

Each game is a separate lazy chunk (about 6-8 kB); the shared board code and Firebase are loaded once, only when a game page is opened. Home and catalog load only the `meta.js` files.

## Decisions worth remembering

- Rules live in plain JS with no React or Firebase imports, so they run under `node --test` and could later run in a Cloud Function as the authoritative server without changes.
- Metadata is split from rules so the catalog does not download every game.
- Rules illustrations are data so a new game does not need a new React component, and a missing illustration is a failing test rather than a wrong picture.
