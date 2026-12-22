# Security

InTraGames is a static site (GitHub Pages) plus Firebase Realtime Database for online rooms. There is no server of our own,
which shapes everything below: the browser is untrusted, and the database rules are the only server-side enforcement.

Report a vulnerability privately via GitHub: **Security → Report a vulnerability**. Please do not open a public issue.

## Audit summary (OWASP Top 10, 2021)

| # | Category | What we found | What was done | Residual risk |
|---|----------|---------------|---------------|---------------|
| A01 | Broken access control | Rooms were world-writable: anyone could overwrite game state or take a seat. A room code containing `/` could address other parts of the database. | Anonymous Firebase Auth; rules in `database.rules.json` (only the two seated players write, only on their turn, `seq` must grow by exactly 1, seats can only be taken when empty). `roomPath()` rejects any id that is not `[a-z0-9-]` / the code alphabet. | Rules cannot run game logic, so a seated player can still write a *wrong but well-formed* state. Mitigated by A04. |
| A02 | Cryptographic failures | Room codes came from `Math.random()` (predictable). | `crypto.getRandomValues`, 32-symbol alphabet, no modulo bias. Everything is served over HTTPS (GitHub Pages enforces it). The Firebase web key is public by design: restrict it (see checklist). | 4-symbol codes (32^4, about 1 million) are a capability, not a secret. Someone who guesses a code can only take the empty seat of a lobby that is still waiting (full games cannot be joined) or read that room; lobbies expire after 2 hours. Fine for a casual game with little traffic; raise `ROOM_CODE_LENGTH` in `src/security.js` (up to 6 is already allowed by the rules) when traffic grows. Treat rooms as private-by-obscurity, not confidential. |
| A03 | Injection | React escapes output; no `dangerouslySetInnerHTML`, `eval` or `innerHTML` anywhere (grep-verified). Names were shown unfiltered (bidi/zero-width spoofing, huge names). | `sanitizeName()` strips control/format characters and limits length; inputs have `maxLength`; database rules also cap name length. CSP blocks inline and third-party script (the only exception is the database host itself, for the SDK's long-polling fallback). | None known. |
| A04 | Insecure design | The client decided the game state and the other client trusted it. | **Peer verification**: the state carries the log of every move (`moves`); every client re-plays the whole log with the game's own `applyMove` whenever a state arrives, also when joining and after a reload, and stops the game if the result differs (`verifySyncedState`). So a cheater cannot skip the check by writing two states quickly, nor rig the starting board. Each game's `applyMove` rejects any move outside `legalMoves` (contract-tested). Endless Oware endgames end after 60 quiet plies. Rooms are rejected by rules unless well-formed. | A cheater can still refuse to move or leave, but it now costs the game: chess clocks and the two minutes to come back ("Time" below). Room spam needs App Check (optional, below). |
| A05 | Security misconfiguration | No CSP, no referrer policy, broad workflow token. | CSP + referrer policy injected at build (`vite.config.js`); default-deny database rules; workflows use least-privilege `permissions`; `persist-credentials: false`; debug `console.log` of room data removed. | `frame-ancestors` cannot be set from `<meta>`, so clickjacking protection is not possible on GitHub Pages (needs a host with response headers, e.g. Cloudflare/Netlify/Firebase Hosting). |
| A06 | Vulnerable components | 21 advisories (3 critical) in the dependency tree. | `npm audit fix` applied; Dependabot (npm + Actions); CI fails on critical advisories in production dependencies; CodeQL weekly and on PRs. | 4 *high* advisories remain in Firebase's transitive `@grpc/grpc-js` (server-side gRPC). That code is **not in the browser bundle** (verified). Revisit when Firebase publishes a fix. |
| A07 | Identification and authentication failures | No identity at all. | Anonymous auth; the uid is bound to the seat in the room and checked by rules. No passwords, no sessions to steal. | Anonymous identity lives in the browser: clearing site data loses your seat in a running game. |
| A08 | Software and data integrity failures | `npm install` (can drift), actions referenced by movable tags. | `npm ci` against the lockfile; actions pinned to commit SHAs (Dependabot keeps them current); no third-party scripts or styles (fonts are bundled); tests run before every deploy; the cleanup job installs an exact `firebase-admin` version without install scripts. | None known. |
| A09 | Logging and monitoring failures | Room contents were logged to the browser console; nothing watched for abuse. | Logging removed. Invalid peer moves surface to the player. | No server-side logs exist. Use Firebase usage alerts and (optionally) App Check metrics to notice abuse. |
| A10 | SSRF | Not applicable: no server-side requests. | – | – |

Additional checks: Git history was searched for the Firebase key (clean since the history reset); `.env*` are git-ignored;
no secrets in the repository or the bundle other than the public Firebase web config; the service worker only caches same-origin assets.

## Trust model for online play

1. **Database rules** (`database.rules.json`): authenticated users only; a room can be created only by its creator; a second player can only fill the empty seat;
   `state` can only be written by the player whose turn it is, when the game is not over, with `seq = previous + 1`.
2. **Peer verification** (`src/security.js`): the receiving client re-plays the move and compares states. Because every game's `applyMove` is pure and deterministic
   (enforced by `src/games/contract.test.js`), a tampered client cannot make an impossible position look legitimate.
3. **Throws** (games with dice or sticks): commit-reveal with hash chains, see "Fair throws" below; the result is checked from the log like any move.
4. **Time** (2026-12-22): chess clocks per player and two minutes to come back, judged on the database server's own time, see "Time: chess clocks and leaving a game" below. A player who never moves loses on time.
5. **Not covered**: collusion, and a result that is only a result on the screens of honest clients (there is no rating and no server-side record of who won). A real authoritative server (Cloud Functions on the Blaze plan) would close these.

## Fair throws: dice and throwing sticks (threat model)

Chance games (wave 3 of the plan: races with dice or sticks) need a throw that **neither player can choose, predict or
change**, with no server of our own to throw for them. The scheme is commit-reveal with hash chains (`src/fair.js`,
`src/online/fairPlay.js`, checked in `verifySyncedState`); the decision to use it instead of a Cloud Function (needs the paid
Blaze plan) or a public randomness beacon (a third-party dependency and CSP change) was taken by the owner on 2026-12-21.

**How it works.** When a player takes a seat they pick a random 32-byte secret `r` and build a chain `e[5000] = r`,
`e[k] = H(e[k+1])` with `H` = SHA-256 (domain-separated). The anchor `e[0]` is written into the seat (`player0/commit`,
`player1/commit`); the database rules make it immutable. For the throw at log position `i` every player shows `e[i+1]`
(`fair/<i>/<seat>`, write-once). Anyone checks a value by hashing it forward to the last value they know. The result is
`SHA-256("throw" | game | code | i | reveals of all seats)` reduced by the weights of the throw (four sticks: 1-4-6-4-1), and it
is written into the move log as an ordinary move, which every client re-plays and compares with the reveals. The rules let the
player who throws show his value only after the others have shown theirs.

**Assumptions.** SHA-256 is one-way and collision-resistant; `crypto.getRandomValues` works on the device of an honest player;
each player controls only their own client and seat; whoever has the room code can read everything in the room (already so).

| # | Threat | Defence | Residual |
|---|--------|---------|----------|
| F1 | The roller picks his value after seeing the other's | His value for each position is fixed by his commitment (the one preimage that hashes down to his anchor); there is nothing to pick. The rules also make him show last. | None |
| F2 | The other player predicts or picks his value to steer the throw | Same: committed in advance; and he does not know the roller's value, which decides the result as much as his own | None |
| F3 | The roller writes a different result into the log | Every client re-plays the log and recomputes each throw from the reveals; a different result is `unfair-throw` and stops the game | The cheater ends the game; nothing is won |
| F4 | A made-up, missing, swapped or old reveal; a reveal of another position or another room | Verified against the chain (position-bound, in order, once); the result also hashes game, room code and position, so the same values give other throws elsewhere | None |
| F5 | Changing the commitment mid-game (leave and re-take the seat) | The rules keep a commitment fixed while the seat exists; a new one makes every reveal shown so far fail, so the game stops instead of continuing with other throws | Griefing only |
| F6 | Copying the other's commitment | Equal commitments are refused | None |
| F7 | Preparing a secret in advance (grinding), as seat 1 who sees seat 0's anchor | Impossible to use: the result depends on values behind the other's anchor that nobody can compute. The guest commits before any value of the host is shown | None |
| F8 | A client with a weak random generator | It only makes its own values guessable; the result still depends on the other player's. Browsers' `crypto.getRandomValues` is used, never `Math.random` | None |
| F9 | **Selective stalling**: the roller (who learns the result a moment before everyone else) stops playing when he dislikes it; or the other player stops showing values | Cannot re-roll: the value of a position is fixed, waiting changes nothing, a new room is a new game for him alone. A stalling non-roller learns nothing by it. It is the same as leaving the game, which already exists (see the trust model) | **Bounded since 2026-12-22.** A stall costs the stalling player the game: the thrower's clock runs from the moment the other player has shown their value, the other player's until then, and a player who leaves for good loses after two minutes (see "Time"). Only the length of the clock is wasted |
| F10 | Writing junk into the new `fair` node | Per seat and position: 64 hex digits, once, only for the position the game is at, only while the game runs. At most 2 x 5000 short strings, like the move log | Same order as the log |
| F11 | Forcing a client to work for long | A reveal is checked by hashing at most the gap since the last reveal; the whole log costs at most 5,000 hashes per seat (about 50 ms); the log limit of 5,000 is unchanged and tested to equal the chain length | None |
| F12 | The secret leaks (XSS, someone with the device) | It is kept in the browser's `localStorage` with the seat, so a reload can go on. Whoever has it can predict the owner's later values, and as roller the other player could then predict throws. CSP forbids injected script; the secret never goes to the database or the network | A compromised browser is out of scope (it can play any move too) |
| F13 | A client that does not know the protocol (an old version) | It cannot join a game with chance: a room without commitments is refused by the guest's client, and the host's client stops when the guest has none | None |
| F14 | Bias of the draw | 256-bit digest modulo a total of at most 65,536: bias below 2^-239. Tested by a chi-squared-style check on 24,000 draws | None |
| F15 | Ambiguous hash input (moving bytes between fields) | Fields are separated by NUL, game ids and room codes cannot contain NUL, reveals are fixed-length; tested | None |
| F16 | Local games (hot-seat, computer) | No opponent to be fair to; throws come from `crypto.getRandomValues` on the device | A person can change their own offline game with developer tools, as before |

Not part of the scheme: the computer opponent does not take part in commit-reveal (it throws locally); a cheating **seat owner of
both seats** gains nothing (one person against themselves); three or four players (wave 4) use the same scheme with one
commitment and one reveal per seat (the check and the hash already take any number of seats; the database rules and the
transport need seats 2 and 3 then).

**What is new on the network and the page:** one new database node (`fair`), one new field in each seat (`commit`); no new
hosts, no change to the CSP, no new dependency (SHA-256 is a small synchronous implementation tested against the platform's
on 300 lengths, because the log is checked synchronously and Web Crypto is asynchronous).

## Time: chess clocks and leaving a game (threat model)

Decided by the owner on 2026-12-22 ("Platform: if a player has left, 2 minutes to come back, otherwise a technical loss; a clock per player by the
length of the game"). Without it a player could stop moving, or leave, whenever a game went badly, and the fair-throw scheme (F9) had no answer to a roller who stalls.

**The rules of the app.** Each player has a clock for the whole game (the sum of their turns). Its length follows from the game's longest
estimated duration (`meta.duration`): up to 15 min, 10 min each; up to 30, 15; up to 40, 20; longer, 30 (`clockLimitFor` in `src/online/clock.js`;
"10-25 min" counts as 25). The length is written into the room (`limit`; the rules accept only 10, 15, 20 and 30 minutes) and the guest's client refuses a room with
another one. A player who is offline has 2 minutes to come back; then the other player's client claims the game. Pressing *Leave room* in a running game
gives it up (the other player wins). A player whose clock reaches zero loses. The screen says so in the player's language and the statistics count a win and a loss.

**Time cannot come from a client.** Every time that decides anything is the database server's own:
- `state.stamps[i]`: the server time of move i. The client writes the placeholder `ServerValue.TIMESTAMP`; the rules demand `newData.val() === now` for a new stamp and
  forbid changing an old one; `state.updatedAt` the same. A state needs a stamp for its last move and none beyond it (`state.stamps` is bounded to the moves like the log).
- `player1/joinedAt` (the game starts when the guest sits down), `fair/<i>/a<seat>` (the time a seat showed its throw value, written after the value, once, by its owner) and
  `forfeit/<seat>/at`: the same `=== now`.
- `player<seat>/offlineAt`: written by the server when it notices the connection is gone (`onDisconnect(...).set(serverTimestamp())`, registered together with the `online` flag, own uid only).
- Every client works the clocks out from these numbers (`deriveClock`, tested), so both screens agree. The device's own clock is used only to run the display between
  two writes (offset from `.info/serverTimeOffset`), and for the moment to try a claim.

**How a game ends this way.**
| Reason | Who writes what | Checked by |
|--------|-----------------|------------|
| Time | Nobody: every client derives it from the stamps (a move stamped after the mover's clock ran out, or a clock that is running past zero) | Each client; a running clock must be past zero by 5 s (`GRACE_MS`) before it counts, because the move that stopped it may still be on its way |
| Left | The other player's client writes `forfeit/<loser>` = `{ at: now, reason: 'left' }` | The rules: the claimant is the other seat, the loser's `online` is `false`, their `offlineAt` exists and `now >= offlineAt + 120000` |
| Resign | The loser writes their own `forfeit/<loser>` (also done by *Leave room* and by starting another game) | The rules: own seat only, the game is running |
After any `forfeit` record the rules refuse writes to `state` and `fair`; only the first record is accepted. The screens add `gameOver`, `winner` and `endedBy` to the state they show; nothing is written back for time.

| # | Threat | Defence | Residual |
|---|--------|---------|----------|
| T1 | A player gives themself more time (an earlier stamp, a stamp of their own, rewriting old stamps, a made-up `updatedAt`) | `=== now` for every new stamp, old ones immutable, tested in `src/rules.test.js` and in the in-memory backend | None |
| T2 | A player moves after their clock ran out | The rules cannot add up a log, so the write is accepted; every honest client derives the loss at the moment the clock ran out and ignores later moves; a move is checked against the stamps like against the rules of the game (`bad-clock`) | The cheater's own screen can show what it likes |
| T3 | A false claim: "my opponent left" | The claimant can write neither `online` nor `offlineAt` of the other seat (own uid only); the rules check two minutes on the server's time; a claim against someone who came back fails (`online` is `true` again) | None |
| T4 | A player who has really gone keeps looking online (never registers `onDisconnect`, or writes `online: true` by hand) | Not caught as "left", but the clock runs on their turn: the wait is at most their remaining clock (10-30 min) | Accepted: a game with a missing player can last up to one clock |
| T5 | The absent player writes `offlineAt` far in the future to delay a claim | Same as T4 | Same |
| T6 | At a throw the other player stalls to burn the thrower's clock | The other player's clock runs until their value is shown (the stamp `a<seat>`, written after the value); if they never write the stamp, the whole stretch is theirs | None |
| T7 | The roller stalls after seeing a result they dislike (F9) | Their clock runs from the other player's stamp; it ends the game as a loss | The wasted time (up to one clock) |
| T8 | A stamp that makes the other player pay more (early or late reveal stamp) | The stamp is the server's time of writing, only after the value and only for the position the game is at: it cannot be earlier than the truth; being late costs only the writer | None |
| T9 | A late move shows the opponent as "win" first and the move arrives later (network delay) | A running clock must be 5 s past zero before it counts (`GRACE_MS`), stamps in the log are the server's time of receipt | A delay of more than 5 s on the boundary can flip a result before it is shown; the statistics count a result once |
| T10 | Leaving to dodge a loss | *Leave room* writes the resign first; closing the page or losing the network makes the server stamp `offlineAt` and the other client claims after two minutes | None for a player who wants to dodge: both are losses |
| T11 | A wrong clock on the device | Only the display and the moment of a claim use it; the rules and the stamps do not. A claim sent too early is refused and tried again | The display can be off by the error of the offset (about the network latency) |
| T12 | Junk written into the new nodes | `limit` (4 values), `forfeit` (two records of 2 fields), `fair/<i>/a<seat>` (one number, once), `state.stamps` (numbers, as many as moves), `offlineAt`, `joinedAt`: all bounded in count and size like the log | Same order as the log |
| T13 | A client of an older version (no stamps, no `limit`) | Rules refuse its writes (a room needs `limit`, a state needs stamps); the update banner offers the new version | Games in progress when the rules are published end; lobbies are not affected |
| T14 | The Firebase clock jumps or differs between servers | Out of our control; every client sees the same stored numbers | Accepted |

**What is not covered.** There is still no server that knows who won: a result is what honest clients derive from the room. A tampered client can show itself a win and
write a win into its own statistics (as before: statistics are local). A player who simply stops without leaving costs the other up to one clock. Only a Cloud Function could judge time
as it happens. There is no draw offer, no pause, and no time added per move (a plain clock, per the owner's brief).

**What is new on the network and the page:** the nodes `limit`, `forfeit`, `fair/<i>/a<seat>`, `player<seat>/offlineAt`, `player1/joinedAt`, `state/stamps`; a listener on `.info/serverTimeOffset`
(same host as the other listeners); no new host, no change to the CSP, no new dependency.

## Deployment checklist (manual steps)

Do these in order. The new code uses `rooms/<game>/<code>` and anonymous auth, so **publish the new rules right after the site deploys**
(until then online play is unavailable; offline and AI modes are unaffected).

1. **Firebase console → Authentication → Sign-in method → Anonymous → Enable.**
2. **Realtime Database → Rules**: paste `database.rules.json` → *Rules Playground* → publish. The rules are written carefully but have **not been run against the emulator** in this repository; please check these cases in the Playground first:
   - unauthenticated read of `/rooms/toguz/ABCDEF` → denied
   - authenticated create of a room with `player0/uid` = your uid → allowed; with another uid → denied
   - authenticated write of `state` when `currentPlayer` is the other seat → denied
   - second `player1` write when the seat is taken → denied; `seq` skipping a number → denied
3. **Google Cloud Console → APIs & Services → Credentials → the Firebase browser key**: Application restriction *HTTP referrers* = `https://kriscanin1-cloud.github.io/*` (and `http://localhost:*/*` for development); API restriction = *Identity Toolkit API*, *Token Service API*, *Firebase Realtime Database API* (plus *Firebase App Check API* if enabled).
   **iOS app**: it runs from `capacitor://localhost`, which the website's referrer restriction may refuse. If online play in the app fails to sign in (`auth/requests-from-referer-...-are-blocked`), create a second browser key for the app with the same API restrictions and no application restriction, and put it in the app's `.env.local` as `VITE_FIREBASE_API_KEY`. Keep the website key restricted.
4. **Optional, recommended once public – App Check**: Firebase console → App Check → register the web app with reCAPTCHA v3, add the site key as GitHub secret `VITE_APPCHECK_SITE_KEY`, redeploy, watch the metrics, then switch enforcement on for Realtime Database.
5. **GitHub → Settings**: enable Dependabot alerts, secret scanning with push protection, branch protection on `main` (require the CI check), two-factor authentication on your account.
6. **Old rooms (automatic cleanup)**: Realtime Database has no TTL. A lobby nobody joined is removed by the server the moment its creator disconnects, a guest or creator who presses *Leave room* removes their seat/room, and everything else is swept daily by `.github/workflows/cleanup-rooms.yml` (lobby 2 h, finished game 1 h, idle game 24 h). To enable the sweep: Firebase console → Project settings → *Service accounts* → *Generate new private key*, then add the file's full JSON as GitHub secret `FIREBASE_SERVICE_ACCOUNT` (the workflow also needs the existing `VITE_FIREBASE_DATABASE_URL`). Run it once from the Actions tab (*Run workflow*) and check the log. Keep the key out of the repository; the Admin SDK is installed only inside that workflow.

**After updating from an older version**, re-publish `database.rules.json`: it gained a per-player `online` flag (presence) and `state.updatedAt`, and (fair throws) `player0/commit`, `player1/commit` and the `fair` node. **Since 2026-12-22 (chess clocks) it also has `limit`, `forfeit`, `state/stamps`, `player1/joinedAt`, `player<seat>/offlineAt`, `fair/<i>/a<seat>`, and `updatedAt` must be the server's time: publish it before (or right after) the new site goes live. An old site cannot create rooms under the new rules, a new site cannot play under the old ones (it writes `stamps`).**
Check in the Rules Playground (the simulator in `src/rules.test.js` accepts them, the console is the final word, above all for the expression `... + ''` that turns the move counter into the key of a reveal):
   - as the guest (seat 1) in a room where the host is on turn, write `fair/0/1` = 64 hex digits when `state/seq` is 0 -> allowed; the same as the host (`fair/0/0`) before that -> denied; `fair/1/1` -> denied
   - a second write of the same `fair/<i>/<seat>` -> denied; `player0/commit` of a running room -> denied
   - **clocks** (the Playground can set the time with *Simulation time*; the expressions `now`, `data.exists() ? ... : ...` and `(x - 1) + ''` are the ones to watch, as `src/rules.test.js` runs on the open-source simulator, not on Firebase itself): create a room without `limit` -> denied, with `limit` 900000 -> allowed; the guest's `player1` without `joinedAt` or with a number -> denied (use the server timestamp); a move whose `stamps` ends in a number that is not the simulation time -> denied; the same move with the simulation time -> allowed; rewrite `stamps/0` in the next move -> denied
   - **forfeit**: as the guest, `forfeit/1` = `{ at: <time>, reason: 'resign' }` in a running room -> allowed; as the host, `forfeit/1` with reason `left` while the guest's `online` is `true` -> denied; set the guest's `online` false and `offlineAt` to the time, then as the host `forfeit/1` with reason `left` at +119 s -> denied, at +120 s -> allowed; any write to `state` afterwards -> denied

## Security checks (repeat after every big change)

Run `npm run security` (dependency audit, then the rules attacks in `src/rules.test.js`, the trust-model tests, and the game contract). Then go through this list:

1. **Rules**: `database.rules.json` changed? Re-publish it in the Firebase console (Realtime Database, Rules, Publish). `src/rules.test.js` replays attacks in the rules simulator: out-of-turn moves, stolen seats, forged uids, bad room codes, state used as free storage, deleting state, writes after the game ended, and that every game's first move is accepted.
2. **New game**: the contract test covers its state and moves. Its state may use at most 3 nesting levels (`state.board[row][col]`), key names of letters and digits (up to 16), short strings (up to 12) and numbers within +-1,000,000. Anything else is refused by the rules on purpose.
3. **Dependencies**: `npm audit --omit=dev`. Review whether a finding is in code that ships to the browser (`dist/`) before deciding urgency.
4. **Secrets**: nothing secret in the repo (the Firebase web config is public by design; the service-account key lives only in the GitHub secret `FIREBASE_SERVICE_ACCOUNT`).
5. **Browser side**: CSP in `vite.config.js` still minimal; no `innerHTML`/`eval`; names from the other player go through `sanitizeName`; saved preferences, the saved game and the statistics are validated on read (`prefs.js`, `progress.js`), and a saved game is re-played move by move before it is shown.
6. **Workflows**: least-privilege `permissions`, actions pinned to commit SHAs.

### Log

**2026-12-17 (after the shell generalisation and the shared AI)**
- Found and fixed: the player on turn could delete `state` (or parts of it) and wreck the room; `state` accepted arbitrary extra data (free storage: long strings, deep nesting, odd keys, huge numbers). Rules now require the state to exist and bound everything a game keeps in it.
- Found and fixed: a Content-Security-Policy that blocked the database's long-polling fallback (not a weakness, but it broke online play on some networks); now only the database host itself is allowed as a script source.
- `npm audit --omit=dev` reports 4 high findings, all in `firebase` -> Firestore -> `@grpc/grpc-js`. Firestore is not used and `grpc` is not in the browser bundle (checked in `dist/`), so there is no exposure; they go away with the next Firebase major (13.x), to be upgraded and tested separately.
- Open, by design or by plan: moves cannot be validated server-side (clients verify each other, see above); no App Check yet (anyone with the public config can create rooms; limited by the Spark plan's hard caps and the nightly cleanup); Dependabot alerts are switched off in the repository settings (turn them on: Settings, Code security).

**2026-12-18 (code review)**
- Found and fixed: Toguz Korgool and Mangala accepted moves outside `legalMoves` (an opponent's pit, an empty pit), and the peer check trusted any state that arrived more than one move ahead, as well as the starting position of a room. Now every game rejects illegal moves (contract-tested), and the state carries the log of all moves, which every client re-plays from the start whenever a state arrives (`verifySyncedState`). Rules unchanged; `src/rules.test.js` covers a long game with the log.
- Fonts are bundled with the app: no request to Google (GDPR), `font-src`/`style-src` restricted to `'self'`.
- `npm audit --omit=dev`: unchanged (4 findings in firebase -> Firestore -> grpc, not shipped; goes with Firebase 13, see docs/BACKLOG.md).

**2026-12-19 (Fanorona)**
- New game state: `board` (45 numbers), `chain` (`at`, `visited`, `dir` while a capture sequence goes on), counters. Fits the rules' limits (3 levels, numbers only); the contract test plays random games through the Firebase normalisation and the move-log check, including the "end turn" move (99).
- A capture sequence keeps `currentPlayer`, so the rules let only the player in the middle of it write; every step is a separate move in the log and is re-played by the opponent like any other.
- `npm audit --omit=dev`: unchanged (4 findings in firebase -> Firestore -> grpc, not in `dist/`; goes with Firebase 13).

**2026-12-19 (extra check after Fanorona)**
- Found and fixed: the move log had no length limit. A tampered client could write a log of hundreds of thousands of entries, and every other client would sort and check all of them, freezing the page (denial of service; nothing else is exposed). Clients now refuse a log longer than 5,000 moves before doing any work (`MAX_LOG` in `security.js`, longer than any game can last under its draw rules), and the rules accept log entries only under keys 0..9999 (`state/moves/$i`). **The rules changed: publish `database.rules.json` in the Firebase console.**
- New tests: Fanorona attacks (ending a sequence that is not going on, moving another piece in the middle of a sequence, a state that claims the sequence is over or has a different path or board); a whole random game of every game written through the rules simulator, not only the first move; log bounds in the rules.
- Checked, no findings: no `innerHTML`/`eval`/`new Function` in the code or the bundle; no secrets in the git history or tracked files; workflows pinned to SHAs with explicit permissions; the deployed site has the expected CSP and no source maps; the last Deploy, CI and CodeQL runs succeeded.
- Not checkable from here: code-scanning alerts (the token gets HTTP 403; look at Security, Code scanning); Dependabot alerts are still switched off.
- Note: Toguz Korgool and Mangala have no draw rule for very long games. In practice their games end within a few hundred moves, but a game that ever ran past 5,000 moves could not be continued online. Worth a draw rule (backlog).

**2026-12-19 (all games)**
- New `src/attacks.test.js`, run by `npm run security` for every game found in `src/games/` (a new game is covered automatically): every number 0..99999 that is not a legal move is refused without changing the position (also odd values and multi-step turns); forged positions (each number, flag and list entry nudged, a winner declared, an extra key), rewritten logs (dropped, repeated, swapped, changed moves), wrong counters or movers, and rigged starting positions are all rejected by the other player; in the rules simulator a whole game is played with writes by the wrong player and by strangers refused at every step and no write accepted after the end; tampered saved games are not restored; the longest of 20 random games stays far below the log limit and is checked in well under a second.
- Result: no findings in any of the 7 games. Longest of 300 random games per game: Bagh-Chal 110, Fanorona 224, Mangala 94, Mu Torere 120, Nine Men's Morris 369, Oware 252, Toguz Korgool 254 moves (limit 5,000).

**2026-12-19 (Hnefatafl)**
- New game state: `board` (121 numbers), counters, `reason` (a short word), `reps` (pairs of numbers below 1,000,000 identifying the positions since the last capture, for the repetition rule). Fits the rules unchanged; covered by `src/attacks.test.js` like every game (all 100,000 move numbers, forged states and logs, whole games through the rules simulator).
- `isLegalMove` checks a move directly instead of listing all moves (same answer, tested against `legalMoves`), so re-playing a long log stays fast.

**2026-12-19 (repository audit)**
- Found and fixed: the daily room cleanup trusted `createdAt` and `state.updatedAt`, which the rules accept as any number. A tampered client could write a far-future time and keep its room (or any amount of junk in it) out of every sweep. `src/roomCleanup.js` now removes a room whose `createdAt` is more than a day ahead and ignores a future `updatedAt`; honest clients with a slightly wrong clock are not affected. Rules unchanged.
- Hardened: the cleanup job, which holds the service-account key, installs an exact `firebase-admin` version (13.10.0) with install scripts disabled, instead of whatever 13.x is newest. Bump it by hand (Dependabot does not see it).
- Cleanup: the job also deletes the top-level nodes of the first versions (`mangala-rooms`, `toguz-rooms`), which no client can reach. Run it once with *dry run* to see them listed.
- Removed: an unused icon sprite from the Vite template (`public/icons.svg`), the `gh-pages` package and the local `npm run deploy` (it published a build without the tests and secrets of the Deploy workflow), unused `@types/*`. The Deploy workflow now publishes `gh-pages` as a single commit (`force_orphan`), so old bundles do not accumulate.
- Checked, no findings: the git history of every branch has no private keys, service-account files or `.env` files; the only key in it is the public Firebase web key inside deployed bundles (`gh-pages`), public by design. No `innerHTML`/`eval`/`new Function`; names from other players go through `sanitizeName`; invite codes go through `normalizeRoomCode`; the AI worker checks origin and message shape; workflows have least-privilege permissions and SHA-pinned actions; no source maps or `.env` files on `gh-pages`.
- `npm audit --omit=dev`: unchanged (4 high in firebase -> Firestore -> grpc, not in `dist/`; goes with Firebase 13).
- For the App Store build: the Firebase web key should keep its HTTP-referrer restriction for the website; the Capacitor app runs from `capacitor://localhost`, which may not pass that restriction. Check online play from the native build first; if it is refused, the app needs its own allowed origin or key (plus App Check).

**2026-12-19 (Surakarta)**
- New game state: `board` (36 numbers 0..2), counters `plies` and `quiet`, `reason` (a short word). Fits the rules unchanged; covered by `src/attacks.test.js` like every game (all 100,000 move numbers, forged states and logs, whole games through the rules simulator) and by the contract test (150 random games through the Firebase normalisation and the move-log check).
- A capture is checked by walking the circuit from the moving piece (`isLegalMove` does it directly, without listing all moves); the walk is bounded by the circuit's 24 positions, so a forged move cannot make a client loop.
- The game always ends: 50 moves each without a capture end it (rule of this app), so a log stays far below the 5,000-move limit (longest of 200 random games: about 420 moves).
- `npm audit --omit=dev`: unchanged (4 high in firebase -> Firestore -> grpc, not in `dist/`; goes with Firebase 13).

**2026-12-19 (Firebase 13, Firebase loaded only for online play)**
- `firebase` 12 -> 13.5.1. The major version removed deprecated APIs and changed the AI packages; every function the app uses (`initializeApp`, `getDatabase`, `ref`/`set`/`get`/`remove`/`onValue`/`onDisconnect`, `signInAnonymously`, App Check) is unchanged. `npm audit --omit=dev`: **0 vulnerabilities** (the 4 high findings in Firestore -> grpc are gone).
- The online backend is loaded on the first online action (`src/online/lazyTransport.js`), not with the page. It passes the same transport contract as before; a failed load is reported as "offline" and retried. Trust model, rules and the move-log check are unchanged; rules need no re-publishing.
- CSP unchanged (the same hosts, now contacted only by people who play online).

**2026-12-19 (iOS app, Capacitor)**
- New: the native shell (`ios/`, Capacitor 8.7.1, `@capacitor/status-bar` 8.0.4). The native build is the same app with the same CSP; it has no service worker and no App Check, and loads no remote web content (everything is bundled; the web view only talks to Firebase, as the website does). The website build contains no native code (checked in `dist/`).
- Changed: sign-in uses `initializeAuth` with local persistence instead of `getAuth`. The popup/redirect iframe is no longer loaded (the CSP blocked it anyway; inside the iOS app it would hang sign-in). Checked with a fake key: only `identitytoolkit.googleapis.com` is contacted and the error is shown at once.
- Open: without App Check the app, like the website today, can be imitated by any script with the public config (rooms are still limited by the rules, the Spark plan and the cleanup). If App Check enforcement is ever switched on for the database, the app needs App Attest first, or online play in the app stops. The API key may need a separate app key (deployment checklist, step 3).
- `npm audit --omit=dev`: 0 vulnerabilities.

**2026-12-20 (Bagh-Chal: no repeats)**
- New state field `seen` (Bagh-Chal only): a flat list of numbers, three per earlier position (the board read in base 3, in three parts, each below 19,683). It lets every client refuse a move that would bring back a position (rule of the source). Two nesting levels and numbers well inside the database limits, so the rules accept it unchanged. The contract test (150 random games through the Firebase normalisation and the move-log check) and `src/attacks.test.js` cover it; the list is pruned after every goat is placed and eaten goats make older positions unreachable, so it stays short (checked: at most 200 positions in random games).
- The log of moves stays the authority: peers re-play it and compare the state including `seen`, so a forged `seen` is detected like any other forged field.
- `npm audit --omit=dev`: 0 vulnerabilities.

**2026-12-20 (games 3–9: requirements audit)**
- Tests and rules text only: new `logic.test.js` for Hnefatafl, Mangala, Toguz Korgool, Mu Torere, Fanorona and more for Surakarta and Oware; the rules texts of Oware and Fanorona now name the app's own rules. No game logic, state shape, network code or database rules changed (rules need no re-publishing).
- `npm run security`: 153 pass; `npm audit --omit=dev`: 0 vulnerabilities.

**2026-12-20 (Mangala and Toguz Korgool: game length limit)**
- New state field `quiet` (a number, plies since a stone last went into a treasure) in both games. It fits the existing state limits (key name, depth, size); the contract test with Firebase normalisation passes, and old states without it count from 0. Peers re-play the move log and compare the state including `quiet`, so a forged value is detected. Database rules need no re-publishing.
- `npm run security`: 153 pass; `npm audit --omit=dev`: 0 vulnerabilities.

**2026-12-20 (new game: Kōnane)**
- New game folder `src/games/konane/` only; no network code, no database rules change (rules need no re-publishing). State: `board` (36 numbers), `phase`, `chainFrom`, `chainDir`, `plies` (all numbers, -1 for "none"); moves are integers below 100000 (the log limit is unchanged). The contract test with Firebase normalisation and the peer re-verification of 150 random games pass.
- `npm run security`: 167 pass; `npm audit --omit=dev`: 0 vulnerabilities.

**2026-12-20 (platform for wave 2: kinds of pieces, special points, hexagonal and four-row boards)**
- Display and contract only: `games/pieces.js`, `games/hexGrid.js`, GraphBoard, createPitGame, the rules illustrations and the contract test. No network code, no change to `security.js`, `database.rules.json` or the CSP; rules need no re-publishing.
- Piece codes and `pieceText` are derived from the verified state on each client and drawn as SVG text by React (escaped); nothing new is read from the other player. The contract test now refuses piece codes the board cannot draw, also during random games.
- A pit game may keep `hand` (seeds not yet brought in) in its state: an array of numbers within the existing state limits, and counted in the stone total that the contract test checks after every move.
- OWASP Top 10 pass for this change: A01/A07 (access, identity) untouched; A03 no `innerHTML`/`eval` (grep); A04 peer verification unchanged, contract stricter; A05 CSP unchanged; A06/A08 no new dependencies, lockfile unchanged; A02/A09/A10 not affected. No secrets in the diff.
- `npm run security`: 167 pass; `npm audit --omit=dev`: 0 vulnerabilities.

**2026-12-20 (new game: Adugo)**
- New game folder `src/games/adugo/` only; no network code, no database rules change (rules need no re-publishing). State: `board` (31 numbers), `eaten`, `plies`, `quiet` (numbers only); moves are `from * 100 + to` (below 3100). The contract test with Firebase normalisation and the peer re-verification of 150 random games pass; `applyMove` rejects every move outside `legalMoves`. The game length is bounded by `quiet` (120 plies without a capture is a draw).
- `npm run security`: 181 pass; `npm audit --omit=dev`: 0 vulnerabilities.

**2026-12-20 (new game: Awithlaknannai Mosona)**
- New game folder `src/games/awithlaknannai/` plus a catalog drawing (`serpent` in `BoardGlyph.jsx`, static SVG, and the glyph list in `defineGame.js`). No network code, no database rules change (rules need no re-publishing). State: `board` (25 numbers), `chainFrom` (-1 or a point), `plies`, `quiet` (numbers only); moves are `from * 100 + to` (below 2500). A capture chain keeps `currentPlayer`, so only the player in the middle of it can write; every leap is a separate move in the log. The contract test with Firebase normalisation and the peer re-verification of 150 random games pass. The game length is bounded by `quiet` (40 plies without a capture end the game).
- `npm run security`: 181 pass; `npm audit --omit=dev`: 0 vulnerabilities.

**2026-12-20 (new game: Dablot Prejjesne)**
- New game folder `src/games/dablot/` plus the catalog glyph `dablot`; no network code, no database rules change (rules need no re-publishing). State: `board` (72 numbers, piece codes up to 31), `chainFrom` (-1 or a point), `quiet`, `plies`; moves are `from * 100 + to` (below 7200). The contract test with Firebase normalisation and the peer re-verification of 150 random games pass. Every game ends: a capture is permanent, 60 plies without one is a draw.
- OWASP Top 10 pass: access rules, auth, CSP and dependencies untouched; piece signs are fixed strings in the layout, drawn as SVG text by React; `applyMove` rejects every move outside `legalMoves`, so a peer cannot skip a compulsory capture, stop a chain early or take a higher rank (all contract-tested and covered in `logic.test.js`).
- `npm run security`: 209 pass; `npm audit --omit=dev`: 0 vulnerabilities.
**2026-12-20 (new game: Picaria)**
- New game folder `src/games/picaria/` plus a catalog drawing (`picaria`, static SVG). No network code, no database rules change (rules need no re-publishing). State: `board` (9 numbers), `hand` (2 numbers), `plies`, `quiet`, and `seen`, the positions of the moving phase for the repetition rule (numbers below 39,366, at most 101 of them because 100 quiet plies end the game; never empty). The contract test with Firebase normalisation and the peer re-verification of 150 random games pass.
- Picaria check: `npm run security` 209 pass, `npm audit --omit=dev` 0 vulnerabilities.

**2026-12-20 (new game: Alquerque)**
- New game folder `src/games/alquerque/` only (its `layout.js` re-uses the Bagh-Chal board geometry); no network code, no database rules change (rules need no re-publishing). State: `board` (25 numbers), `chainFrom` (-1 or a point), `plies`, `quiet` (numbers only); moves are `from * 100 + to` (below 2500). A capture chain keeps `currentPlayer`, so only the player in the middle of it can write; every jump is a separate move in the log. The contract test with Firebase normalisation and the peer re-verification of 150 random games pass; the game length is bounded by `quiet` (40 plies without a capture is a draw).

**2026-12-20 (new game: Dara)**
- New game folder `src/games/dara/` only; no network code, no database rules change (rules need no re-publishing). State: `board` (30 numbers), `hand` (2 numbers), `removing` (0/1), `plies`, `quiet` (numbers only); moves are integers below 10,030 (placing 0-29, a step 100 and above, taking a piece 10,000 + point). Closing a row keeps `currentPlayer`, so only the player in the middle of the turn can write; the taking is a separate move in the log. The contract test with Firebase normalisation and the peer re-verification of 150 random games pass; the game length is bounded (placing ends after 24 moves, then each 50 plies without a piece taken end it).

**2026-12-20 (new game: Yoté)**
- New game folder `src/games/yote/` only; no network code, no database rules change (rules need no re-publishing). State: `board` (30 numbers), `hand` (2 numbers), `removing` (0/1), `plies`, `quiet` (numbers only); moves are integers below 10,030 (placing 0-29, a step or jump 100 and above, the extra taking 10,000 + point). A jump keeps `currentPlayer` for the extra taking, so only that player can write; the taking is a separate move in the log. The contract test with Firebase normalisation and the peer re-verification of 150 random games pass; the game length is bounded (100 plies without a capture is a draw; each capture removes pieces for good).
- `npm run security`: 209 pass; `npm audit --omit=dev`: 0 vulnerabilities.

**2026-12-20 (new game: Makruk, and the catalog kinds `war` and `position`)**
- New game folder `src/games/makruk/`; the catalog filter gains the kinds `war` and `position` (a fixed list in `catalogFilters.js`, unknown values from the address bar are still ignored). No network code, no database rules change (rules need no re-publishing). State: `board` (64 numbers, piece codes up to 61), `quiet`, `plies`; moves are `from * 100 + to` (below 6400). The contract test with Firebase normalisation and the peer re-verification of 150 random games pass; every game ends (a bia move or capture is permanent progress, 64 plies without one is a draw).
- OWASP Top 10 pass: access rules, auth, CSP and dependencies untouched; piece letters are fixed strings drawn as SVG text; `applyMove` rejects every move outside `legalMoves`, so a peer cannot leave a khun in check or promote wrongly (covered in `logic.test.js`).
- `npm audit --omit=dev`: 0 vulnerabilities.

**2026-12-20 (new game: Agon)**
- New game folder `src/games/agon/`; no network code, no database rules change (rules need no re-publishing). State: `board` (91 numbers, piece codes up to 21), `hand`, `pg`, `pq` (pieces waiting to be put back, two numbers each), `quiet`, `plies`; moves are a cell (below 100), `from * 100 + to`, or `10000 + cell` (all below 100000). The contract test with Firebase normalisation and the peer re-verification of 150 random games pass; every game ends (60 plies without progress or 600 plies in all is a draw, a rule of this app).
- OWASP Top 10 pass: access rules, auth, CSP and dependencies untouched; no user text is drawn; `applyMove` rejects every move outside `legalMoves`, so a peer cannot step outward, enter a gap, skip putting a captured piece back or place a guard on the throne (all contract-tested and in `logic.test.js`).
- `npm audit --omit=dev`: 0 vulnerabilities.
**2026-12-20 (new game: Hare and Hounds)**
- New game folder `src/games/hare-hounds/` plus a catalog drawing (`hare` in `BoardGlyph.jsx`, static SVG, and the glyph list in `defineGame.js`). No network code, no database rules change (rules need no re-publishing). State: `board` (11 numbers), `plies`, `sideways` (0-10) (numbers only); moves are `from * 100 + to` (below 1100). No captures, no multi-step turns. The contract test with Firebase normalisation and the peer re-verification of 150 random games pass. The game length is bounded: the hounds never move back and ten sideways moves in a row end the game.

**2026-12-20 (new game: Cờ gánh)**
- New game folder `src/games/co-ganh/` only (its `layout.js` re-uses the Bagh-Chal board geometry); no network code, no database rules change (rules need no re-publishing). State: `board` (25 numbers), `plies`, `quiet` (numbers only); moves are `from * 100 + to` (below 2500). A move is a single step, so there are no multi-step turns. The contract test with Firebase normalisation and the peer re-verification of 150 random games pass; pieces are conserved (16) and the game is bounded: 60 plies without a conversion is a draw, and 200 plies in all end it (found by the contract test: without this cap random games could convert back and forth for ever).
- `npm run security`: 265 pass; `npm audit --omit=dev`: 0 vulnerabilities.

**2026-12-20 (new game: Jungle / Dou Shou Qi)**
- New game folder `src/games/jungle/` plus the catalog glyph `jungle`; no network code, no database rules change (rules need no re-publishing). State: `board` (63 numbers, piece codes up to 81), `quiet`, `plies`; moves are `from * 100 + to` (below 6300). The contract test with Firebase normalisation and the peer re-verification of 150 random games pass; every game ends (a capture is permanent, 60 plies without one is a draw).
- OWASP Top 10 pass: no change to access rules, auth, CSP or dependencies; animal signs are fixed emoji in the layout, drawn as SVG text by React; `applyMove` rejects every move outside `legalMoves` (contract-tested), so a peer cannot slip in a leap past a rat or a move into its own den.
- `npm run security`: 181 pass; `npm audit --omit=dev`: 0 vulnerabilities.

**2026-12-20 (new game: Pallanguzhi)**
- New game folder `src/games/pallanguzhi/` only (the `pits:7` catalog drawing already existed); no network code, no database rules change (rules need no re-publishing). State: `pits` (14 numbers), `kazans` (2), `quiet`, `currentPlayer`, `gameOver`, `winner` (numbers and booleans only); a move is a pit number 0-13. A relay is capped at 1,000 drops so `applyMove` always returns; 50 moves each without a seed won end the game, so it is bounded; the seed total (84) is checked by the contract test. The contract test with Firebase normalisation and the peer re-verification of 150 random games pass.
- `npm run security`: 306 pass; `npm audit --omit=dev`: 0 vulnerabilities.

**2026-12-20 (new game: Buga-shadara)**
- New game folder `src/games/buga-shadara/` only (plus a catalog drawing `buga` in `BoardGlyph.jsx`, its name in the `defineGame.js` glyph check); no network code, no database rules change (rules need no re-publishing). State: `board` (43 numbers), `hand`, `taken`, `plies`, `quiet` (numbers only); moves are integers below 2,000 (a drop is the point, a step or jump is 100 + from * 43 + to). The game length is bounded: the dogs drop at most 16 times, then 60 moves without a capture is a draw, and every capture removes a dog for good. The contract test with Firebase normalisation and the peer re-verification of 150 random games pass.

**2026-12-20 (new game: Ugolki)**
- New game folder `src/games/ugolki/` only (reuses the `grid` catalog drawing); no network code, no database rules change (rules need no re-publishing). State: `board` (64 numbers), `turns` (2), `chain` (never empty: `[-1]` when no jump chain), `finish`, `plies` (numbers only); moves are integers below 20,001 (`from * 100 + to`, `20000` stops a chain). A jump chain keeps `currentPlayer`, so only that player can write, and a piece never revisits a point in one turn, so chains are finite; every game ends at the latest after 80 moves each. The contract test with Firebase normalisation and the peer re-verification of 150 random games pass.
- `npm run security`: 265 pass; `npm audit --omit=dev`: 0 vulnerabilities.

**2026-12-20 (new game: Omweso)**
- New game folder `src/games/omweso/`; no network code, no database rules change (rules need no re-publishing). State: `pits` (32 numbers, at most 64 each), `quiet`; a move is a pit number. The contract test with Firebase normalisation and the peer re-verification of 150 random games pass, and the seeds are conserved after every move. A turn sows at most 2000 seeds (a cycle guard), so a game cannot hang a client; 80 plies without a capture is a draw.
- OWASP Top 10 pass: access rules, auth, CSP and dependencies untouched; no user text is drawn; `applyMove` rejects every move outside `legalMoves`.
- `npm audit --omit=dev`: 0 vulnerabilities.
**2026-12-20 (new game: Congkak)**
- New game folder `src/games/congkak/` only (the `pits:7:stores` catalog drawing already existed); no network code, no database rules change (rules need no re-publishing). State: `pits` (14 numbers), `kazans` (2), `currentPlayer`, `gameOver`, `winner` (numbers and booleans only); a move is a hole number 0-13. A relay is capped at 1,000 drops so `applyMove` always returns; every turn banks at least one seed in the mover's store, so a game has at most 98 turns, and the stone total (98) is checked by the contract test. The contract test with Firebase normalisation and the peer re-verification of 150 random games pass.
- `npm run security`: 264 pass; `npm audit --omit=dev`: 0 vulnerabilities.

**2026-12-20 (new game: Rithmomachia)**
- New game folder `src/games/rithmomachia/` only; no network code, no database rules change (rules need no re-publishing). State: `board` and `num` (128 numbers each), `cap` (2), small integers; a move is `from * 128 + to` (at most 16383, inside the 0..99999 range). The contract test with Firebase normalisation and the peer re-verification of 150 random games pass; pieces on the board plus captured pieces always equal 48. Every move is re-checked by `isLegalMove` on both sides; 100 plies without a capture is a draw, so a game cannot run forever.
- Piece numbers are drawn as text by the existing SVG board (React text nodes, no HTML injection).
- `npm run security`: 361 pass; `npm audit --omit=dev`: 0 vulnerabilities. Bot vs random (medium, 4 games per side): 5 won, 3 drawn, 0 lost.
**2026-12-20 (new game: Bao la Kiswahili)**
- New game folder `src/games/bao/`; no network code, no database rules change (rules need no re-publishing). State: `pits` (32 numbers), `hand` (2), small integer stage fields and flags; a move is a pit number or one of four stage choices (100..103), all inside the 0..99999 move range. The contract test with Firebase normalisation and the peer re-verification of 150 random games pass, and the seeds are conserved after every move (a capture is taken only when its kichwa choice resolves). A sowing is capped at 2000 drops (a cycle guard), so a game cannot hang a client; 100 plies without a capture is a draw.
- Shared code: `createPitGame.jsx` renders choice buttons from `logic.CHOICES` as plain React text (no HTML injection); `contract.test.js` checks the pit owner only for pit moves.
- `npm audit --omit=dev`: 0 vulnerabilities; no new dependencies, no secrets, no CSP change.
- `npm run security`: 360 pass; `npm audit --omit=dev`: 0 vulnerabilities; strength: 16/16 wins vs random.

**2026-12-21 (wave 3: fair throws for dice and sticks)**
- New: `src/fair.js` (hash chain, reveals, throw), `src/online/fairPlay.js` (the two sides of a throw), a `chance(state)` export for games, the
  check of throws in `verifySyncedState`, `commit` per seat and the `fair` node in `database.rules.json` (**publish the rules**), `pushReveal`
  in both transports, and the Throw button and local throws in `GameShell`. No game uses it yet: the first chance game (wave 3) does. Full threat model above.
- Deeper review for this change (beyond OWASP): ordering of reveals (the rules and the memory transport both make the roller go last); reuse of a
  reveal for another position, room or seat; changing the commitment by leaving and re-joining; equal commitments; wrong-length or upper-case hex;
  throw written in the log that differs from the reveals, also when the rest of the log is rewritten consistently; reveals missing from the room;
  a log checked incrementally with changed commitments; bias and distribution of the draw; rules simulator: stranger, third seat, subtree writes,
  overwrite, delete, wrong position, before the guest sits, after the game ends, plain rooms.
- OWASP Top 10 pass: A01 (access) new write rules are per seat owner, write-once, position-bound, covered in `src/rules.test.js`; A02 (cryptography)
  secrets from `crypto.getRandomValues`, SHA-256 with domain separation, no `Math.random` (grep), secret stays in `localStorage` only; A03 no `innerHTML`/`eval`
  (grep), reveals are fixed-format hex checked by the rules and by `isHex32`; A04 (insecure design) the throw is verified by peers, stalling documented (F9); A05 CSP and
  referrer policy unchanged, no new host; A06/A08 no new dependency, lockfile unchanged; A07 seats still bound to the anonymous uid; A09 nothing is logged; A10 n/a.
- Open: F9 (stalling) is accepted; a timeout/resign rule is in the backlog. The computer's search treats a throw as a move it can choose, so a game with
  chance must bring its own expectimax before it offers play against the computer (docs/ARCHITECTURE.md).
- `npm run security`, `npm test`, `npm run lint`, `npm run build` and `npm audit --omit=dev`: see the pull request.

**2026-12-21 (wave 3, game 1: Royal Game of Ur, the first game with throws)**
- New: `src/games/ur/` (rules, layout, texts, About, tests), the computer's expectimax (`chance` in `src/ai/search.js`), the dice strip (`ThrowDice`, React text only),
  a `tray` special point, a glyph, take back for games with chance (`src/undo.js`). No change to `database.rules.json` (publish nothing), no new dependency, no new host, no CSP change.
- The throw is the move `20 + k` of the log, checked by `verifySyncedState` against the commit-reveal values like in the fixture game; `src/games/ur/fair.test.js` plays whole games between
  two clients through the in-memory backend and shows that a throw rewritten at the first throw or in mid-game stops the game (`unfair-throw`). A game has a proven end: 1,500 plies at most (the log limit is 5,000, a chain is 5,000 long), random games end in under 400.
- Local play and the computer: the throw is drawn by `crypto.getRandomValues` (`localThrow`); `Math.random` appears only as the default `rng` of the search, which never draws a throw in the app.
- Take back cannot be used to throw again: it keeps the throw and undoes the decision only (tested).
- OWASP Top 10: A01 no new write path, rules unchanged; A02 no new cryptography (the secrets and the draw are the platform's); A03 the dice line, the history and the counts are React text nodes, no `innerHTML`/`eval` (grep);
  A04 stalling stays F9, accepted; A05 no config change; A06/A08 lockfile unchanged, `npm audit --omit=dev` clean; A07 unchanged; A09 nothing logged; A10 n/a.
- `npm test`: 944 pass; `npm run security`: 450 pass; `npm audit --omit=dev`: 0 vulnerabilities; `npm run lint`: 0 errors; `npm run build`: ok. Tried in a browser (an online game against a bot with a real commit-reveal, two whole games, and a game against the computer with take back).

**2026-12-21 (wave 3, game 2: Senet)**
- New game folder `src/games/senet/` (rules, layout, texts, About, tests) and small shared parts: sticks in `ThrowDice` (React/SVG, no HTML), a `senet` catalog glyph, `fixedView` in a layout (the board is not turned). No change to `database.rules.json`, no new dependency, no new host, no CSP change.
- `npm test`: 980 pass; `npm audit --omit=dev`: 0 vulnerabilities; lint 0 errors; build ok. Tried in a browser: an online game against a bot with a real commit-reveal (80+ throws).
- State: `board` (30 small integers), `off` (2), a few counters; a move is a throw (20..24) or `100 + from * 32 + to` (at most 1059), inside 0..99999. Online the throw is the platform's commit-reveal; `src/games/senet/fair.test.js` plays whole games between two clients and shows that a throw rewritten at the first throw or in mid-game stops the game (`unfair-throw`). A game has a proven end: 2,000 plies at most (the log limit is 5,000, a chain is 5,000 long); random games end in under 450.
- OWASP Top 10: A01 no new write path, rules unchanged; A02 no new cryptography; A03 all text is React text nodes, no `innerHTML`/`eval` (grep); A04 stalling stays F9, accepted; A05 no config change; A06/A08 lockfile unchanged, `npm audit --omit=dev` clean; A07 unchanged; A09 nothing logged; A10 n/a.

**2026-12-22 (wave 3, game 3: Tâb)**
- New game folder `src/games/tab/` (rules, layout, texts, About, tests) and small shared parts: a second line in `ThrowDice` for the throws still to play (React text), a `track` catalog glyph, and a fix in `GameShell`: the computer's "thinking" flag of the local game no longer carries over into an online room (it showed "AI thinking…" on the player's own turn). No change to `database.rules.json`, no new dependency, no new host, no CSP change.
- `npm test`: 1020 pass; `npm run security`: 482 pass; `npm audit --omit=dev`: 0 vulnerabilities; lint 0 errors; build ok. Tried in a browser: a whole online game against a bot with a real commit-reveal (91 throws, 83 moves, ends with a winner), and a local game against the computer with take back.
- State: `cnt`, `who`, `lvl` (36 small integers each), `pend` (5), a few counters and `trail`, a number below 1,000,000 that depends on every move in order. The throws of one turn commute, so without `trail` a log with two throws swapped reached the same position and the check "a log is the history of its state" (`attacks.test.js`) let it through; the test found this. A move is a throw (20..24), `SKIP` (90) or `100 + from * 36 + to` (at most 1,395), inside 0..99999. Online the throw is the platform's commit-reveal; `src/games/tab/fair.test.js` plays whole games between two clients and shows that a throw rewritten at the first throw or in mid-game stops the game (`unfair-throw`). A game has a proven end: 2,000 plies at most (the log limit is 5,000); random games end in under 700.
- OWASP Top 10: A01 no new write path, rules unchanged (every number of the state stays inside the ±1,000,000 that `database.rules.json` allows: the test of the database rules would have refused it otherwise); A02 no new cryptography; A03 all text is React text nodes, no `innerHTML`/`eval` (grep); A04 stalling stays F9, accepted (the 2,000-ply limit ends it); A05 no config change; A06/A08 lockfile unchanged, `npm audit --omit=dev` clean; A07 unchanged; A09 nothing logged; A10 n/a.

**2026-12-22 (wave 3, game 4: Sáhkku)**
- New game folder `src/games/sahkku/` (rules, layout, texts, About, tests) and one small shared part, a `sahkku` catalog glyph (SVG). No change to `database.rules.json`, no new dependency, no new host, no CSP change.
- `npm test`: 1056 pass (this includes the rules, security and attack tests and the contract tests for every game); `npm audit --omit=dev`: 0 vulnerabilities; lint 0 errors; build ok. Tried in a browser: a whole online game against a bot with a real commit-reveal (93 throws, 70 moves, ends with a winner).
- State: `b` (45 small integers), `king`, `kown`, `pend` (4), `dice` (3), a few counters and `trail` (below 1,000,000, depends on every move in order, as in Tâb, so a log with two dice swapped does not reach the same state); every number stays inside the ±1,000,000 that `database.rules.json` allows. A move is a throw (30..33), the wake-up (90) or `100 + from * 45 + to` (at most 2,124), inside 0..99999. Online every die is thrown by the platform's commit-reveal; `src/games/sahkku/fair.test.js` plays whole games between two clients and shows that a throw rewritten at the first throw or in mid-game stops the game (`unfair-throw`). A game has a proven end: 3,500 plies at most (the log limit is 5,000); random games end in under 1,000.
- OWASP Top 10: A01 no new write path, rules unchanged; A02 no new cryptography; A03 all text is React text nodes, no `innerHTML`/`eval` (grep); A04 stalling stays F9, accepted (the 3,500-ply limit ends it); A05 no config change; A06/A08 lockfile unchanged, `npm audit --omit=dev` clean; A07 unchanged; A09 nothing logged; A10 n/a.

**2026-12-22 (chess clocks and the two minutes to come back, online)**
- New: per-player chess clock by game length, 2 minutes to come back after dropping off, a loss by leaving or by pressing *Leave room* in a running game, shown on the player cards and in the status line (en/ru/de). Everything that decides a result uses the database server's time (`now` in the rules). Threat model T1-T14 and the rules of the app: "Time: chess clocks and leaving a game". This closes the residual risk of the fair throw (F9) as far as it can be closed without a server of our own.
- **The rules changed: publish `database.rules.json` in the Firebase console** (checklist above, new Playground cases). Old games in progress end when they are published; no data migration.
- Tests: the rules simulator (`src/rules.test.js`: stamps, limit, presence, forfeit, reveal stamps), the clock arithmetic (`src/online/clock.test.js`), the transport contract for both backends (`transport.contract.js`), a whole game with throws and clocks (`src/online/fairPlay.test.js`), the verification of stamps (`src/security.test.js`), the sweep of forfeited rooms (`src/roomCleanup.test.js`).
- Checked, no findings: no `innerHTML`/`eval`; the text on the screen (names, times) is React text; the new nodes cannot be used as storage (T12); no new dependency, host or CSP change; secrets: none added.
- OWASP Top 10: A01 new write paths (`forfeit`, `fair/<i>/a<seat>`, `offlineAt`, `joinedAt`) are each limited to the right seat and tested against strangers, the wrong seat and repeats; A02 no new cryptography; A03 all text is React text nodes (names, times), no `innerHTML`/`eval` (grep); A04 the main point of this change: time is judged on the server's time and derived identically by both clients (T1-T14); A05 no config or CSP change; A06/A08 lockfile unchanged, no new dependency, `npm audit --omit=dev`: 0 vulnerabilities; A07 unchanged (uid bound to the seat); A09 nothing logged; A10 n/a.
- `npm test`: 1103 pass; lint 0 errors; build ok. Also tried, outside the repository: the real `useOnlineGame` hook of both seats against the in-memory backend with a fake clock (a forfeit after exactly two minutes, a guest who comes back in time, a loss on time, a resign, a resume after a reload). Not tried: a real Firebase project (the rules were run in the open-source simulator; check the Playground cases in the deployment checklist once published).

**2026-12-22 (rules of Ur, Senet, Tâb and Sáhkku checked against their sources)**
- Rules of Sáhkku (a waking soldier goes one line; three X are used or thrown again) and Tâb (stacks in the enemy home row; a piece there may go on when only one stack is left at home and no 1 divides it), and texts of all four games. No change to `database.rules.json`, no dependency, no new host, no CSP change, no secret.
- `npm test`: 1057 pass before the merge with the chess clocks (with the rules, security, attack and fair-throw tests), run again by CI after it; `npm audit --omit=dev`: 0 vulnerabilities; lint 0 errors; build ok. Tried in a browser: throwing three X again, waking a soldier.
- Sáhkku's "throw again" is the move 91 and is legal only while all three X are unused; the new dice are new throws of the commit-reveal, so it cannot be used to refuse a throw. The former wake-up move 90 is gone. An online game of Sáhkku or Tâb begun before this change can fail the replay check afterwards and stops.
- OWASP Top 10: A01 no new write path, rules unchanged; A02 no new cryptography; A03 all text is React text nodes, no `innerHTML`/`eval` (grep of the diff); A04 the ply limits still end every game; A05 no config change; A06/A08 lockfile unchanged, audit clean; A07 unchanged; A09 nothing logged; A10 no new request.
