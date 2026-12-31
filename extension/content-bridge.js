const ALLOWED_MODES = new Set(['video', 'channel', 'monetize', 'suggest', 'dislike']);
const EXT_VERSION = chrome.runtime.getManifest().version;

function announce() {
  window.postMessage(
    { source: 'channeldesk-ext', type: 'PONG', version: EXT_VERSION },
    window.location.origin,
  );
}

announce();
window.addEventListener('DOMContentLoaded', announce, { once: true });
window.addEventListener('load', announce, { once: true });

window.addEventListener('message', async (event) => {
  if (event.source !== window) return;
  const msg = event.data;
  if (!msg || typeof msg !== 'object' || msg.source !== 'channeldesk-web') return;

  if (msg.type === 'PING') {
    announce();
    return;
  }

  if (msg.type === 'LOOKUP') {
    const requestId = typeof msg.requestId === 'string' ? msg.requestId : '';
    const mode = typeof msg.mode === 'string' ? msg.mode : '';
    const target = typeof msg.target === 'string' ? msg.target : '';
    if (!requestId || !ALLOWED_MODES.has(mode)) return;

    try {
      const response = await chrome.runtime.sendMessage({ type: 'LOOKUP', mode, target });
      if (!response?.ok) {
        window.postMessage(
          {
            source: 'channeldesk-ext',
            type: 'LOOKUP_RESULT',
            requestId,
            ok: false,
            error: typeof response?.error === 'string' ? response.error : 'Browser helper lookup failed.',
          },
          window.location.origin,
        );
        return;
      }
      window.postMessage(
        {
          source: 'channeldesk-ext',
          type: 'LOOKUP_RESULT',
          requestId,
          ok: true,
          data: response.data,
        },
        window.location.origin,
      );
    } catch (err) {
      window.postMessage(
        {
          source: 'channeldesk-ext',
          type: 'LOOKUP_RESULT',
          requestId,
          ok: false,
          error: err instanceof Error ? err.message : 'Browser helper disconnected. Reload this tab.',
        },
        window.location.origin,
      );
    }
  }
});
