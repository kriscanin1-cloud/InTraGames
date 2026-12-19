// Draws the iOS app icon and launch screen from public/favicon.svg into the Xcode asset catalog (ios/App/App/Assets.xcassets).
// Run after changing the icon: npm run ios:assets
//
// - App icon: 1024x1024, square and opaque (iOS rounds the corners itself and App Store Connect rejects transparency).
// - Launch screen: the icon in the middle of the app's background colour, light and dark (the device's appearance picks one).
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const ASSETS = 'ios/App/App/Assets.xcassets';
const LIGHT_BG = '#EEF2EF'; // --bg in src/index.css
const DARK_BG = '#0F1714';
const SPLASH = 2732; // one square image covers every iPhone and iPad; the launch screen crops it to fill

const svg = readFileSync('public/favicon.svg', 'utf8');
// the favicon has its own rounded corners; the app icon must be a full square
const square = svg.replace(/<rect width="512" height="512" rx="\d+"/, '<rect width="512" height="512"');
if (square === svg) throw new Error('favicon.svg changed shape: update the background rect pattern in scripts/ios-assets.mjs');

const icon = await sharp(Buffer.from(square), { density: 300 })
  .resize(1024, 1024)
  .flatten({ background: '#c4855a' })
  .removeAlpha()
  .png()
  .toBuffer();
writeFileSync(`${ASSETS}/AppIcon.appiconset/AppIcon-512@2x.png`, icon);

const mark = await sharp(Buffer.from(svg), { density: 300 }).resize(440, 440).png().toBuffer();
async function splash(background) {
  return sharp({ create: { width: SPLASH, height: SPLASH, channels: 3, background } })
    .composite([{ input: mark, gravity: 'center' }])
    .removeAlpha()
    .png()
    .toBuffer();
}
writeFileSync(`${ASSETS}/Splash.imageset/splash-2732x2732.png`, await splash(LIGHT_BG));
writeFileSync(`${ASSETS}/Splash.imageset/splash-2732x2732-dark.png`, await splash(DARK_BG));
writeFileSync(`${ASSETS}/Splash.imageset/Contents.json`, `${JSON.stringify({
  images: [
    { idiom: 'universal', filename: 'splash-2732x2732.png' },
    { idiom: 'universal', filename: 'splash-2732x2732-dark.png', appearances: [{ appearance: 'luminosity', value: 'dark' }] },
  ],
  info: { version: 1, author: 'xcode' },
}, null, 2)}\n`);

console.log('iOS app icon and launch screen written to', ASSETS);
