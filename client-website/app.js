/* ============================================================
   Marine Security Services — site script
   ============================================================ */

// Contact — international WhatsApp format, no + sign
const WHATSAPP_NUMBER = "233244645921";
const PHONE_DISPLAY   = "024 451 5583";
const PHONE_TEL       = "+233244515583";

// Shared config used by assistant.js and other modules
window.MARINE_CONFIG = {
  WHATSAPP_NUMBER: WHATSAPP_NUMBER,
  PHONE_DISPLAY: PHONE_DISPLAY,
  PHONE_TEL: PHONE_TEL,
  // Restrict this key to your live domain in Google Cloud Console
  GEMINI_API_KEY: "AIzaSyCaXSeFkNw3XJaTaU7NTsISJ5IataarA_M",
  GEMINI_MODEL: "gemini-2.0-flash"
};

(function () {
  // -------- Mobile nav toggle --------
  const toggle = document.querySelector(".nav-toggle");
  const mobile = document.querySelector(".nav-mobile");
  if (toggle && mobile) {
    toggle.addEventListener("click", () => {
      mobile.classList.toggle("open");
      const expanded = mobile.classList.contains("open");
      toggle.setAttribute("aria-expanded", String(expanded));
    });
    mobile.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => mobile.classList.remove("open"));
    });
  }

  // -------- Scroll reveal --------
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("show");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    document.querySelectorAll("section").forEach((sec) => {
      sec.classList.add("reveal");
      observer.observe(sec);
    });
  }

  // -------- Back to top --------
  const backTop = document.querySelector(".back-top");
  if (backTop) {
    const onScroll = () => {
      if (window.scrollY > 480) backTop.classList.add("visible");
      else backTop.classList.remove("visible");
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // -------- Insert dynamic phone numbers --------
  document.querySelectorAll("[data-phone]").forEach((el) => {
    el.textContent = PHONE_DISPLAY;
    if (el.tagName === "A") el.setAttribute("href", `tel:${PHONE_TEL}`);
  });
  document.querySelectorAll("[data-phone-wa]").forEach((el) => {
    el.textContent = "024 464 5921";
    if (el.tagName === "A") {
      el.setAttribute("href", "https://wa.me/233244645921");
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener");
    }
  });

  // Request form: default start date = today
  const dateInput = document.getElementById("date");
  if (dateInput) {
    const today = new Date().toISOString().split("T")[0];
    dateInput.setAttribute("min", today);
    if (!dateInput.value) dateInput.value = today;
  }
  document.querySelectorAll("[data-wa-link]").forEach((a) => {
    const text = a.getAttribute("data-wa-text") || "Hello Marine Security";
    a.setAttribute(
      "href",
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`
    );
  });

  // -------- Request form -> WhatsApp --------
  const form = document.getElementById("requestForm");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const get = (id) => (document.getElementById(id) || {}).value || "";
      const name     = get("name");
      const phone    = get("phone");
      const service  = get("service");
      const location = get("location");
      const date     = get("date");
      const notes    = get("notes");

      const lines = [
        "*New Security Request*",
        `Name: ${name}`,
        `Phone: ${phone}`,
        `Service: ${service}`,
        `Location: ${location}`,
        `Date: ${date}`,
      ];
      if (notes) lines.push(`Notes: ${notes}`);

      const message = lines.join("\n");
      const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
        message
      )}`;
      window.open(url, "_blank");
    });
  }
})();
