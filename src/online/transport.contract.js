import assert from 'node:assert/strict';
import { test } from 'node:test';

const state0 = () => ({ pits: [1, 2, 3], currentPlayer: 0, gameOver: false, seq: 0, updatedAt: 1 });
const tick = () => new Promise((r) => setTimeout(r, 0));

/**
 * Behaviour every OnlineTransport must have. Call it with a factory that returns two transports of two
 * different users on the SAME backend: `makePair() -> { a, b }`.
 * Used for the in-memory transport today; a Supabase transport has to pass the same suite.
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

}
