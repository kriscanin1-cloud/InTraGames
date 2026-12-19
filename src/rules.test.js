// Attacks against database.rules.json, run in the Firebase rules simulator (targaryen). The rules are the only server-side
// protection this project has, so every change to them (and every new game) must keep this file green.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import * as toguz from './games/toguz-korgool/logic.js';

const targaryen = createRequire(import.meta.url)('targaryen');
const rules = JSON.parse(fs.readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8'));
const A = { uid: 'userA' };
const B = { uid: 'userB' };
const C = { uid: 'userC' };
const ROOM = '/rooms/toguz-korgool/K7M2';
const clean = (o) => JSON.parse(JSON.stringify(o, (k, v) => (v === null ? undefined : v)));

const fresh = () => ({ state: { ...toguz.initialState(), seq: 0, updatedAt: 1 }, player0: { name: 'Ann', uid: 'userA' }, createdAt: 1 });

class Db {
  constructor(db = targaryen.database(rules, {})) { this.db = db; }
  // targaryen keeps the previous user when asked for `null`, so a signed-out visitor needs a database rebuilt from the data
  as(user) { return user ? this.db.as(user) : targaryen.database(rules, this.db.snapshot('/').val()); }
  try(user, path, value) {
    const r = this.as(user).write(path, value === null ? null : clean(value));
    if (r.allowed) this.db = r.newDatabase;
    return r.allowed;
  }
  canRead(user, path) { return this.as(user).read(path).allowed; }
}
const open = () => { const d = new Db(); assert.ok(d.try(A, ROOM, fresh())); return d; };
const joined = () => { const d = open(); assert.ok(d.try(B, ROOM + '/player1', { name: 'Bob', uid: 'userB' })); return d; };
// what the client writes: the new state, the move log grown by one, who moved (see syncedAfter in security.js)
const move = (s, by, m) => { const { newState } = toguz.applyMove(s, m); return { ...newState, seq: s.seq + 1, moves: [...(s.moves ?? []), m], lastMove: { by, move: m }, updatedAt: 2 }; };

test('the normal life of a game is allowed', () => {
  const d = joined();
  const s0 = { ...fresh().state };
  const s1 = move(s0, 0, 0);
  assert.ok(d.try(A, ROOM + '/state', s1), 'A moves');
  assert.ok(d.try(B, ROOM + '/state', move(s1, 1, 9)), 'B moves');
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
  assert.equal(d.try(B, ROOM + '/player1', { name: 'Bob', uid: 'userA' }), false, 'join under someone else\'s uid');
  assert.ok(d.try(B, ROOM + '/player1', { name: 'Bob', uid: 'userB' }));
  assert.equal(d.try(C, ROOM + '/player1', { name: 'Eve', uid: 'userC' }), false, 'take an occupied seat');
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
    const next = move(s, by, m);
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
    assert.ok(d.try(A, room, { ...fresh(), state: { ...logic.initialState(), seq: 0, updatedAt: 1 } }), `${slug}: create`);
    assert.ok(d.try(B, room + '/player1', { name: 'Bob', uid: 'userB' }), `${slug}: join`);
    const m = logic.legalMoves(logic.initialState())[0];
    const { newState } = logic.applyMove({ ...logic.initialState() }, m);
    assert.ok(d.try(A, room + '/state', { ...newState, seq: 1, moves: [m], lastMove: { by: 0, move: m }, updatedAt: 2 }), `${slug}: first move`);

    // a whole game, every state written by the player on turn: mid-game states (Fanorona's capture sequences, Mill
    // removals, ...) must fit the rules too
    const g = new Db();
    assert.ok(g.try(A, room, { ...fresh(), state: { ...logic.initialState(), seq: 0, updatedAt: 1 } }));
    assert.ok(g.try(B, room + '/player1', { name: 'Bob', uid: 'userB' }));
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
      assert.ok(g.try(by === 0 ? A : B, room + '/state', { ...s, seq: log.length, moves: log, lastMove: { by, move: mv }, updatedAt: 2 }), `${slug}: move ${log.length}`);
    }
  }
  void registry;
});
