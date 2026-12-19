import { setTransport } from './transport';
import { createLazyTransport } from './lazyTransport';

// The one place that chooses the backend. To switch: load another transport here.
// Loaded on first use, so offline play never downloads the backend's SDK (see lazyTransport.js).
setTransport(createLazyTransport(() => import('./firebaseTransport').then((m) => m.createFirebaseTransport())));

export { getTransport, setTransport } from './transport';
