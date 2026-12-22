import assert from 'node:assert/strict';
import { test } from 'node:test';
import { REJOIN_MS } from './clock.js';
import { SERVER_TIME } from './serverTime.js';

const state0 = () => ({ pits: [1, 2, 3], currentPlayer: 0, gameOver: false, seq: 0, updatedAt: 1 });
const tick = () => new Promise((r) => setTimeout(r, 0));

/**
 * Behaviour every OnlineTransport must have. Call it with a factory that returns two transports of two
 * different users on the SAME backend: `makePair() -> { a, b }`.
 * Used for the in-memory transport today; a Supabase transport has to pass the same suite.
 * `makePair` may also return `advance(ms)`, which moves the BACKEND's clock (a fake one in tests); the tests of time need it.
 */
export function runTransportContract(label, makePair) {
  const fresh = (n) => ({ game: 'toguz', code: `ROOM${n}` });

  test(`${label}: create, join, read back`, async () => {
    const { a, b } = makePair();
    const r = fresh(1);
    await a.createRoom({ ...r, name: 'Ann', state: state0() });
    let room = await b.getRoom(r);
    assert.equal(room.players[0].name, 'Ann');
    assert.equal(room.players[1], null);
    assert.equal(room.state.seq, 0);

    await b.joinRoom({ ...r, name: 'Bob' });
    room = await a.getRoom(r);
    assert.equal(room.players[1].name, 'Bob');
  });

  test(`${label}: getRoom of a missing room is null`, async () => {
    const { a } = makePair();
    assert.equal(await a.getRoom(fresh(2)), null);
  });

  test(`${label}: a taken seat cannot be joined again`, async () => {
    const { a, b } = makePair();
    const r = fresh(3);
    await a.createRoom({ ...r, name: 'Ann', state: state0() });
    await b.joinRoom({ ...r, name: 'Bob' });
    await assert.rejects(() => a.joinRoom({ ...r, name: 'Eve' }), { code: 'full' });
  });

  test(`${label}: only the player on turn writes, with seq + 1`, async () => {
    const { a, b } = makePair();
    const r = fresh(4);
    await a.createRoom({ ...r, name: 'Ann', state: state0() });
    await b.joinRoom({ ...r, name: 'Bob' });

    await assert.rejects(() => b.pushState(r, { ...state0(), seq: 1, currentPlayer: 0 }), { code: 'rejected' }); // not b's turn
    await assert.rejects(() => a.pushState(r, { ...state0(), seq: 5, currentPlayer: 1 }), { code: 'rejected' }); // seq jump
    await a.pushState(r, { ...state0(), seq: 1, currentPlayer: 1 });
    await b.pushState(r, { ...state0(), seq: 2, currentPlayer: 0 });
    assert.equal((await a.getRoom(r)).state.seq, 2);
  });

  test(`${label}: subscribers see changes and deletion`, async () => {
    const { a, b } = makePair();
    const r = fresh(5);
    await a.createRoom({ ...r, name: 'Ann', state: state0() });
    const seen = [];
    const off = b.subscribe(r, { onRoom: (room) => seen.push(room), onConnection: () => {} });
    await tick();
    await b.joinRoom({ ...r, name: 'Bob' });
    await a.pushState(r, { ...state0(), seq: 1, currentPlayer: 1 });
    assert.equal(seen.at(-1).state.seq, 1);
    assert.equal(seen.at(-1).players[1].name, 'Bob');

    await a.leaveRoom({ ...r, seat: 0 });
    assert.equal(seen.at(-1), null);

    off();
    const count = seen.length;
    await a.createRoom({ ...r, name: 'Ann', state: state0() });
    assert.equal(seen.length, count, 'no events after unsubscribe');
  });

  test(`${label}: guest leaving frees seat 1`, async () => {
    const { a, b } = makePair();
    const r = fresh(6);
    await a.createRoom({ ...r, name: 'Ann', state: state0() });
    await b.joinRoom({ ...r, name: 'Bob' });
    await b.leaveRoom({ ...r, seat: 1 });
    assert.equal((await a.getRoom(r)).players[1], null);
  });

  test(`${label}: lobby cleanup removes an unjoined room on disconnect, and can be disarmed`, async () => {
    const { a, b } = makePair();
    const armed = fresh(7);
    await a.createRoom({ ...armed, name: 'Ann', state: state0() });
    await a.armLobbyCleanup(armed);
    a.simulateDisconnect();
    assert.equal(await b.getRoom(armed), null);

    const kept = fresh(8);
    await a.createRoom({ ...kept, name: 'Ann', state: state0() });
    await a.armLobbyCleanup(kept);
    await a.disarmLobbyCleanup(kept);
    a.simulateDisconnect();
    assert.ok(await b.getRoom(kept));
  });

  test(`${label}: presence goes offline when a player disconnects`, async () => {
    const { a, b } = makePair();
    const r = fresh(9);
    await a.createRoom({ ...r, name: 'Ann', state: state0() });
    await b.joinRoom({ ...r, name: 'Bob' });
    await b.setPresence({ ...r, seat: 1 });
    assert.equal((await a.getRoom(r)).players[1].online, true);
    b.simulateDisconnect();
    assert.equal((await a.getRoom(r)).players[1].online, false);
  });
  test(`${label}: commitments travel with the seats, reveals are shown once, the other player first`, async () => {
    const { a, b } = makePair();
    const r = fresh(10);
    const c0 = 'a'.repeat(64);
    const c1 = 'b'.repeat(64);
    await a.createRoom({ ...r, name: 'Ann', state: state0(), commit: c0 });
    await b.joinRoom({ ...r, name: 'Bob', commit: c1 });
    const room = await a.getRoom(r);
    assert.deepEqual(room.players.map((p) => p.commit), [c0, c1]);
    assert.deepEqual(room.fair, {});

    const v0 = '1'.repeat(64);
    const v1 = '2'.repeat(64);
    await assert.rejects(() => a.pushReveal(r, 0, 0, v0), { code: 'rejected' }); // seat 0 is on turn: the guest shows first
    await b.pushReveal(r, 0, 1, v1);
    await assert.rejects(() => b.pushReveal(r, 0, 1, v0), { code: 'rejected' }); // once
    await a.pushReveal(r, 0, 0, v0);
    assert.deepEqual((await b.getRoom(r)).fair[0], [v0, v1]);
  });

  /* ---- time: the backend's clock, presence and forfeits (src/online/clock.js) ---- */

  const LIMIT = 900000;
  const clocked = (seq, stamps, extra = {}) => ({ ...state0(), seq, currentPlayer: seq % 2, updatedAt: SERVER_TIME, stamps, ...extra });

  test(`${label}: the room carries its clock; the guest's seat is stamped with the backend's time`, async () => {
    const { a, b } = makePair();
    const r = fresh(11);
    await a.createRoom({ ...r, name: 'Ann', state: { ...state0(), updatedAt: SERVER_TIME }, limit: LIMIT });
    assert.equal((await b.getRoom(r)).limit, LIMIT);
    assert.equal((await b.getRoom(r)).players[1], null);
    await b.joinRoom({ ...r, name: 'Bob' });
    const room = await a.getRoom(r);
    assert.equal(typeof room.players[1].joinedAt, 'number');
    assert.deepEqual(room.forfeit, [null, null]);
    assert.deepEqual(room.fairAt, {});
  });

  test(`${label}: a move is stamped with the backend's time, and stamps cannot be rewritten`, async (t) => {
    const { a, b, advance } = makePair();
    if (!advance) return t.skip('this backend has no controllable clock');
    const r = fresh(12);
    await a.createRoom({ ...r, name: 'Ann', state: { ...state0(), updatedAt: SERVER_TIME }, limit: LIMIT });
    await b.joinRoom({ ...r, name: 'Bob' });
    advance(4000);
    await a.pushState(r, clocked(1, [SERVER_TIME]));
    const first = (await b.getRoom(r)).state.stamps[0];
    assert.equal(first, (await a.getRoom(r)).state.updatedAt);
    advance(2500);
    await assert.rejects(() => b.pushState(r, clocked(2, [first - 1, SERVER_TIME])), { code: 'rejected' }); // an old stamp changed
    await assert.rejects(() => b.pushState(r, clocked(2, [first])), { code: 'rejected' });                  // no stamp for the new move
    await b.pushState(r, clocked(2, [first, SERVER_TIME]));
    assert.equal((await a.getRoom(r)).state.stamps[1], first + 2500);
  });

  test(`${label}: a player who dropped off is stamped; after two minutes the other may claim the game, not before`, async (t) => {
    const { a, b, advance } = makePair();
    if (!advance) return t.skip('this backend has no controllable clock');
    const r = fresh(13);
    await a.createRoom({ ...r, name: 'Ann', state: { ...state0(), updatedAt: SERVER_TIME }, limit: LIMIT });
    await b.joinRoom({ ...r, name: 'Bob' });
    await a.setPresence({ ...r, seat: 0 });
    await b.setPresence({ ...r, seat: 1 });
    await assert.rejects(() => a.claimForfeit(r, 1), { code: 'rejected' }); // online
    b.simulateDisconnect();
    const gone = (await a.getRoom(r)).players[1];
    assert.equal(gone.online, false);
    assert.equal(typeof gone.offlineAt, 'number');
    advance(REJOIN_MS - 1);
    await assert.rejects(() => a.claimForfeit(r, 1), { code: 'rejected' });
    await assert.rejects(() => b.claimForfeit(r, 1), { code: 'rejected' }); // not by the one who is gone
    advance(1);
    await assert.rejects(() => a.claimForfeit(r, 0), { code: 'rejected' }); // not against oneself
    await a.claimForfeit(r, 1);
    const room = await b.getRoom(r);
    assert.equal(room.forfeit[1].reason, 'left');
    assert.equal(room.forfeit[1].at, gone.offlineAt + REJOIN_MS);
    assert.equal(room.forfeit[0], null);
    await assert.rejects(() => a.claimForfeit(r, 1), { code: 'rejected' }); // once
    await assert.rejects(() => a.pushState(r, clocked(1, [SERVER_TIME])), { code: 'rejected' }); // nothing is written after the end
  });

  test(`${label}: someone who comes back in time cannot be claimed against`, async (t) => {
    const { a, b, advance } = makePair();
    if (!advance) return t.skip('this backend has no controllable clock');
    const r = fresh(14);
    await a.createRoom({ ...r, name: 'Ann', state: { ...state0(), updatedAt: SERVER_TIME }, limit: LIMIT });
    await b.joinRoom({ ...r, name: 'Bob' });
    await b.setPresence({ ...r, seat: 1 });
    b.simulateDisconnect();
    advance(REJOIN_MS - 10000);
    b.simulateReconnect();
    await b.setPresence({ ...r, seat: 1 });
    const back = (await a.getRoom(r)).players[1];
    assert.equal(back.online, true);
    assert.equal(back.offlineAt, undefined);
    advance(REJOIN_MS);
    await assert.rejects(() => a.claimForfeit(r, 1), { code: 'rejected' });
  });

  test(`${label}: leaving a game in progress with resign writes the loss before the seat or room goes`, async () => {
    const { a, b } = makePair();
    const r = fresh(15);
    await a.createRoom({ ...r, name: 'Ann', state: { ...state0(), updatedAt: SERVER_TIME }, limit: LIMIT });
    await b.joinRoom({ ...r, name: 'Bob' });
    const seen = [];
    const off = a.subscribe(r, { onRoom: (room) => seen.push(room), onConnection: () => {} });
    await tick();
    await b.leaveRoom({ ...r, seat: 1, resign: true });
    off();
    assert.equal(seen.at(-1).players[1], null);
    assert.equal(seen.at(-1).forfeit[1].reason, 'resign');

    // the host: the guest sees the loss first, the vanished room after it
    const r2 = fresh(16);
    await a.createRoom({ ...r2, name: 'Ann', state: { ...state0(), updatedAt: SERVER_TIME }, limit: LIMIT });
    await b.joinRoom({ ...r2, name: 'Bob' });
    const seen2 = [];
    const off2 = b.subscribe(r2, { onRoom: (room) => seen2.push(room), onConnection: () => {} });
    await tick();
    await a.leaveRoom({ ...r2, seat: 0, resign: true });
    off2();
    assert.equal(seen2.at(-2).forfeit[0].reason, 'resign');
    assert.equal(seen2.at(-1), null);

    // a lobby (nobody to win) is simply closed
    const r3 = fresh(17);
    await a.createRoom({ ...r3, name: 'Ann', state: { ...state0(), updatedAt: SERVER_TIME }, limit: LIMIT });
    await a.leaveRoom({ ...r3, seat: 0, resign: true });
    assert.equal(await b.getRoom(r3), null);
  });

  test(`${label}: a throw's reveal is stamped with the backend's time`, async (t) => {
    const { a, b, advance } = makePair();
    if (!advance) return t.skip('this backend has no controllable clock');
    const r = fresh(18);
    await a.createRoom({ ...r, name: 'Ann', state: { ...state0(), updatedAt: SERVER_TIME }, limit: LIMIT, commit: 'a'.repeat(64) });
    await b.joinRoom({ ...r, name: 'Bob', commit: 'b'.repeat(64) });
    advance(3000);
    await b.pushReveal(r, 0, 1, '2'.repeat(64));
    const room = await a.getRoom(r);
    assert.equal(room.fairAt[0][1], room.players[1].joinedAt + 3000);
    assert.equal(room.fairAt[0][0], null);
  });
}
