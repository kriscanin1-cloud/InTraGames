import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryBackend } from './memoryTransport.js';
import { runTransportContract } from './transport.contract.js';
import { createLazyTransport } from './lazyTransport.js';

// the lazy wrapper must behave exactly like the transport it loads
runTransportContract('lazy transport', () => {
  let t = 1_800_000_000_000;
  const backend = createMemoryBackend({ now: () => t });
  const wrap = (uid) => {
    const inner = backend.connect(uid);
    // simulateDisconnect is a test hook of the in-memory backend, not part of the transport: pass it through
    return Object.assign(createLazyTransport(async () => inner), { simulateDisconnect: (...a) => inner.simulateDisconnect(...a), simulateReconnect: (...a) => inner.simulateReconnect(...a) });
  };
  return { a: wrap('uid-a'), b: wrap('uid-b'), advance: (ms) => { t += ms; } };
});

test('lazy transport: nothing is loaded until the first call, and only once', async () => {
  let loads = 0;
  const backend = createMemoryBackend();
  const t = createLazyTransport(async () => { loads++; return backend.connect('uid-a'); });
  assert.equal(loads, 0);
  await Promise.all([t.signIn(), t.getRoom({ game: 'toguz', code: 'ABCD' })]);
  await t.signIn();
  assert.equal(loads, 1);
});

test('lazy transport: a failed load is reported as offline and retried on the next call', async () => {
  let attempt = 0;
  const backend = createMemoryBackend();
  const t = createLazyTransport(async () => { if (++attempt === 1) throw new Error('chunk failed'); return backend.connect('uid-a'); });
  await assert.rejects(() => t.signIn(), { code: 'offline' });
  assert.deepEqual(await t.signIn(), { uid: 'uid-a' });
});

test('lazy transport: subscribe returns at once; unsubscribing before the load prevents the subscription', async () => {
  const backend = createMemoryBackend();
  let subscribed = 0;
  const real = backend.connect('uid-a');
  const t = createLazyTransport(async () => ({ ...real, subscribe: (...a) => { subscribed++; return real.subscribe(...a); } }));
  const off = t.subscribe({ game: 'toguz', code: 'ABCD' }, { onRoom: () => {} });
  assert.equal(typeof off, 'function');
  off();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(subscribed, 0);
});

test('lazy transport: a subscription that cannot load reports the connection as lost', async () => {
  const t = createLazyTransport(async () => { throw new Error('no network'); });
  const seen = [];
  t.subscribe({ game: 'toguz', code: 'ABCD' }, { onRoom: () => {}, onConnection: (c) => seen.push(c) });
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(seen, [false]);
});
