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
    lastY = y;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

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

  // ---------- YouTube: HD stills ----------
  // Tiles ask for maxresdefault (1280x720). Videos without an HD still get a 120x90 grey placeholder
  // in its place, so step down to sddefault (640x480) and then hqdefault (480x360); those two are 4:3
  // with black bars, which .is-letterboxed crops off.
  document.querySelectorAll("img[data-yt-thumb]").forEach((im) => {
    const steps = ["sddefault", "hqdefault"];
    const check = () => {
      if (im.naturalWidth > 120 || !steps.length) return;
      im.src = im.src.replace(/\/[a-z]+default\.jpg$/, "/" + steps.shift() + ".jpg");
      im.classList.add("is-letterboxed");
    };
    im.addEventListener("load", check);
    im.addEventListener("error", check);
    if (im.complete && im.naturalWidth) check();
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

  // ---------- Contact: the original form opens an email to the office ----------
  const contact = document.querySelector("[data-contact]");
  if (contact) {
    contact.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!contact.reportValidity()) return;
      const d = new FormData(contact);
      const body = "Name: " + d.get("name") + "\nEmail: " + d.get("email") + "\nPhone: " + d.get("phone") + "\n\n" + d.get("comments");
      const subject = contact.dataset.subject || "Website enquiry";
      track("lead_email", { page: document.body.className || "home" });
      window.location.href = "mailto:info@wealthhouseuae.com?subject=" + encodeURIComponent(subject + " - " + d.get("name")) + "&body=" + encodeURIComponent(body);
      const note = contact.querySelector("[data-note]");
      if (note) note.hidden = false;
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

  // ---------- Featured property: changes only when the arrows are clicked ----------
  document.querySelectorAll("[data-featured]").forEach((root) => {
    const slides = Array.from(root.querySelectorAll(".featured__slide"));
    if (slides.length < 2) return;
    let i = 0;
    const show = (n) => {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => {
        const on = k === i;
        s.classList.toggle("is-active", on);
        s.setAttribute("aria-hidden", String(!on));
        s.tabIndex = on ? 0 : -1;
      });
    };
    root.querySelector("[data-fprev]").addEventListener("click", () => show(i - 1));
    root.querySelector("[data-fnext]").addEventListener("click", () => show(i + 1));
    show(0);
  });
})();

/* Buy page: filter and sort the listed properties in place. */
(() => {
  const form = document.querySelector("[data-filter]");
  const grid = document.querySelector("[data-grid]");
  if (!form || !grid) return;
  const cards = [...grid.querySelectorAll(".prop")];
  const count = document.querySelector("[data-count]");
  const empty = document.querySelector("[data-empty]");
  const sort = document.querySelector("[data-sort]");
  const apply = () => {
    const d = new FormData(form);
    const loc = String(d.get("location") || "").trim().toLowerCase();
    const [min, max] = String(d.get("price") || "-").split("-").map((v) => (v ? Number(v) : null));
    const beds = String(d.get("beds") || "");
    const type = String(d.get("type") || "");
    let shown = 0;
    cards.forEach((c) => {
      const price = Number(c.dataset.price);
      const b = c.dataset.beds;
      const ok = (!loc || c.dataset.loc.toLowerCase().includes(loc)) &&
        (min == null || price >= min) && (max == null || price <= max) &&
        (!type || c.dataset.type === type) &&
        (!beds || (beds === "5" ? Number(b) >= 5 : b === beds));
      c.hidden = !ok;
      if (ok) shown++;
    });
    count.textContent = shown + (shown === 1 ? " property" : " properties");
    empty.hidden = shown > 0;
  };
  const order = () => {
    const v = sort.value;
    const sorted = [...cards].sort((a, b) =>
      v === "high" ? b.dataset.price - a.dataset.price : v === "low" ? a.dataset.price - b.dataset.price : a.dataset.order - b.dataset.order);
    sorted.forEach((c) => grid.appendChild(c));
  };
  form.addEventListener("submit", (e) => { e.preventDefault(); apply(); grid.scrollIntoView({ behavior: "smooth", block: "start" }); });
  form.querySelectorAll("select").forEach((s) => s.addEventListener("change", apply));
  form.querySelector('[name="location"]').addEventListener("input", apply);
  form.querySelectorAll("[data-go]").forEach((r) => r.addEventListener("change", () => { window.location.href = r.dataset.go; }));
  sort.addEventListener("change", order);
  document.querySelector("[data-clear]").addEventListener("click", () => { form.reset(); apply(); });
})();

/* Property details: fill property.html from assets/properties.js using ?p=<slug>. */
(() => {
  const root = document.querySelector("[data-property]");
  const all = window.WH_PROPERTIES;
  if (!root || !all) return;
  const slug = new URLSearchParams(location.search).get("p");
  const d = all[slug] || all[Object.keys(all)[0]];
  const $ = (s) => root.querySelector(s);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const name = d.title.replace(/\s*\|\s*/g, ", ");
  document.title = d.title + " | Wealth House";
  $("[data-pd-title]").textContent = d.title;
  $("[data-pd-loc]").textContent = d.loc;
  $("[data-pd-price]").textContent = d.price;

  // Gallery: big photo on the left, two stacked on the right when the listing has them.
  const photos = [d.img].concat(d.gallery || []);
  const img = $("[data-pd-img]"); img.src = d.img; img.alt = d.alt;
  const gallery = $("[data-pd-gallery]");
  if (photos.length >= 3) {
    gallery.classList.add("pd__gallery--grid");
    photos.slice(1, 3).forEach((src, i) => {
      const f = el("figure", "pd__shot"); const im = el("img"); im.src = src; im.alt = d.alt + " photo " + (i + 2); im.loading = "lazy"; f.appendChild(im);
      gallery.insertBefore(f, $("[data-pd-photos]"));
    });
  }
  // Photo viewer: one photo at a time with previous / next.
  const viewer = $("[data-pd-viewer]");
  const stage = viewer.querySelector("[data-pd-stage]");
  const count = viewer.querySelector("[data-pd-count]");
  let at = 0;
  const show = (i) => {
    at = (i + photos.length) % photos.length;
    stage.src = photos[at]; stage.alt = d.alt + " photo " + (at + 1);
    count.textContent = (at + 1) + " / " + photos.length;
    const n = photos[(at + 1) % photos.length]; if (n) new Image().src = n;
  };
  const single = photos.length < 2;
  viewer.querySelector("[data-pd-prev]").hidden = single;
  viewer.querySelector("[data-pd-next]").hidden = single;
  const open = (i) => { show(i); viewer.hidden = false; document.body.style.overflow = "hidden"; viewer.querySelector("[data-pd-next]").focus(); };
  const close = () => { viewer.hidden = true; document.body.style.overflow = ""; $("[data-pd-photos]").focus(); };
  $("[data-pd-photos]").addEventListener("click", () => open(0));
  gallery.querySelectorAll(".pd__shot img").forEach((im, i) => { im.style.cursor = "zoom-in"; im.addEventListener("click", () => open(i)); });
  viewer.querySelector("[data-pd-prev]").addEventListener("click", () => show(at - 1));
  viewer.querySelector("[data-pd-next]").addEventListener("click", () => show(at + 1));
  viewer.querySelector("[data-pd-close]").addEventListener("click", close);
  viewer.addEventListener("click", (e) => { if (e.target === viewer || e.target.classList.contains("pd__stage")) close(); });
  document.addEventListener("keydown", (e) => {
    if (viewer.hidden) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight") show(at + 1);
    else if (e.key === "ArrowLeft") show(at - 1);
  });
  let x0 = null;
  stage.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener("touchend", (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) show(at + (dx < 0 ? 1 : -1)); x0 = null; });

  // Specs, written the way the old page writes them ("6 Bedrooms + Maids", "8 Bathrooms").
  const tpl = document.querySelector(".props .prop__stats");
  const icons = tpl ? [...tpl.querySelectorAll("svg")].map((s) => s.outerHTML) : [];
  const stats = [];
  if (d.beds) { const m = d.beds.match(/^(\d+)(.*)$/); stats.push([icons[0] || "", m ? m[1] + (m[1] === "1" ? " Bedroom" : " Bedrooms") + m[2] : d.beds]); }
  if (d.baths) stats.push([icons[1] || "", d.baths + (d.baths === "1" ? " Bathroom" : " Bathrooms")]);
  if (d.size) stats.push([icons[2] || "", d.size.replace(/^AED:/, "AED ")]);
  const ul = $("[data-pd-stats]");
  stats.forEach(([i, t]) => { const li = el("li"); li.innerHTML = i; li.appendChild(el("span", "", t)); ul.appendChild(li); });

  // Description: plain text, or blocks of paragraphs, sub-headings and bullet lists.
  const desc = $("[data-pd-desc]");
  const blocks = Array.isArray(d.desc) ? d.desc : (d.desc ? [d.desc] : []);
  if (!Array.isArray(d.desc)) blocks.push("To book your viewing, or learn more information about this listing, please do not hesitate to contact us.");
  blocks.forEach((b) => {
    if (typeof b === "string") desc.appendChild(el("p", "", b));
    else if (b.h) desc.appendChild(el("h3", "pd__h3", b.h));
    else if (b.ul) { const l = el("ul", "pd__list pd__list--tight"); b.ul.forEach((x) => l.appendChild(el("li", "", x))); desc.appendChild(l); }
  });
  if (d.features && d.features.length) {
    const list = $("[data-pd-chips]");
    d.features.forEach((f) => list.appendChild(el("li", "", f)));
    $("[data-pd-features]").hidden = false;
  }

  const agent = d.agent || { name: "Wael Abdul Malak", role: "Partner", phone: "+971566688433" };
  $("[data-pd-agent]").textContent = agent.name;
  $("[data-pd-role]").textContent = agent.role;
  if (d.agent) { const a = $("[data-pd-agent-img]"); a.replaceWith(el("span", "pd__initials", agent.name.split(" ").map((w) => w[0]).join("").slice(0, 2))); }
  $("[data-pd-call]").href = "tel:" + agent.phone;
  $("[data-pd-wa]").href = "https://wa.me/" + agent.phone.replace(/\D/g, "") + "?text=" + encodeURIComponent("Hi, I'm interested in " + name);
  const q = encodeURIComponent(d.loc);
  $("[data-pd-map]").href = "https://www.google.com/maps/search/?api=1&query=" + q;
  $("[data-pd-mapframe]").src = "https://maps.google.com/maps?q=" + q + "&z=14&output=embed";
  document.querySelectorAll(".props .prop").forEach((c) => {
    const l = c.querySelector(".prop__link");
    if (l && l.getAttribute("href") === "property.html?p=" + slug) c.remove();
  });
})();

/* Team page: clicking a member opens their profile card. */
(() => {
  const box = document.querySelector("[data-profile]");
  if (!box) return;
  const q = (s) => box.querySelector(s);
  let last = null;
  const close = () => { box.hidden = true; document.body.style.overflow = ""; if (last) last.focus(); };
  document.querySelectorAll("[data-member]").forEach((b) => b.addEventListener("click", () => {
    last = b;
    const name = b.dataset.name, phone = b.dataset.phone;
    q("[data-profile-name]").textContent = name;
    q("[data-profile-role]").textContent = b.dataset.role;
    q("[data-profile-quote]").textContent = b.dataset.quote || "";
    const img = q("[data-profile-img]"); img.src = b.querySelector("img").src; img.alt = name;
    q("[data-profile-call]").href = "tel:" + phone;
    q("[data-profile-wa]").href = "https://wa.me/" + phone.replace(/\D/g, "") + "?text=" + encodeURIComponent("Hi " + name.split(" ")[0] + ", I'd like to speak with you.");
    box.hidden = false; document.body.style.overflow = "hidden";
    q("[data-profile-close]").focus();
  }));
  q("[data-profile-close]").addEventListener("click", close);
  box.addEventListener("click", (e) => { if (e.target === box) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !box.hidden) close(); });
})();
