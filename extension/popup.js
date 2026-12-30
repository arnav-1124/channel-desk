const BASE_URL = 'https://channel-desk-two.vercel.app';

const verEl = document.getElementById('version');
if (verEl) {
  verEl.textContent = `v${chrome.runtime.getManifest().version}`;
}

document.getElementById('open-tools')?.addEventListener('click', () => {
  chrome.tabs.create({ url: `${BASE_URL}/tools` });
});

document.getElementById('open-app')?.addEventListener('click', () => {
  chrome.tabs.create({ url: `${BASE_URL}/dashboard` });
});
