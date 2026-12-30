export type LookupMode = 'video' | 'channel' | 'monetize' | 'suggest' | 'dislike';

interface ExtensionStatus {
  connected: boolean;
  version: string | null;
}

let status: ExtensionStatus = { connected: false, version: null };
const listeners = new Set<() => void>();
let initialized = false;

function emit() {
  for (const fn of listeners) fn();
}

function onWindowMessage(event: MessageEvent) {
  if (event.source !== window) return;
  const msg = event.data as Record<string, unknown> | null;
  if (!msg || typeof msg !== 'object' || msg.source !== 'channeldesk-ext') return;
  if (msg.type === 'PONG' && typeof msg.version === 'string') {
    if (!status.connected || status.version !== msg.version) {
      status = { connected: true, version: msg.version };
      emit();
    }
  }
}

export function initExtensionBridge(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  window.addEventListener('message', onWindowMessage);
  window.postMessage({ source: 'channeldesk-web', type: 'PING' }, window.location.origin);
}

export function getExtensionStatus(): ExtensionStatus {
  initExtensionBridge();
  return status;
}

export function subscribeExtensionStatus(listener: () => void): () => void {
  initExtensionBridge();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function pingExtension(): void {
  if (typeof window === 'undefined') return;
  initExtensionBridge();
  window.postMessage({ source: 'channeldesk-web', type: 'PING' }, window.location.origin);
}

export function extensionLookup<T>(mode: LookupMode, target: string, timeoutMs = 20_000): Promise<T> {
  initExtensionBridge();
  return new Promise<T>((resolve, reject) => {
    const requestId = `cd-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    let done = false;

    const timer = window.setTimeout(() => {
      if (done) return;
      done = true;
      window.removeEventListener('message', handleResult);
      reject(new Error('Browser helper timed out.'));
    }, timeoutMs);

    const handleResult = (event: MessageEvent) => {
      if (event.source !== window) return;
      const msg = event.data as Record<string, unknown> | null;
      if (!msg || typeof msg !== 'object' || msg.source !== 'channeldesk-ext') return;
      if (msg.type !== 'LOOKUP_RESULT' || msg.requestId !== requestId) return;
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      window.removeEventListener('message', handleResult);
      if (msg.ok) {
        resolve(msg.data as T);
      } else {
        reject(new Error(typeof msg.error === 'string' ? msg.error : 'Browser helper lookup failed.'));
      }
    };

    window.addEventListener('message', handleResult);
    window.postMessage(
      { source: 'channeldesk-web', type: 'LOOKUP', requestId, mode, target },
      window.location.origin,
    );
  });
}
