// Wealth House home page behaviour. No libraries, no build step.
(() => {
  "use strict";

  const WA_NUMBER = "971566688433";
  const BUY_URL = "https://wealthhouseuae.com/buy-property-dubai";
  const RENT_URL = "https://wealthhouseuae.com/rent-property-dubai";

  // Storage can throw in private windows; never let it break the page.
  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
    }
  };

  // Named events for analytics. Sends to dataLayer if a tag manager is added later.
  const track = (name, detail) => {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: name }, detail || {}));
  };
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-track]");
    if (el && el.dataset.track) track(el.dataset.track, el.dataset.listing ? { listing: el.dataset.listing } : null);
  });

  // ---------- Hero video: the still paints first; the film is skipped for reduced motion and data saver ----------
  const video = document.querySelector(".hero__video");
  const pauseBtn = document.querySelector("[data-hero-pause]");
  if (video && pauseBtn && video.dataset.src) {
    const conn = navigator.connection || {};
    const allowed = !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      !conn.saveData && !/(^|-)2g$/.test(conn.effectiveType || "");
    if (allowed) {
      const fail = () => { video.hidden = true; pauseBtn.hidden = true; };
      const setPaused = (paused) => {
        pauseBtn.setAttribute("aria-pressed", String(paused));
        pauseBtn.setAttribute("aria-label", paused ? "Play background video" : "Pause background video");
      };
      video.addEventListener("playing", () => { video.classList.add("is-playing"); pauseBtn.hidden = false; }, { once: true });
      video.addEventListener("error", fail);
      const source = document.createElement("source");
      source.src = video.dataset.src; source.type = "video/mp4";
      source.addEventListener("error", fail);
      video.append(source);
      video.hidden = false;
      const p = video.play();
      if (p && p.catch) p.catch(fail);
      pauseBtn.addEventListener("click", () => {
        if (video.paused) { video.play(); setPaused(false); } else { video.pause(); setPaused(true); }
      });
    }
  }

  // ---------- Header ----------
  const nav = document.getElementById("nav");
  const toggle = nav.querySelector(".nav__toggle");
  const hero = document.querySelector(".hero");
  let lastY = window.scrollY;

  const onScroll = () => {
    const y = window.scrollY;
    const pastHero = y > Math.max(80, (hero ? hero.offsetHeight : 400) - 120);
    nav.classList.toggle("is-solid", y > 24);
    if (!nav.classList.contains("is-open")) {
      nav.classList.toggle("is-hidden", pastHero && y > lastY + 4);
      if (y < lastY - 4) nav.classList.remove("is-hidden");
    }
    lastY = y;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  // Keyboard users must never tab into a header that is slid out of view.
  nav.addEventListener("focusin", () => nav.classList.remove("is-hidden"));

  const setMenu = (open) => {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };
  toggle.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
  nav.querySelectorAll(".nav__links a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

  // ---------- Search ----------
  const searchUrl = (s) => {
    const params = new URLSearchParams();
    if (s.location) params.set("location", s.location);
    if (s.type) params.set("type", s.type);
    if (s.budget) params.set("price", s.budget);
    if (s.beds) params.set("beds", s.beds);
    const base = s.mode === "rent" ? RENT_URL : BUY_URL;
    const qs = params.toString();
    return qs ? base + "?" + qs : base;
  };
  const BUDGETS = {
    buy: [
      ["", "Price"], ["0-1000000", "Up to AED 1M"], ["1000000-3000000", "AED 1M to 3M"],
      ["3000000-5000000", "AED 3M to 5M"], ["5000000-10000000", "AED 5M to 10M"], ["10000000-", "AED 10M and above"]
    ],
    rent: [
      ["", "Price"], ["0-100000", "Up to AED 100k a year"], ["100000-200000", "AED 100k to 200k a year"],
      ["200000-400000", "AED 200k to 400k a year"], ["400000-", "AED 400k a year and above"]
    ]
  };

  const form = document.querySelector("[data-search]");
  if (form) {
    const budget = form.querySelector("[data-budget]");
    const modeOf = () => (form.elements.mode && form.elements.mode.value === "rent" ? "rent" : "buy");
    const fillBudget = () => {
      budget.innerHTML = "";
      BUDGETS[modeOf()].forEach(([value, label]) => budget.add(new Option(label, value)));
    };
    form.querySelectorAll('input[name="mode"]').forEach((r) => r.addEventListener("change", fillBudget));
    fillBudget();

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const search = {
        mode: modeOf(),
        location: String(data.get("location") || "").trim(),
        type: String(data.get("type") || ""),
        budget: String(data.get("price") || ""),
        beds: String(data.get("beds") || "")
      };
      store.set("wh:lastSearch", search);
      track("search_submit", search);
      window.location.href = searchUrl(search);
    });
  }

  document.querySelectorAll(".card__link[data-listing]").forEach((link) => {
    link.addEventListener("click", () => track("listing_open", { listing: link.dataset.listing }));
  });

  // ---------- Featured homes filter ----------
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const filterEl = document.querySelector(".filter");
  const filterBtns = document.querySelectorAll("[data-filter]");
  const cards = document.querySelectorAll("[data-cards] .card");
  const filterCount = document.querySelector("[data-filter-count]");
  const thumb = filterEl ? filterEl.querySelector(".filter__thumb") : null;
  // The sliding thumb sits behind the selected button; without JS the button itself is filled.
  const moveThumb = () => {
    const on = filterEl && filterEl.querySelector("button.is-on");
    if (!thumb || !on) return;
    filterEl.style.setProperty("--x", on.offsetLeft + "px");
    filterEl.style.setProperty("--w", on.offsetWidth + "px");
  };
  if (thumb) {
    filterEl.classList.add("has-thumb");
    moveThumb();
    window.addEventListener("resize", moveThumb);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveThumb);
  }
  filterBtns.forEach((btn) => btn.addEventListener("click", () => {
    const f = btn.dataset.filter;
    filterBtns.forEach((b) => {
      const on = b === btn;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", String(on));
    });
    moveThumb();
    let shown = 0;
    cards.forEach((c) => {
      const hide = f !== "all" && c.dataset.status !== f;
      c.hidden = hide;
      c.classList.remove("is-entering");
      if (!hide) {
        c.classList.add("is-in");
        c.style.setProperty("--fd", (shown * 0.07) + "s");
        void c.offsetWidth; // restart the animation
        c.classList.add("is-entering");
        shown += 1;
      }
    });
    if (filterCount) {
      const what = f === "sale" ? " for sale" : f === "rent" ? " for rent" : "";
      filterCount.textContent = "Showing " + shown + (shown === 1 ? " home" : " homes") + what;
    }
    track("featured_filter", { filter: f });
  }));
  cards.forEach((c) => c.addEventListener("animationend", () => c.classList.remove("is-entering")));

  // ---------- Save (heart) ----------
  const saved = new Set(store.get("wh:saved", []));
  document.querySelectorAll("[data-save]").forEach((btn) => {
    const id = btn.dataset.save;
    const name = btn.getAttribute("aria-label").replace(/^Save /, "");
    const render = () => {
      const on = saved.has(id);
      btn.setAttribute("aria-pressed", String(on));
      btn.setAttribute("aria-label", (on ? "Remove " : "Save ") + name + (on ? " from saved" : ""));
    };
    render();
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      if (saved.has(id)) saved.delete(id); else saved.add(id);
      store.set("wh:saved", Array.from(saved));
      render();
      btn.classList.remove("is-pop"); void btn.offsetWidth; btn.classList.add("is-pop");
      track(saved.has(id) ? "listing_save" : "listing_unsave", { listing: id });
    });
  });

  // ---------- YouTube: load the player only when asked ----------
  document.querySelectorAll("[data-yt]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.yt;
      const frame = document.createElement("iframe");
      frame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?autoplay=1&rel=0";
      frame.title = "Wealth House property tour";
      frame.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture";
      frame.allowFullscreen = true;
      btn.replaceChildren(frame);
      btn.removeAttribute("aria-label");
      track("video_play", { video: id });
    }, { once: true });
  });

  // ---------- Contact: hand off to WhatsApp, never the email app ----------
  const contact = document.querySelector("[data-contact]");
  if (contact) {
    contact.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!contact.reportValidity()) return;
      const d = new FormData(contact);
      const lines = [
        "Hello Wealth House,",
        "My name is " + String(d.get("name")).trim() + ".",
        "I'm interested in: " + String(d.get("need")).replace(/^To /, "").toLowerCase() + "."
      ];
      const phone = String(d.get("phone") || "").trim();
      if (phone) lines.push("Please call me on " + phone + ".");
      const extra = String(d.get("comments") || "").trim();
      if (extra) lines.push(extra);
      const href = "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(lines.join("\n"));
      track("lead_handoff_whatsapp", { need: d.get("need"), page: "home" });
      window.open(href, "_blank", "noopener");

      // Post-completion: the message is not sent until the visitor presses send in WhatsApp. Say so in place.
      const status = contact.querySelector("[data-contact-status]");
      if (status) {
        status.replaceChildren();
        const strong = document.createElement("strong");
        strong.textContent = "One more step: press send in WhatsApp";
        const p = document.createElement("p");
        p.append("We opened WhatsApp with your message filled in. If it didn't open, ");
        const a = document.createElement("a");
        a.href = href; a.target = "_blank"; a.rel = "noopener"; a.textContent = "open WhatsApp again";
        a.dataset.track = "lead_handoff_retry";
        p.append(a, " or call +971 56 668 8433.");
        status.append(strong, p);
        status.hidden = false;
      }
    });
  }

  // ---------- Motion: scroll reveal, mission word light-up ----------
  // Transform and opacity only. Nothing is hidden until .reveal-on is on <html>, and the CSS that hides
  // anything only applies when the visitor has not asked for reduced motion.
  const motionOK = !reduceMotion.matches;
  if (motionOK && "IntersectionObserver" in window) {
    document.querySelectorAll("[data-reveal-group]").forEach((group) => {
      Array.from(group.children).forEach((el, i) => {
        if (el.nodeType !== 1 || el.tagName === "TEMPLATE") return;
        el.setAttribute("data-reveal", "");
        el.style.setProperty("--d", (Math.min(i, 5) * 0.08) + "s");
      });
    });
    const revealEls = document.querySelectorAll("[data-reveal]");
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealEls.forEach((el) => io.observe(el));
    document.documentElement.classList.add("reveal-on");
    // Never leave content hidden for someone who jumps (anchor link, find in page) past it.
    window.addEventListener("hashchange", () => revealEls.forEach((el) => el.classList.add("is-in")));
    // If reduced motion is switched on mid-visit, show everything.
    const showAll = () => { if (reduceMotion.matches) revealEls.forEach((el) => el.classList.add("is-in")); };
    if (reduceMotion.addEventListener) reduceMotion.addEventListener("change", showAll);
  }

  // Split the mission statement into words so they can rise in, one after another, when it appears.
  const words = motionOK ? document.querySelector("[data-words]") : null;
  let wordEls = [];
  if (words) {
    const text = words.textContent;
    words.textContent = "";
    const full = document.createElement("span");
    full.className = "sr-only"; full.textContent = text.trim();
    words.append(full);
    text.trim().split(/\s+/).forEach((w, i, all) => {
      const span = document.createElement("span");
      span.className = "w"; span.setAttribute("aria-hidden", "true");
      span.textContent = w;
      span.style.transitionDelay = (i * 55) + "ms";
      words.append(span);
      if (i < all.length - 1) words.append(" ");
    });
    words.classList.add("is-split");
    wordEls = Array.from(words.querySelectorAll(".w"));
    // Play once, when most of the statement is in view.
    const wordIO = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { words.classList.add("is-in"); wordIO.disconnect(); }
      });
    }, { threshold: 0.6 });
    wordIO.observe(words);
    window.addEventListener("hashchange", () => words.classList.add("is-in"));
  }

  // Mission card: the photo eases out from a zoom as the card travels up the view.
  const quoteCard = motionOK ? document.querySelector("[data-quote] .quote__card") : null;

  let ticking = false;
  const onMotionFrame = () => {
    ticking = false;
    const vh = window.innerHeight;
    if (quoteCard) {
      const r = quoteCard.getBoundingClientRect();
      // 0 while the card's top is at the bottom of the view, 1 once its top reaches 25% from the top.
      const p = Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.9)));
      const eased = 1 - Math.pow(1 - p, 2);
      quoteCard.style.setProperty("--open", eased.toFixed(3));
    }
  };
  if (quoteCard) {
    const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(onMotionFrame); } };
    window.addEventListener("scroll", req, { passive: true });
    window.addEventListener("resize", req);
    onMotionFrame();
  }

  // ---------- Featured listings carousel ----------
  document.querySelectorAll("[data-carousel]").forEach((root) => {
    const trackEl = root.querySelector("[data-track]");
    const prev = root.querySelector("[data-prev]");
    const next = root.querySelector("[data-next]");
    if (!trackEl) return;
    // One card plus its gap. Measured from a card that is not open wider under the pointer.
    const step = () => {
      const item = Array.from(trackEl.children).find((c) => !c.matches(":hover")) || trackEl.children[0];
      const gap = parseFloat(getComputedStyle(trackEl).columnGap) || 0;
      return item ? item.getBoundingClientRect().width + gap : trackEl.clientWidth;
    };
    const update = () => {
      const max = trackEl.scrollWidth - trackEl.clientWidth - 2;
      if (prev) prev.disabled = trackEl.scrollLeft <= 2;
      if (next) next.disabled = trackEl.scrollLeft >= max;
    };
    if (prev) prev.addEventListener("click", () => trackEl.scrollBy({ left: -step() }));
    if (next) next.addEventListener("click", () => trackEl.scrollBy({ left: step() }));
    trackEl.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  });

  // ---------- Reviews: a stack of cards; click or tap the front card to shuffle to the next ----------
  document.querySelectorAll("[data-deck]").forEach((root) => {
    const stack = root.querySelector("[data-deck-stack]");
    const cards = Array.from(stack.children);
    const n = cards.length;
    if (n < 2) return;
    let i = 0, move = 0;
    const show = () => {
      cards.forEach((c, k) => {
        const pos = (k - i + n) % n;
        const front = pos === 0;
        c.classList.toggle("is-front", front);
        c.classList.toggle("is-next", pos === 1);
        c.classList.toggle("is-prev", pos === n - 1 && n > 2);
        c.classList.toggle("is-away", pos > 1 && pos < n - 1);
        c.setAttribute("aria-hidden", String(!front));
        c.tabIndex = front ? 0 : -1;
      });
    };
    const go = (d) => {
      const leaving = cards[i];
      const hadFocus = document.activeElement === leaving;
      i = (i + d + n) % n;
      if (d > 0 && motionOK) {
        // Rotate through four shuffle moves. Moves that leave to the right settle on the right
        // side of the stack, moves that leave to the left settle on the left.
        const MOVES = [["shuffle-1", true], ["shuffle-2", false], ["shuffle-4", true], ["shuffle-3", false]];
        const [cls, mirror] = MOVES[move % MOVES.length];
        move += 1;
        stack.classList.toggle("is-mirror", mirror);
        leaving.classList.add("is-shuffling", cls);
        leaving.addEventListener("animationend", () => leaving.classList.remove("is-shuffling", cls), { once: true });
      }
      show();
      if (hadFocus) cards[i].focus({ preventScroll: true });
    };
    cards.forEach((c) => c.setAttribute("aria-roledescription", "review card, press Enter for the next review"));
    // Swipe left or right on touch; a plain click or tap shuffles forward.
    let x0 = null, swiped = false;
    stack.addEventListener("pointerdown", (e) => { x0 = e.clientX; swiped = false; });
    stack.addEventListener("pointerup", (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) { swiped = true; go(dx < 0 ? 1 : -1); }
    });
    stack.addEventListener("pointercancel", () => { x0 = null; });
    stack.addEventListener("click", () => { if (!swiped) go(1); swiped = false; });
    stack.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") { e.preventDefault(); go(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    });
    show();
  });
})();
