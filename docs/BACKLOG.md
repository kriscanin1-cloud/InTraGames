# Backlog

Ideas and decisions that are agreed but not scheduled yet. When one is taken up it moves into a branch and out of this file.

## Games
- **Traditional (historical) Mangala** as a second variant next to the modern Turkish rules: capture when the last
  stone makes a pit 2 or 4, chain backwards, captures on both sides (sources: Wikipedia "Mangala (game)", WikiManqala).
  Needs a variant switch in the game page (same board, different logic module).
- Bagh-Chal (Himalaya), Fanorona (Madagascar), Seega (North Africa), Hnefatafl (Northern Europe), Surakarta (Southeast Asia).

## Platform
- **Settings**: move the sound switch from the game page into Settings.
- **More interface languages**: Kazakh, Kyrgyz, Turkish (fonts already cover their letters; each needs a native-speaker check).
- **Firebase 13** (Dependabot): closes 4 npm-audit findings in Firestore/grpc (not shipped to the browser today).
  Together with it: **load Firebase only for online play** (today it is ~40% of the first download: 133 KB -> ~83 KB gzip).
- Accounts and online rating: Firebase anonymous auth can be linked to a real account later (keeps the uid and stats).
  App Store rules: account deletion inside the app; Sign in with Apple if any other social login is offered.
- Rematch and resign in online games (resign needs a rules path: today only the player on turn may write).

## Sharing
- "Share invite" button using the system share sheet (navigator.share) next to "Copy link".

- Toguz Korgool and Mangala: a draw rule for endless games (no capture for N moves), so a game always ends well within the 5,000-move log limit (see SECURITY.md, 2026-12-19).
