# Deploying the Marine Security website (v3)

Static HTML site in `client-website/`, plus one server function for Marine AI in `api/chat.js`.
It is currently hosted on **Vercel** (projects `marine-security`, `marine-security-p613`), deployed from GitHub `flopin35/Marine-security`, branch `main`.

## Before you go live (important)

1. **Revoke the old Gemini API key.** Earlier versions put the key directly in `app.js`, so it is public in the
   live site and in the Git history. Delete it in Google Cloud Console → APIs & Services → Credentials, and create a new one.
2. **Add the new key to Vercel, not to the code.** Vercel → Project → Settings → Environment Variables:
   - `GEMINI_API_KEY` = your new key (Production + Preview)
   - optional `GEMINI_MODEL` (default `gemini-3.6-flash`; `gemini-2.0-flash` was shut down in 2026)
   - optional `ALLOWED_ORIGINS` = `https://your-domain.com,https://marine-security.vercel.app`
3. Redeploy. Without the key, Marine AI still works: approved answers, the service finder, quote capture and
   hand-off all run in the browser. Only free-form questions it can't match fall back to "talk to our team".

## Deploy

- **Vercel (current host):** push to `main`. `vercel.json` publishes `client-website/` and deploys `api/chat.js` as a function.
- **Netlify / cPanel / GitHub Pages:** upload `client-website/`. The site works fully except free-form AI answers,
  because those need the `/api/chat` function (Vercel only as configured).

## Local preview
```bash
cd client-website
npx --yes serve .
```

## After go-live checklist

- [ ] Request a quote: all 3 steps, review, then WhatsApp opens with the request filled in
- [ ] Careers and Contact forms open WhatsApp with the details
- [ ] Marine AI: "Which service do I need?", "Get a quote", "Talk to a person", and an urgent message
- [ ] Licence image opens and enlarges on the Licence page
- [ ] Call and WhatsApp links work on a phone

## Editing content

- **Phone, WhatsApp, email, TikTok, Facebook, licence expiry:** `client-website/app.js` (`MARINE_CONFIG`). They also appear in the HTML pages
  (search for `024 330 8351`, `233243308351`, `marinesecuritygh@gmail.com`, `tiktok.com/@marinesecuritygh`, `facebook.com`).
- **Facebook link:** it currently opens a Facebook search for "Marine Security Services LTD". Replace `facebook.com/search/top?q=...`
  with the page's own address once you have it.
- **Licence renewal:** replace `assets/license.jpg`, update the dates in the HTML pages (search for `31 December 2026`
  and `6 February 2026`), `LICENCE_EXPIRY` in `app.js`, and the knowledge base in `api/chat.js` and `assistant.js`.
  After the expiry date passes, the site automatically shows "Ask us for the current certificate" instead of "Valid".
- **Marine AI answers:** approved answers are in `assistant.js` (`INTENTS`). The server knowledge base is `KNOWLEDGE` in `api/chat.js`.
  Only add facts the company has approved.
- **Leader photos (optional):** replace the initials avatars in `index.html` and `about.html` with `<img>` tags.
- **Logo:** `assets/logo.svg` (blue), `assets/logo-white.svg` (for dark backgrounds), `assets/favicon.svg`, `assets/logo.png`.

Original v1 site backed up in `_backup/client-website-original-2026-12-05/`.
