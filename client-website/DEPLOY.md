# Deploying Marine Security Services Website

Static site — upload the **`client-website`** folder contents to any static host (Netlify, Vercel, GitHub Pages, cPanel, etc.).

## Pre-flight checklist

- [x] Contact numbers wired in `app.js` (WhatsApp `233244645921`, main line `024 451 5583`)
- [x] License image at `assets/license.jpg`
- [x] All pages use relative asset paths (safe for any host)
- [ ] Restrict **Gemini API key** in [Google Cloud Console](https://console.cloud.google.com/) → APIs & Services → Credentials → HTTP referrers (your live domain only)
- [ ] Optional: add leader photos as `assets/ibrahim.jpg` and `assets/david.jpg` and swap avatars back to `<img>` in `index.html`
- [ ] Optional: add `assets/hero-security.jpg` and restore hero background image in `style.css` if desired

## Quick deploy options

### Netlify / Vercel
1. Connect this repo (or drag-drop the `client-website` folder).
2. **Publish directory:** `client-website`
3. **Build command:** *(none — static HTML)*

### GitHub Pages (recommended — fixes 404)

1. Push this repo to GitHub.
2. Open **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **GitHub Actions** (not “Deploy from branch”).
4. Push to `main` — the workflow `.github/workflows/deploy-pages.yml` publishes `client-website/` as the site root.
5. Live URL: `https://<username>.github.io/Marine-security-2/`

**Do not** set Pages source to `/ (root)` only — the HTML lives in `client-website/`, which causes a 404.

### Local preview
```bash
cd client-website
npx --yes serve .
```
Open `http://localhost:3000`

## Files to publish

Include everything in `client-website/` except internal docs if you prefer:

| Required | Notes |
|----------|--------|
| `index.html`, `services.html`, `verified.html`, `request.html` | Main pages |
| `style.css`, `app.js`, `assistant.js` | Assets |
| `assets/license.jpg` | Government licence scan |

`documents/` is handover paperwork — omit from public hosting if you wish.

## After go-live

1. Test **Request Service** form → should open WhatsApp with prefilled message.
2. Test **Ask AI** on mobile and desktop.
3. Confirm licence image loads on Home and Licensed & Verified pages.
4. Call/WhatsApp both numbers from the Contact section.
