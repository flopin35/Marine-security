/* ============================================================
   Marine Security — motion layer (v3)
   Splash, hero choreography, particles, tilt, parallax and
   micro-interactions. Skipped when the visitor prefers reduced motion.
   ============================================================ */
(function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;

  // ---------- Scroll progress + header tuck ----------
  const bar = document.createElement("div");
  bar.className = "scroll-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  const header = $(".header");
  let lastY = window.scrollY, ticking = false;
  const parallax = $$("[data-parallax]");
  function onScroll() {
    const y = window.scrollY;
    const max = root.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    if (header && !reduce && !document.body.classList.contains("menu-open")) {
      const down = y > lastY + 4, up = y < lastY - 4;
      if (down && y > 560) { header.classList.add("tucked"); document.body.classList.add("header-tucked"); }
      else if (up || y < 200) { header.classList.remove("tucked"); document.body.classList.remove("header-tucked"); }
    }
    if (!reduce) {
      const vh = window.innerHeight;
      parallax.forEach((el) => {
        const r = el.parentElement.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        const p = (r.top + r.height / 2 - vh / 2) / vh; // -1..1
        el.style.setProperty("--py", (p * -40).toFixed(1) + "px");
      });
    }
    lastY = y; ticking = false;
  }
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  if (header) header.addEventListener("focusin", () => header.classList.remove("tucked"));

  // ---------- Splash (first page of a visit only) ----------
  const splash = $(".splash");
  if (splash) {
    if (root.classList.contains("show-splash")) {
      setTimeout(() => splash.classList.add("done"), 1250);
      setTimeout(() => { splash.remove(); root.classList.remove("show-splash"); }, 2100);
    } else splash.remove();
  }

  if (reduce) return;

  // ---------- Headline word split ----------
  $$(".hero h1, .page-hero h1").forEach((h1) => {
    const label = h1.textContent.replace(/\s+/g, " ").trim();
    let n = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const s = document.createElement("span");
            s.className = "split-word"; s.textContent = part; s.style.setProperty("--w", n++);
            s.setAttribute("aria-hidden", "true");
            frag.appendChild(s);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && child.classList.contains("accent")) {
          // Gradient text can't be split (background-clip), so it rises as one unit
          child.classList.add("split-word"); child.style.setProperty("--w", n++); child.setAttribute("aria-hidden", "true");
        } else if (child.nodeType === 1 && child.tagName !== "BR") walk(child);
      });
    };
    walk(h1);
    h1.setAttribute("aria-label", label);
    const after = $$(".lede, .btn-row, .hero-facts, .tagline", h1.parentElement);
    after.forEach((el, i) => { el.classList.add("intro-item"); el.style.setProperty("--d", 350 + n * 70 + i * 110); });
    $$(".pill, .crumbs, .eyebrow", h1.parentElement).forEach((el) => { el.classList.add("intro-item"); el.style.setProperty("--d", 100); });
  });

  // ---------- Hero particles (constellation drifting behind the emblem) ----------
  const canvas = $(".hero-particles");
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext("2d");
    let w, h, dpr, pts = [], raf, visible = true;
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(70, (w * h) / 18000));
      pts = Array.from({ length: count }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - .5) * .25, vy: (Math.random() - .5) * .25, r: Math.random() * 1.6 + .4 }));
    };
    let mouse = { x: -999, y: -999 };
    canvas.parentElement.parentElement.addEventListener("pointermove", (e) => { const r = canvas.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; });
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        const dm = Math.hypot(p.x - mouse.x, p.y - mouse.y);
        if (dm < 120) { p.x += (p.x - mouse.x) / dm * .6; p.y += (p.y - mouse.y) / dm * .6; }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fillStyle = "rgba(170,198,255,.7)"; ctx.fill();
      }
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 120) { ctx.strokeStyle = `rgba(126,166,255,${(1 - d / 120) * .22})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      raf = visible ? requestAnimationFrame(draw) : null;
    };
    resize(); draw();
    window.addEventListener("resize", resize);
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible && !raf) draw(); }).observe(canvas);
    document.addEventListener("visibilitychange", () => { visible = !document.hidden; if (visible && !raf) draw(); });
  }

  if (!fine) return;

  // ---------- Emblem follows the cursor slightly ----------
  const emblem = $(".emblem");
  if (emblem) {
    const hero = emblem.closest(".hero");
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      emblem.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`;
    });
    hero.addEventListener("pointerleave", () => { emblem.style.transform = ""; });
    emblem.style.transition = "transform .6s cubic-bezier(.22,.8,.24,1)";
  }

  // ---------- Card spotlight + gentle tilt ----------
  $$(".card, .env, .channel").forEach((card) => {
    if (!card.querySelector(".spot")) { const s = document.createElement("span"); s.className = "spot"; s.setAttribute("aria-hidden", "true"); card.prepend(s); }
    const tilt = card.classList.contains("tilt");
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      card.style.setProperty("--mx", x + "px"); card.style.setProperty("--my", y + "px");
      if (tilt) card.style.transform = `perspective(900px) rotateY(${(x / r.width - .5) * 6}deg) rotateX(${-(y / r.height - .5) * 6}deg) translateY(-6px)`;
    });
    card.addEventListener("pointerleave", () => { if (tilt) card.style.transform = ""; });
  });

  // ---------- Magnetic primary buttons ----------
  $$(".btn.magnetic").forEach((b) => {
    b.addEventListener("pointermove", (e) => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px, ${(e.clientY - r.top - r.height / 2) * .28}px)`;
    });
    b.addEventListener("pointerleave", () => { b.style.transform = ""; });
  });
})();
