/**
 * "About the game" texts live next to each game as src/games/<slug>/about.js and are loaded only when the dialog is
 * opened (they are not part of the game's chunk). Discovered like the games themselves: no list to maintain.
 */
const loaders = import.meta.glob('./*/about.js');

/** Does this game have an "About" text? (synchronous: decides whether the button is shown) */
export const hasAbout = (slug) => Object.prototype.hasOwnProperty.call(loaders, `./${slug}/about.js`);

/** Resolves to { sources, en, ru, de } or null. */
export async function loadAbout(slug) {
  const load = loaders[`./${slug}/about.js`];
  return load ? (await load()).default : null;
}
