# Backlog

Ideas and decisions that are agreed but not scheduled yet. When one is taken up it moves into a branch and out of this file.

## Games
- **Traditional (historical) Mangala** as a second variant next to the modern Turkish rules: capture when the last
  stone makes a pit 2 or 4, chain backwards, captures on both sides (sources: Wikipedia "Mangala (game)", WikiManqala).
  Needs a variant switch in the game page (same board, different logic module).
- Next: Surakarta (Southeast Asia, captures along the loops), then Yut-nori (East Asia, a race; online needs fair shared
  randomness, so it comes last). Seega (North Africa) is postponed: its custodian capture repeats Hnefatafl's.
- Hnefatafl: measure the strength of the "Master" level (long games did not fit the time budget of the last check).

## Platform
- **GameShell and the React Compiler rules** (eslint-plugin-react-hooks 7.1): 6 warnings in `GameShell.jsx` (setState
  inside effects, refs read during render, `Date.now()` in render). They work today; rework them (derive state instead of
  syncing it, move ref updates into effects) and then turn the three rules back into errors in `eslint.config.js`.
- **Settings**: move the sound switch from the game page into Settings.
- **More interface languages**: Kazakh, Kyrgyz, Turkish (fonts already cover their letters; each needs a native-speaker check).
- **Firebase 13** (Dependabot): closes 4 npm-audit findings in Firestore/grpc (not shipped to the browser today).
  Together with it: **load Firebase only for online play**. Today `main.jsx` imports `./online`, so firebase/app and
  firebase/database are in the first download of every visitor (main chunk 467 KB, 149 KB gzip; about 40% of it is
  Firebase). A transport that loads `firebaseTransport.js` on its first call fixes this, and also lets the app run
  offline modes without any Firebase configuration (today a build without it shows an empty page).
- Accounts and online rating: Firebase anonymous auth can be linked to a real account later (keeps the uid and stats).
  App Store rules: account deletion inside the app; Sign in with Apple if any other social login is offered.
- Rematch and resign in online games (resign needs a rules path: today only the player on turn may write).

## Sharing
- "Share invite" button using the system share sheet (navigator.share) next to "Copy link".

- Toguz Korgool and Mangala: a draw rule for endless games (no capture for N moves), so a game always ends well within the 5,000-move log limit (see SECURITY.md, 2026-12-19).
