import { assertTransport, TRANSPORT_METHODS, transportError } from './transport.js';

/**
 * An OnlineTransport that loads the real one on first use. The backend's SDK (Firebase today, about 40% of the app's
 * first download) is then fetched only by someone who plays online, and the app runs its offline modes even when the
 * backend is not configured or cannot be loaded.
 *
 *   setTransport(createLazyTransport(() => import('./firebaseTransport.js').then((m) => m.createFirebaseTransport())))
 *
 * A failed load (offline, a deploy replaced the file) rejects with code 'offline' and is retried on the next call.
 */
export function createLazyTransport(load) {
  let pending = null;
  const real = () => {
    if (!pending) {
      pending = Promise.resolve()
        .then(load)
        .then(assertTransport)
        .catch((e) => {
          pending = null;
          throw transportError('offline', `could not load the online backend: ${e?.message ?? e}`);
        });
    }
    return pending;
  };

  const lazy = {};
  for (const m of TRANSPORT_METHODS) {
    if (m === 'subscribe') continue;
    lazy[m] = async (...args) => (await real())[m](...args);
  }
  // subscribe answers at once with an unsubscribe function; the subscription itself starts when the backend is there
  lazy.subscribe = (room, handlers) => {
    let off = null;
    let cancelled = false;
    real().then(
      (t) => { if (!cancelled) off = t.subscribe(room, handlers); },
      () => { if (!cancelled) handlers.onConnection?.(false); },
    );
    return () => { cancelled = true; off?.(); };
  };
  return assertTransport(lazy);
}
