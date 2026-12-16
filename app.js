const header = document.querySelector("header");
const toggle = document.querySelector("#toggle");
const nav = document.querySelector("#nav");
const mobile = matchMedia("(max-width:900px)");
const dock = document.querySelector(".dock");
const booking = document.querySelector(".hero .action");
const links = Array.from(nav.querySelectorAll("a"));
const sections = booking ? links.map((link) => document.querySelector(link.hash)) : [];

function menu(open) {
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
}
toggle.addEventListener("click", () => menu(toggle.getAttribute("aria-expanded") !== "true"));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
    menu(false);
    toggle.focus();
  }
});
document.addEventListener("click", (event) => {
  if (!toggle.contains(event.target)) menu(false);
});
header.addEventListener("focusout", (event) => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) menu(false);
});
mobile.addEventListener("change", () => menu(false));

let pending = false;
let active = -1;
let updateClinic;
function syncHeader() {
  pending = false;
  updateClinic?.();
  const edge = header.offsetHeight;
  const hide = !mobile.matches || (booking && booking.getBoundingClientRect().bottom > edge);
  dock.hidden = Boolean(hide);
  if (!booking) return;
  const current = sections.findLastIndex((section) => section.getBoundingClientRect().top <= edge + 50);
  const bottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  const index = bottom ? links.length - 1 : current;
  if (index !== active) {
    links[active]?.removeAttribute("aria-current");
    links[index]?.setAttribute("aria-current", "location");
    active = index;
  }
}
function queueUpdate() {
  if (!pending) requestAnimationFrame(syncHeader);
  pending = true;
}
window.addEventListener("resize", queueUpdate);
window.addEventListener("scroll", queueUpdate, { passive: true });
document.addEventListener("toggle", queueUpdate, true);
syncHeader();

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const clinic = document.querySelector(".clinic-track");
if (clinic) {
  const scene = clinic.querySelector(".clinic-scene");
  const slides = [...clinic.querySelectorAll("figure")];
  const steps = clinic.querySelector(".clinic-steps");
  const buttons = [...steps.querySelectorAll("button")];
  const guided = matchMedia("(min-height: 560px) and (prefers-reduced-motion: no-preference)");
  let lastPosition = -1;

  function clinicRange() {
    const start = clinic.getBoundingClientRect().top - parseFloat(getComputedStyle(scene).top);
    const distance = clinic.offsetHeight - scene.offsetHeight;
    return { start, distance };
  }

  function showInterior() {
    const { start, distance } = clinicRange();
    if (distance <= 0) return;
    const position = Math.min(1, Math.max(0, -start / distance)) * (slides.length - 1);
    if (position === lastPosition) return;
    lastPosition = position;
    slides.forEach((slide, index) => {
      // Keep the previous photo opaque underneath each incoming photo.
      const blend = Math.min(1, Math.max(0, (position - index + .75) * 2));
      slide.style.opacity = blend * blend * (3 - 2 * blend);
      slide.style.setProperty("--zoom", 1 + Math.min(1, Math.abs(position - index)) * .08);
      const selected = Math.round(position) === index;
      slide.setAttribute("aria-hidden", String(!selected));
      buttons[index].setAttribute("aria-pressed", String(selected));
    });
  }

  buttons.forEach((button, index) => {
    button.addEventListener("click", () => {
      const { start, distance } = clinicRange();
      window.scrollBy({ top: start + distance * index / (slides.length - 1), behavior: "smooth" });
    });
  });

  function configureClinic() {
    clinic.classList.toggle("is-guided", guided.matches);
    steps.hidden = !guided.matches;
    updateClinic = guided.matches ? showInterior : null;
    lastPosition = -1;
    if (guided.matches) {
      showInterior();
    } else {
      for (const slide of slides) {
        slide.style.removeProperty("opacity");
        slide.style.removeProperty("--zoom");
        slide.removeAttribute("aria-hidden");
      }
    }
  }
  guided.addEventListener("change", configureClinic);
  configureClinic();
}

const serviceList = document.querySelector(".service-list");
if (serviceList) {
  const services = [...serviceList.querySelectorAll("details")];
  function setLayout(selected = services.find((item) => item.open) ?? services[0]) {
    const split = !mobile.matches;
    serviceList.classList.toggle("split", split);
    for (const section of services) {
      if (split) section.open = section === selected;
      section.querySelector("summary").setAttribute("aria-disabled", String(split && section.open));
    }
    queueUpdate();
  }
  for (const section of services) {
    const summary = section.querySelector("summary");
    summary.addEventListener("click", (event) => {
      if (mobile.matches) return;
      event.preventDefault();
      if (!section.open) setLayout(section);
    });
  }
  mobile.addEventListener("change", () => setLayout());
  setLayout();
}

const tour = document.querySelector(".tour");
if (tour) {
  const frame = tour.querySelector(".tour-frame");
  const photos = tour.querySelectorAll("img");
  const controls = tour.querySelectorAll("button");
  let current = 0;
  function showPhoto(index) {
    if (current === index) return;
    photos[current].setAttribute("aria-hidden", "true");
    controls[current].setAttribute("aria-pressed", "false");
    photos[index].removeAttribute("aria-hidden");
    controls[index].setAttribute("aria-pressed", "true");
    current = index;
  }
  tour.querySelector(".tour-controls").hidden = false;
  controls.forEach((button, index) => {
    button.addEventListener("click", () => showPhoto(index));
  });

  onSwipe(frame, (step) => showPhoto((current + step + photos.length) % photos.length));
}

function onSwipe(frame, change) {
  let swipeStart = null;
  frame.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !event.isPrimary) {
      swipeStart = null;
      return;
    }
    frame.setPointerCapture(event.pointerId);
    swipeStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  frame.addEventListener("lostpointercapture", () => {
    swipeStart = null;
  });
  frame.addEventListener("pointerup", (event) => {
    if (swipeStart?.id !== event.pointerId) return;
    const dx = event.clientX - swipeStart.x;
    const dy = event.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    change(dx < 0 ? 1 : -1);
  });
}

const reviews = document.querySelector(".review-stage");
if (reviews) {
  const carousel = reviews.querySelector(".quotes");
  const quotes = [...carousel.querySelectorAll("figure")];
  const controls = reviews.querySelector(".review-controls");
  const [previous, next] = controls.querySelectorAll("button");
  const position = controls.querySelector(".review-position");
  let current = 0;

  function changeReview(step) {
    current = (current + step + quotes.length) % quotes.length;
    quotes.forEach((quote, index) => {
      const selected = index === current;
      quote.setAttribute("aria-hidden", String(!selected));
    });
    position.textContent = String(current + 1).padStart(2, "0") + " / " + String(quotes.length).padStart(2, "0");
    controls.style.setProperty("--progress", (current + 1) / quotes.length);
  }
  carousel.classList.add("carousel");
  changeReview(0);
  controls.hidden = false;
  previous.addEventListener("click", () => changeReview(-1));
  next.addEventListener("click", () => changeReview(1));
  controls.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") changeReview(-1);
    if (event.key === "ArrowRight") changeReview(1);
  });
  onSwipe(carousel, changeReview);
}

if ("IntersectionObserver" in window && !reducedMotion.matches) {
  const enter = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const item = entry.target;
      observer.unobserve(item);
      if (!item.matches(":focus-within") && !reducedMotion.matches) {
        item.classList.add("animate");
      }
    }
  }, { threshold: .12, rootMargin: "0px 0px -5%" });
  const reveal = [
    "main section h2", ".service-list", ".pediatric .service-art", ".child-body",
    ".names", ".tour", "#visit ol", ".review-stage", "#faq .list", ".route-view",
  ];
  for (const item of document.querySelectorAll(reveal.join(", "))) {
    item.classList.add("animate-on-scroll");
    enter.observe(item);
  }
}
