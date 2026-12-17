/* ============================================================
   MARINE AI — Security concierge (v2)
   - Approved knowledge base answers instantly (no API needed)
   - Guided "help me choose" service finder
   - In-chat quote capture → WhatsApp hand-off to operations
   - Urgent / emergency escalation to a human
   - Open questions go to a server-side AI (/api/chat); the key never reaches the browser
   ============================================================ */
(function () {
  const CFG = window.MARINE_CONFIG || {};
  const U = window.MarineUtil;
  const PHONE = CFG.PHONE_DISPLAY || "024 330 8351";
  const TEL = CFG.PHONE_TEL || "+233243308351";
  const WA_DISPLAY = CFG.WHATSAPP_DISPLAY || "+233 24 330 8351";
  const EMAIL = CFG.EMAIL || "marinesecuritygh@gmail.com";
  const TIKTOK = CFG.TIKTOK_URL || "https://www.tiktok.com/@marinesecuritygh";
  const FACEBOOK = CFG.FACEBOOK_URL || "https://www.facebook.com/search/top?q=Marine%20Security%20Services%20LTD";
  const ENDPOINT = CFG.AI_ENDPOINT || "/api/chat";
  const STORE = "marine_ai_v2";

  const SERVICES = {
    "Manned Guarding": { id: "manned-guarding", text: "Uniformed security officers for visible deterrence and day-to-day protection: day and night shift coverage, visitor management and access control, incident reporting, logbooks and handover records, and supervisor site checks." },
    "Static Security": { id: "static-security", text: "Fixed-post security at entrances, perimeters, reception points and other designated positions: entry and exit screening, perimeter observation and CCTV awareness, asset, key and property-control procedures, and emergency liaison and escalation." },
    "Personal Security": { id: "personal-security", text: "Discreet close protection for executives, dignitaries and other individuals who need additional security planning: executive close protection, event and travel security, and risk and route assessment, delivered with confidentiality." },
    "Mobile Patrol": { id: "mobile-patrol", text: "Mobile coverage that extends visibility and response across your locations: scheduled property checks, emergency call-out response, lock-up and alarm verification, and GPS-tracked patrol units." }
  };
  const SVC_NAMES = Object.keys(SERVICES);
  const MAIN_CHIPS = ["Which service do I need?", "Get a quote", "Are you licensed?", "Talk to a person"];

  // ---------- Approved knowledge base ----------
  const INTENTS = [
    { id: "unknown", boost: 3, kw: ["dog", "dogs", "k9", "canine", "armed", "firearm", "firearms", "gun", "guns", "weapon", "weapons", "install", "installation", "alarm system", "drone", "drones", "bulletproof", "insurance", "insured", "discount", "payment terms", "contract terms"],
      reply: () => "I don't have confirmed information about that, so I'd rather not guess. Our operations team can answer it properly.",
      after: "human" },
    { id: "services", kw: ["services", "service", "what do you offer", "what services", "what do you do"],
      reply: () => "Our service catalogue covers four core disciplines:<ul>" +
        SVC_NAMES.map((n) => `<li><strong>${n}</strong></li>`).join("") + "</ul>We can also consider related support such as facility support, fire-prevention awareness, inspections and audits, specialist escorts and investigation support, subject to agreed scope and approvals. Which would you like to know more about?",
      chips: [...SVC_NAMES, "Which service do I need?"] },
    ...SVC_NAMES.map((n) => ({
      id: SERVICES[n].id,
      kw: [n.toLowerCase(), ...({ "Manned Guarding": ["manned", "guarding", "guard", "guards", "officer", "watchman"], "Static Security": ["static", "fixed post", "fixed-post"], "Personal Security": ["personal", "bodyguard", "close protection", "vip", "executive protection", "escort"], "Mobile Patrol": ["patrol", "mobile", "rapid response", "drive-by", "drive by"] }[n])],
      reply: () => `<strong>${n}</strong>: ${SERVICES[n].text}<br><br><a href="services.html#${SERVICES[n].id}">See full details</a>`,
      chips: [`Get a quote for ${n}`, "What does it cost?", "Talk to a person"]
    })),
    { id: "licence", kw: ["licence", "license", "licensed", "licenced", "verified", "verify", "regulated", "legal", "ministry", "interior", "certificate", "certified", "approved", "legit"],
      reply: () => "Yes. Marine Security Services Limited holds a <strong>Private Security Licence</strong> from the Ministry of the Interior, Ghana, under L.I. 1571 and L.I. 1579.<ul><li>Certificate: <strong>MINTHQ-PSO-191225-00001</strong></li><li>Issued: 6 Feb 2026</li><li>Valid until: 31 Dec 2026</li></ul><a href=\"verified.html\">View the full licence</a>",
      chips: ["Our services", "Get a quote", "Talk to a person"] },
    { id: "price", kw: ["price", "prices", "cost", "costs", "how much", "rate", "rates", "charge", "fee", "fees", "pricing", "budget", "expensive", "cheap", "affordable"],
      reply: () => "Every proposal is tailored. It depends on the <strong>service</strong>, your <strong>site</strong>, the <strong>hours</strong> of coverage and the <strong>number of personnel</strong>. I can't give prices here, but I can collect your details now and pass them to our team for a proposal.",
      chips: ["Get a quote", "Talk to a person"] },
    { id: "quote", kw: ["get a quote", "quote", "quotation", "request", "book", "booking", "hire", "hiring guards", "start request", "sign up"], flow: "quote" },
    { id: "finder", kw: ["which service", "help me choose", "recommend", "not sure", "what do i need", "suitable", "best for", "advise"], flow: "finder" },
    { id: "mobilise", kw: ["how soon", "start", "mobilise", "mobilize", "mobilisation", "mobilization", "deploy", "deployment time", "when can you start", "how quickly can you start"],
      reply: () => "Mobilisation takes <strong>up to 15 days</strong> from receipt of a work order, depending on the staffing level and assignment conditions. We confirm the exact timing for each contract.",
      chips: ["Get a quote", "Talk to a person"] },
    { id: "training", kw: ["training", "trained", "screening", "background check", "vetting", "vetted", "qualified", "supervision", "supervise", "supervisor"],
      reply: () => "Every officer goes through application review, background and character checks, interviews and a suitability assessment. Training covers physical security, access control, patrol and search, traffic management, emergency response, first aid, fire prevention and disaster preparedness. Supervisors carry out management checks and unannounced site visits. <a href=\"approach.html\">How we work</a>",
      chips: ["Our services", "Get a quote"] },
    { id: "response", kw: ["response time", "how fast", "how long", "respond", "reply"],
      reply: () => "We run a <strong>24-hour contact and escalation</strong> approach, with management availability and a crisis-response structure. WhatsApp or a phone call is the fastest way to reach us.",
      chips: ["Get a quote", "Talk to a person"] },
    { id: "hours", kw: ["hours", "open", "opening", "available", "24/7", "24 hours", "weekend", "weekends", "sunday", "holiday", "holidays", "night"],
      reply: () => `Our contact and escalation line runs <strong>24 hours a day, 7 days a week</strong>. Call <a href="tel:${TEL}">${PHONE}</a> any time.`,
      chips: ["Get a quote", "Talk to a person"] },
    { id: "coverage", kw: ["where", "location", "located", "area", "areas", "accra", "kumasi", "tema", "takoradi", "tamale", "cape coast", "region", "coverage", "cover", "nationwide", "ghana"],
      reply: () => "We are a Ghana-based company with mobile patrols across <strong>Accra and beyond</strong>. Tell us your location in a quote request and our team will confirm availability.",
      chips: ["Get a quote", "Talk to a person"] },
    { id: "office", kw: ["office", "address", "visit", "head office", "headquarters", "hq"],
      reply: () => `To arrange a meeting or an initial consultation, please call <a href="tel:${TEL}">${PHONE}</a>, WhatsApp <strong>${WA_DISPLAY}</strong> or email <a href="mailto:${EMAIL}">${EMAIL}</a>.`,
      chips: ["Talk to a person"] },
    { id: "contact", kw: ["contact", "call", "phone", "number", "reach", "email", "gmail", "whatsapp number", "tiktok", "facebook", "social", "socials", "instagram"],
      reply: () => `You can reach us any time:<ul><li>Phone (24/7): <a href="tel:${TEL}">${PHONE}</a></li><li>WhatsApp / text: <strong>${WA_DISPLAY}</strong></li><li>Email: <a href="mailto:${EMAIL}">${EMAIL}</a></li><li>TikTok: <a href="${TIKTOK}" target="_blank" rel="noopener">@marinesecuritygh</a></li><li>Facebook: <a href="${FACEBOOK}" target="_blank" rel="noopener">Marine Security Services LTD</a></li></ul>`,
      chips: ["Talk to a person", "Get a quote"] },
    { id: "careers", kw: ["job", "jobs", "career", "careers", "vacancy", "vacancies", "recruit", "recruiting", "hiring", "employment", "work for you", "apply", "application", "cv"],
      reply: () => "We recruit security officers, fixed-post officers, close protection officers, mobile patrol officers and supervisors. Apply on our <a href=\"careers.html\">Careers page</a>. It takes about a minute and goes to our team on WhatsApp or email.",
      chips: ["Our services"] },
    { id: "industries", kw: ["industries", "industry", "sector", "clients", "who do you protect", "residential", "estate", "warehouse", "retail", "shop", "construction", "bank", "school", "church", "hotel", "factory", "event", "events", "wedding", "funeral"],
      reply: () => "We tailor security for corporate offices, banks, industrial sites and warehouses, construction sites, hotels, restaurants and retail, residential properties and gated communities, schools, healthcare and places of worship, and events and executive movements. <a href=\"industries.html\">See the industries we serve</a>, or I can help you pick the right service.",
      chips: ["Which service do I need?", "Get a quote"] },
    { id: "process", kw: ["how does it work", "process", "steps", "how do i start", "get started", "onboarding"],
      reply: () => "Our engagement process has five steps:<ul><li><strong>Initial consultation</strong>: your site, hours, objectives and concerns</li><li><strong>Site assessment</strong>: vulnerabilities, access and priorities</li><li><strong>Service proposal</strong>: staffing, duties, supervision, reporting and terms</li><li><strong>Mobilisation</strong>: personnel, post orders and start date (up to 15 days)</li><li><strong>Ongoing review</strong>: performance monitored and refined</li></ul>",
      chips: ["Get a quote", "Talk to a person"] },
    { id: "privacy", kw: ["confidential", "privacy", "private", "data", "discreet", "discretion", "secret"],
      reply: () => "Your details are only used to plan and deliver your service. Close-protection enquiries are handled with particular discretion. For sensitive matters you may prefer to speak to our team directly.",
      chips: ["Talk to a person"] },
    { id: "leaders", kw: ["ceo", "owner", "director", "leadership", "management", "founder", "boss", "who runs"],
      reply: () => "Marine Security Services Limited was established in <strong>March 2022</strong> and is led by <strong>Chief Ibrahim Omaru Mojo</strong>, Chief Executive Officer, who has over 25 years of security leadership, and <strong>David Mensah</strong>, Director of Operations. <a href=\"about.html\">About the company</a>",
      chips: ["Our services", "Talk to a person"] },
    { id: "bot", kw: ["are you a bot", "are you human", "are you real", "who are you", "what are you", "your name"],
      reply: () => "I'm <strong>Marine AI</strong>, the virtual assistant for Marine Security Services Limited. I can answer common questions and pass your request to our team, and I'll connect you with a person whenever you like.",
      chips: MAIN_CHIPS },
    { id: "human", kw: ["talk to a person", "human", "real person", "agent", "speak to someone", "speak to a person", "representative", "operator", "manager", "call me", "call back", "callback"], action: "human" },
    { id: "thanks", kw: ["thanks", "thank you", "thank u", "thx", "appreciate", "great", "perfect", "ok", "okay", "cool", "alright"],
      reply: () => "You're welcome. Is there anything else I can help with?", chips: MAIN_CHIPS },
    { id: "bye", kw: ["bye", "goodbye", "see you", "later"],
      reply: () => `Thanks for visiting. Stay safe! Our team is always on <a href="tel:${TEL}">${PHONE}</a> if you need us.` },
    { id: "hi", kw: ["hi", "hello", "hey", "good morning", "good afternoon", "good evening", "greetings", "akwaaba"],
      reply: () => "Hello, I'm Marine AI. How can I help you today?", chips: MAIN_CHIPS }
  ];

  const DANGER = /\b(emergency|robbery|robbed|robbers|armed (men|robbers?)|attack(ed|ing)?|break[- ]?in|breaking in|broke in|burglars?|intruders?|gunm(a|e)n|shoot(ing)?|shots fired|kidnap(ped|ping)?|threaten(ed|ing)|in danger|stabb(ed|ing)|on fire|help me now|being followed)\b/i;
  const URGENT = /\b(urgent(ly)?|asap|immediately|right now|today|tonight|as soon as possible)\b/i;

  // ---------- State ----------
  let state = { items: [], chips: null, flow: null, lastTopic: null, aiTurns: [] };
  const save = () => { try { sessionStorage.setItem(STORE, JSON.stringify(state)); } catch (_) {} };
  const load = () => {
    try { const s = JSON.parse(sessionStorage.getItem(STORE) || "null"); if (s && Array.isArray(s.items)) { state = Object.assign(state, s); return true; } } catch (_) {}
    return false;
  };

  // ---------- Helpers ----------
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const attr = esc;
  const ICON = (p, w = "2") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const P = {
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    send: '<path d="M22 2 11 13"/><path d="m22 2-7 20-4-9-9-4z"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    min: '<path d="M5 12h14"/>'
  };
  function matchIntent(text) {
    const t = " " + text.toLowerCase().replace(/[^\w\s/'-]/g, " ").replace(/\s+/g, " ") + " ";
    let best = null, score = 0;
    INTENTS.forEach((it) => {
      let s = 0;
      it.kw.forEach((k) => { if (t.includes(" " + k + " ") || (k.length > 5 && t.includes(k))) s += (k.length + (k.includes(" ") ? 4 : 0)) * (it.boost || 1); });
      if (s > score) { score = s; best = it; }
    });
    return best;
  }

  // ---------- UI ----------
  const root = document.createElement("div");
  root.className = "mai";
  root.innerHTML = `
    <div class="mai-panel" role="dialog" aria-modal="false" aria-labelledby="mai-title" id="mai-panel">
      <div class="mai-head">
        <div class="mai-avatar"><img src="assets/logo-white.svg" alt="" width="30" height="23"></div>
        <div><div class="mai-title" id="mai-title">Marine AI</div><div class="mai-sub"><i></i>Online · our team is on standby</div></div>
        <div class="mai-head-actions">
          <button type="button" class="mai-icon-btn" data-act="restart" aria-label="Start a new conversation" title="New conversation">${ICON(P.reset)}</button>
          <button type="button" class="mai-icon-btn" data-act="close" aria-label="Close assistant" title="Close">${ICON(P.x, "2.2")}</button>
        </div>
      </div>
      <div class="mai-msgs" aria-live="polite"></div>
      <div class="mai-foot">
        <form class="mai-form">
          <label class="sr-only" for="mai-input">Message Marine AI</label>
          <input id="mai-input" type="text" placeholder="Ask about services, pricing, licence…" autocomplete="off" maxlength="500">
          <button type="submit" class="mai-send" aria-label="Send">${ICON(P.send, "2.2")}</button>
        </form>
        <p class="mai-disclaimer">Marine AI can make mistakes. For anything urgent call <a href="tel:${TEL}">${PHONE}</a>.</p>
      </div>
    </div>
    <button type="button" class="mai-launcher" aria-controls="mai-panel" aria-expanded="false" aria-label="Open Marine AI assistant">
      <span class="mai-l-icon"><span class="i-chat">${ICON(P.chat)}</span><span class="i-x">${ICON(P.x, "2.4")}</span></span>
      <span class="mai-l-text">Ask Marine AI</span>
    </button>`;
  document.body.appendChild(root);

  const panel = root.querySelector(".mai-panel");
  const launcher = root.querySelector(".mai-launcher");
  const msgs = root.querySelector(".mai-msgs");
  const form = root.querySelector(".mai-form");
  const input = root.querySelector("#mai-input");
  const scrollDown = () => requestAnimationFrame(() => { msgs.scrollTop = msgs.scrollHeight; });

  function push(html, cls, persist = true) {
    const el = document.createElement("div");
    el.innerHTML = html;
    const node = el.firstElementChild;
    msgs.appendChild(node);
    if (persist) { state.items.push({ cls, html }); if (state.items.length > 60) state.items = state.items.slice(-60); save(); }
    scrollDown();
    return node;
  }
  const bot = (html) => push(`<div class="mai-msg bot"><div class="bub">${html}</div></div>`, "bot");
  const user = (text) => push(`<div class="mai-msg user"><div class="bub">${esc(text)}</div></div>`, "user");
  const card = (html) => push(html, "card");

  function chips(list) {
    clearChips();
    if (!list || !list.length) return;
    state.chips = list; save();
    const wrap = document.createElement("div");
    wrap.className = "mai-chips";
    wrap.innerHTML = list.map((c, i) => `<button type="button" class="mai-chip${i === 0 && state.flow ? "" : ""}" data-say="${attr(c)}">${esc(c)}</button>`).join("");
    msgs.appendChild(wrap);
    scrollDown();
  }
  function clearChips() { msgs.querySelectorAll(".mai-chips").forEach((c) => c.remove()); state.chips = null; }

  function typing(ms) {
    const t = push('<div class="mai-msg bot mai-typing"><div class="bub"><span></span><span></span><span></span></div></div>', "", false);
    return new Promise((r) => setTimeout(() => { t.remove(); r(); }, ms));
  }
  const think = () => typing(380 + Math.random() * 320);

  // ---------- Cards ----------
  function waBtn(label, text) { return `<a class="btn btn--wa" href="${attr(U.waUrl(text))}" target="_blank" rel="noopener">${esc(label)}</a>`; }
  function callBtn(label, tel, cls = "btn") { return `<a class="${cls}" href="tel:${attr(tel)}">${ICON(P.phone)} ${esc(label)}</a>`; }

  function transcript() {
    const users = state.items.filter((i) => i.cls === "user").slice(-4)
      .map((i) => { const d = document.createElement("div"); d.innerHTML = i.html; return "• " + d.textContent.trim(); });
    return users.length ? "\n\nMy questions:\n" + users.join("\n") : "";
  }

  function emergencyCard(text) {
    card(`<div class="mai-card mai-card--alert">
      <h4>Urgent help</h4>
      <p><strong>If anyone is in immediate danger, call 112 (national emergency) or 191 (police) now.</strong> Then contact our operations team, who are available 24/7.</p>
      ${callBtn("Call 112", "112", "btn")}
      ${callBtn("Call our operations team", TEL, "btn btn--ghost")}
      ${waBtn("WhatsApp our team", "*URGENT*: message from the website assistant.\n\n" + text)}
    </div>`);
  }
  function humanCard() {
    card(`<div class="mai-card">
      <h4>Talk to our team</h4>
      <p style="font-size:.88rem;color:var(--muted);margin-bottom:12px">Our operations team is available 24/7. WhatsApp is usually fastest.</p>
      ${waBtn("Continue on WhatsApp", "Hello Marine Security, I'd like to speak to your team." + transcript())}
      ${callBtn("Call us", TEL, "btn btn--ghost")}
      <a class="btn btn--ghost" href="mailto:${attr(EMAIL)}">Email ${esc(EMAIL)}</a>
    </div>`);
  }

  // ---------- Flows ----------
  const QUOTE_STEPS = [
    { key: "service", ask: "Which service do you need?", chips: [...SVC_NAMES, "Not sure, please advise"] },
    { key: "location", ask: "Where is the site? A town and area is enough, e.g. <em>East Legon, Accra</em>." },
    { key: "hours", ask: "What hours of cover do you need?", chips: ["Day shift", "Night shift", "24 hours", "Event / one-off"] },
    { key: "officers", ask: "Roughly how many officers?", chips: ["1", "2", "3–5", "6–10", "More than 10", "Not sure"] },
    { key: "start", ask: "When would you like to start?", chips: ["As soon as possible", "This week", "This month", "Just planning ahead"] },
    { key: "name", ask: "Great. What's your name?" },
    { key: "phone", ask: "And the best phone or WhatsApp number to reach you?" }
  ];
  function startQuote(preset = {}) {
    state.flow = { type: "quote", step: 0, data: Object.assign({}, preset) };
    if (state.flow.data.service) state.flow.step = 1;
    save();
    bot("Let's get your quote started. I'll ask a few quick questions, and you can type <em>cancel</em> at any time.");
    askQuoteStep();
  }
  function askQuoteStep() {
    const s = QUOTE_STEPS[state.flow.step];
    bot(s.ask);
    chips(s.chips || ["Cancel"]);
  }
  function handleQuote(text) {
    const f = state.flow, s = QUOTE_STEPS[f.step];
    const v = text.trim();
    if (s.key === "phone" && !U.validPhone(v)) { bot("That number doesn't look quite right. Please enter a phone number like <em>024 123 4567</em>."); chips(["Cancel"]); return; }
    if (s.key === "name" && v.length < 2) { bot("Please tell me your name."); return; }
    if (s.key === "service") {
      const m = SVC_NAMES.find((n) => v.toLowerCase().includes(n.toLowerCase().split(" ")[0]));
      f.data.service = m || "Not sure, please advise";
    } else f.data[s.key] = v.slice(0, 200);
    if (URGENT.test(v) || v === "As soon as possible") f.data.urgent = true;
    f.step++;
    save();
    if (f.step < QUOTE_STEPS.length) return askQuoteStep();
    finishQuote();
  }
  function finishQuote() {
    const d = state.flow.data;
    state.flow = null; save();
    const rows = [["Service", d.service], ["Location", d.location], ["Hours", d.hours], ["Officers", d.officers], ["Start", d.start], ["Name", d.name], ["Phone", d.phone]];
    const msg = [d.urgent ? "*URGENT — New security request*" : "*New security request*", "(via Marine AI on the website)", ""]
      .concat(rows.map(([k, v]) => `${k}: ${v}`)).join("\n");
    // Pre-fill the full request form in case they'd rather add more detail there
    try {
      sessionStorage.setItem("marine_quote_draft_v2", JSON.stringify({ service: d.service, location: d.location, name: d.name, phone: d.phone, urgency: d.urgent ? "Urgent" : "Standard",
        hours: ({ "Day shift": "Day shift", "Night shift": "Night shift", "24 hours": "24 hours", "Event / one-off": "Event / one-off" })[d.hours] || "",
        officers: ({ "1": "1", "2": "2", "3–5": "3–5", "6–10": "6–10", "More than 10": "More than 10", "Not sure": "Not sure, please advise" })[d.officers] || "" }));
    } catch (_) {}
    bot("Thank you, " + esc(d.name.split(" ")[0]) + ". Here's your request. Tap below to send it to our operations team on WhatsApp" + (d.urgent ? ", and we'll treat it as <strong>urgent</strong>." : "."));
    card(`<div class="mai-card">
      <h4>Your quote request</h4>
      <dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
      ${waBtn("Send to our team on WhatsApp", msg)}
      <a class="btn btn--ghost" href="request.html">Add more detail in the full form</a>
    </div>`);
    chips(["Ask another question", "Talk to a person"]);
  }

  const FINDER = [
    { key: "what", ask: "What would you like to protect?", chips: ["My home or estate", "A business premises", "A person or an event", "Several sites or a large area"] },
    { key: "when", ask: "When do you need cover?", chips: ["Daytime", "Night-time", "24 hours", "Specific dates only"] }
  ];
  function startFinder() {
    state.flow = { type: "finder", step: 0, data: {} }; save();
    bot("Happy to help you choose. Just two quick questions.");
    bot(FINDER[0].ask); chips(FINDER[0].chips);
  }
  function handleFinder(text) {
    const f = state.flow;
    f.data[FINDER[f.step].key] = text.toLowerCase();
    f.step++; save();
    if (f.step < FINDER.length) { bot(FINDER[f.step].ask); chips(FINDER[f.step].chips); return; }
    const { what, when } = f.data;
    state.flow = null; save();
    let svc, why, extra = "";
    if (/person|event|vip|executive/.test(what)) { svc = "Personal Security"; why = "Discreet close protection for individuals, with event and travel security and route assessment."; }
    else if (/several|large|multiple|area/.test(what)) { svc = "Mobile Patrol"; why = "Marked-vehicle patrols cover several sites efficiently, with scheduled checks and rapid response."; extra = "For key entry points, officers on fixed posts (Manned Guarding) can be added."; }
    else if (/business|office|shop|premises|warehouse/.test(what)) { svc = "Manned Guarding"; why = "Uniformed officers handle access control, visitors and incident reporting, with supervisor checks."; if (/night|24/.test(when)) extra = "Mobile Patrol can add after-hours checks and alarm response."; }
    else { svc = "Static Security"; why = "A dedicated officer on a fixed post at your gate or entrance, screening entry and watching the perimeter."; if (/night|24/.test(when)) extra = "Mobile Patrol can add extra checks overnight."; }
    bot("Based on your answers, here's what I'd suggest:");
    card(`<div class="mai-card mai-card--rec">
      <h4>Recommended</h4>
      <div class="rec-name">${svc}</div>
      <p>${why}${extra ? " " + extra : ""} Our team will confirm the best setup once they understand your site.</p>
      <button type="button" class="btn" data-act="quote" data-service="${attr(svc)}">Get a quote for ${svc}</button>
      <a class="btn btn--ghost" href="services.html#${SERVICES[svc].id}">Learn more</a>
    </div>`);
    chips(["Talk to a person", "Ask another question"]);
  }

  // ---------- Server AI (open questions) ----------
  async function askServer(text) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 15000);
      const res = await fetch(ENDPOINT, {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: ctrl.signal,
        body: JSON.stringify({ messages: state.aiTurns.slice(-8).concat([{ role: "user", content: text }]) })
      });
      clearTimeout(timer);
      if (!res.ok) return null;
      const data = await res.json();
      if (!data || typeof data.reply !== "string" || !data.reply.trim()) return null;
      state.aiTurns.push({ role: "user", content: text }, { role: "assistant", content: data.reply });
      state.aiTurns = state.aiTurns.slice(-12);
      return data;
    } catch (_) { return null; }
  }
  function formatAi(t) {
    return esc(t.trim())
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|\n)[-•] (.+)/g, "$1<li>$2</li>")
      .replace(/(<li>.*<\/li>)/s, "<ul>$1</ul>")
      .replace(/\n{2,}/g, "<br><br>").replace(/\n/g, "<br>")
      .replace(/<\/li><br>/g, "</li>");
  }

  // ---------- Router ----------
  let busy = false;
  async function handle(raw) {
    const text = String(raw || "").trim().slice(0, 500);
    if (!text || busy) return;
    busy = true;
    clearChips();
    user(text);
    try { await route(text); } finally { busy = false; save(); }
  }
  async function route(text) {
    const low = text.toLowerCase();

    // 1. Safety first: emergencies always interrupt
    if (DANGER.test(text) && !/fire (safety|extinguisher)/i.test(text)) {
      await think();
      state.flow = null;
      bot("I'm sorry you're dealing with this. Please get help straight away.");
      emergencyCard(text);
      chips(["Talk to a person"]);
      return;
    }
    // 2. Global commands
    if (/^(cancel|stop|exit|quit|start over|ask another question)$/i.test(text)) {
      state.flow = null; await think();
      bot("No problem. What else can I help with?"); chips(MAIN_CHIPS); return;
    }
    const intent = matchIntent(text);
    if (intent && intent.action === "human") { await think(); bot("Of course. Here's how to reach our team directly:"); humanCard(); return; }

    // 3. Active guided flow
    if (state.flow) {
      await think();
      return state.flow.type === "quote" ? handleQuote(text) : handleFinder(text);
    }

    // 4. Shortcut chips
    const m = text.match(/^get a quote for (.+)$/i);
    if (m) { await think(); const s = SVC_NAMES.find((n) => n.toLowerCase() === m[1].toLowerCase()); return startQuote(s ? { service: s } : {}); }
    if (/^our services$/i.test(text)) { const it = INTENTS[0]; await think(); bot(it.reply()); chips(it.chips); return; }

    // 5. Urgent but not an emergency: offer the fastest route to a person
    if (URGENT.test(low) && intent && ["quote", "manned-guarding", "static-security", "personal-security", "mobile-patrol", "services", "price"].includes(intent.id)) {
      await think();
      bot("Understood, this is urgent. The fastest way is to call or WhatsApp our operations team now. I can also take your details here and mark them urgent.");
      card(`<div class="mai-card">${callBtn("Call us", TEL, "btn")}${waBtn("WhatsApp our team now", "*URGENT* security request from the website:\n\n" + text)}</div>`);
      chips(["Get a quote", "Talk to a person"]);
      return;
    }

    // 6. Knowledge base
    if (intent) {
      await think();
      state.lastTopic = intent.id;
      if (intent.flow === "quote") return startQuote();
      if (intent.flow === "finder") return startFinder();
      bot(intent.reply());
      if (intent.after === "human") humanCard();
      chips(intent.chips || ["Our services", "Get a quote"]);
      return;
    }

    // 7. Open question → server AI, else graceful fallback
    const t = push('<div class="mai-msg bot mai-typing"><div class="bub"><span></span><span></span><span></span></div></div>', "", false);
    const ai = await askServer(text);
    t.remove();
    if (ai) {
      bot(formatAi(ai.reply));
      if (ai.handoff) humanCard();
      chips(["Get a quote", "Talk to a person"]);
    } else {
      bot("I'm not sure about that one, but our team can help. I can answer questions about our services, licence, coverage and pricing, or connect you with a person.");
      chips(MAIN_CHIPS);
    }
  }

  // ---------- Events ----------
  msgs.addEventListener("click", (e) => {
    const say = e.target.closest("[data-say]");
    if (say) { handle(say.dataset.say); return; }
    const act = e.target.closest("[data-act]");
    if (act && act.dataset.act === "quote") {
      if (busy) return;
      clearChips();
      user("Get a quote for " + act.dataset.service);
      busy = true;
      think().then(() => { startQuote({ service: act.dataset.service }); busy = false; save(); });
    }
  });
  form.addEventListener("submit", (e) => { e.preventDefault(); const v = input.value; input.value = ""; handle(v); });

  const mobile = () => window.matchMedia("(max-width: 600px)").matches;
  let lastFocus = null;
  function open() {
    if (root.classList.contains("open")) return;
    lastFocus = document.activeElement;
    root.classList.add("open");
    launcher.setAttribute("aria-expanded", "true");
    launcher.setAttribute("aria-label", "Close Marine AI assistant");
    if (mobile()) document.body.classList.add("mai-lock");
    if (!state.items.length) welcome();
    setTimeout(() => { scrollDown(); if (!mobile()) input.focus(); }, 280);
  }
  function close() {
    root.classList.remove("open");
    launcher.setAttribute("aria-expanded", "false");
    launcher.setAttribute("aria-label", "Open Marine AI assistant");
    document.body.classList.remove("mai-lock");
    if (lastFocus && lastFocus.focus && root.contains(document.activeElement)) lastFocus.focus();
  }
  launcher.addEventListener("click", () => (root.classList.contains("open") ? close() : open()));
  root.querySelector('[data-act="close"]').addEventListener("click", close);
  root.querySelector('[data-act="restart"]').addEventListener("click", () => {
    state = { items: [], chips: null, flow: null, lastTopic: null, aiTurns: [] };
    msgs.innerHTML = ""; save(); welcome();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && root.classList.contains("open")) close(); });
  window.addEventListener("resize", () => { if (!mobile()) document.body.classList.remove("mai-lock"); });

  function welcome() {
    bot("Hello, I'm <strong>Marine AI</strong>. I can explain our licensed security services, help you choose the right one, or start a quote with our team.");
    chips(MAIN_CHIPS);
  }

  window.MarineAI = { open, close, ask: (q) => { open(); setTimeout(() => handle(q), 320); } };
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-ai-open], [data-ai-ask]");
    if (!el || root.contains(el)) return;
    e.preventDefault();
    const q = el.getAttribute("data-ai-ask");
    if (q) window.MarineAI.ask(q); else open();
  });

  // ---------- Boot ----------
  if (load() && state.items.length) {
    state.items.forEach((i) => { const d = document.createElement("div"); d.innerHTML = i.html; msgs.appendChild(d.firstElementChild); });
    if (state.chips) chips(state.chips);
  } else {
    setTimeout(() => {
      if (!root.classList.contains("open")) { launcher.classList.add("nudge"); setTimeout(() => launcher.classList.remove("nudge"), 4000); }
    }, 8000);
  }
})();
