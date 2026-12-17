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
  const frame = clinic.querySelector(".photos");
  const slides = [...frame.querySelectorAll("figure")];
  const steps = clinic.querySelector(".clinic-steps");
  const buttons = [...steps.querySelectorAll("button")];
  const guided = matchMedia("(min-width: 901px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)");
  let activeFrame = 0;
  let lastPosition = -1;
  let pendingFrame = false;
  const clamp = n => Math.max(0, Math.min(1, n));
  function select(index) {
    activeFrame = index;
    buttons.forEach((button, n) => button.setAttribute("aria-pressed", String(index === n)));
    slides.forEach((slide, n) => {
      if (guided.matches) slide.setAttribute("aria-hidden", String(index !== n));
      else slide.removeAttribute("aria-hidden");
    });
  }
  function clinicRange() {
    const start = clinic.getBoundingClientRect().top - parseFloat(getComputedStyle(scene).top);
    const distance = clinic.offsetHeight - scene.offsetHeight;
    return { start, distance };
  }
  function showInterior() {
    const { start, distance } = clinicRange();
    if (!(distance > 0)) return;
    const position = clamp(-start / distance) * (slides.length - 1);
    if (position === lastPosition) return;
    lastPosition = position;
    slides.forEach((slide, i) => {
      const alpha = i === 0 ? 1 : clamp((position - i + .68) / .36);
      slide.style.opacity = alpha * alpha * (3 - 2 * alpha);
    });
    select(Math.round(position));
  }
  function syncFrame() {
    pendingFrame = false;
    if (!guided.matches) select(Math.max(0, Math.min(slides.length - 1, Math.round(frame.scrollLeft / (frame.clientWidth || 1)))));
  }
  function goTo(index) {
    index = Math.max(0, Math.min(slides.length - 1, index));
    if (guided.matches) {
      const { start, distance } = clinicRange();
      window.scrollBy({top: start + distance * index / (slides.length - 1), behavior: "smooth"});
    } else {
      frame.scrollTo({left: frame.clientWidth * index, behavior: reducedMotion.matches ? "instant" : "smooth"});
    }
  }
  buttons.forEach((button, i) => button.addEventListener("click", () => goTo(i)));
  frame.addEventListener("scroll", () => {
    if (!pendingFrame && !guided.matches) {
      pendingFrame = true;
      requestAnimationFrame(syncFrame);
    }
  }, {passive:true});
  frame.addEventListener("keydown", event => {
    if (guided.matches || !["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return;
    event.preventDefault();
    goTo(event.key === "Home" ? 0 : event.key === "End" ? slides.length - 1 : activeFrame + (event.key === "ArrowRight" ? 1 : -1));
  });
  function configureClinic() {
    clinic.classList.toggle("is-guided", guided.matches);
    clinic.classList.toggle("is-swipe", !guided.matches);
    steps.hidden = false;
    frame.tabIndex = guided.matches ? -1 : 0;
    updateClinic = guided.matches ? showInterior : null;
    lastPosition = -1;
    if (guided.matches) showInterior();
    else {
      for (const slide of slides) slide.style.removeProperty("opacity");
      frame.scrollLeft = activeFrame * frame.clientWidth;
      syncFrame();
    }
  }
  guided.addEventListener("change", configureClinic);
  configureClinic();
}

const serviceList = document.querySelector(".service-list");
if (serviceList) {
  const services = [...serviceList.querySelectorAll("details")];
  let selected;
  let finishTransition = () => {};

  for (const section of services) {
    section.removeAttribute("name");
    const summary = section.querySelector("summary");
    const body = section.querySelector(".service-body");
    const clip = document.createElement("div");
    clip.className = "service-clip";
    body.before(clip);
    clip.append(body);

    summary.addEventListener("click", (event) => {
      event.preventDefault();
      finishTransition();
      const previous = selected;
      selected = previous === section ? undefined : section;
      const outgoing = previous?.querySelector(".service-clip");

      if (selected) section.open = true;
      if (previous) {
        previous.classList.add("is-closing");
        outgoing.inert = true;
      }
      const height = selected ? clip.offsetHeight : 0;
      const headerBottom = header.getBoundingClientRect().bottom;
      const outgoingHeight = outgoing?.offsetHeight || 0;
      const animations = [];
      const animate = (el, frames, options = {}) => {
        if (reducedMotion.matches || !el?.animate) return;
        animations.push(el.animate(frames, {
          duration: 410, easing: "cubic-bezier(.25,.7,.22,1)", fill: "both", ...options
        }));
      };
      const ensureVisible = () => {
        if (!selected) return;
        const visibleTop = summary.getBoundingClientRect().top - headerBottom;
        const visibleBottom = clip.getBoundingClientRect().bottom + (dock?.offsetHeight || 0) - innerHeight;
        const offset = Math.min(visibleTop, Math.max(0, visibleBottom));
        if (offset) window.scrollBy({top: offset, behavior: "instant"});
      };

      finishTransition = () => {
        if (previous) {
          previous.open = false;
          previous.classList.remove("is-closing");
          outgoing.inert = false;
        }
        if (selected) section.open = true;
        animations.forEach((animation) => animation.cancel());
        finishTransition = () => {};
        queueUpdate();
      };
      if (selected) {
        animate(clip, [{height: "0px"}, {height: height + "px"}]);
        animate(body, [{opacity: 0, transform: "translateY(10px) scale(.95)"}, {opacity: 1, transform: "none"}]);
        animate(body.querySelector(".service-art img"), [{transform: "scale(1.13)"}, {transform: "none"}], {duration: 490});
        animate(section, [{opacity: 0, transform: "scale(.95, .35)"}, {opacity: 1, transform: "none"}], {pseudoElement: "::before"});
        animate(summary, [{opacity: .75, transform: "scale(.45)"}, {opacity: 0, transform: "scale(1.7)"}], {pseudoElement: "::before", duration: 490});
      }
      if (outgoing) {
        animate(outgoing, [{height: outgoingHeight + "px"}, {height: "0px"}]);
        animate(previous, [{opacity: 1}, {opacity: 0}], {pseudoElement: "::before"});
      }
      const settle = finishTransition;
      if (animations.length) {
        Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
          if (finishTransition === settle) {
            settle();
            ensureVisible();
          }
        });
      } else {
        settle();
        ensureVisible();
      }
    });
  }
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
    ".visit-steps", ".review-stage", "#faq .list", ".route-view",
  ];
  for (const item of document.querySelectorAll(reveal.join(", "))) {
    item.classList.add("animate-on-scroll");
    enter.observe(item);
  }
}
