#!/usr/bin/env node
/**
 * Deletes abandoned online rooms. Realtime Database has no TTL, and the browser rules deliberately do not allow listing rooms,
 * so this runs with the Admin SDK (which bypasses rules) from a scheduled GitHub Action.
 *
 * Needs: FIREBASE_SERVICE_ACCOUNT (service account JSON) and FIREBASE_DATABASE_URL.
 * Run with `--dry-run` to only print what would be removed.
 */
import { createRequire } from 'node:module';
import { LEGACY_ROOTS, findStaleRooms } from '../src/roomCleanup.js';
import { isValidGameId } from '../src/security.js';

const require = createRequire(import.meta.url);
const dryRun = process.argv.includes('--dry-run');
const { FIREBASE_SERVICE_ACCOUNT, FIREBASE_DATABASE_URL } = process.env;
if (!FIREBASE_SERVICE_ACCOUNT || !FIREBASE_DATABASE_URL) {
  console.error('FIREBASE_SERVICE_ACCOUNT and FIREBASE_DATABASE_URL are required');
  process.exit(1);
}

const admin = require('firebase-admin');
admin.initializeApp({
  credential: admin.credential.cert(JSON.parse(FIREBASE_SERVICE_ACCOUNT)),
  databaseURL: FIREBASE_DATABASE_URL,
});
const db = admin.database();

// Leftovers of the first versions: closed to clients by the rules, so they only take up space.
for (const root of LEGACY_ROOTS) {
  const legacy = await db.ref(root).get();
  if (!legacy.exists()) continue;
  console.log(`${dryRun ? 'would delete' : 'deleting'} ${root} (${legacy.numChildren()} entries)`);
  if (!dryRun) await db.ref(root).remove();
}

const snap = await db.ref('rooms').get();
const stale = findStaleRooms(snap.val());
const countRooms = (rooms) => Object.entries(rooms || {}).reduce((n, [game, v]) => n + (isValidGameId(game) ? Object.keys(v || {}).length : 1), 0);
console.log(`${stale.length} stale room(s) of ${countRooms(snap.val())}`);
for (const p of stale) {
  console.log(dryRun ? `would delete ${p}` : `deleting ${p}`);
  if (!dryRun) await db.ref(p).remove();
}
await admin.app().delete();
