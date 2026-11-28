// Nav: solid background after the hero, hide on scroll down, mobile menu toggle
(() => {
  const nav = document.getElementById("nav");
  const toggle = nav.querySelector(".nav__toggle");
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle("is-solid", y > 80);
    if (!nav.classList.contains("is-open")) nav.classList.toggle("is-hidden", y > lastY && y > 300);
    lastY = y;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  nav.querySelectorAll(".nav__links a").forEach(a => a.addEventListener("click", () => nav.classList.remove("is-open")));
})();

// Horizontal carousels (listings + reviews)
document.querySelectorAll("[data-carousel]").forEach(root => {
  const track = root.querySelector("[data-track]");
  const prev = root.querySelector("[data-prev]");
  const next = root.querySelector("[data-next]");
  const step = () => {
    const item = track.children[0];
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return item ? item.getBoundingClientRect().width + gap : track.clientWidth;
  };
  const update = () => {
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
  };
  prev.addEventListener("click", () => track.scrollBy({ left: -step() }));
  next.addEventListener("click", () => track.scrollBy({ left: step() }));
  track.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
});

// Featured property cross-fade slider
(() => {
  const root = document.querySelector("[data-featured]");
  if (!root) return;
  const slides = [...root.querySelectorAll(".featured__slide")];
  let i = 0, timer;
  const show = n => {
    slides[i].classList.remove("is-active");
    i = (n + slides.length) % slides.length;
    slides[i].classList.add("is-active");
  };
  const restart = () => { clearInterval(timer); timer = setInterval(() => show(i + 1), 6000); };
  root.querySelector("[data-fprev]").addEventListener("click", () => { show(i - 1); restart(); });
  root.querySelector("[data-fnext]").addEventListener("click", () => { show(i + 1); restart(); });
  restart();
})();

// YouTube: load the player only when clicked; only one plays at a time
document.querySelectorAll("[data-yt]").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".video iframe").forEach(f => f.remove());
    const iframe = document.createElement("iframe");
    iframe.src = `https://www.youtube-nocookie.com/embed/${btn.dataset.yt}?autoplay=1&rel=0`;
    iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    iframe.title = "Wealth House video";
    btn.appendChild(iframe);
  });
});

// Contact form: static site, so hand off to the visitor's email app
(() => {
  const form = document.querySelector("[data-contact]");
  if (!form) return;
  form.addEventListener("submit", e => {
    e.preventDefault();
    const d = new FormData(form);
    const body = `Name: ${d.get("name")}\nEmail: ${d.get("email")}\nPhone: ${d.get("phone")}\n\n${d.get("comments")}`;
    window.location.href = `mailto:info@wealthhouseuae.com?subject=${encodeURIComponent("Website enquiry - " + d.get("name"))}&body=${encodeURIComponent(body)}`;
    form.querySelector("[data-note]").hidden = false;
  });
})();
