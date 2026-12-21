// The maths of fair throws (src/fair.js): the hash, the chain, the reveals, the outcome.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import {
  CHAIN_LENGTH, chanceProblem, fromHex, isHex32, localThrow, makeChain, newSecret, sha256, startHead, throwOutcome, toHex, verifyReveal,
} from './fair.js';
import { MAX_LOG } from './security.js';

const hex = (n) => n.toString(16).padStart(64, '0');

test('sha256 agrees with the platform on known vectors and on every length around the block boundaries', () => {
  assert.equal(toHex(sha256(new TextEncoder().encode('abc'))), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(toHex(sha256(new Uint8Array(0))), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  for (let n = 0; n <= 300; n++) {
    const b = randomBytes(n);
    assert.equal(toHex(sha256(b)), createHash('sha256').update(b).digest('hex'), `length ${n}`);
  }
});

test('hex helpers refuse anything that is not 32 bytes of lower-case hex', () => {
  assert.equal(fromHex(hex(255))[31], 255);
  for (const bad of ['', 'abc', hex(255).toUpperCase(), hex(1) + '0', 5, null, undefined, 'g'.repeat(64)]) {
    assert.equal(isHex32(bad), false);
    assert.throws(() => fromHex(bad));
  }
  assert.match(newSecret(), /^[0-9a-f]{64}$/);
  assert.notEqual(newSecret(), newSecret());
});

test('the chain is as long as the longest log, and every element hashes down to the anchor', () => {
  assert.equal(CHAIN_LENGTH, MAX_LOG, 'a throw can sit at any position of the log');
  const chain = makeChain(newSecret(), 50);
  assert.match(chain.anchor, /^[0-9a-f]{64}$/);
  let head = startHead(chain.anchor);
  for (const i of [0, 1, 5, 6, 30, 49]) { // skipping positions is fine: the verifier hashes through them
    head = verifyReveal(head, i, chain.reveal(i), 50);
    assert.ok(head, `reveal ${i} verifies`);
  }
  assert.throws(() => chain.reveal(50), /No reveal/);
  assert.throws(() => chain.reveal(-1));
  assert.throws(() => chain.reveal(1.5));
});

test('a reveal is accepted for one position only, in order, and only if it is the committed value', () => {
  const chain = makeChain(newSecret(), 40);
  const other = makeChain(newSecret(), 40);
  const head0 = startHead(chain.anchor);
  assert.ok(verifyReveal(head0, 3, chain.reveal(3), 40));
  assert.equal(verifyReveal(head0, 3, chain.reveal(4), 40), null, 'the value of another position');
  assert.equal(verifyReveal(head0, 4, chain.reveal(3), 40), null, 'the right value at another position');
  assert.equal(verifyReveal(head0, 3, other.reveal(3), 40), null, 'a value of someone else\'s chain');
  assert.equal(verifyReveal(head0, 3, hex(7), 40), null, 'a made-up value');
  assert.equal(verifyReveal(head0, 3, 'nonsense', 40), null);
  assert.equal(verifyReveal(null, 3, chain.reveal(3), 40), null);
  assert.equal(verifyReveal(head0, 40, chain.reveal(39), 40), null, 'beyond the chain');
  assert.equal(verifyReveal(head0, -1, chain.reveal(0), 40), null);
  const head3 = verifyReveal(head0, 3, chain.reveal(3), 40);
  assert.equal(verifyReveal(head3, 3, chain.reveal(3), 40), null, 'a position cannot be shown twice');
  assert.equal(verifyReveal(head3, 2, chain.reveal(2), 40), null, 'an earlier position after a later one');
});

test('a revealed element does not give away the next one (one-way): the next is not derivable by hashing forwards', () => {
  const chain = makeChain(newSecret(), 40);
  // a cheater who has seen reveal(3) can compute reveal(2), reveal(1), ... but never reveal(4)
  const head = startHead(chain.anchor);
  const h3 = verifyReveal(head, 3, chain.reveal(3), 40);
  assert.ok(h3);
  // the only thing a verifier can do with reveal(3) is check older positions; reveal(4) does not come out of it
  assert.equal(verifyReveal(h3, 4, chain.reveal(3), 40), null);
});

const reveals2 = [hex(1), hex(2)];
const base = { game: 'dice', code: 'K7M2', index: 4, reveals: reveals2 };

test('the throw depends on the game, the room, the position and every reveal, and is repeatable', () => {
  const w = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
  assert.equal(throwOutcome(base, w), throwOutcome({ ...base }, w));
  const seen = new Set();
  for (const variant of [
    base, { ...base, game: 'dice2' }, { ...base, code: 'K7M3' }, { ...base, index: 5 },
    { ...base, reveals: [hex(1), hex(3)] }, { ...base, reveals: [hex(9), hex(2)] }, { ...base, reveals: [hex(2), hex(1)] },
  ]) seen.add(throwOutcome(variant, new Array(1000).fill(1)));
  assert.ok(seen.size >= 6, 'changing any input changes the result');
  // "ab" + "c" must not be the same input as "a" + "bc": fields are separated
  assert.notEqual(
    throwOutcome({ ...base, game: 'ab', code: 'c' }, new Array(1000).fill(1)),
    throwOutcome({ ...base, game: 'a', code: 'bc' }, new Array(1000).fill(1)),
  );
});

test('outcomes follow the weights (four sticks 1-4-6-4-1) and are not biased (a fair 3-way draw)', () => {
  const N = 24000;
  const sticks = [0, 0, 0, 0, 0];
  const three = [0, 0, 0];
  for (let i = 0; i < N; i++) {
    const reveals = [toHex(randomBytes(32)), toHex(randomBytes(32))];
    sticks[throwOutcome({ ...base, index: i, reveals }, [1, 4, 6, 4, 1])]++;
    three[throwOutcome({ ...base, index: i, reveals }, [1, 1, 1])]++;
  }
  [1, 4, 6, 4, 1].forEach((w, k) => {
    const expected = (N * w) / 16;
    assert.ok(Math.abs(sticks[k] - expected) < 5 * Math.sqrt(expected), `stick outcome ${k}: ${sticks[k]} vs ${expected}`);
  });
  three.forEach((c, k) => assert.ok(Math.abs(c - N / 3) < 5 * Math.sqrt(N / 3), `3-way outcome ${k}: ${c}`));
});

test('the roller cannot steer the throw: for any fixed reveal of the other player, his one allowed value gives one result', () => {
  // his chain is committed: for a position there is exactly one value that verifies, so exactly one outcome
  const mine = makeChain(newSecret(), 20);
  const theirs = hex(12345);
  const results = new Set();
  for (let tries = 0; tries < 5; tries++) {
    const shown = mine.reveal(7);
    assert.ok(verifyReveal(startHead(mine.anchor), 7, shown, 20));
    results.add(throwOutcome({ ...base, index: 7, reveals: [shown, theirs] }, [1, 1, 1, 1, 1, 1]));
  }
  assert.equal(results.size, 1);
});

test('chanceProblem accepts a good throw and names what is wrong with a bad one', () => {
  assert.equal(chanceProblem({ base: 10, weights: [1, 4, 6, 4, 1] }), null);
  assert.equal(chanceProblem({ base: 0, weights: [1, 1] }), null);
  for (const bad of [null, 5, {}, { base: -1, weights: [1, 1] }, { base: 1.5, weights: [1, 1] }, { base: 0, weights: [1] }, { base: 0, weights: [1, 0] },
    { base: 0, weights: [1, 1.5] }, { base: 0, weights: 'ab' }, { base: 0, weights: [60000, 60000] }, { base: 99999, weights: [1, 1] }]) {
    assert.equal(typeof chanceProblem(bad), 'string', JSON.stringify(bad));
  }
});

test('localThrow (hot-seat and computer games) stays in range and follows the weights', () => {
  const w = [1, 4, 6, 4, 1];
  const counts = [0, 0, 0, 0, 0];
  for (let i = 0; i < 16000; i++) counts[localThrow(w)]++;
  w.forEach((x, k) => assert.ok(Math.abs(counts[k] - x * 1000) < 5 * Math.sqrt(x * 1000), `outcome ${k}: ${counts[k]}`));
  assert.equal(localThrow([1, 1, 1], () => 0), 0);
  assert.equal(localThrow([1, 1, 1], () => 0.999999), 2);
});
