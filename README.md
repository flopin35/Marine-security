# Marine Security Services Limited — Website

Production-ready static website for **Marine Security Services Limited** (Ghana). Licensed private security company site with service pages, government licence display, WhatsApp lead capture, and Marine AI assistant.

## What's included

| Deliverable | Location |
|-------------|----------|
| Home, Services, Licensed & Verified, Request Service | `client-website/*.html` |
| Styles & scripts | `client-website/style.css`, `app.js`, `assistant.js` |
| Official licence scan | `client-website/assets/license.jpg` |
| Deployment guide | `client-website/DEPLOY.md` |
| Handover agreement template | `client-website/documents/project-handover-agreement.txt` |

## Features

- Mobile-responsive, navy & gold brand UI
- Four licensed services: Manned Guarding, Static Security, Personal Security, Mobile Patrol
- Certificate display (MINTHQ-PSO-191225-00001, valid to 31 Dec 2026)
- Request form → WhatsApp with structured message
- Marine AI: rule-based FAQs + Gemini fallback for open questions
- Contact: main line **024 451 5583**, WhatsApp **024 464 5921**

## Quick start (local)

```bash
cd client-website
npx serve .
```

Open the URL shown (usually `http://localhost:3000`).

## Deploy to production

See **[client-website/DEPLOY.md](client-website/DEPLOY.md)**.

### GitHub Pages (fix 404)

1. Repo **Settings → Pages → Source: GitHub Actions**
2. Push `main` — workflow deploys `client-website/` automatically  
3. Site URL: `https://flopin35.github.io/Marine-security-2/`

Netlify/Vercel: connect repo — `netlify.toml` / `vercel.json` already point to `client-website`.

## Configuration (buyer edits)

Edit **`client-website/app.js`**:

```js
const WHATSAPP_NUMBER = "233244645921";  // no + sign
const PHONE_DISPLAY   = "024 451 5583";
const PHONE_TEL       = "+233244515583";
const GEMINI_API_KEY  = "...";           // restrict to your domain in Google Cloud
```

After go-live, restrict the Gemini API key to your live domain in [Google Cloud Console](https://console.cloud.google.com/).

## Repository

- **GitHub:** [flopin35/Marine-security-2](https://github.com/flopin35/Marine-security-2)

## Support (handover)

30 days minor support (bug fixes, small tweaks) per `documents/project-handover-agreement.txt`. Hosting and domain are the client's responsibility unless agreed otherwise.

---

© Marine Security Services Limited · Licensed by the Ministry of the Interior, Ghana
