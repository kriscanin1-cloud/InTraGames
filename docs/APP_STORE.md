# App Store

What the App Store listing needs and where it comes from. Build steps: [ARCHITECTURE.md](ARCHITECTURE.md#building-for-the-app-store-capacitor).

## Addresses for App Store Connect

| Field | Value |
|---|---|
| Privacy Policy URL | https://kriscanin1-cloud.github.io/InTraGames/privacy/ |
| Support URL | https://kriscanin1-cloud.github.io/InTraGames/support/ |
| Marketing URL (optional) | https://kriscanin1-cloud.github.io/InTraGames/ |

Both pages are also in the app (Settings, at the bottom) in English, Russian and German. Their text lives in
`src/legal/texts.js`; `src/legal/texts.test.js` keeps the three languages in step and checks that the deletion times match
`src/roomCleanup.js`. Change the date (`UPDATED`) whenever the policy changes.

Before submitting: fill in `CONTACT.email` and `CONTACT.controller` (name of the person responsible) in `src/legal/texts.js`.
The EU's GDPR expects the controller's name and a contact address in the policy; Apple expects a way to reach support.

## App Privacy answers (App Store Connect, App Privacy)

"Do you or your third-party partners collect data from this app?" **Yes**, two types, both only for online play:

| Data type | Used for | Linked to the user's identity | Used for tracking |
|---|---|---|---|
| Identifiers, User ID (the anonymous Firebase ID) | App Functionality | No | No |
| User Content, Gameplay Content (player name typed for the room, moves) | App Functionality | No | No |

Not collected: contact info, location, purchases, usage data, diagnostics (the app sends no analytics or crash reports of its
own). Settings, the saved game and statistics stay on the device, which Apple does not count as collecting.
The IP address Google sees when connecting is not stored or used by the app, so it is not declared as a data type.

## Still to prepare

- Store texts in en/ru/de: subtitle (30 characters), description, keywords (100 characters), promotional text; age rating
  answers (no violence, no chat, no purchases: expected rating 4+).
- Screenshots: iPhone 6.9" (1320 x 2868) and iPad 13" (2064 x 2752), in each language.
- Native features before submission (Game Center, haptics, share sheet), so the app offers more than the website
  (App Review Guideline 4.2).
