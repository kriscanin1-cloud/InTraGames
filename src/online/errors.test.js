import test from 'node:test';
import assert from 'node:assert/strict';
import { describeOnlineError } from './errors.js';

const E = (message, code) => Object.assign(new Error(message), code ? { code } : {});

test('describeOnlineError classifies what the dialog needs to tell apart', () => {
  assert.deepEqual(describeOnlineError(E('Room not found')), { kind: 'notFound', detail: '' });
  assert.deepEqual(describeOnlineError(E('Room is full')), { kind: 'full', detail: '' });
  assert.deepEqual(describeOnlineError(E('x', 'auth/network-request-failed')), { kind: 'network', detail: 'auth/network-request-failed' });
  assert.deepEqual(describeOnlineError(E('x', 'auth/operation-not-allowed')), { kind: 'auth', detail: 'auth/operation-not-allowed' });
  assert.deepEqual(describeOnlineError(E('x', 'rejected')), { kind: 'denied', detail: 'rejected' });
  assert.equal(describeOnlineError(E('PERMISSION_DENIED: Permission denied')).kind, 'denied');
  assert.equal(describeOnlineError(E('boom')).kind, 'unknown');
  assert.equal(describeOnlineError(null).kind, 'unknown');
});
