# ChannelDesk Helper (Browser Extension — MV3)

Runs ChannelDesk Web's public YouTube lookups directly from your own browser connection — matching Desktop accuracy with **$0/month proxy cost**, zero logins, and zero tracking cookies.

## Install Locally (Chrome / Edge / Brave) — 30 Seconds
1. Download and unzip **`channeldesk-helper.zip`** (or use the `extension/` folder from this repo).
2. Open **`chrome://extensions`**, **`edge://extensions`**, or **`brave://extensions`** and turn on **Developer mode** (top right).
3. Click **Load unpacked**, select the unzipped folder containing `manifest.json`, and refresh ChannelDesk Web.

The status badge on live lookup tools will automatically turn green: **Browser Helper v1.0.1 active**.

## IP Safety & Privacy Guarantee
- **Max 1–2 lightweight requests** per channel check (stops after 1 request if Join/Memberships is found).
- **1-hour local cache** + **max 3 live YouTube lookups/hour** safety cap in ChannelDesk Web.
- **`permissions: []`** — does not read your browsing history, tabs, bookmarks, or clipboard.
- **`credentials: 'omit'`** — never sends your Google/YouTube login cookies.
- Only responds to ChannelDesk web tabs (`channel-desk-two.vercel.app`, `channeldesk.app`, and `localhost`).
