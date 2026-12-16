import { createMemoryBackend } from './memoryTransport.js';
import { runTransportContract } from './transport.contract.js';

runTransportContract('memory transport', () => {
  const backend = createMemoryBackend();
  return { a: backend.connect('uid-a'), b: backend.connect('uid-b') };
});
