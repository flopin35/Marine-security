# Marine Security Services Limited — Website (v2)

Website for **Marine Security Services Limited**, a private security company licensed by the Ministry of the Interior, Ghana.
v3 (December 2026) rebuilds every page from the new company profile and the MSSL owl-and-shield logo: royal blue
(#0136A6), white and deep navy, with a motion layer (first-visit splash, animated emblem, scroll reveals, count-ups,
timeline, marquee, tilt and parallax). It keeps Marine AI and the WhatsApp/email forms from Phase 1 and Phase 2.

## Pages (`client-website/`)

| Page | File |
|------|------|
| Home | `index.html` |
| Services (with FAQ) | `services.html` |
| Our approach (delivery framework, engagement process) | `approach.html` |
| Industries we serve | `industries.html` |
| About, purpose, values, leadership | `about.html` |
| Licence and verification | `verified.html` |
| Request a quote (3-step form) | `request.html` |
| Careers (application form) | `careers.html` |
| Contact | `contact.html` |
| Not found | `404.html` |

Shared files: `style.css` (design system), `app.js` (contact settings, navigation), `motion.js` (animations), `forms.js` (forms → WhatsApp or email),
`assistant.js` (Marine AI). Server: `api/chat.js` (Marine AI open questions, Vercel function).

## Marine AI (Phase 2)

- Approved knowledge base answers instantly, with no API needed
- "Which service do I need?" guided finder
- Quote capture in the chat, sent to operations on WhatsApp and pre-filled into the full form
- Emergency detection (directs to 112 / 191 and the 24/7 line) and urgent-request escalation
- Hand-off to a person at any time, with the conversation summary
- Open questions go to `/api/chat`, which holds the API key on the server and is limited to approved facts

## Contact details

Phone **024 330 8351** · WhatsApp **+233 24 330 8351** · Email **marinesecuritygh@gmail.com** · TikTok **@marinesecuritygh** ·
Facebook **Marine Security Services LTD** · Licence **MINTHQ-PSO-191225-00001** (valid to 31 Dec 2026)

## Deploy

See **[DEPLOY.md](DEPLOY.md)**. Revoke the old Gemini key and set `GEMINI_API_KEY` in Vercel before going live.

## Not in this release (later phases)

Client portal, operations management, recruitment back office and management analytics need a database, logins and
role-based access (Phases 3–5 of the plan).
