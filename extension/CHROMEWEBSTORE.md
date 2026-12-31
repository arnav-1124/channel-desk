# Chrome Web Store Listing — ChannelDesk Helper

**Last Updated:** 2026-12-31

## Store Metadata
- **Name:** ChannelDesk Helper
- **Version:** 1.0.1
- **Category:** Productivity
- **Short Description:** Run ChannelDesk public YouTube lookups directly from your own browser connection — zero logins, zero ads, and zero cookies sent.
- **Detailed Description:**
  ChannelDesk Helper pairs with the free ChannelDesk web workspace so creators can check public YouTube metadata directly from their own browser connection instead of shared cloud servers.

  Features:
  - Extracts public video tags, descriptions, hashtags, upload dates, and categories
  - Resolves `@handles` into official `UC...` Channel IDs and RSS feed URLs
  - Checks public monetization clues (Memberships, Super Thanks, and active ad markers) transparently
  - Fetches public YouTube search autocomplete ideas and community dislike ratio estimates
  - Anonymous requests only: never sends your Google or YouTube session cookies

## Permissions Justification
- **API Permissions (`permissions`):** None (`[]`). The extension does not request access to browsing history, open tabs, cookies, bookmarks, or storage.
- **Host Permission — `https://www.youtube.com/*`:** Fetches public video, channel, and RSS pages on demand only when you click a lookup button inside ChannelDesk. Requests run anonymously (`credentials: "omit"`).
- **Host Permission — `https://suggestqueries.google.com/*`:** Fetches public YouTube search autocomplete phrases when you use the Topic Ideas tool.
- **Host Permission — `https://returnyoutubedislikeapi.com/*`:** Fetches community-estimated like/dislike counts when you use the Dislike Ratio tool.
- **Content Script Matches (`channel-desk-two.vercel.app`, `channeldesk.app`, `localhost`, `127.0.0.1`):** Relays lookup requests exclusively between ChannelDesk web pages and the extension background worker.

## Privacy & Data Use Disclosure
- **Data Collected:** None. Zero telemetry, zero analytics, zero external storage, zero third-party SDKs.
- **Cookies / Auth:** Never read or transmitted. All outbound fetches use `credentials: "omit"`.
- **Single Purpose:** Performs user-initiated public YouTube metadata lookups for ChannelDesk web tools.

## Version History
- **1.0.1 (2026-12-31):** Changed content script handshake to `document_start` + DOM/load re-announce; reduced channel check to 1 `/videos` request (+ max 1 video if needed) to stay ultra-lightweight and protect user IPs.
- **1.0.0 (2026-12-30):** Initial Manifest V3 release supporting `video`, `channel`, `monetize`, `suggest`, and `dislike` public lookups with origin verification and zero-cookie fetches.

## Pre-Publish Checklist
- [x] `manifest_version: 3`
- [x] Real PNG icons generated (`16×16`, `48×48`, `128×128`)
- [x] Scoped `host_permissions` (no `<all_urls>`)
- [x] No inline scripts or eval
- [ ] Add 1+ screenshot (`1280×800`) when submitting to Chrome Web Store
- [ ] Host live privacy policy URL matching `/transparency`
- [ ] Exclude `CHROMEWEBSTORE.md` from store upload zip
