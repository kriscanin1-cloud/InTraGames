import { createMemoryBackend } from './memoryTransport.js';
import { runTransportContract } from './transport.contract.js';

runTransportContract('memory transport', () => {
  let t = 1_800_000_000_000; // the backend's clock: a fake one, moved by the tests that need time to pass
  const backend = createMemoryBackend({ now: () => t });
  return { a: backend.connect('uid-a'), b: backend.connect('uid-b'), advance: (ms) => { t += ms; } };
});
