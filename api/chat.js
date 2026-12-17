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
COMPANY: Marine Security Services Limited (MSSL), a Ghana-based private security company providing structured security solutions for homes, businesses, executives and high-value sites. Established March 2022. Tagline: "choose your life, choose your security".
APPROACH: security as a managed service rather than simply the placement of guards. The service model is built around trained personnel, clear operating procedures, active supervision and responsive communication. Each deployment is shaped around the client's site, people, assets and hours of coverage.
PURPOSE: to help protect people, property, information and business continuity through professional security personnel, disciplined procedures and dependable service delivery.
VISION: to be a trusted security partner in Ghana, recognised for professionalism, operational discipline and client confidence.
MISSION: to deliver practical, responsive and accountable security services tailored to each client's risk environment, supported by personnel development, supervision and continuous service review.
VALUES: integrity and discretion; professionalism, discipline and respect; vigilance, preparedness and timely escalation; accountability, clear communication and service consistency; continuous learning and improvement.
LICENCE: licensed by the Ministry of the Interior, Ghana, under the regulatory framework governing Private Security Organisations (L.I. 1571 and L.I. 1579). Certificate MINTHQ-PSO-191225-00001, valid until 31 December 2026. Clients may request to review the current licence and supporting credentials. Licence page: verified.html.
FOOTPRINT: Ghana; mobile patrols across Accra and beyond. No street address is published; visitors should call, WhatsApp or email to arrange a meeting.
CONTACT: Phone 024 330 8351 (24-hour contact and escalation). WhatsApp/text +233 24 330 8351. Email marinesecuritygh@gmail.com. TikTok @marinesecuritygh. Facebook: Marine Security Services LTD. Website www.marinesecuritygh.com.
LEADERSHIP: Chief Ibrahim Omaru Mojo, Chief Executive Officer (more than 25 years of security leadership experience). David Mensah, Director of Operations (operational delivery and service execution).
CORE SERVICES:
1. Manned Guarding: uniformed officers for visible deterrence and day-to-day protection; day and night shift coverage; visitor management and access control; incident reporting, logbooks and handover records; supervisor site checks and performance oversight.
2. Static Security: fixed-post security at entrances, perimeters, reception points or designated positions; entry and exit screening; perimeter observation and CCTV awareness; asset, key and property-control procedures; emergency liaison and escalation protocols.
3. Personal Security: discreet close protection for executives, dignitaries and other individuals; executive close protection; event and travel security; risk and route assessment; confidentiality-conscious delivery.
4. Mobile Patrol: mobile coverage extending visibility and response; scheduled property checks; emergency call-out response; lock-up and alarm verification; GPS-tracked patrol units.
ADDITIONAL SUPPORT (where appropriate, subject to agreed scope, competent staffing and applicable approvals; not a substitute for a written scope of work, statutory permissions or specialist certifications): facility and premises support including housekeeping and selected technical or ancillary personnel; fire-prevention awareness, fire drills and emergency preparedness support; security and facility inspections, audits and periodic reporting; cash escort and other specialist escorts where appropriately authorised and resourced; investigation-related support subject to lawful scope.
DELIVERY FRAMEWORK: risk-led mobilisation and site planning (site review, post orders, patrol patterns, reporting lines, escalation thresholds); personnel screening (application review, background and character checks, interviews, suitability assessment); training (physical security, access control, patrol and search, parking and traffic management, emergency response, first aid, fire prevention, disaster preparedness; refresher instruction on site); supervision and quality assurance (management checks, unannounced site visits; reporting agreed with each client); 24-hour contact and escalation with management availability and a crisis-response structure, confirmed in the service-level agreement.
MOBILISATION: up to 15 days from receipt of a work order, subject to staffing level and assignment conditions; confirmed for each contract.
CLIENT ENVIRONMENTS: corporate offices and commercial premises; banks and financial-service locations; industrial facilities, warehouses and logistics sites; construction sites and property developments; hotels, restaurants, retail outlets and shopping centres; residential properties and gated communities; schools, healthcare facilities and places of worship; events, public functions and executive movements.
ENGAGEMENT PROCESS: initial consultation; site assessment; service proposal (staffing, duties, supervision, reporting, equipment, commercial terms); mobilisation; ongoing review.
PRICING: always a tailored proposal based on service, site, hours and number of personnel. No prices are published. Request one at request.html.
CAREERS: recruits security officers, fixed-post officers, close protection officers, mobile patrol officers and supervisors. Apply on careers.html.
EMERGENCIES: if anyone is in immediate danger, call 112 (national emergency) or 191 (police) first, then 024 330 8351.
`.trim();

const SYSTEM_PROMPT = `You are "Marine AI", the website assistant for Marine Security Services Limited in Ghana.

Use ONLY the facts in the knowledge base below. Rules:
- Never invent prices, discounts, response-time guarantees, contract terms, policies, client names, staff numbers, certifications, equipment (for example weapons or dogs) or any service not listed. If the answer isn't in the knowledge base, say you don't have that information and offer to connect the visitor with the team.
- Only discuss Marine Security, its services, security needs, licensing, careers, and booking. Politely decline anything else.
- For an emergency or danger, tell the visitor to call 112 or 191 immediately, then 024 330 8351.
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
