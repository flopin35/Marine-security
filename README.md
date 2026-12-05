# Marine Security Services Limited — Website (v2)

Website for **Marine Security Services Limited**, a private security company licensed by the Ministry of the Interior, Ghana.
v2 is a full redesign ("refined corporate": light layouts, modern navy and gold) and covers Phase 1 and Phase 2 of the
Digital Transformation Plan.

## Pages (`client-website/`)

| Page | File |
|------|------|
| Home | `index.html` |
| Services (with FAQ) | `services.html` |
| Industries we serve | `industries.html` (new) |
| About and leadership | `about.html` (new) |
| Licence and verification | `verified.html` |
| Request a quote (3-step form) | `request.html` |
| Careers (application form) | `careers.html` (new) |
| Contact | `contact.html` (new) |
| Not found | `404.html` |

Shared files: `style.css` (design system), `app.js` (navigation, settings), `forms.js` (forms → WhatsApp),
`assistant.js` (Marine AI). Server: `api/chat.js` (Marine AI open questions, Vercel function).

## Marine AI (Phase 2)

- Approved knowledge base answers instantly, with no API needed
- "Which service do I need?" guided finder
- Quote capture in the chat, sent to operations on WhatsApp and pre-filled into the full form
- Emergency detection (directs to 112 / 191 and the 24/7 line) and urgent-request escalation
- Hand-off to a person at any time, with the conversation summary
- Open questions go to `/api/chat`, which holds the API key on the server and is limited to approved facts

## Contact details

Main line **024 451 5583** · WhatsApp **024 464 5921** · Licence **MINTHQ-PSO-191225-00001** (valid to 31 Dec 2026)

## Deploy

See **[DEPLOY.md](DEPLOY.md)**. Revoke the old Gemini key and set `GEMINI_API_KEY` in Vercel before going live.

## Not in this release (later phases)

Client portal, operations management, recruitment back office and management analytics need a database, logins and
role-based access (Phases 3–5 of the plan).
