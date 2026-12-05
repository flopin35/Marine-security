/* ============================================================
   Marine Security — motion layer (v2.1)
   Hero choreography, scroll-linked effects and micro-interactions.
   Everything is skipped when the visitor prefers reduced motion.
   ============================================================ */
(function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;
  root.classList.add("js");

  // ---------- Scroll progress + header tuck ----------
  const bar = document.createElement("div");
  bar.className = "scroll-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  const header = $(".header");
  let lastY = window.scrollY, ticking = false;
  function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    if (header && !reduce && !document.body.classList.contains("menu-open")) {
      const down = y > lastY + 4, up = y < lastY - 4;
      if (down && y > 520) { header.classList.add("tucked"); document.body.classList.add("header-tucked"); }
      else if (up || y < 200) { header.classList.remove("tucked"); document.body.classList.remove("header-tucked"); }
    }
    lastY = y; ticking = false;
  }
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  // Keep the header visible while keyboard users tab through it
  if (header) header.addEventListener("focusin", () => header.classList.remove("tucked"));

  if (reduce) { root.classList.remove("intro-pending"); return; }

  // ---------- Hero intro choreography ----------
  const hero = $(".hero, .page-hero");
  if (hero) {
    const h1 = $("h1", hero);
    let t = 120;
    const pre = $$(".pill, .crumbs, .eyebrow", hero).filter((el) => !el.closest(".cred"));
    pre.forEach((el) => { el.classList.add("intro-item"); el.style.setProperty("--d", t); t += 90; });
    if (h1) {
      // Split headline into words, keeping inline elements (e.g. the serif word) intact
      const words = [];
      Array.from(h1.childNodes).forEach((node) => {
        if (node.nodeType === 3) {
          const frag = document.createDocumentFragment();
          node.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const s = document.createElement("span"); s.className = "split-word"; s.textContent = part; frag.appendChild(s); words.push(s);
          });
          h1.replaceChild(frag, node);
        } else if (node.nodeType === 1) { node.classList.add("split-word"); words.push(node); }
      });
      h1.setAttribute("aria-label", h1.textContent.replace(/\s+/g, " ").trim());
      words.forEach((w) => { w.setAttribute("aria-hidden", "true"); w.style.setProperty("--d", t); t += 55; });
      t += 120;
    }
    $$(".lede, .btn-row, .hero-facts", hero).filter((el) => !el.closest(".cred")).forEach((el) => {
      el.classList.add("intro-item"); el.style.setProperty("--d", t); t += 110;
    });
    const cred = $(".cred", hero);
    if (cred) { cred.classList.add("intro-item"); cred.style.setProperty("--d", 420); }
    root.classList.remove("intro-pending");
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("intro-ready")));
  } else root.classList.remove("intro-pending");

  // ---------- Section headings: masked rise ----------
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { threshold: 0.2, rootMargin: "0px 0px -60px 0px" });
  $$(".section-head h2, .section .h-section").forEach((h) => {
    if (h.closest(".reveal")) return; // parent already animates
    h.classList.add("reveal-mask"); io.observe(h);
  });
  $$(".steps, .licence-thumb").forEach((el) => io.observe(el));

  // ---------- Staggered grids ----------
  $$(".grid, .chip-row, .feature-rows, .faq").forEach((g) => {
    Array.from(g.children).forEach((c, i) => { if (c.classList.contains("reveal")) c.style.transitionDelay = Math.min(i, 6) * 70 + "ms"; });
  });

  // ---------- Count-up for numeric stats ----------
  $$(".hero-fact strong, .stat-panel strong").forEach((el) => {
    const m = el.textContent.trim().match(/^(\d+)()$/);
    if (!m || +m[1] > 999) return;
    const end = +m[1], suffix = m[2];
    el.dataset.count = "";
    const run = () => {
      const start = performance.now(), dur = 1100;
      const step = (now) => {
        const p = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(end * e) + suffix;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const co = new IntersectionObserver((en) => { if (en[0].isIntersecting) { co.disconnect(); setTimeout(run, 500); } }, { threshold: 0.6 });
    co.observe(el);
  });

  // ---------- Gentle parallax on photos ----------
  const par = $$("[data-parallax]");
  if (par.length) {
    let raf = 0;
    const tick = () => {
      raf = 0;
      const vh = window.innerHeight;
      par.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        const p = (r.top + r.height / 2 - vh / 2) / vh;
        const big = el.classList.contains("night-media");
        const target = big ? el : el.querySelector("img");
        if (target) target.style.setProperty("--py", (-p * (big ? 60 : 28)).toFixed(1) + "px");
      });
    };
    window.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
    window.addEventListener("resize", tick);
    tick();
  }

  if (!fine) return; // pointer effects are desktop-only

  // ---------- Card spotlight ----------
  document.addEventListener("pointermove", (e) => {
    const c = e.target.closest && e.target.closest(".card, .value");
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty("--mx", e.clientX - r.left + "px");
    c.style.setProperty("--my", e.clientY - r.top + "px");
  }, { passive: true });

  // ---------- Credential card tilt ----------
  const credCard = $(".cred-card");
  if (credCard) {
    const zone = credCard.parentElement;
    zone.addEventListener("pointermove", (e) => {
      const r = credCard.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      credCard.style.transform = `perspective(1100px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg) translateZ(0)`;
    });
    zone.addEventListener("pointerleave", () => { credCard.style.transform = ""; });
  }

  // ---------- Magnetic primary buttons ----------
  $$(".hero .btn, .cta .btn, .page-hero .btn").forEach((b) => {
    b.addEventListener("pointermove", (e) => {
      const r = b.getBoundingClientRect();
      b.style.setProperty("--tx", ((e.clientX - r.left) / r.width - 0.5) * 6 + "px");
      b.style.setProperty("--ty", ((e.clientY - r.top) / r.height - 0.5) * 6 + "px");
    });
    b.addEventListener("pointerleave", () => { b.style.setProperty("--tx", "0px"); b.style.setProperty("--ty", "0px"); });
  });
})();
