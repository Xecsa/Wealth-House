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

  // ---------- Hero video: optional, pausable, never on phones, reduced motion or data saver ----------
  const video = document.querySelector(".hero__video");
  const pauseBtn = document.querySelector("[data-hero-pause]");
  if (video && pauseBtn && video.dataset.src) {
    const conn = navigator.connection || {};
    const allowed = window.matchMedia("(min-width: 641px)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      !conn.saveData && !/(^|-)2g$/.test(conn.effectiveType || "");
    if (allowed) {
      const label = pauseBtn.querySelector("span");
      const setPaused = (paused) => {
        pauseBtn.setAttribute("aria-pressed", String(paused));
        label.textContent = paused ? "Play video" : "Pause video";
      };
      video.addEventListener("playing", () => { video.classList.add("is-playing"); pauseBtn.hidden = false; }, { once: true });
      video.addEventListener("error", () => { video.hidden = true; pauseBtn.hidden = true; });
      const source = document.createElement("source");
      source.src = video.dataset.src; source.type = "video/mp4";
      source.addEventListener("error", () => { video.hidden = true; pauseBtn.hidden = true; });
      video.append(source);
      video.hidden = false;
      const p = video.play();
      if (p && p.catch) p.catch(() => { video.hidden = true; });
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
  // One place builds result URLs, so the form, the last-search chip and quick searches agree.
  const searchUrl = (s) => {
    const params = new URLSearchParams();
    if (s.location) params.set("location", s.location);
    if (s.type) params.set("type", s.type);
    if (s.budget) params.set("price", s.budget);
    if (s.mode === "offplan") params.set("status", "off-plan");
    const base = s.mode === "rent" ? RENT_URL : BUY_URL;
    const qs = params.toString();
    return qs ? base + "?" + qs : base;
  };
  const BUDGETS = {
    buy: [
      ["", "Any price"], ["0-1000000", "Up to AED 1M"], ["1000000-3000000", "AED 1M to 3M"],
      ["3000000-5000000", "AED 3M to 5M"], ["5000000-10000000", "AED 5M to 10M"], ["10000000-", "AED 10M and above"]
    ],
    rent: [
      ["", "Any rent"], ["0-100000", "Up to AED 100k a year"], ["100000-200000", "AED 100k to 200k a year"],
      ["200000-400000", "AED 200k to 400k a year"], ["400000-", "AED 400k a year and above"]
    ]
  };
  BUDGETS.offplan = BUDGETS.buy;

  const form = document.querySelector("[data-search]");
  if (form) {
    const tabs = form.querySelectorAll("[data-mode]");
    const budget = form.querySelector("[data-budget]");
    let mode = "buy";

    const fillBudget = () => {
      budget.innerHTML = "";
      BUDGETS[mode].forEach(([value, label]) => budget.add(new Option(label, value)));
    };
    const setMode = (next) => {
      mode = next;
      tabs.forEach((t) => {
        t.setAttribute("aria-pressed", String(t.dataset.mode === mode));
      });
      fillBudget();
    };
    tabs.forEach((t) => t.addEventListener("click", () => setMode(t.dataset.mode)));
    setMode("buy");

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const search = {
        mode,
        location: String(data.get("location") || "").trim(),
        type: String(data.get("type") || ""),
        budget: String(data.get("budget") || ""),
        budgetLabel: budget.selectedOptions[0] ? budget.selectedOptions[0].text : ""
      };
      store.set("wh:lastSearch", search);
      track("search_submit", { mode: search.mode, location: search.location, type: search.type, budget: search.budget });

      window.location.href = searchUrl(search);
    });
  }

  // Recognition over recall: show the visitor's last search first.
  const chips = document.querySelector("[data-chips]");
  const last = store.get("wh:lastSearch", null);
  if (chips && last && (last.location || last.type || last.budget)) {
    const words = [];
    words.push(last.type ? last.type + "s" : "Homes");
    words.push(last.mode === "rent" ? "for rent" : last.mode === "offplan" ? "off-plan" : "for sale");
    if (last.location) words.push("in " + last.location);
    const a = document.createElement("a");
    a.className = "chip chip--last";
    a.href = searchUrl(last);
    a.dataset.track = "chip_last_search";
    a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-clock"/></svg>';
    a.append(document.createTextNode(words.join(" ")));
    a.setAttribute("aria-label", "Your last search: " + words.join(" "));
    const label = chips.querySelector("[data-chips-label]");
    label.after(a);
    label.textContent = "Last search:";
    const popular = document.createElement("span");
    popular.className = "chips__label";
    popular.textContent = "Quick searches:";
    a.after(popular);
  }

  // Recently viewed homes: kept on this device only, shown only when there are some.
  const RECENT_KEY = "wh:recent";
  document.querySelectorAll(".card__link[data-listing]").forEach((link) => {
    link.addEventListener("click", () => {
      const card = link.closest(".card");
      const title = card.querySelector("h3") ? card.querySelector("h3").textContent.trim() : link.getAttribute("aria-label");
      const list = store.get(RECENT_KEY, []).filter((r) => r && r.id !== link.dataset.listing);
      list.unshift({ id: link.dataset.listing, title: title, url: link.href });
      store.set(RECENT_KEY, list.slice(0, 3));
      track("listing_open", { listing: link.dataset.listing });
    });
  });
  const recent = store.get(RECENT_KEY, []).filter((r) => r && r.title && /^https:\/\//.test(r.url || ""));
  if (chips && recent.length) {
    const label = document.createElement("span");
    label.className = "chips__label";
    label.textContent = "Recently viewed:";
    chips.prepend(label);
    let anchor = label;
    recent.forEach((r) => {
      const a = document.createElement("a");
      a.className = "chip chip--last";
      a.href = r.url;
      a.dataset.track = "chip_recent";
      a.dataset.listing = r.id;
      a.textContent = r.title;
      anchor.after(a);
      anchor = a;
    });
  }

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

  // ---------- Reviews arrows ----------
  const track$ = document.querySelector(".reviews__track");
  if (track$) {
    const step = () => {
      const first = track$.querySelector(".review");
      return first ? first.getBoundingClientRect().width + 24 : track$.clientWidth;
    };
    document.querySelector("[data-prev]").addEventListener("click", () => track$.scrollBy({ left: -step(), behavior: "smooth" }));
    document.querySelector("[data-next]").addEventListener("click", () => track$.scrollBy({ left: step(), behavior: "smooth" }));
  }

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

  // ---------- Motion: scroll reveal, hero parallax, mission word light-up ----------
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

  // Split the mission statement into words so they can light up as it scrolls through the view.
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
      words.append(span);
      if (i < all.length - 1) words.append(" ");
    });
    words.classList.add("is-split");
    wordEls = Array.from(words.querySelectorAll(".w"));
  }

  const parallax = motionOK ? document.querySelector("[data-parallax]") : null;
  let ticking = false;
  let litCount = 0;
  const onMotionFrame = () => {
    ticking = false;
    const vh = window.innerHeight;
    if (parallax && hero) {
      const r = hero.getBoundingClientRect();
      if (r.bottom > 0) parallax.style.setProperty("--py", Math.round(Math.min(-r.top, vh) * 0.12) + "px");
    }
    if (wordEls.length) {
      const r = words.getBoundingClientRect();
      // 0 when the statement's top enters the lower 10% of the view, 1 once it is in the top 40%.
      const p = Math.max(0, Math.min(1, (vh * 0.9 - r.top) / (vh * 0.55)));
      // One way only: once a word is lit it stays lit, so scrolling back up never dims the statement.
      const lit = Math.max(litCount, Math.round(p * wordEls.length));
      if (lit !== litCount) { litCount = lit; wordEls.forEach((w, i) => w.classList.toggle("is-lit", i < lit)); }
    }
  };
  if (parallax || wordEls.length) {
    const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(onMotionFrame); } };
    window.addEventListener("scroll", req, { passive: true });
    window.addEventListener("resize", req);
    onMotionFrame();
  }
})();
