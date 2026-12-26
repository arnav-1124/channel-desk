# ChannelDesk — Simple Step-by-Step Deployment Guide

This guide ships **both** your live **Website** (with live `/api/yt-lookup` public lookups + SEO pages) **and** your optional **Windows Desktop App** download — completely free.

When you're ready to deploy, just say **"Guide me step 1"** and we'll do one step at a time together!

---

## Step 1 — Deploy the Website on Vercel (Recommended, Free)
> Why Vercel? It automatically runs our tiny `/api/yt-lookup` helper script so live tools (**Tag Extractor**, **Video Data Viewer**, **Channel ID Finder**, **Monetization Signal**, **Search Ideas**, **Dislike Ratio**) work directly on your website with zero extra setup!

1. Go to [vercel.com](https://vercel.com) and sign in with **GitHub**.
2. Click **Add New → Project** and select **`arnav-1124/channel-desk`**.
3. Keep the auto-detected settings:
   - Framework Preset: **`Vite`**
   - Build Command: **`npm run build`**
   - Output Directory: **`dist`**
4. *(Optional but best for Google SEO)* Under **Environment Variables**, add:
   - Name: `SITE_URL`
   - Value: your real URL (e.g. `https://channeldesk.vercel.app` or your custom domain `https://yourdomain.com`).
5. Click **Deploy**. In ~45 seconds your website is live!
   - Every future `git push` to `main` automatically rebuilds & redeploys your site.

---

## Step 2 — Test the Live Helper Endpoint (30 seconds)
Once deployed, open this link in your browser (replace with your real Vercel URL):
```
https://YOUR-SITE.vercel.app/api/yt-lookup?mode=channel&target=@YouTube
```
If you see clean JSON with YouTube's `channelId` (`UCBR8-60-B28hp2BmDPdntcQ`), your live web lookups are working!

---

## Step 3 — Submit Your Site to Google Search Console (Free SEO)
1. Go to [search.google.com/search-console](https://search.google.com/search-console).
2. Add your live domain/URL and complete the quick ownership check.
3. Open **Sitemaps** → type **`sitemap.xml`** → click **Submit**.
   - Google immediately discovers your homepage, `/tools`, and **every single `/tools/<slug>` tool page**!

---

## Step 4 — Publish the Windows Desktop App Installer (Optional)
Your repo already has `.github/workflows/release-desktop.yml` ready!
1. Open your GitHub repo → **Actions** tab → **Release Desktop App** → click **Run workflow** *(or push a git tag like `v0.1.0`)*.
2. Wait ~5–8 minutes while GitHub builds the Windows `.exe` / `.msi` installer.
3. Go to **Releases** on GitHub → open the new draft release → review and click **Publish release**.
4. The **Desktop App** download button on your website automatically points users to the latest published installer!

*(Note: Because indie builds don't have a paid code-signing certificate yet, Windows SmartScreen will show "More info → Run anyway" once. That is completely normal for free indie apps.)*

---

## Step 5 — Connect a Custom Domain (Optional)
1. In Vercel → **Settings → Domains** → add your domain (e.g. `channeldesk.app`).
2. Update the **`SITE_URL`** environment variable to match `https://yourdomain.com`.
3. Click **Redeploy** so every canonical tag, `sitemap.xml`, and `robots.txt` points to your real domain!
