import { test } from 'node:test';
import assert from 'node:assert/strict';
import { legalText, CONTACT, UPDATED } from './texts.js';
import { LIMITS } from '../roomCleanup.js';
import { SUPPORTED_LANGS } from '../prefs.js';

const shape = (doc) => doc.sections.map((s) => [Boolean(s.h), s.p?.length ?? 0, s.list?.length ?? 0]);

test('every interface language has the privacy policy and the support page, with the same structure', () => {
  for (const lang of SUPPORTED_LANGS) {
    const t = legalText[lang];
    assert.ok(t, `missing ${lang}`);
    for (const doc of ['privacy', 'support']) {
      assert.ok(t[doc].title && t[doc].intro.length, `${lang} ${doc}`);
      assert.deepEqual(shape(t[doc]), shape(legalText.en[doc]), `${lang} ${doc} differs from en`);
      assert.ok(t.links[doc]);
    }
  }
});

test('the policy states the deletion times the cleanup really uses', () => {
  const hours = (ms) => String(ms / 3_600_000);
  for (const lang of SUPPORTED_LANGS) {
    const text = JSON.stringify(legalText[lang].privacy);
    for (const limit of [LIMITS.waiting, LIMITS.finished, LIMITS.idle]) assert.ok(text.includes(hours(limit)), `${lang}: ${hours(limit)} h`);
  }
});

test('contact and date are well-formed', () => {
  assert.match(UPDATED, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(CONTACT.issues, /^https:\/\/github\.com\//);
  assert.ok(CONTACT.email === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(CONTACT.email));
});
