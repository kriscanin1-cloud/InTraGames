import { setTransport } from './transport';
import { createFirebaseTransport } from './firebaseTransport';

// The one place that chooses the backend. To switch: build another transport and call setTransport with it here.
setTransport(createFirebaseTransport());

export { getTransport, setTransport } from './transport';
