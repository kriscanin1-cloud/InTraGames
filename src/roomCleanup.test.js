import test from 'node:test';
import assert from 'node:assert/strict';
import { findStaleRooms } from './roomCleanup.js';

const H = 3600 * 1000;
const now = 1_000_000_000_000;

test('findStaleRooms applies the three limits and removes malformed rooms', () => {
  const rooms = {
    toguz: {
      WAIT01: { createdAt: now - 3 * H, player0: {} },                                       // lobby too old
      WAIT02: { createdAt: now - 1 * H, player0: {} },                                       // lobby fresh
      DONE01: { createdAt: now - 9 * H, player1: {}, state: { gameOver: true, updatedAt: now - 2 * H } }, // finished long ago
      DONE02: { createdAt: now - 9 * H, player1: {}, state: { gameOver: true, updatedAt: now - 0.5 * H } },
      PLAY01: { createdAt: now - 30 * H, player1: {}, state: { gameOver: false, updatedAt: now - 25 * H } }, // idle > 24h
      PLAY02: { createdAt: now - 30 * H, player1: {}, state: { gameOver: false, updatedAt: now - 5 * H } },
      PLAY03: { createdAt: now - 30 * H, player1: {}, state: { gameOver: false } },          // no updatedAt: falls back to createdAt
      JUNK01: { hello: 'world' },
    },
    oware: { OLD001: { createdAt: now - 5 * H } },
  };
  assert.deepEqual(findStaleRooms(rooms, now).sort(), [
    'rooms/oware/OLD001', 'rooms/toguz/DONE01', 'rooms/toguz/JUNK01', 'rooms/toguz/PLAY01', 'rooms/toguz/PLAY03', 'rooms/toguz/WAIT01',
  ].sort());
});

test('findStaleRooms copes with an empty database', () => {
  assert.deepEqual(findStaleRooms(null, now), []);
  assert.deepEqual(findStaleRooms({}, now), []);
});

test('findStaleRooms removes a stale room of the older /rooms/<code> layout as one path, and keeps a fresh one', () => {
  const rooms = {
    OLD123: { createdAt: now - 5 * H, player0: { name: 'a' }, state: {} },
    NEW123: { createdAt: now - 0.5 * H, player0: { name: 'a' }, state: {} },
    toguz: { KEEP01: { createdAt: now - 0.5 * H, player0: {} } },
  };
  assert.deepEqual(findStaleRooms(rooms, now), ['rooms/OLD123']);
});
