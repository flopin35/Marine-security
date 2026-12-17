/* ============================================================
   Marine Security Services Limited — site script (v3)
   ============================================================ */

// Contact details (edit here). WhatsApp number: international format, no "+".
window.MARINE_CONFIG = {
  WHATSAPP_NUMBER: "233243308351",
  WHATSAPP_DISPLAY: "+233 24 330 8351",
  PHONE_DISPLAY: "024 330 8351",
  PHONE_TEL: "+233243308351",
  EMAIL: "marinesecuritygh@gmail.com",
  TIKTOK_URL: "https://www.tiktok.com/@marinesecuritygh",
  FACEBOOK_URL: "https://www.facebook.com/search/top?q=Marine%20Security%20Services%20LTD",
  // Licence expiry (end of day, Ghana time = GMT). Update when the licence is renewed.
  LICENCE_EXPIRY: "2026-12-31T23:59:59Z",
  // Marine AI server endpoint (Vercel function in /api/chat.js). The AI key lives
  // only on the server as the GEMINI_API_KEY environment variable — never put it here.
  AI_ENDPOINT: "/api/chat"
};

window.MarineUtil = {
  waUrl(text) {
    return "https://wa.me/" + window.MARINE_CONFIG.WHATSAPP_NUMBER + "?text=" + encodeURIComponent(text);
  },
  mailUrl(subject, body) {
    return "mailto:" + window.MARINE_CONFIG.EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  },
  openWhatsApp(text) {
    const url = this.waUrl(text);
    const w = window.open(url, "_blank");
    if (w) { try { w.opener = null; } catch (_) {} }
    else window.location.href = url; // popup blocked (common on iOS in-app browsers)
    return url;
  },
  validPhone(v) {
    const digits = String(v || "").replace(/[^\d]/g, "");
    return digits.length >= 9 && digits.length <= 15;
  }
};

(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Header state + back-to-top ----------
  const header = $(".header");
  const backTop = $(".back-top");
  const onScroll = () => {
    const y = window.scrollY;
    if (header) header.classList.toggle("scrolled", y > 8);
    if (backTop) backTop.classList.toggle("visible", y > 700);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  if (backTop) backTop.addEventListener("click", (e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); });

  // ---------- Mobile menu ----------
  const toggle = $(".menu-toggle");
  const menu = $("#mobile-menu");
  function setMenu(open) {
    if (open && header) document.documentElement.style.setProperty("--menu-top", Math.max(0, header.getBoundingClientRect().bottom) + "px");
    document.body.classList.toggle("menu-open", open);
    if (toggle) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
  }
  if (toggle && menu) {
    toggle.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
    $$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
    window.addEventListener("resize", () => { if (window.innerWidth > 1120) setMenu(false); });
  }

  // ---------- Scroll reveal (staggered inside groups) ----------
  $$("[data-stagger]").forEach((g) => { $$(".reveal", g).forEach((el, i) => el.style.setProperty("--i", i)); });
  const reveals = $$(".reveal, .steps, .pvm .card");
  if ("IntersectionObserver" in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("in"));
  }

  // ---------- Count-up numbers ----------
  const counters = $$("[data-count]");
  const runCount = (el) => {
    const end = parseFloat(el.dataset.count), suffix = el.dataset.suffix || "", prefix = el.dataset.prefix || "";
    if (reduce) { el.textContent = prefix + end + suffix; return; }
    const dur = 1600, t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = prefix + Math.round(end * e) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if (counters.length && "IntersectionObserver" in window) {
    const co = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) { runCount(en.target); co.unobserve(en.target); } }), { threshold: 0.6 });
    counters.forEach((c) => co.observe(c));
  }

  // ---------- Timeline: fill line and light steps as you scroll ----------
  const timelines = $$(".timeline");
  if (timelines.length) {
    const update = () => {
      const mid = window.innerHeight * 0.62;
      timelines.forEach((tl) => {
        const r = tl.getBoundingClientRect();
        const p = Math.max(0, Math.min(1, (mid - r.top) / r.height));
        tl.style.setProperty("--p", reduce ? 1 : p.toFixed(3));
        $$(".tl-item", tl).forEach((it) => {
          const ir = it.getBoundingClientRect();
          it.classList.toggle("lit", reduce || ir.top + 32 < mid);
        });
      });
    };
    window.addEventListener("scroll", () => requestAnimationFrame(update), { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  // ---------- Services sub-nav: highlight current section ----------
  const subLinks = $$(".subnav a");
  if (subLinks.length && "IntersectionObserver" in window) {
    const map = new Map(subLinks.map((a) => [a.getAttribute("href").slice(1), a]));
    const so = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          subLinks.forEach((a) => a.classList.remove("active"));
          const a = map.get(en.target.id);
          if (a) { a.classList.add("active"); a.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); }
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    map.forEach((_, id) => { const s = document.getElementById(id); if (s) so.observe(s); });
  }

  // ---------- Licence status (keeps the site honest after expiry) ----------
  if (Date.now() > Date.parse(window.MARINE_CONFIG.LICENCE_EXPIRY)) {
    $$("[data-licence-status]").forEach((el) => { el.classList.add("expired"); el.textContent = "Ask us for the current certificate"; });
  }

  // ---------- Lightbox ----------
  const lb = $(".lightbox");
  if (lb) {
    let opener = null;
    const close = () => { lb.classList.remove("open"); document.body.style.overflow = ""; if (opener) opener.focus(); };
    $$("[data-lightbox]").forEach((btn) => btn.addEventListener("click", () => {
      opener = btn; lb.classList.add("open"); document.body.style.overflow = "hidden"; $("button", lb).focus();
    }));
    lb.addEventListener("click", (e) => { if (e.target === lb || e.target.closest("button")) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && lb.classList.contains("open")) close(); });
  }

  // ---------- Footer year ----------
  $$("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });

  // ---------- Photos: retry once, then fall back to the brand gradient ----------
  $$("img[data-photo]").forEach((img) => {
    const fail = () => {
      if (!img.dataset.retried) {
        img.dataset.retried = "1";
        const srcset = img.srcset, src = img.src;
        setTimeout(() => { img.srcset = ""; img.src = src; img.srcset = srcset; }, 800);
      } else img.classList.add("is-missing");
    };
    if (img.complete && img.naturalWidth === 0 && img.currentSrc) fail();
    img.addEventListener("error", fail);
    img.addEventListener("load", () => img.classList.remove("is-missing"));
  });
})();
