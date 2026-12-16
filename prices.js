const filters = document.querySelector(".filters");
const query = document.querySelector("#query");
const clear = document.querySelector("#clear");
const empty = document.querySelector("#empty");
const announcement = document.querySelector("#announcement");
const modes = [...filters.querySelectorAll("[data-mode]")];
let mode = new URLSearchParams(location.search).get("audience") === "child" ? "child" : "adult";

function normalize(value) {
  return value
    .toLocaleLowerCase("ru")
    .replaceAll("ё", "е")
    .replace(/[^а-яa-z0-9]+/g, " ")
    .trim();
}
// Match individual services, never every item in a broad category.
function searchTerms(text) {
  const name = normalize(text);
  const aliases = [
    ["имплант", "имплантация импланты"],
    ["брекет", "брекеты брекетов ортодонтия исправление прикуса"],
    ["ортодонтического", "исправление прикуса ортодонтия"],
    ["глубокая чистка", "гигиена"],
    ["снятие зубного камня", "гигиена чистка"],
    ["ретинированного", "непрорезавшийся непрорезавшегося"],
    ["коронк", "коронки коронка коронок"],
    ["протез", "протезы протезирование"],
    ["молочн", "молочный молочные"],
    ["пульпит", "каналы каналов"],
  ];
  return [name, ...aliases.filter(([part]) => name.includes(part)).map(([, synonyms]) => synonyms)].join(
    " ",
  );
}
const groups = [...document.querySelectorAll(".rate-group")].map((group) => ({
  group,
  items: [...group.querySelectorAll("dl > div")].map((item) => ({
    item,
    name: searchTerms(item.querySelector("dt").textContent),
  })),
}));
const initialQuery = new URLSearchParams(location.search).get("q");
if (initialQuery) {
  query.value = initialQuery.slice(0, 90);
  const terms = normalize(query.value).split(" ").filter(Boolean);
  const matches = (audience) => groups.some(({group, items}) =>
    group.dataset.audience === audience && items.some(({name}) => terms.every(term => name.includes(term)))
  );
  if (!matches("adult") && matches("child")) mode = "child";
}
function render() {
  const words = normalize(query.value).split(" ").filter(Boolean);
  let count = 0;
  for (const { group, items } of groups) {
    let visible = false;
    for (const { item, name } of items) {
      const match = group.dataset.audience === mode && words.every((word) => name.includes(word));
      item.hidden = !match;
      if (match) {
        visible = true;
        count++;
      }
    }
    group.hidden = !visible;
  }
  for (const button of modes) button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
  query.placeholder = mode === "child" ? "Лечение молочных зубов" : "Лечение кариеса";
  announcement.classList.toggle("sr", !words.length || !count);
  announcement.textContent = count
    ? (mode === "adult" ? "Взрослым" : "Детям") + " · Найдено услуг — " + count
    : "Совпадений нет. Измените запрос или раздел.";
  clear.hidden = !query.value;
  empty.hidden = count !== 0;
}
function reset() {
  query.value = "";
  render();
  query.focus();
}
for (const button of modes) {
  button.addEventListener("click", () => {
    mode = button.dataset.mode;
    render();
  });
  button.addEventListener("keydown", (e) => {
    if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      const next =
        e.key === "Home" ? modes[0] : e.key === "End" ? modes[1] : modes.find((b) => b !== button);
      next.focus();
      next.click();
    }
  });
}
query.addEventListener("input", render);
query.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && query.value) {
    event.preventDefault();
    reset();
  }
});
clear.addEventListener("click", reset);
empty.querySelector("button").addEventListener("click", reset);
filters.hidden = false;
render();
window.addEventListener("pageshow", render);
