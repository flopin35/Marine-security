/* ============================================================
   Marine Security — forms (quote request, careers, contact)
   All forms hand off to WhatsApp with a structured message.
   ============================================================ */
(function () {
  const U = window.MarineUtil;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  // ---------- Generic field validation ----------
  function checkField(el) {
    const field = el.closest(".field");
    let ok = true;
    const v = (el.value || "").trim();
    if (el.required && !v) ok = false;
    if (ok && el.type === "tel" && v) ok = U.validPhone(v);
    if (ok && el.type === "email" && v) ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    if (field) field.classList.toggle("invalid", !ok);
    el.setAttribute("aria-invalid", String(!ok));
    return ok;
  }
  function checkGroup(container, name) {
    const group = $(`[data-group="${name}"]`, container);
    if (!group) return true;
    const ok = !!$(`input[name="${name}"]:checked`, group);
    group.classList.toggle("invalid", !ok);
    const err = $(`[data-err="${name}"]`, container);
    if (err) err.style.display = ok ? "" : "block";
    return ok;
  }
  function liveValidate(form) {
    $$("input, select, textarea", form).forEach((el) => {
      if (el.type === "radio") {
        el.addEventListener("change", () => checkGroup(form, el.name));
        return;
      }
      el.addEventListener("blur", () => { if (el.value) checkField(el); });
      el.addEventListener("input", () => { if (el.closest(".field.invalid")) checkField(el); });
    });
  }
  function validateAll(scope) {
    let firstBad = null;
    $$("input:not([type=radio]), select, textarea", scope).forEach((el) => {
      if (!checkField(el) && !firstBad) firstBad = el;
    });
    const groups = new Set($$("input[type=radio][required]", scope).map((r) => r.name));
    groups.forEach((g) => { if (!checkGroup(scope, g) && !firstBad) firstBad = $(`input[name="${g}"]`, scope); });
    if (firstBad) { firstBad.focus({ preventScroll: true }); firstBad.closest(".field, .options")?.scrollIntoView({ behavior: "smooth", block: "center" }); }
    return !firstBad;
  }
  const val = (form, name) => {
    const el = form.elements[name];
    if (!el) return "";
    if (el instanceof RadioNodeList) return el.value || "";
    return (el.value || "").trim();
  };

  // ======================================================= QUOTE REQUEST
  const qf = $("#quoteForm");
  if (qf) {
    liveValidate(qf);
    const steps = $$(".form-step", qf);
    const stepperItems = $$(".stepper-item");
    const prev = $("#prevBtn"), next = $("#nextBtn"), send = $("#sendBtn"), nav = $("#formNav");
    const DRAFT = "marine_quote_draft_v2";
    let current = 1;
    const TOTAL = 4;

    // Start date: today minimum
    const date = $("#startDate");
    if (date) {
      const t = new Date(); t.setMinutes(t.getMinutes() - t.getTimezoneOffset());
      date.min = t.toISOString().slice(0, 10);
    }

    // Restore draft, then apply ?service= prefill
    try {
      const d = JSON.parse(sessionStorage.getItem(DRAFT) || "{}");
      Object.entries(d).forEach(([k, v]) => {
        const el = qf.elements[k];
        if (!el) return;
        if (el instanceof RadioNodeList) { const r = $$(`input[name="${k}"]`, qf).find((x) => x.value === v); if (r) r.checked = true; }
        else el.value = v;
      });
    } catch (_) {}
    const pre = new URLSearchParams(location.search).get("service");
    if (pre) { const r = $$('input[name="service"]', qf).find((x) => x.value.toLowerCase() === pre.toLowerCase()); if (r) r.checked = true; }

    const saveDraft = () => {
      const data = {};
      ["service", "siteType", "location", "hours", "officers", "duration", "startDate", "urgency", "name", "phone", "company", "email", "notes"].forEach((k) => (data[k] = val(qf, k)));
      try { sessionStorage.setItem(DRAFT, JSON.stringify(data)); } catch (_) {}
    };
    qf.addEventListener("input", saveDraft);
    qf.addEventListener("change", saveDraft);

    const LABELS = [
      ["service", "Service", 1], ["siteType", "Site type", 1], ["location", "Location", 1],
      ["hours", "Hours", 2], ["officers", "Officers", 2], ["duration", "Duration", 2], ["startDate", "Start date", 2], ["urgency", "Urgency", 2],
      ["name", "Name", 3], ["phone", "Phone", 3], ["company", "Company", 3], ["email", "Email", 3], ["notes", "Notes", 3]
    ];
    const fmtDate = (s) => { if (!s) return ""; const d = new Date(s + "T00:00:00"); return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); };
    const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

    function buildReview() {
      const r = $("#review");
      r.innerHTML = LABELS.filter(([k]) => val(qf, k)).map(([k, label, step]) => {
        const v = k === "startDate" ? fmtDate(val(qf, k)) : val(qf, k);
        return `<div class="review-row"><span>${label}</span><b>${esc(v)}</b><button type="button" data-goto="${step}">Edit</button></div>`;
      }).join("");
      $$("[data-goto]", r).forEach((b) => b.addEventListener("click", () => go(+b.dataset.goto)));
    }
    function message() {
      const urgent = val(qf, "urgency") === "Urgent";
      const lines = [urgent ? "*URGENT — New security request*" : "*New security request*", "(sent from the website)", ""];
      LABELS.forEach(([k, label]) => { const v = val(qf, k); if (v) lines.push(`${label}: ${k === "startDate" ? fmtDate(v) : v}`); });
      return lines.join("\n");
    }
    function go(n) {
      current = n;
      steps.forEach((s) => s.classList.toggle("active", +s.dataset.step === n));
      stepperItems.forEach((it, i) => {
        it.classList.toggle("done", i + 1 < n);
        it.classList.toggle("current", i + 1 === n);
      });
      prev.hidden = n === 1 || n > TOTAL;
      next.hidden = n >= TOTAL;
      send.hidden = n !== TOTAL;
      nav.hidden = n > TOTAL;
      if (n === TOTAL) buildReview();
      const card = qf.closest(".form-card");
      const top = card.getBoundingClientRect().top + window.scrollY - 100;
      if (window.scrollY > top) window.scrollTo({ top, behavior: "smooth" });
      const h = $(`.form-step[data-step="${n}"] h2`, qf);
      if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    }
    next.addEventListener("click", () => {
      const step = $(`.form-step[data-step="${current}"]`, qf);
      if (validateAll(step)) go(current + 1);
    });
    prev.addEventListener("click", () => go(current - 1));
    qf.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target.tagName !== "TEXTAREA" && current < TOTAL) { e.preventDefault(); next.click(); }
    });
    qf.addEventListener("submit", (e) => {
      e.preventDefault();
      if (current !== TOTAL) return;
      const url = U.openWhatsApp(message());
      $("#waRetry").href = url;
      go(TOTAL + 1);
      $(".stepper").style.visibility = "hidden";
    });
    $("#newRequest").addEventListener("click", () => {
      qf.reset();
      try { sessionStorage.removeItem(DRAFT); } catch (_) {}
      $(".stepper").style.visibility = "";
      go(1);
    });
  }

  // ======================================================= SIMPLE FORMS
  function simpleForm(id, build) {
    const f = $(id);
    if (!f) return;
    liveValidate(f);
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validateAll(f)) return;
      U.openWhatsApp(build(f));
      const btn = $("button[type=submit]", f);
      const orig = btn.innerHTML;
      btn.innerHTML = "Opened in WhatsApp ✓";
      setTimeout(() => (btn.innerHTML = orig), 3500);
    });
  }
  simpleForm("#careersForm", (f) => [
    "*Job application*", "(sent from the website)", "",
    `Name: ${val(f, "name")}`, `Phone: ${val(f, "phone")}`, `Role: ${val(f, "role")}`,
    `Experience: ${val(f, "experience")}`, `Location: ${val(f, "location")}`,
    val(f, "about") ? `About me: ${val(f, "about")}` : ""
  ].filter(Boolean).join("\n"));
  simpleForm("#contactForm", (f) => [
    `*${val(f, "topic")}*`, "(sent from the website)", "",
    `Name: ${val(f, "name")}`, `Phone: ${val(f, "phone")}`, "", val(f, "message")
  ].join("\n"));
})();
