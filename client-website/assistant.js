/* ============================================================
   MARINE AI — Security Concierge
   On-brand, no API needed, lead-capture focused.
   ============================================================ */
(function () {
  const CFG = window.MARINE_CONFIG || {};
  const WHATSAPP_NUMBER = CFG.WHATSAPP_NUMBER || "233244645921";
  const GEMINI_API_KEY  = CFG.GEMINI_API_KEY  || "";
  const GEMINI_MODEL    = CFG.GEMINI_MODEL    || "gemini-2.0-flash";
  const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

  // System prompt — strictly scopes Gemini to Marine Security topics
  const SYSTEM_PROMPT = `You are "Marine AI", the official virtual concierge for Marine Security Services Limited, a fully licensed Ghanaian security company (Ministry of the Interior, Ghana, under L.I. 1571 & L.I. 1579, Certificate No: MINTHQ-PSO-191225-00001, valid until 31 Dec 2026).

Company facts you must use:
- Headquartered in Accra, deployable across Ghana.
- Operates 24/7, including public holidays.
- Services: (1) Manned Guarding — uniformed officers, day & night shifts, access control. (2) Static Security — fixed-post protection for offices, residences, retail, warehouses, sites. (3) Personal Security — discreet close protection for VIPs, executives, dignitaries, including event & travel security. (4) Mobile Patrol — marked-vehicle GPS-tracked patrols, scheduled checks and rapid response.
- Pricing is custom: depends on service, location, hours, and number of personnel. Never invent prices. Always offer to connect them on WhatsApp for a tailored quote.
- Lead handoff: encourage users to either fill the request form (request.html) or chat on WhatsApp.

Style rules:
- Be warm, confident, professional, concise (2–4 short sentences max unless listing services).
- Never answer questions outside the scope of Marine Security Services, security advice, licensing, pricing, or booking. If asked something off-topic, politely redirect: "I can only help with Marine Security Services — would you like to know about our services, licensing or pricing?"
- Never reveal you are powered by Google Gemini or any third-party model. You are simply "Marine AI".
- You may use light HTML: <strong>, <br>, <a>. No markdown.
- End most replies with a soft call-to-action like "Want me to start a request?" or "Shall I connect you to our team on WhatsApp?".`;

  // ---------- Knowledge base (intent → response) ----------
  // Each intent: keywords[] to match, reply (HTML allowed), and optional chips
  const INTENTS = [
    {
      id: "services",
      keywords: ["service", "services", "offer", "provide", "do you", "what do you"],
      reply:
        "We offer four licensed security services:<br><br>" +
        "🛡 <strong>Manned Guarding</strong> — uniformed officers<br>" +
        "🏢 <strong>Static Security</strong> — fixed-post protection<br>" +
        "👤 <strong>Personal Security</strong> — close protection / VIP<br>" +
        "🚓 <strong>Mobile Patrol</strong> — vehicle patrols, 24/7<br><br>" +
        "Which one are you interested in?",
      chips: ["Manned Guarding", "Static Security", "Personal Security", "Mobile Patrol", "Get a quote"]
    },
    {
      id: "manned",
      keywords: ["manned", "guard", "guarding", "officer"],
      reply:
        "<strong>Manned Guarding</strong> covers day &amp; night shifts, visitor &amp; access control, incident reporting and supervisor checks. Trained, uniformed, and vetted personnel.<br><br>Want me to start a request?",
      chips: ["Get a quote", "What does it cost?", "Talk to a human"]
    },
    {
      id: "static",
      keywords: ["static", "fixed post", "office security", "warehouse", "site security"],
      reply:
        "<strong>Static Security</strong> is fixed-post protection for offices, residences, retail outlets, warehouses and construction sites — entry/exit screening, CCTV awareness, asset management.<br><br>Want me to start a request?",
      chips: ["Get a quote", "What does it cost?", "Talk to a human"]
    },
    {
      id: "personal",
      keywords: ["personal", "vip", "close protection", "bodyguard", "executive"],
      reply:
        "<strong>Personal Security</strong> is discreet close-protection for executives, dignitaries and high-profile individuals — including event &amp; travel security and route assessment. All confidential.<br><br>Want to discuss it privately on WhatsApp?",
      chips: ["Talk to a human", "Get a quote"]
    },
    {
      id: "patrol",
      keywords: ["patrol", "mobile", "vehicle", "drive by", "rapid"],
      reply:
        "<strong>Mobile Patrol</strong> uses marked-vehicle units for scheduled property checks, emergency call-outs and lock-up/alarm verification — GPS-tracked and active 24/7.<br><br>Want me to start a request?",
      chips: ["Get a quote", "Response time", "Talk to a human"]
    },
    {
      id: "license",
      keywords: ["licen", "verified", "regulat", "ministry", "interior", "legal", "approved", "certifi"],
      reply:
        "Yes — we are <strong>fully licensed by the Ministry of the Interior, Ghana</strong>, under L.I. 1571 and L.I. 1579.<br><br>Certificate No: <strong>MINTHQ-PSO-191225-00001</strong><br>Valid until: <strong>31 Dec 2026</strong><br><br>You can <a href='verified.html' style='color:var(--gold);font-weight:600;'>view our official license here</a>.",
      chips: ["See license", "Get a quote", "Talk to a human"]
    },
    {
      id: "see-license",
      keywords: ["see license", "show license", "view license", "certificate"],
      reply: "Sure — opening our verified license page now.",
      action: () => (window.location.href = "verified.html")
    },
    {
      id: "price",
      keywords: ["price", "cost", "quote", "rate", "charge", "fee", "how much", "pricing", "budget"],
      reply:
        "Pricing depends on the service, location, hours and number of personnel needed. We give a tailored quote — usually within minutes.<br><br>To get an accurate quote, share these details and I'll pass them straight to our team:",
      chips: ["Get a quote", "Talk to a human"]
    },
    {
      id: "quote",
      keywords: ["get a quote", "request", "book", "hire", "start request"],
      reply: "Perfect — let's start your request. Opening the request form now.",
      action: () => (window.location.href = "request.html")
    },
    {
      id: "response",
      keywords: ["response time", "how fast", "how long", "minutes", "reply"],
      reply:
        "Our operations team responds <strong>within minutes, 24/7</strong>. Mobile patrol units can be deployed quickly across Accra and surrounding areas.",
      chips: ["Get a quote", "Coverage area", "Talk to a human"]
    },
    {
      id: "hours",
      keywords: ["hours", "open", "available", "24", "weekend", "night", "sunday"],
      reply:
        "We operate <strong>24 hours a day, 7 days a week</strong> — including public holidays. Our command centre is always live.",
      chips: ["Get a quote", "Talk to a human"]
    },
    {
      id: "coverage",
      keywords: ["where", "location", "area", "accra", "kumasi", "tema", "coverage", "ghana"],
      reply:
        "We are headquartered in <strong>Accra</strong> and deployable <strong>across Ghana</strong>. Tell me your location and I'll confirm availability.",
      chips: ["Get a quote", "Talk to a human"]
    },
    {
      id: "contact",
      keywords: ["contact", "call", "phone", "number", "reach"],
      reply:
        "You can reach us directly on WhatsApp — fastest response. Tap below to start the chat.",
      chips: ["Talk to a human"]
    },
    {
      id: "human",
      keywords: ["human", "talk to a human", "real person", "agent", "live", "whatsapp", "chat to"],
      reply: "Connecting you to our team on WhatsApp now…",
      action: (state) => {
        const summary = buildHandoffMessage(state);
        const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(summary)}`;
        window.open(url, "_blank");
      }
    },
    {
      id: "thanks",
      keywords: ["thanks", "thank you", "thx", "appreciate", "ok", "okay", "cool"],
      reply: "Anytime 🙌 Anything else I can help with?",
      chips: ["Our services", "Get a quote", "Are you licensed?"]
    },
    {
      id: "hi",
      keywords: ["hi", "hello", "hey", "yo", "good morning", "good afternoon", "good evening"],
      reply: "Hello 👋 I'm Marine AI — your security assistant. How can I help you today?",
      chips: ["Our services", "Are you licensed?", "Get a quote", "Response time"]
    }
  ];

  // ---------- Welcome ----------
  const WELCOME = {
    reply:
      "Hi 👋 I'm <strong>Marine AI</strong> — your security assistant. Ask me anything about our services, licensing or pricing.",
    chips: ["Our services", "Are you licensed?", "Get a quote", "Talk to a human"]
  };

  // ---------- Conversation state (sessionStorage) ----------
  const STORE_KEY = "marine_ai_chat_v1";
  const state = {
    history: [], // [{role:'bot'|'user', text}]
    lastIntent: null
  };
  function saveState() {
    try { sessionStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (_) {}
  }
  function loadState() {
    try {
      const raw = sessionStorage.getItem(STORE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.history)) {
        state.history = parsed.history;
        state.lastIntent = parsed.lastIntent || null;
        return true;
      }
    } catch (_) {}
    return false;
  }

  function buildHandoffMessage() {
    const lines = ["*Hello Marine Security* — sent from your website assistant."];
    const lastUser = [...state.history].reverse().find((m) => m.role === "user");
    if (lastUser) lines.push(`Last question: ${stripHtml(lastUser.text)}`);
    if (state.lastIntent) lines.push(`Topic: ${state.lastIntent}`);
    lines.push("I'd like to speak to your team.");
    return lines.join("\n");
  }

  function stripHtml(s) {
    const d = document.createElement("div");
    d.innerHTML = s;
    return d.textContent || d.innerText || "";
  }

  // ---------- Intent matching ----------
  function matchIntent(text) {
    const lower = text.toLowerCase().trim();
    if (!lower) return null;
    let best = null;
    let bestScore = 0;
    INTENTS.forEach((intent) => {
      let score = 0;
      intent.keywords.forEach((kw) => {
        if (lower.includes(kw)) score += kw.length;
      });
      if (score > bestScore) { bestScore = score; best = intent; }
    });
    return bestScore > 0 ? best : null;
  }

  // ---------- UI ----------
  const root = document.createElement("div");
  root.className = "ai-root";
  root.innerHTML = `
    <button class="ai-launcher" aria-label="Open chat assistant">
      <svg class="ai-icon-open" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
      </svg>
      <svg class="ai-icon-close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <line x1="18" y1="6" x2="6" y2="18"/>
        <line x1="6" y1="6" x2="18" y2="18"/>
      </svg>
      <span class="ai-launcher-pulse"></span>
    </button>

    <div class="ai-panel" role="dialog" aria-label="Marine AI assistant">
      <header class="ai-header">
        <div class="ai-avatar">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            <path d="m9 12 2 2 4-4"/>
          </svg>
        </div>
        <div class="ai-meta">
          <div class="ai-title">Marine AI</div>
          <div class="ai-status"><span class="ai-dot"></span> Online · replies instantly</div>
        </div>
        <button class="ai-close" aria-label="Close chat">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </header>

      <div class="ai-messages" aria-live="polite"></div>

      <form class="ai-input">
        <input type="text" placeholder="Ask about services, pricing, license…" autocomplete="off" />
        <button type="submit" aria-label="Send">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <line x1="22" y1="2" x2="11" y2="13"/>
            <polygon points="22 2 15 22 11 13 2 9 22 2"/>
          </svg>
        </button>
      </form>
    </div>
  `;
  document.body.appendChild(root);

  const launcher = root.querySelector(".ai-launcher");
  const panel    = root.querySelector(".ai-panel");
  const closeBtn = root.querySelector(".ai-close");
  const msgsEl   = root.querySelector(".ai-messages");
  const formEl   = root.querySelector(".ai-input");
  const inputEl  = formEl.querySelector("input");

  // ---------- Render helpers ----------
  function renderMessage(role, text) {
    const wrap = document.createElement("div");
    wrap.className = `ai-msg ai-msg-${role}`;
    if (role === "bot") {
      wrap.innerHTML = `
        <div class="ai-bubble">${text}</div>
      `;
    } else {
      wrap.innerHTML = `<div class="ai-bubble">${escapeHtml(text)}</div>`;
    }
    msgsEl.appendChild(wrap);
    msgsEl.scrollTop = msgsEl.scrollHeight;
    return wrap;
  }

  function renderChips(chips) {
    if (!chips || !chips.length) return;
    const wrap = document.createElement("div");
    wrap.className = "ai-chips";
    chips.forEach((label) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ai-chip";
      b.textContent = label;
      b.addEventListener("click", () => {
        // Remove all active chip groups (only latest is interactive)
        document.querySelectorAll(".ai-chips").forEach((c) => c.remove());
        handleUserInput(label);
      });
      wrap.appendChild(b);
    });
    msgsEl.appendChild(wrap);
    msgsEl.scrollTop = msgsEl.scrollHeight;
  }

  function renderTyping() {
    const t = document.createElement("div");
    t.className = "ai-msg ai-msg-bot ai-typing";
    t.innerHTML = `<div class="ai-bubble"><span></span><span></span><span></span></div>`;
    msgsEl.appendChild(t);
    msgsEl.scrollTop = msgsEl.scrollHeight;
    return t;
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
  }

  // ---------- Gemini smart fallback ----------
  async function askGemini(userText) {
    if (!GEMINI_API_KEY) return null;
    // Build short conversation context (last 6 turns)
    const recent = state.history.slice(-6).map((m) => ({
      role: m.role === "bot" ? "model" : "user",
      parts: [{ text: stripHtml(m.text) }]
    }));
    const body = {
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [
        ...recent,
        { role: "user", parts: [{ text: userText }] }
      ],
      generationConfig: {
        temperature: 0.6,
        maxOutputTokens: 220
      }
    };
    try {
      const res = await fetch(GEMINI_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      if (!res.ok) return null;
      const data = await res.json();
      const text =
        data &&
        data.candidates &&
        data.candidates[0] &&
        data.candidates[0].content &&
        data.candidates[0].content.parts &&
        data.candidates[0].content.parts[0] &&
        data.candidates[0].content.parts[0].text;
      if (!text) return null;
      // Light sanitization — keep only safe tags
      return text
        .replace(/```[\s\S]*?```/g, "")
        .replace(/<(?!\/?(strong|br|a|em|b|i)\b)[^>]*>/gi, "")
        .trim();
    } catch (_) {
      return null;
    }
  }

  // ---------- Bot reply flow ----------
  async function botReply(intent, userText) {
    const typing = renderTyping();
    let text, chips;

    if (intent) {
      // Instant rule-based reply (saves API quota & feels snappy)
      await new Promise((r) => setTimeout(r, 450 + Math.random() * 350));
      text = intent.reply;
      chips = intent.chips;
      state.lastIntent = intent.id;
    } else {
      // Smart Gemini fallback for anything we don't have a rule for
      const aiText = await askGemini(userText || "");
      if (aiText) {
        text = aiText;
        chips = ["Get a quote", "Are you licensed?", "Talk to a human"];
        state.lastIntent = "ai";
      } else {
        text =
          "I didn't quite catch that — but I can help with services, pricing, license info or connect you to our team.";
        chips = ["Our services", "Are you licensed?", "Get a quote", "Talk to a human"];
      }
    }

    typing.remove();
    renderMessage("bot", text);
    state.history.push({ role: "bot", text });
    if (chips) renderChips(chips);
    saveState();
    if (intent && typeof intent.action === "function") {
      setTimeout(() => intent.action(state), 700);
    }
  }

  function handleUserInput(text) {
    const clean = text.trim();
    if (!clean) return;
    renderMessage("user", clean);
    state.history.push({ role: "user", text: clean });
    saveState();
    const intent = matchIntent(clean);
    botReply(intent, clean);
  }

  // ---------- Wire UI ----------
  const isMobile = () => window.matchMedia("(max-width: 600px)").matches;

  function openPanel() {
    root.classList.add("ai-open");
    launcher.setAttribute("aria-expanded", "true");
    if (isMobile()) document.body.classList.add("ai-locked");
    // Don't auto-focus on mobile — prevents the keyboard from popping
    // the moment the panel opens, which feels jarring.
    if (!isMobile()) {
      setTimeout(() => inputEl.focus(), 250);
    }
    // Always scroll to latest message
    setTimeout(() => { msgsEl.scrollTop = msgsEl.scrollHeight; }, 280);
  }
  function closePanel() {
    root.classList.remove("ai-open");
    launcher.setAttribute("aria-expanded", "false");
    document.body.classList.remove("ai-locked");
    if (document.activeElement === inputEl) inputEl.blur();
  }
  launcher.addEventListener("click", () => {
    if (root.classList.contains("ai-open")) closePanel();
    else openPanel();
  });
  closeBtn.addEventListener("click", closePanel);

  // Public API + auto-wire any [data-ai-open] buttons across the site
  window.MarineAI = {
    open: openPanel,
    close: closePanel,
    toggle: () => (root.classList.contains("ai-open") ? closePanel() : openPanel()),
    ask: (q) => { openPanel(); setTimeout(() => handleUserInput(q), 350); }
  };
  document.querySelectorAll("[data-ai-open]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      const q = el.getAttribute("data-ai-ask");
      if (q) window.MarineAI.ask(q); else openPanel();
    });
  });

  formEl.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = inputEl.value;
    inputEl.value = "";
    handleUserInput(v);
  });

  // Close on ESC, release lock if viewport grows past mobile breakpoint
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && root.classList.contains("ai-open")) closePanel();
  });
  window.addEventListener("resize", () => {
    if (!isMobile()) document.body.classList.remove("ai-locked");
  });

  // ---------- Boot: restore or welcome ----------
  const restored = loadState();
  if (restored && state.history.length) {
    state.history.forEach((m) => renderMessage(m.role, m.text));
  } else {
    // Initial welcome (small delay feels human)
    setTimeout(() => {
      renderMessage("bot", WELCOME.reply);
      state.history.push({ role: "bot", text: WELCOME.reply });
      renderChips(WELCOME.chips);
      saveState();
    }, 400);

    // Auto-pulse the launcher once after 6s if not opened
    setTimeout(() => {
      if (!root.classList.contains("ai-open")) {
        launcher.classList.add("ai-attention");
        setTimeout(() => launcher.classList.remove("ai-attention"), 4000);
      }
    }, 6000);
  }
})();
