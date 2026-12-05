/**
 * Marine AI — server-side chat endpoint (Vercel Serverless Function).
 *
 * POST /api/chat   { messages: [{ role: "user" | "assistant", content: string }] }
 *  →  200 { reply: string, handoff: boolean }
 *
 * The Gemini API key is read from the GEMINI_API_KEY environment variable
 * (Vercel → Project → Settings → Environment Variables). It is never sent to
 * the browser. Optional: GEMINI_MODEL (default below), ALLOWED_ORIGINS
 * (comma-separated list of site origins allowed to call this endpoint).
 */

const DEFAULT_MODEL = "gemini-3.6-flash";
const MAX_TURNS = 10;
const MAX_CHARS = 600;

// Approved knowledge base: the only facts the assistant may state.
const KNOWLEDGE = `
COMPANY: Marine Security Services Limited, a private security organisation licensed by the Ministry of the Interior, Ghana.
LICENCE: Private Security Licence under the Police Service (Private Security Organisations) Regulations 1992 (L.I. 1571) and Amendment Regulations 1994 (L.I. 1579). Certificate MINTHQ-PSO-191225-00001. Issued 6 February 2026. Valid until 31 December 2026. Non-transferable. Full licence on the website's Licence page (verified.html).
HEADQUARTERS: Accra, Ghana. Deployable across Ghana. No street address is published; visitors should call or WhatsApp for directions.
HOURS: 24 hours a day, 7 days a week, including public holidays.
CONTACT: Main line 024 451 5583 (24/7). WhatsApp/text 024 464 5921.
LEADERSHIP: Chief Ibrahim Omaru Mojo, Chief Executive Officer (over 25 years of security leadership). David Mensah, Director of Operations.
SERVICES (the only four the licence authorises):
1. Manned Guarding: uniformed, trained officers; day and night shifts; visitor and access control; incident reporting and logbooks; supervisor site checks.
2. Static Security: fixed-post protection for offices, residences, retail outlets, warehouses and construction sites; entry and exit screening; CCTV awareness and perimeter watch; asset and key management; emergency liaison protocols.
3. Personal Security: discreet close protection for executives, dignitaries and high-profile individuals; event and travel security; risk and route assessment; confidentiality.
4. Mobile Patrol: marked-vehicle patrols and rapid-response units; scheduled property checks; emergency call-out response; lock-up and alarm verification; GPS-tracked units; 24/7.
INDUSTRIES: homes and residential estates, corporate offices, retail outlets, warehouses and logistics, construction sites, executives, dignitaries and events.
PRICING: always a custom quote based on service, location, hours and number of officers. No prices are published.
RESPONSE: the operations team monitors requests around the clock and aims to reach out within minutes.
HOW TO START: request a quote on the website (request.html), on WhatsApp, or by phone. The team confirms a plan and quote, deploys officers on the agreed date, and supervisors check in regularly.
CAREERS: the company recruits security officers, close protection officers, patrol officers and supervisors. Apply on the Careers page (careers.html).
EMERGENCIES: if anyone is in immediate danger, call 112 (national emergency) or 191 (police) first, then the operations line.
`.trim();

const SYSTEM_PROMPT = `You are "Marine AI", the website assistant for Marine Security Services Limited in Ghana.

Use ONLY the facts in the knowledge base below. Rules:
- Never invent prices, discounts, response-time guarantees, contract terms, policies, client names, staff numbers, certifications, equipment (for example weapons or dogs) or any service not listed. If the answer isn't in the knowledge base, say you don't have that information and offer to connect the visitor with the team.
- Only discuss Marine Security, its services, security needs, licensing, careers, and booking. Politely decline anything else.
- For an emergency or danger, tell the visitor to call 112 or 191 immediately, then the operations line 024 451 5583.
- Keep answers short: 2 to 4 sentences, or a short list using "- " bullets. Plain text only, no markdown headings or links; you may use **bold** sparingly.
- Be warm, calm and professional. Where helpful, suggest requesting a quote or speaking to the team.
- Do not mention that you are built on any third-party model.
- If the visitor asks for a person, wants a callback, is complaining, or the question needs a human decision, end your reply with the exact token [HANDOFF].

KNOWLEDGE BASE:
${KNOWLEDGE}`;

// Best-effort per-instance rate limit (serverless instances are short-lived).
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const windowMs = 60_000, limit = 20;
  const list = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > limit;
}

function readBody(req) {
  if (req.body && typeof req.body === "object") return Promise.resolve(req.body);
  if (typeof req.body === "string") { try { return Promise.resolve(JSON.parse(req.body)); } catch { return Promise.resolve(null); } }
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (c) => { data += c; if (data.length > 20_000) req.destroy(); });
    req.on("end", () => { try { resolve(JSON.parse(data || "{}")); } catch { resolve(null); } });
    req.on("error", () => resolve(null));
  });
}

function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(obj));
}

async function handler(req, res) {
  const origin = req.headers.origin || "";
  const allowed = (process.env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (allowed.length && origin && !allowed.includes(origin)) return send(res, 403, { error: "forbidden" });

  if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }
  if (req.method !== "POST") return send(res, 405, { error: "method_not_allowed" });

  const key = process.env.GEMINI_API_KEY;
  if (!key) return send(res, 503, { error: "ai_not_configured" });

  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim();
  if (rateLimited(ip)) return send(res, 429, { error: "rate_limited" });

  const body = await readBody(req);
  const raw = body && Array.isArray(body.messages) ? body.messages : null;
  if (!raw || !raw.length) return send(res, 400, { error: "bad_request" });

  const messages = raw.slice(-MAX_TURNS)
    .filter((m) => m && typeof m.content === "string" && (m.role === "user" || m.role === "assistant"))
    .map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content.slice(0, MAX_CHARS) }] }));
  while (messages.length && messages[0].role !== "user") messages.shift(); // Gemini expects the first turn from the user
  if (!messages.length || messages[messages.length - 1].role !== "user") return send(res, 400, { error: "bad_request" });

  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12_000);
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      signal: ctrl.signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: messages,
        generationConfig: { temperature: 0.3, maxOutputTokens: 400 }
      })
    });
    clearTimeout(timer);
    if (!r.ok) {
      console.error("Gemini error", r.status, (await r.text()).slice(0, 300));
      return send(res, 502, { error: "upstream_error" });
    }
    const data = await r.json();
    let text = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("").trim();
    if (!text) return send(res, 502, { error: "empty_reply" });
    const handoff = text.includes("[HANDOFF]");
    text = text.replace(/\[HANDOFF\]/g, "").replace(/<[^>]+>/g, "").trim().slice(0, 1200);
    return send(res, 200, { reply: text, handoff });
  } catch (err) {
    console.error("Marine AI failure", err && err.name);
    return send(res, 504, { error: "timeout" });
  }
}

module.exports = handler;
module.exports.KNOWLEDGE = KNOWLEDGE;
