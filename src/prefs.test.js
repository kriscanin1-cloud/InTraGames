import test from 'node:test';
import assert from 'node:assert/strict';
import { detectLang, createPrefs } from './prefs.js';

const memory = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m }; };

test('detectLang picks the first supported browser language', () => {
  assert.equal(detectLang(['ru-RU', 'en']), 'ru');
  assert.equal(detectLang(['fr-FR', 'de-AT', 'en']), 'de');
  assert.equal(detectLang(['fr', 'ja']), 'en');
  assert.equal(detectLang([]), 'en');
  assert.equal(detectLang(undefined), 'en');
});

test('language: saved choice wins over the browser, junk falls back', () => {
  const s = memory();
  const p = createPrefs(s);
  assert.equal(p.getLang(['de']), 'de');
  p.setLang('ru');
  assert.equal(p.getLang(['de']), 'ru');
  s.setItem('intragames:lang', JSON.stringify('xx'));
  assert.equal(p.getLang(['de']), 'de');
  p.setLang('xx'); // unsupported values are not stored
  assert.equal(s.getItem('intragames:lang'), JSON.stringify('xx')); // unchanged junk, not overwritten
});

test('name is sanitised on write and on read', () => {
  const s = memory();
  const p = createPrefs(s);
  p.setName('  Ali‮  ');
  assert.equal(p.getName(), 'Ali');
  s.setItem('intragames:name', JSON.stringify('x'.repeat(80)));
  assert.equal(p.getName().length, 20);
  p.setName('');
  assert.equal(p.getName(), '');
});

test('sound defaults to on and remembers off', () => {
  const p = createPrefs(memory());
  assert.equal(p.getSound(), true);
  p.setSound(false);
  assert.equal(p.getSound(), false);
});

test('session round trip rejects malformed data', () => {
  const s = memory();
  const p = createPrefs(s);
  p.setSession('toguz', { code: 'ABCD23', seat: 1 });
  assert.deepEqual(p.getSession('toguz'), { code: 'ABCD23', seat: 1 });
  s.setItem('intragames:session:toguz', JSON.stringify({ code: 5, seat: 7 }));
  assert.equal(p.getSession('toguz'), null);
  p.setSession('toguz', null);
  assert.equal(p.getSession('toguz'), null);
});

test('the saved seat of a game with chance keeps its fair-throw secret, and nothing else that is not a secret', () => {
  const s = memory();
  const p = createPrefs(s);
  const secret = 'ab'.repeat(32);
  p.setSession('dice', { code: 'ABCD23', seat: 0, secret });
  assert.deepEqual(p.getSession('dice'), { code: 'ABCD23', seat: 0, secret });
  for (const bad of ['short', 'AB'.repeat(32), 42, null, { x: 1 }]) {
    s.setItem('intragames:session:dice', JSON.stringify({ code: 'ABCD23', seat: 0, secret: bad }));
    assert.deepEqual(p.getSession('dice'), { code: 'ABCD23', seat: 0 }, `ignored: ${JSON.stringify(bad)}`);
  }
});

test('works with no storage at all and with storage that throws', () => {
  const none = createPrefs(null);
  none.setLang('ru'); none.setName('A'); none.setSound(false);
  assert.equal(none.getLang(['de']), 'de');
  assert.equal(none.getSound(), true);
  const boom = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } };
  const p = createPrefs(boom);
  assert.doesNotThrow(() => { p.setLang('ru'); p.setName('A'); p.setSession('g', null); });
  assert.equal(p.getName(), '');
});

test('two-players board view: turns with the move unless switched off', () => {
  const s = memory();
  const p = createPrefs(s);
  assert.equal(p.getFollowTurn(), true);
  p.setFollowTurn(false);
  assert.equal(p.getFollowTurn(), false);
  p.setFollowTurn(true);
  assert.equal(p.getFollowTurn(), true);
  s.setItem('intragames:followTurn', '"junk"');
  assert.equal(p.getFollowTurn(), true); // junk counts as the default
});

test('rules seen: remembered per game, junk in storage is ignored', () => {
  const s = memory();
  const p = createPrefs(s);
  assert.equal(p.hasSeenRules('oware'), false);
  p.markRulesSeen('oware');
  assert.equal(p.hasSeenRules('oware'), true);
  assert.equal(p.hasSeenRules('mangala'), false);
  p.markRulesSeen('oware'); // twice: stored once
  assert.deepEqual(JSON.parse(s.getItem('intragames:rulesSeen')), ['oware']);
  p.markRulesSeen('Not A Slug!'); // refused
  p.markRulesSeen(42);
  assert.deepEqual(JSON.parse(s.getItem('intragames:rulesSeen')), ['oware']);
  s.setItem('intragames:rulesSeen', JSON.stringify({ oware: true }));
  assert.equal(p.hasSeenRules('oware'), false);
  s.setItem('intragames:rulesSeen', JSON.stringify(['oware', 7, '<b>', 'oware']));
  assert.equal(p.hasSeenRules('oware'), true);
  p.markRulesSeen('bao');
  assert.deepEqual(JSON.parse(s.getItem('intragames:rulesSeen')), ['oware', 'bao']);
});

test('rules seen: works without storage', () => {
  const p = createPrefs(null);
  p.markRulesSeen('oware');
  assert.equal(p.hasSeenRules('oware'), false);
});
