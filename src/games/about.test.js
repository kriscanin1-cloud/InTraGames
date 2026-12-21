/**
 * "About the game" (games/<slug>/about.js): every playable game has one, complete in en/ru/de, with sources and an
 * honest note, and no text ties a game to a modern state. Separate from contract.test.js because it needs no play-outs.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { validateAbout, MODERN_STATES } from './defineGame.js';

const dir = path.dirname(fileURLToPath(import.meta.url));
const slugs = fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const playable = slugs.filter((s) => fs.existsSync(path.join(dir, s, 'logic.js')));
const text = (l, ...parts) => ({ sources: ['x'], en: ok(), ru: ok(), de: ok(), [l]: { sections: [{ title: 'a', text: parts.join(' ') }, { title: 'b', text: 'b' }], note: 'n' } });
const ok = () => ({ sections: [{ title: 'a', text: 'a' }, { title: 'b', text: 'b' }], note: 'n' });

for (const slug of playable) {
  test(`${slug}: about.js is complete in en/ru/de and names no modern state`, async () => {
    const file = path.join(dir, slug, 'about.js');
    assert.ok(fs.existsSync(file), `${slug}/about.js is required for playable games`);
    const about = (await import(pathToFileURL(file).href)).default;
    assert.deepEqual(validateAbout(about, slug), []);
  });
}

test('validateAbout catches the usual mistakes', () => {
  assert.deepEqual(validateAbout(text('en', 'a game of the Bororo'), 'x'), []);
  assert.match(validateAbout(text('en', 'a game from Indonesia'), 'x')[0], /modern state/);
  assert.match(validateAbout(text('ru', 'игра из России'), 'x')[0], /modern state/);
  assert.match(validateAbout(text('de', 'ein Spiel aus England'), 'x')[0], /modern state/);
  assert.deepEqual(validateAbout(text('ru', 'игра германских племён и иранских кочевников'), 'x'), []); // peoples are fine, states are not
  assert.ok(validateAbout({ ...text('en', 'x'), sources: [] }, 'x').length > 0);
  assert.ok(validateAbout({ ...text('en', 'x'), de: { sections: [{ title: 'a', text: 'a' }], note: 'n' } }, 'x').length > 0);
  assert.ok(validateAbout({ ...text('en', 'x'), ru: { ...ok(), note: '' } }, 'x').length > 0);
  assert.ok(validateAbout(text('en', 'y'.repeat(2000)), 'x').length > 0);
  assert.ok(Object.keys(MODERN_STATES).join() === 'en,ru,de');
});
