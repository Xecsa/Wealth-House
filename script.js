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
    if (el && el.dataset.track) track(el.dataset.track);
  });

  // ---------- Header ----------
  const nav = document.getElementById("nav");
  const toggle = nav.querySelector(".nav__toggle");
  const hero = document.querySelector(".hero");
  let lastY = window.scrollY;

  const onScroll = () => {
    const y = window.scrollY;
    const pastHero = y > Math.max(80, (hero ? hero.offsetHeight : 400) - 120);
    nav.classList.toggle("is-solid", y > 40);
    if (!nav.classList.contains("is-open")) {
      nav.classList.toggle("is-hidden", pastHero && y > lastY + 4);
      if (y < lastY - 4) nav.classList.remove("is-hidden");
    }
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
        const on = t.dataset.mode === mode;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
      });
      fillBudget();
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => setMode(t.dataset.mode));
      t.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        next.focus(); setMode(next.dataset.mode);
      });
    });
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

      const params = new URLSearchParams();
      if (search.location) params.set("location", search.location);
      if (search.type) params.set("type", search.type);
      if (search.budget) params.set("price", search.budget);
      if (mode === "offplan") params.set("status", "off-plan");
      const base = mode === "rent" ? RENT_URL : BUY_URL;
      const qs = params.toString();
      window.location.href = qs ? base + "?" + qs : base;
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
    a.href = last.mode === "rent" ? RENT_URL : BUY_URL;
    a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-clock"/></svg>';
    a.append(document.createTextNode(words.join(" ")));
    a.setAttribute("aria-label", "Your last search: " + words.join(" "));
    const label = chips.querySelector("[data-chips-label]");
    label.after(a);
    label.textContent = "Last search:";
    const popular = document.createElement("span");
    popular.className = "chips__label";
    popular.textContent = "Popular:";
    a.after(popular);
  }

  // ---------- Featured homes filter ----------
  const filterBtns = document.querySelectorAll("[data-filter]");
  const cards = document.querySelectorAll("[data-cards] .card");
  filterBtns.forEach((btn) => btn.addEventListener("click", () => {
    const f = btn.dataset.filter;
    filterBtns.forEach((b) => {
      const on = b === btn;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", String(on));
    });
    cards.forEach((c) => { c.hidden = f !== "all" && c.dataset.status !== f; });
    track("featured_filter", { filter: f });
  }));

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
        "I'm interested in: " + String(d.get("need")).replace(/^To /, "").toLowerCase() + ".",
        "My phone: " + String(d.get("phone")).trim()
      ];
      const extra = String(d.get("comments") || "").trim();
      if (extra) lines.push(extra);
      track("lead_submit", { need: d.get("need") });
      window.open("https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(lines.join("\n")), "_blank", "noopener");
    });
  }
})();
