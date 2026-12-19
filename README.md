# InTraGames
 
A small web app for playing traditional board games in the browser, including **Toguz Korgool**.
 
**Live:** https://kriscanin1-cloud.github.io/InTraGames/
 
## What you can do
- Play several traditional games
- Choose how to play: two players on one computer, online, or against a bot
## How it was built
- Built with **Claude** as my coding partner: first working version in about 4 hours, then iterated on it
- **React + Vite**, deployed on **GitHub Pages**
## Run locally
Needs Node 22.

```bash
npm ci
npm run dev
```

Online play needs a `.env.local` with the `VITE_FIREBASE_*` values of your Firebase project (never commit it). Without it everything but online play works.

### iOS app

On a Mac with the current Xcode (26 or newer, which App Store uploads require):

```bash
npm ci
npm run ios
```

This makes the native build, copies it into `ios/` and opens the project in Xcode. Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#building-for-the-app-store-capacitor).

## Documentation

- [Architecture and how to add a game](docs/ARCHITECTURE.md)
- [Security audit and deployment checklist](SECURITY.md)
- [App Store: listing, privacy answers, what is left](docs/APP_STORE.md)

```bash
npm test        # rules, contract and security tests
npm run security                       # dependency audit + security tests
npm run new-game -- <slug> "<Title>"   # scaffold a new game
```
