/**
 * Fair shared randomness for online games with dice or throwing sticks (no server needed).
 * Pure functions only (no React, no Firebase, no Web Crypto except `newSecret`), so the same code runs in the browser,
 * under `node --test`, and could run in a Cloud Function later.
 *
 * The problem: nobody may be able to choose or predict a throw, not the player who throws and not the other one,
 * and there is no trusted server to throw for them. The scheme (commit-reveal with hash chains):
 *
 *  1. Every player picks a random secret `r` and builds a hash chain  e[N] = r,  e[k] = H(e[k + 1]),  down to the
 *     anchor e[0] = H^N(r). The anchor is written into the room when the player takes a seat (the commitment). It
 *     cannot be changed afterwards, and e[k] cannot be guessed from e[0..k-1] (H is one-way).
 *  2. For the throw at log position `i` every player reveals e[i + 1]. Anyone can check a reveal by hashing it forward
 *     to the last element they already know (the anchor, or an earlier reveal): a player cannot reveal anything
 *     but the one value their commitment allows.
 *  3. The throw is a function of ALL reveals, the room and the position: outcome = H("throw" | game | code | i | e0 | e1 ...).
 *     The player who throws reveals LAST, so he cannot adapt his value to the others'; he is not able to choose any
 *     value anyway. What he can do is know the result a moment earlier than the others and then not play on (see
 *     SECURITY.md: this is no better for him than leaving the game).
 *  4. The result is written into the move log like any move (a throw is an ordinary move of the game, see `chance` in
 *     docs/ARCHITECTURE.md). Every client re-plays the log and refuses a throw that differs from the one the reveals give
 *     (`verifySyncedState` in security.js), so a rigged throw stops the game on the other side.
 *
 * For 3-4 players nothing changes: one commitment and one reveal per seat, the outcome hashes all of them.
 */

/** Longest game log (= security.js MAX_LOG), so a chain of this length covers every throw a game can contain. */
export const CHAIN_LENGTH = 5000;
/** A commitment or a reveal: 32 bytes as 64 lower-case hex digits (also what the database rules accept). */
export const HEX32 = /^[0-9a-f]{64}$/;
/** The largest total weight of a throw (a few dice never need more); keeps the sampling bias at 2^-236 and below. */
export const MAX_TOTAL_WEIGHT = 65536;

/* ------------------------------------------------------------------ */
/* SHA-256 (synchronous: the log is verified synchronously, Web Crypto is not) */
/* ------------------------------------------------------------------ */

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

/** SHA-256 of a byte array. */
export function sha256(data) {
  const len = data.length;
  const padded = new Uint8Array(((len + 9 + 63) >> 6) << 6);
  padded.set(data);
  padded[len] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, Math.floor(len / 0x20000000)); // bit length, high word
  view.setUint32(padded.length - 4, (len << 3) >>> 0);

  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const w = new Uint32Array(64);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < padded.length; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += hh;
  }
  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  h.forEach((v, i) => outView.setUint32(i * 4, v));
  return out;
}

const encoder = new TextEncoder();
const utf8 = (s) => encoder.encode(s);
const concat = (...parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
};

export const toHex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
export function fromHex(hex) {
  if (typeof hex !== 'string' || !HEX32.test(hex)) throw new Error('Not a 32-byte hex value');
  return Uint8Array.from(hex.match(/../g), (h) => parseInt(h, 16));
}
export const isHex32 = (v) => typeof v === 'string' && HEX32.test(v);

/** A fresh secret: 32 random bytes from the browser's cryptographic generator (never Math.random). */
export function newSecret() {
  const bytes = new Uint8Array(32);
  globalThis.crypto.getRandomValues(bytes);
  return toHex(bytes);
}

/* ------------------------------------------------------------------ */
/* The hash chain */
/* ------------------------------------------------------------------ */

const CHAIN_DOMAIN = utf8('intragames/chain/v1\0');
const THROW_DOMAIN = utf8('intragames/throw/v1\0');

/** One step towards the anchor: e[k] = H(e[k + 1]). Domain-separated from every other use of SHA-256 in the app. */
const stepBytes = (bytes) => sha256(concat(CHAIN_DOMAIN, bytes));

/**
 * The chain of one seat. `anchor` is what goes into the room; `reveal(i)` is what the seat shows for the throw at log
 * position i (0-based), i.e. e[i + 1]. The secret never leaves the browser (it is kept in the saved seat so that a
 * reload can go on, see prefs.js).
 */
export function makeChain(secretHex, length = CHAIN_LENGTH) {
  const elements = new Uint8Array((length + 1) * 32); // e[0] .. e[length]
  let cur = fromHex(secretHex);
  elements.set(cur, length * 32);
  for (let k = length - 1; k >= 0; k--) {
    cur = stepBytes(cur);
    elements.set(cur, k * 32);
  }
  return {
    length,
    anchor: toHex(elements.subarray(0, 32)),
    reveal(index) {
      if (!Number.isInteger(index) || index < 0 || index >= length) throw new Error('No reveal for this position');
      return toHex(elements.subarray((index + 1) * 32, (index + 2) * 32));
    },
  };
}

/** What a verifier knows about one seat: the last chain element it has seen (the anchor to begin with) and its position. */
export const startHead = (anchor) => ({ pos: 0, value: anchor });

/**
 * Checks a reveal for log position `index` against what is known of the seat's chain.
 * Returns the new head, or null if the value is not the one the commitment allows.
 * Reveals must come in the order of the log (a position that is not later than the head is refused).
 */
export function verifyReveal(head, index, revealHex, length = CHAIN_LENGTH) {
  if (!head || !isHex32(head.value) || !isHex32(revealHex)) return null;
  if (!Number.isInteger(index) || index < 0 || index >= length) return null;
  const pos = index + 1;
  if (pos <= head.pos) return null;
  let cur = fromHex(revealHex);
  for (let k = pos; k > head.pos; k--) cur = stepBytes(cur);
  return toHex(cur) === head.value ? { pos, value: revealHex } : null;
}

/* ------------------------------------------------------------------ */
/* The throw */
/* ------------------------------------------------------------------ */

/**
 * A game that has chance in it exports `chance(state)`: null where nobody throws, otherwise `{ base, weights }`.
 * The throw is the move `base + k`, k being drawn with probability weights[k] / sum(weights)
 * (four sticks: weights [1, 4, 6, 4, 1]; one die: [1, 1, 1, 1, 1, 1]). Returns null if it is well formed, else the problem.
 */
export function chanceProblem(ch) {
  if (!ch || typeof ch !== 'object') return 'not an object';
  const { base, weights } = ch;
  if (!Number.isInteger(base) || base < 0) return 'base must be a whole number >= 0';
  if (!Array.isArray(weights) || weights.length < 2 || weights.length > 1000) return 'weights must list 2..1000 outcomes';
  if (!weights.every((w) => Number.isInteger(w) && w >= 1)) return 'weights must be whole numbers >= 1';
  const total = weights.reduce((a, b) => a + b, 0);
  if (total > MAX_TOTAL_WEIGHT) return `weights add up to ${total} (at most ${MAX_TOTAL_WEIGHT})`;
  if (base + weights.length > 100000) return 'moves must stay below 100000';
  return null;
}

/**
 * The result of a throw: an index into `weights`, from the reveals of every seat (in seat order).
 * The 256-bit digest is reduced modulo the total weight (at most 65,536), so the bias is below 2^-239: none.
 */
export function throwOutcome({ game, code, index, reveals }, weights) {
  const header = utf8(`${game}\0${code}\0${index}\0`);
  const digest = sha256(concat(THROW_DOMAIN, header, ...reveals.map(fromHex)));
  const total = weights.reduce((a, b) => a + b, 0);
  let r = 0;
  for (const byte of digest) r = (r * 256 + byte) % total;
  let k = 0;
  while (r >= weights[k]) { r -= weights[k]; k++; }
  return k;
}

/* ------------------------------------------------------------------ */
/* Local play: no opponent to be fair to, a plain random draw */
/* ------------------------------------------------------------------ */

/** A throw for hot-seat and computer games (and for the computer's own throws): uniform over the weights, from the secure generator. */
export function localThrow(weights, random = secureUnit) {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.floor(random() * total);
  let k = 0;
  while (r >= weights[k]) { r -= weights[k]; k++; }
  return k;
}
function secureUnit() {
  const x = new Uint32Array(2);
  globalThis.crypto.getRandomValues(x);
  return (x[0] * 2097152 + (x[1] >>> 11)) / 9007199254740992; // 53 random bits
}
