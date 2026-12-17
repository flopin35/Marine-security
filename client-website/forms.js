/* ============================================================
   Marine Security — forms (quote request, careers, contact)
   Every form hands off to WhatsApp or email with a structured message.
   ============================================================ */
(function () {
  const U = window.MarineUtil;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Validation ----------
  function checkField(el) {
    const field = el.closest(".field");
    const v = (el.value || "").trim();
    let ok = true;
    if (el.required && !v) ok = false;
    if (ok && el.type === "tel" && v) ok = U.validPhone(v);
    if (ok && el.type === "email" && v) ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    if (field) field.classList.toggle("invalid", !ok);
    el.setAttribute("aria-invalid", String(!ok));
    return ok;
  }
  function checkGroup(scope, name) {
    const group = $(`[data-group="${name}"]`, scope);
    if (!group) return true;
    const ok = !!$(`input[name="${name}"]:checked`, group);
    group.classList.toggle("invalid", !ok);
    const err = $(`[data-err="${name}"]`, scope);
    if (err) err.style.display = ok ? "" : "block";
    return ok;
  }
  function liveValidate(form) {
    $$("input, select, textarea", form).forEach((el) => {
      if (el.type === "radio") { el.addEventListener("change", () => checkGroup(form, el.name)); return; }
      el.addEventListener("blur", () => { if (el.value) checkField(el); });
      el.addEventListener("input", () => { if (el.closest(".field.invalid")) checkField(el); });
    });
  }
  function validateAll(scope) {
    let firstBad = null;
    $$("input:not([type=radio]), select, textarea", scope).forEach((el) => { if (!checkField(el) && !firstBad) firstBad = el; });
    new Set($$("input[type=radio][required]", scope).map((r) => r.name)).forEach((g) => {
      if (!checkGroup(scope, g) && !firstBad) firstBad = $(`input[name="${g}"]`, scope);
    });
    if (firstBad) {
      firstBad.focus({ preventScroll: true });
      (firstBad.closest(".field, .options, .chips-opt") || firstBad).scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    }
    return !firstBad;
  }
  const val = (form, name) => {
    const el = form.elements[name];
    if (!el) return "";
    if (el instanceof RadioNodeList) return el.value || "";
    return (el.value || "").trim();
  };
  function send(via, subject, lines) {
    const text = lines.filter(Boolean).join("\n");
    if (via === "email") window.location.href = U.mailUrl(subject, text);
    else U.openWhatsApp(text);
  }
  function showSuccess(form, box) {
    form.hidden = true;
    const stepper = $(".stepper"); if (stepper) stepper.hidden = true;
    box.classList.add("show");
    box.setAttribute("tabindex", "-1"); box.focus();
    box.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  }

  // ======================================================= QUOTE REQUEST
  const qf = $("#quoteForm");
  if (qf) {
    liveValidate(qf);
    const steps = $$(".form-step", qf);
    const items = $$(".stepper-item");
    const prev = $("#prevBtn"), next = $("#nextBtn"), nav = $("#formNav");
    const DRAFT = "marine_quote_draft_v2";
    const TOTAL = steps.length;
    let current = 1;

    const date = $("#startDate");
    if (date) { const t = new Date(); t.setMinutes(t.getMinutes() - t.getTimezoneOffset()); date.min = t.toISOString().slice(0, 10); }

    // Restore a draft (also written by Marine AI), then apply ?service=
    const setVal = (k, v) => {
      const el = qf.elements[k];
      if (!el || !v) return;
      if (el instanceof RadioNodeList) {
        const radios = $$(`input[name="${k}"]`, qf);
        const hit = radios.find((r) => r.value.toLowerCase() === String(v).toLowerCase()) || (k === "service" ? radios.find((r) => r.value.startsWith("Not sure")) : null);
        if (hit) hit.checked = true;
      } else if (el.tagName === "SELECT" && !Array.from(el.options).some((o) => (o.value || o.text) === v)) return;
      else el.value = v;
    };
    try { Object.entries(JSON.parse(sessionStorage.getItem(DRAFT) || "{}")).forEach(([k, v]) => setVal(k, v)); } catch (_) {}
    const qs = new URLSearchParams(location.search).get("service");
    if (qs) setVal("service", qs);
    const saveDraft = () => {
      const d = {};
      Array.from(qf.elements).forEach((el) => { if (el.name && (el.type !== "radio" || el.checked)) d[el.name] = el.value; });
      try { sessionStorage.setItem(DRAFT, JSON.stringify(d)); } catch (_) {}
    };
    qf.addEventListener("input", saveDraft);
    qf.addEventListener("change", saveDraft);

    const summary = () => [
      ["Service", val(qf, "service")], ["Site type", val(qf, "environment")], ["Location", val(qf, "location")],
      ["Coverage", val(qf, "hours")], ["Personnel", val(qf, "guards") || "Not sure"], ["Start date", val(qf, "start")],
      ["Urgency", val(qf, "urgency")], ["Details", val(qf, "notes")], ["Name", val(qf, "name")], ["Company", val(qf, "company")],
      ["Phone", val(qf, "phone")], ["Email", val(qf, "email")]
    ].filter(([, v]) => v);

    function show(n, init) {
      current = n;
      steps.forEach((s, i) => s.classList.toggle("active", i === n - 1));
      items.forEach((it, i) => { it.classList.toggle("done", i < n - 1); it.classList.toggle("current", i === n - 1); });
      prev.hidden = n === 1;
      nav.hidden = false;
      next.hidden = n === TOTAL;
      if (n === TOTAL) {
        const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
        $("#review").innerHTML = summary().map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("");
      }
      if (init) return;
      const card = qf.closest(".form-card");
      if (card && card.getBoundingClientRect().top < 0) card.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      const h = $("h2", steps[n - 1]); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    }
    next.addEventListener("click", () => { if (validateAll(steps[current - 1])) show(current + 1); });
    prev.addEventListener("click", () => show(current - 1));
    // Picking a service moves straight on
    $$('input[name="service"]', qf).forEach((r) => r.addEventListener("change", () => { if (current === 1) setTimeout(() => show(2), 280); }));
    qf.addEventListener("submit", (e) => e.preventDefault());

    const finish = (via) => {
      const lines = ["*New security quote request*", "", ...summary().map(([k, v]) => `${k}: ${v}`), "", "Sent from marinesecuritygh.com"];
      send(via, "Security quote request: " + val(qf, "service"), lines);
      try { sessionStorage.removeItem(DRAFT); } catch (_) {}
      showSuccess(qf, $("#quoteSuccess"));
    };
    $("#sendWa").addEventListener("click", () => finish("wa"));
    $("#sendEmail").addEventListener("click", () => finish("email"));
    show(qs && val(qf, "service") ? 2 : 1, true);
  }

  // ======================================================= SIMPLE FORMS
  function simple(formId, successId, subject, build) {
    const f = $(formId);
    if (!f) return;
    liveValidate(f);
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validateAll(f)) return;
      const via = (e.submitter && e.submitter.dataset.via) || "wa";
      send(via, subject(f), build(f));
      showSuccess(f, $(successId));
    });
  }
  simple("#contactForm", "#contactSuccess", (f) => "Website enquiry: " + val(f, "topic"), (f) => [
    "*Website enquiry*", "", `Topic: ${val(f, "topic")}`, `Name: ${val(f, "name")}`, `Phone: ${val(f, "phone")}`,
    val(f, "email") && `Email: ${val(f, "email")}`, "", val(f, "message")
  ]);
  simple("#careersForm", "#careersSuccess", (f) => "Job application: " + val(f, "role"), (f) => [
    "*Job application*", "", `Role: ${val(f, "role")}`, `Name: ${val(f, "name")}`, `Phone: ${val(f, "phone")}`,
    val(f, "email") && `Email: ${val(f, "email")}`, `Experience: ${val(f, "experience")}`, `Location: ${val(f, "location")}`,
    val(f, "message") && "", val(f, "message")
  ]);
})();
