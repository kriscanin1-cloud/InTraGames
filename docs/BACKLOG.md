# Backlog

Ideas and decisions that are agreed but not scheduled yet. When one is taken up it moves into a branch and out of this file.

## Games
- **Traditional (historical) Mangala** as a second variant next to the modern Turkish rules: capture when the last
  stone makes a pit 2 or 4, chain backwards, captures on both sides (sources: Wikipedia "Mangala (game)", WikiManqala).
  Needs a variant switch in the game page (same board, different logic module).
- Next: Yut-nori (East Asia, a race; online needs fair shared randomness, so it comes last). Seega (North Africa) is postponed: its custodian capture repeats Hnefatafl's.
- Hnefatafl: measure the strength of the "Master" level (long games did not fit the time budget of the last check).

## Platform
- **GameShell and the React Compiler rules** (eslint-plugin-react-hooks 7.1): 6 warnings in `GameShell.jsx` (setState
  inside effects, refs read during render, `Date.now()` in render). They work today; rework them (derive state instead of
  syncing it, move ref updates into effects) and then turn the three rules back into errors in `eslint.config.js`.
- **Settings**: move the sound switch from the game page into Settings.
- **More interface languages**: Kazakh, Kyrgyz, Turkish (fonts already cover their letters; each needs a native-speaker check).
- Accounts and online rating: Firebase anonymous auth can be linked to a real account later (keeps the uid and stats).
  App Store rules: account deletion inside the app; Sign in with Apple if any other social login is offered.
- Rematch and resign in online games (resign needs a rules path: today only the player on turn may write).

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

- Toguz Korgool and Mangala: a draw rule for endless games (no capture for N moves), so a game always ends well within the 5,000-move log limit (see SECURITY.md, 2026-12-19).
