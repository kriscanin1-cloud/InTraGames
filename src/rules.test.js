// Attacks against database.rules.json, run in the Firebase rules simulator (targaryen). The rules are the only server-side
// protection this project has, so every change to them (and every new game) must keep this file green.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import * as toguz from './games/toguz-korgool/logic.js';
import { diceRace } from './fair.testkit.js';

const targaryen = createRequire(import.meta.url)('targaryen');
const rules = JSON.parse(fs.readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8'));
const A = { uid: 'userA' };
const B = { uid: 'userB' };
const C = { uid: 'userC' };
const ROOM = '/rooms/toguz-korgool/K7M2';
const clean = (o) => JSON.parse(JSON.stringify(o, (k, v) => (v === null ? undefined : v)));

// the placeholder every client writes for "the time on the server" (src/online/serverTime.js); the rules demand `=== now`
const SV = { '.sv': 'timestamp' };
const T0 = 1_800_000_000_000; // the simulated server time at the start of a test, in ms
const LIMIT = 900000;
const fresh = () => ({ state: { ...toguz.initialState(), seq: 0, updatedAt: SV }, player0: { name: 'Ann', uid: 'userA' }, limit: LIMIT, createdAt: 1 });
const guest = (extra = {}) => ({ name: 'Bob', uid: 'userB', joinedAt: SV, ...extra });

class Db {
  constructor(db = targaryen.database(rules, {}, T0)) { this.db = db; this.now = T0; }
  /** time passes on the server */
  tick(ms) { this.now += ms; return this; }
  // targaryen keeps the previous user when asked for `null`, so a signed-out visitor needs a database rebuilt from the data
  as(user) { return user ? this.db.as(user) : targaryen.database(rules, this.db.snapshot('/').val(), this.now); }
  try(user, path, value) {
    const r = this.as(user).write(path, value === null ? null : clean(value), { now: this.now });
    if (r.allowed) this.db = r.newDatabase;
    return r.allowed;
  }
  /** a multi-location update (the SDK's update()) */
  update(user, path, patch) {
    const r = this.as(user).update(path, clean(patch), { now: this.now });
    if (r.allowed) this.db = r.newDatabase;
    return r.allowed;
  }
  canRead(user, path) { return this.as(user).read(path).allowed; }
  /** what the database holds at a path */
  val(path) { return this.db.snapshot(path).val(); }
  /** the server times of the moves so far: the client writes them back unchanged and adds one more */
  stamps(room = ROOM) { return Object.values(this.val(room + '/state/stamps') ?? {}); }
}
const open = () => { const d = new Db(); assert.ok(d.try(A, ROOM, fresh())); return d; };
const joined = () => { const d = open(); d.tick(1000); assert.ok(d.try(B, ROOM + '/player1', guest())); return d; };
// what the client writes: the new state, the move log grown by one, who moved, the server times so far plus a new one (see syncedAfter in security.js)
const move = (s, by, m, d = null, room = ROOM) => {
  const { newState } = toguz.applyMove(s, m);
  return { ...newState, seq: s.seq + 1, moves: [...(s.moves ?? []), m], lastMove: { by, move: m }, updatedAt: SV, stamps: [...(d ? d.stamps(room) : []), SV] };
};

test('the normal life of a game is allowed', () => {
  const d = joined();
  const s0 = { ...fresh().state };
  const s1 = move(s0, 0, 0, d);
  assert.ok(d.try(A, ROOM + '/state', s1), 'A moves');
  d.tick(5000);
  assert.ok(d.try(B, ROOM + '/state', move(s1, 1, 9, d)), 'B moves');
  assert.ok(d.try(A, ROOM + '/player0/online', true));
  assert.ok(d.try(B, ROOM + '/player1', null), 'guest leaves');
  assert.ok(d.try(A, ROOM, null), 'host deletes the room');
});

test('nobody can read without signing in, or list rooms', () => {
  const d = open();
  assert.equal(d.canRead(null, ROOM), false);
  assert.equal(d.canRead(A, '/rooms'), false);
  assert.equal(d.canRead(A, '/rooms/toguz-korgool'), false);
  assert.equal(d.canRead(A, '/'), false);
  assert.equal(d.canRead(B, ROOM), true); // knowing the code is the secret
});

test('nothing outside rooms/<game>/<code> can be written', () => {
  const d = new Db();
  for (const p of ['/', '/rooms', '/rooms/toguz-korgool', '/toguz-rooms/ABCD', '/admin', '/rooms/toguz-korgool/K7M2/extra'])
    assert.equal(d.try(A, p, { x: 1 }), false, p);
  assert.equal(d.try(null, ROOM, fresh()), false, 'unauthenticated create');
});

test('room and game ids are validated', () => {
  const d = new Db();
  for (const bad of ['/rooms/toguz-korgool/abc', '/rooms/toguz-korgool/K7M', '/rooms/toguz-korgool/K7M2K7M', '/rooms/toguz-korgool/K7O0', '/rooms/TOGUZ/K7M2', '/rooms/x/K7M2', '/rooms/a b/K7M2'])
    assert.equal(d.try(A, bad, fresh()), false, bad);
  assert.ok(d.try(A, '/rooms/toguz-korgool/K7M2K7', fresh()), '6 symbols (old rooms) still work');
});

test('creating a room: only as yourself, alone, with a fresh state', () => {
  const d = new Db();
  assert.equal(d.try(A, ROOM, { ...fresh(), player0: { name: 'Ann', uid: 'userB' } }), false, 'someone else as host');
  assert.equal(d.try(A, ROOM, { ...fresh(), player1: { name: 'Bob', uid: 'userB' } }), false, 'room created with a guest');
  assert.equal(d.try(A, ROOM, { ...fresh(), state: { ...fresh().state, seq: 5 } }), false, 'state not starting at seq 0');
  assert.equal(d.try(A, ROOM, { ...fresh(), player0: { name: '', uid: 'userA' } }), false, 'empty name');
  assert.equal(d.try(A, ROOM, { ...fresh(), player0: { name: 'x'.repeat(25), uid: 'userA' } }), false, 'long name');
  assert.equal(d.try(A, ROOM, { ...fresh(), player0: { name: 'Ann', uid: 'userA', admin: true } }), false, 'extra player field');
  assert.equal(d.try(A, ROOM, { ...fresh(), secret: 'x' }), false, 'extra room field');
});

test('seats: the empty one can be taken once, only as yourself; nobody can evict or replace', () => {
  const d = open();
  assert.equal(d.try(B, ROOM + '/player1', guest({ uid: 'userA' })), false, 'join under someone else\'s uid');
  assert.equal(d.try(B, ROOM + '/player1', { name: 'Bob', uid: 'userB' }), false, 'join without the server time of joining');
  assert.equal(d.try(B, ROOM + '/player1', guest({ joinedAt: T0 - 600000 })), false, 'join with a time of one\'s own');
  assert.ok(d.try(B, ROOM + '/player1', guest()));
  assert.equal(d.try(C, ROOM + '/player1', { name: 'Eve', uid: 'userC', joinedAt: SV }), false, 'take an occupied seat');
  assert.equal(d.try(C, ROOM + '/player1', null), false, 'evict the guest');
  assert.equal(d.try(B, ROOM, null), false, 'guest deletes the room');
  assert.equal(d.try(C, ROOM, null), false, 'stranger deletes the room');
  assert.equal(d.try(C, ROOM + '/player0/online', false), false, 'stranger flips presence');
  assert.equal(d.try(B, ROOM + '/player0/online', false), false, 'guest flips the host\'s presence');
});

test('moves: only the player on turn, one step at a time, never before the guest joined or after the end', () => {
  const lobby = open();
  const s1 = move(fresh().state, 0, 0);
  assert.equal(lobby.try(A, ROOM + '/state', s1), false, 'move before anyone joined');

  const d = joined();
  assert.equal(d.try(B, ROOM + '/state', { ...s1, lastMove: { by: 1, move: 9, pit: 9 } }), false, 'B moves on A\'s turn');
  assert.equal(d.try(C, ROOM + '/state', s1), false, 'stranger moves');
  assert.equal(d.try(A, ROOM + '/state', { ...s1, seq: 2 }), false, 'skipping a seq');
  assert.equal(d.try(A, ROOM + '/state', { ...s1, seq: 0 }), false, 'repeating a seq');
  assert.equal(d.try(A, ROOM + '/state', { ...s1, lastMove: { by: 1, move: 0, pit: 0 } }), false, 'lastMove.by of the other player');
  assert.equal(d.try(A, ROOM + '/state', { ...s1, lastMove: { by: 0, move: -1 } }), false, 'negative move');
  assert.equal(d.try(A, ROOM + '/state', { ...s1, lastMove: { by: 0, move: 100000 } }), false, 'move out of range');
  assert.equal(d.try(A, ROOM + '/state', { ...s1, lastMove: { by: 0, move: 'x' } }), false, 'move not a number');
  assert.equal(d.try(A, ROOM + '/state', { ...s1, currentPlayer: 2 }), false, 'currentPlayer 2');
  assert.equal(d.try(A, ROOM + '/state', { ...s1, kazans: [999, 0] }), false, 'kazan beyond any possible total');
  assert.equal(d.try(A, ROOM + '/state', { ...s1, lastMove: { by: 0, move: 0, extra: 1 } }), false, 'extra lastMove field');
  assert.equal(d.try(A, ROOM + '/state', null), false, 'deleting the state');
  assert.equal(d.try(A, ROOM + '/state/seq', null), false, 'deleting part of the state');
  assert.ok(d.try(A, ROOM + '/state', s1), 'the honest move still works');

  const over = joined();
  const ended = { ...move(fresh().state, 0, 0), gameOver: true, winner: 0 };
  assert.ok(over.try(A, ROOM + '/state', ended));
  assert.equal(over.try(B, ROOM + '/state', { ...ended, seq: 2, gameOver: false, currentPlayer: 1, lastMove: { by: 1, move: 9, pit: 9 } }), false, 'a move after the game is over');
});

test('a long game: the move log grows with every move and stays within the rules', () => {
  const d = joined();
  let s = { ...fresh().state };
  for (let i = 0; i < 120 && !s.gameOver; i++) {
    const by = s.currentPlayer;
    const m = toguz.legalMoves(s)[0];
    const next = move(s, by, m, d);
    d.tick(3000);
    assert.ok(d.try(by === 0 ? A : B, ROOM + '/state', next), `move ${i + 1}`);
    s = next;
  }
  assert.ok(s.moves.length > 50);
});

test('the move log is bounded: at most 10,000 entries, numbers only', () => {
  const d = joined();
  const s1 = move(fresh().state, 0, 0);
  assert.equal(d.try(A, ROOM + '/state', { ...s1, moves: { 0: 0, 10000: 1 } }), false, 'entry 10000');
  assert.equal(d.try(A, ROOM + '/state', { ...s1, moves: { 0: 0, x: 1 } }), false, 'odd key');
  assert.equal(d.try(A, ROOM + '/state', { ...s1, moves: [0, 'a'] }), false, 'not a number');
  assert.equal(d.try(A, ROOM + '/state', { ...s1, moves: [0, 100000] }), false, 'number too large');
  assert.ok(d.try(A, ROOM + '/state', s1));
});

test('state cannot be used as free storage: bounded shape, short strings, small numbers', () => {
  const d = joined();
  const s1 = move(fresh().state, 0, 0);
  assert.equal(d.try(A, ROOM + '/state', { ...s1, junk: 'x'.repeat(10000) }), false, 'long string');
  assert.equal(d.try(A, ROOM + '/state', { ...s1, junk: { a: { b: { c: { d: 1 } } } } }), false, 'deep nesting');
  assert.equal(d.try(A, ROOM + '/state', { ...s1, 'bad key!': 1 }), false, 'odd key name');
  assert.equal(d.try(A, ROOM + '/state', { ...s1, junk: 1e12 }), false, 'huge number');
  assert.equal(d.try(A, ROOM + '/state', { ...s1, junk: { ['k'.repeat(40)]: 1 } }), false, 'long key');
  assert.ok(d.try(A, ROOM + '/state', s1));
});

test('every game\'s initial state fits the rules (so a new game needs no rules change)', async () => {
  const { registry } = await import('./games/registry.js').catch(() => ({ registry: null }));
  const slugs = fs.readdirSync(new URL('./games/', import.meta.url), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
  for (const slug of slugs) {
    if (!fs.existsSync(new URL(`./games/${slug}/logic.js`, import.meta.url))) continue;
    const logic = await import(`./games/${slug}/logic.js`);
    const d = new Db();
    const room = `/rooms/${slug}/K7M2`;
    assert.ok(d.try(A, room, { ...fresh(), state: { ...logic.initialState(), seq: 0, updatedAt: SV } }), `${slug}: create`);
    assert.ok(d.try(B, room + '/player1', guest()), `${slug}: join`);
    const m = logic.legalMoves(logic.initialState())[0];
    const { newState } = logic.applyMove({ ...logic.initialState() }, m);
    assert.ok(d.try(A, room + '/state', { ...newState, seq: 1, moves: [m], lastMove: { by: 0, move: m }, updatedAt: SV, stamps: [SV] }), `${slug}: first move`);

    // a whole game, every state written by the player on turn: mid-game states (Fanorona's capture sequences, Mill
    // removals, ...) must fit the rules too
    const g = new Db();
    assert.ok(g.try(A, room, { ...fresh(), state: { ...logic.initialState(), seq: 0, updatedAt: SV } }));
    assert.ok(g.try(B, room + '/player1', guest()));
    let s = { ...logic.initialState() };
    const log = [];
    let seed = 7;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    for (let i = 0; i < 400 && !s.gameOver; i++) {
      const legal = logic.legalMoves(s);
      const mv = legal[Math.floor(rnd() * legal.length)];
      const by = s.currentPlayer;
      s = logic.applyMove(s, mv).newState;
      log.push(mv);
      const stamps = [...g.stamps(room), SV];
      g.tick(2000);
      assert.ok(g.try(by === 0 ? A : B, room + '/state', { ...s, seq: log.length, moves: log, lastMove: { by, move: mv }, updatedAt: SV, stamps }), `${slug}: move ${log.length}`);
    }
  }
  void registry;
});

/* ---------------- fair throws (src/fair.js): commitments and reveals ---------------- */

const DICE = '/rooms/dice-race/K7M2';
const h = (c) => c.repeat(64);
const diceFresh = () => ({ state: { ...diceRace.initialState(), seq: 0, updatedAt: SV }, player0: { name: 'Ann', uid: 'userA', commit: h('a') }, limit: LIMIT, createdAt: 1 });
const diceJoined = () => {
  const d = new Db();
  assert.ok(d.try(A, DICE, diceFresh()), 'create with a commitment');
  d.tick(1000);
  assert.ok(d.try(B, DICE + '/player1', guest({ commit: h('b') })), 'join with a commitment');
  return d;
};

test('commitments: 64 hex digits, written with the seat, never changed afterwards', () => {
  const d = new Db();
  for (const bad of ['abc', h('A'), h('g'), 'a'.repeat(65), 5, true, { x: 1 }])
    assert.equal(d.try(A, DICE, { ...diceFresh(), player0: { name: 'Ann', uid: 'userA', commit: bad } }), false, `host commit ${JSON.stringify(bad)}`);
  assert.ok(d.try(A, DICE, diceFresh()));
  assert.equal(d.try(B, DICE + '/player1', guest({ commit: 'short' })), false, 'bad guest commitment');
  assert.ok(d.try(B, DICE + '/player1', guest({ commit: h('b') })));
  assert.equal(d.try(A, DICE + '/player0/commit', h('c')), false, 'host changes his commitment');
  assert.equal(d.try(B, DICE + '/player1/commit', h('c')), false, 'guest changes his commitment');
  assert.equal(d.try(A, DICE + '/player0/commit', null), false, 'host removes his commitment');
  assert.equal(d.try(C, DICE + '/player0/commit', h('c')), false, 'a stranger');
});

test('reveals: the other player first, the roller after, once each, for the position the game is at', () => {
  const d = diceJoined();
  assert.equal(d.try(A, DICE + '/fair/0/0', h('1')), false, 'the roller (host) cannot go first');
  assert.equal(d.try(B, DICE + '/fair/0/0', h('2')), false, 'the guest cannot write the host\'s value');
  assert.equal(d.try(C, DICE + '/fair/0/1', h('2')), false, 'a stranger');
  assert.equal(d.try(B, DICE + '/fair/1/1', h('2')), false, 'a position the game has not reached');
  assert.equal(d.try(B, DICE + '/fair/00/1', h('2')), false, 'a position written another way');
  assert.equal(d.try(B, DICE + '/fair/0/1', 'not-a-hash'), false, 'not a hash');
  assert.equal(d.try(B, DICE + '/fair/0/1', h('A')), false, 'upper case');
  assert.equal(d.try(B, DICE + '/fair/0/2', h('2')), false, 'a third seat');
  assert.equal(d.try(B, DICE + '/fair/0/x', h('2')), false, 'an odd key');
  assert.equal(d.try(B, DICE + '/fair/0', { 1: h('2'), 0: h('1') }), false, 'both seats in one write');
  assert.equal(d.try(B, DICE + '/fair', { 0: { 1: h('2') } }), false, 'only a single value can be written, not a subtree');
  assert.ok(d.try(B, DICE + '/fair/0/1', h('2')), 'the other player shows first');
  assert.equal(d.try(B, DICE + '/fair/0/1', h('3')), false, 'a second value for the same position');
  assert.equal(d.try(B, DICE + '/fair/0/1', null), false, 'taking it back');
  assert.equal(d.try(A, DICE + '/fair/0/0', h('1')) , true, 'now the roller shows his');
  assert.equal(d.try(A, DICE + '/fair/0/0', h('4')), false, 'and cannot change it');
  assert.equal(d.try(A, DICE + '/fair/0/0', null), false, 'nor take it back');
  assert.equal(d.canRead(B, DICE + '/fair'), true, 'both read the reveals (the room is read by its code)');
  assert.equal(d.canRead(null, DICE + '/fair'), false, 'strangers who are not signed in do not');
});

test('the throw is an ordinary move: the roller writes it, the next position asks the other player first', () => {
  const d = diceJoined();
  assert.ok(d.try(B, DICE + '/fair/0/1', h('2')));
  assert.ok(d.try(A, DICE + '/fair/0/0', h('1')));
  const log = [11];
  const s1 = { ...diceRace.applyMove(diceRace.initialState(), 11).newState, seq: 1, moves: log, lastMove: { by: 0, move: 11 }, updatedAt: SV, stamps: [SV] };
  assert.ok(d.try(A, DICE + '/state', s1), 'the throw');
  // next: a plain move at position 1 (nobody reveals); then the guest throws at position 2
  const s2 = { ...diceRace.applyMove(s1, 100).newState, seq: 2, moves: [...log, 100], lastMove: { by: 0, move: 100 }, updatedAt: SV, stamps: [...d.stamps(DICE), SV] };
  assert.ok(d.try(A, DICE + '/state', s2));
  assert.equal(d.try(B, DICE + '/fair/2/1', h('5')), false, 'it is the guest\'s turn to throw, so the host shows first');
  assert.ok(d.try(A, DICE + '/fair/2/0', h('6')), 'the host (not rolling) shows first');
  assert.ok(d.try(B, DICE + '/fair/2/1', h('5')), 'then the roller');
  assert.equal(d.try(A, DICE + '/fair/1/0', h('7')), false, 'an earlier position, long gone');
});

test('no reveals after the game is over or before the guest sits down', () => {
  const lobby = new Db();
  assert.ok(lobby.try(A, DICE, diceFresh()));
  assert.equal(lobby.try(A, DICE + '/fair/0/0', h('1')), false);
  assert.equal(lobby.try(B, DICE + '/fair/0/1', h('1')), false);
  const d = diceJoined();
  const over = { ...diceRace.initialState(), gameOver: true, winner: 0, seq: 1, moves: [11], lastMove: { by: 0, move: 11 }, updatedAt: SV, stamps: [SV] };
  assert.ok(d.try(B, DICE + '/fair/0/1', h('2')));
  assert.ok(d.try(A, DICE + '/fair/0/0', h('1')));
  assert.ok(d.try(A, DICE + '/state', over));
  assert.equal(d.try(B, DICE + '/fair/1/1', h('2')), false, 'after the end');
});

test('a game without chance needs no commitments, and a stray commitment in a plain room does no harm', () => {
  const d = new Db();
  assert.ok(d.try(A, ROOM, fresh()), 'the old room shape still works');
  assert.ok(d.try(B, ROOM + '/player1', guest()));
  assert.equal(d.try(A, ROOM + '/fair/0/0', h('1')), false, 'reveals are only for the position the game is at, and the host rolls: the guest first');
});

/* ---------------- time: chess clocks, presence and forfeits (src/online/clock.js) ---------------- */

test('the clock of a room is one of the lengths the app uses, and every room has one', () => {
  for (const ok of [600000, 900000, 1200000, 1800000]) assert.ok(new Db().try(A, ROOM, { ...fresh(), limit: ok }), `limit ${ok}`);
  for (const bad of [0, 1, 599999, 3600000, 1e12, -900000, '900000', true, null]) assert.equal(new Db().try(A, ROOM, { ...fresh(), limit: bad }), false, `limit ${JSON.stringify(bad)}`);
  const { limit, ...without } = fresh();
  void limit;
  assert.equal(new Db().try(A, ROOM, without), false, 'a room without a clock');
  const d = open();
  assert.equal(d.try(A, ROOM + '/limit', 1800000), false, 'the host stretches the clock afterwards');
  assert.equal(d.try(A, ROOM + '/limit', null), false, 'or removes it');
});

test('every move is stamped with the server\'s time; stamps cannot be chosen or changed', () => {
  const d = joined();
  d.tick(7000);
  const s1 = move(fresh().state, 0, 0, d);
  assert.equal(d.try(A, ROOM + '/state', { ...s1, stamps: [T0] }), false, 'a time of one\'s own');
  assert.equal(d.try(A, ROOM + '/state', { ...s1, stamps: [T0 + 1000 + 7000 - 60000] }), false, 'a time a minute earlier than now');
  assert.equal(d.try(A, ROOM + '/state', { ...s1, stamps: [T0 + 1000 + 7000 + 60000] }), false, 'a time a minute later than now');
  assert.equal(d.try(A, ROOM + '/state', { ...s1, updatedAt: T0 }), false, 'updatedAt of one\'s own');
  const { stamps, ...noStamps } = s1;
  void stamps;
  assert.equal(d.try(A, ROOM + '/state', noStamps), false, 'no stamp for the move');
  assert.equal(d.try(A, ROOM + '/state', { ...s1, stamps: [SV, SV] }), false, 'a stamp for a move that does not exist');
  assert.equal(d.try(A, ROOM + '/state', { ...s1, stamps: { 1: SV } }), false, 'the stamp at the wrong position');
  assert.ok(d.try(A, ROOM + '/state', s1), 'the honest move');
  assert.deepEqual(d.stamps(), [T0 + 1000 + 7000]);

  d.tick(4000);
  const s2 = move(s1, 1, 9, d);
  assert.equal(d.try(B, ROOM + '/state', { ...s2, stamps: [T0 + 1000, SV] }), false, 'an old stamp moved to an earlier time');
  assert.equal(d.try(B, ROOM + '/state', { ...s2, stamps: [SV, SV] }), false, 'an old stamp replaced by the new time');
  assert.equal(d.try(B, ROOM + '/state', { ...s2, stamps: [d.stamps()[0], T0 + 1000 + 7000 + 4000] }), true, 'the new stamp may also be written as the number the server will assign');
});

test('stamps: the old ones are written back unchanged, the new one is the server\'s time', () => {
  const d = joined();
  d.tick(2000);
  const s1 = move(fresh().state, 0, 0, d);
  assert.ok(d.try(A, ROOM + '/state', s1));
  d.tick(2500);
  const s2 = move(s1, 1, 9, d);
  assert.ok(d.try(B, ROOM + '/state', s2));
  assert.deepEqual(d.stamps(), [T0 + 3000, T0 + 5500]);
  // the player on turn rewrites the whole state every time; the log of stamps must survive that
  d.tick(1500);
  const s3 = move(s2, 0, 1, d);
  assert.equal(d.try(A, ROOM + '/state', { ...s3, stamps: [T0 + 1, d.stamps()[1], SV] }), false, 'first stamp lowered (to give the host more time)');
  assert.equal(d.try(A, ROOM + '/state', { ...s3, stamps: [d.stamps()[0], SV] }), false, 'a stamp dropped');
  assert.ok(d.try(A, ROOM + '/state', s3));
});

test('presence: only my own flag and the server-stamped time I dropped off', () => {
  const d = joined();
  assert.ok(d.try(B, ROOM + '/player1/online', false));
  assert.ok(d.try(B, ROOM + '/player1/offlineAt', SV));
  assert.equal(d.try(A, ROOM + '/player1/offlineAt', SV), false, 'the host stamps the guest as gone');
  assert.equal(d.try(A, ROOM + '/player1/online', false), false, 'the host marks the guest offline');
  assert.equal(d.try(C, ROOM + '/player1/offlineAt', SV), false, 'a stranger');
  assert.equal(d.try(B, ROOM + '/player1/offlineAt', 'yesterday'), false, 'not a number');
  assert.equal(d.try(B, ROOM + '/player1/joinedAt', T0), false, 'the guest rewrites when the game started');
  assert.ok(d.try(B, ROOM + '/player1/online', true));
  assert.ok(d.try(B, ROOM + '/player1/offlineAt', null), 'back: the time is cleared');
});

const REJOIN = 120000;
// seat 1 (the guest, Bob) has dropped off
const guestGone = () => {
  const d = joined();
  d.tick(5000);
  assert.ok(d.try(A, ROOM + '/state', move(fresh().state, 0, 0, d)));
  d.tick(2000);
  assert.ok(d.try(B, ROOM + '/player1/online', false));
  assert.ok(d.try(B, ROOM + '/player1/offlineAt', SV)); // what the server does when it sees the connection die
  return d;
};
const forfeitOf = (reason) => ({ at: SV, reason });

test('forfeit by leaving: only the other player, only after two minutes offline, only once', () => {
  const d = guestGone();
  d.tick(REJOIN - 1);
  assert.equal(d.try(A, ROOM + '/forfeit/1', forfeitOf('left')), false, 'one millisecond too early');
  d.tick(1);
  assert.equal(d.try(C, ROOM + '/forfeit/1', forfeitOf('left')), false, 'a stranger');
  assert.equal(d.try(B, ROOM + '/forfeit/1', forfeitOf('left')), false, 'the absent player claims their own absence');
  assert.equal(d.try(A, ROOM + '/forfeit/0', forfeitOf('left')), false, 'the host claims against himself');
  assert.equal(d.try(A, ROOM + '/forfeit/1', { at: T0, reason: 'left' }), false, 'a time of one\'s own');
  assert.equal(d.try(A, ROOM + '/forfeit/1', { at: SV, reason: 'time' }), false, 'another reason');
  assert.equal(d.try(A, ROOM + '/forfeit/1', { at: SV, reason: 'left', extra: 1 }), false, 'an extra field');
  assert.equal(d.try(A, ROOM + '/forfeit', { 1: forfeitOf('left') }), false, 'written one level up');
  assert.ok(d.try(A, ROOM + '/forfeit/1', forfeitOf('left')), 'exactly two minutes: the claim stands');
  assert.equal(d.try(A, ROOM + '/forfeit/1', forfeitOf('left')), false, 'a second claim');
  assert.equal(d.try(B, ROOM + '/forfeit/1', null), false, 'the loser removes the record');
  assert.equal(d.try(A, ROOM + '/forfeit/1', null), false, 'the winner removes it');
});

test('forfeit by leaving is refused against someone who is online, who came back, or whose time is not known', () => {
  const online = joined();
  online.tick(10 * REJOIN);
  assert.equal(online.try(A, ROOM + '/forfeit/1', forfeitOf('left')), false, 'the guest never dropped off');

  const back = guestGone();
  back.tick(REJOIN - 5000);
  assert.ok(back.try(B, ROOM + '/player1/online', true), 'the guest comes back in time');
  back.tick(60000);
  assert.equal(back.try(A, ROOM + '/forfeit/1', forfeitOf('left')), false, 'claim against someone who is back');

  const flag = joined();
  assert.ok(flag.try(B, ROOM + '/player1/online', false));
  flag.tick(10 * REJOIN);
  assert.equal(flag.try(A, ROOM + '/forfeit/1', forfeitOf('left')), false, 'offline flag without the server\'s time');

  const lobby = open();
  assert.ok(lobby.try(A, ROOM + '/player0/online', false));
  assert.ok(lobby.try(A, ROOM + '/player0/offlineAt', SV));
  lobby.tick(10 * REJOIN);
  assert.equal(lobby.try(A, ROOM + '/forfeit/0', forfeitOf('left')), false, 'nobody to claim in a lobby');
});

test('a player may give up their own game, never the other player\'s', () => {
  const d = joined();
  assert.equal(d.try(A, ROOM + '/forfeit/1', forfeitOf('resign')), false, 'the host resigns for the guest');
  assert.equal(d.try(B, ROOM + '/forfeit/0', forfeitOf('resign')), false, 'the guest resigns for the host');
  assert.equal(d.try(C, ROOM + '/forfeit/0', forfeitOf('resign')), false, 'a stranger');
  assert.ok(d.try(B, ROOM + '/forfeit/1', forfeitOf('resign')));
  assert.equal(d.try(A, ROOM + '/forfeit/0', forfeitOf('resign')), false, 'both lose');
});

test('after a forfeit nothing more is written to the game, and a finished game cannot be forfeited', () => {
  const d = joined();
  d.tick(1000);
  assert.ok(d.try(B, ROOM + '/forfeit/1', forfeitOf('resign')));
  assert.equal(d.try(A, ROOM + '/state', move(fresh().state, 0, 0, d)), false, 'a move after the game was lost');

  const done = joined();
  const ended = { ...move(fresh().state, 0, 0, done), gameOver: true, winner: 0 };
  assert.ok(done.try(A, ROOM + '/state', ended));
  assert.equal(done.try(B, ROOM + '/forfeit/1', forfeitOf('resign')), false, 'a loss written after the game ended');

  const lobby = open();
  assert.equal(lobby.try(A, ROOM + '/forfeit/0', forfeitOf('resign')), false, 'nobody has joined yet');
});

test('throws: the time a value is shown is the server\'s, written after the value, once, by its owner', () => {
  const d = diceJoined();
  d.tick(1500);
  assert.equal(d.try(B, DICE + '/fair/0/a1', SV), false, 'a time before the value');
  assert.ok(d.try(B, DICE + '/fair/0/1', h('2')));
  assert.equal(d.try(A, DICE + '/fair/0/a1', SV), false, 'the other player stamps my value');
  assert.equal(d.try(B, DICE + '/fair/0/a1', T0), false, 'a time of one\'s own');
  assert.equal(d.try(B, DICE + '/fair/0/a0', SV), false, 'I stamp the other player\'s value');
  assert.equal(d.try(B, DICE + '/fair/1/a1', SV), false, 'another position');
  assert.ok(d.try(B, DICE + '/fair/0/a1', SV));
  assert.equal(d.try(B, DICE + '/fair/0/a1', SV), false, 'a second time');
  assert.equal(d.try(B, DICE + '/fair/0/a1', null), false, 'taking it back');
  assert.ok(d.try(A, DICE + '/fair/0/0', h('1')));
  assert.ok(d.try(A, DICE + '/fair/0/a0', SV));
  assert.equal(d.val(DICE + '/fair/0/a1'), T0 + 2500);
});

test('the rules accept the writes the clients make (a multi-location update is not needed anywhere)', () => {
  const d = joined();
  // presence, as firebaseTransport does it
  assert.ok(d.try(B, ROOM + '/player1/online', true));
  assert.ok(d.try(B, ROOM + '/player1/offlineAt', null));
  // a resign followed by leaving, as leaveRoom does it for a guest, and for the host
  const g = joined();
  assert.ok(g.try(B, ROOM + '/forfeit/1', forfeitOf('resign')));
  assert.ok(g.try(B, ROOM + '/player1', null));
  const h2 = joined();
  assert.ok(h2.try(A, ROOM + '/forfeit/0', forfeitOf('resign')));
  assert.ok(h2.try(A, ROOM, null), 'the host removes the whole room, forfeit included');
});
