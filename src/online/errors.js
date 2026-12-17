/**
 * Turns whatever the backend or the hook threw into something the dialog can explain.
 * kind: 'network' | 'auth' | 'denied' | 'notFound' | 'full' | 'unknown'
 * detail: a short technical code for the person to report (for example "auth/operation-not-allowed"), '' when it adds nothing.
 */
export function describeOnlineError(err) {
  const code = String(err?.code ?? '');
  const message = String(err?.message ?? '');

  if (message === 'Room not found' || code === 'not-found') return { kind: 'notFound', detail: '' };
  if (message === 'Room is full' || code === 'full') return { kind: 'full', detail: '' };
  if (code === 'auth/network-request-failed' || code === 'offline' || /network|failed to fetch|offline/i.test(message)) {
    return { kind: 'network', detail: code };
  }
  if (code.startsWith('auth/')) return { kind: 'auth', detail: code };
  if (code === 'rejected' || /permission[_ ]denied/i.test(message) || /permission[_ ]denied/i.test(code)) {
    return { kind: 'denied', detail: code || 'permission-denied' };
  }
  return { kind: 'unknown', detail: code || message.slice(0, 60) };
}
