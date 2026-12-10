import {
  detectLanguage,
  formatUpdatedAt,
  relativeDate,
  rolesListedCount,
  translate,
} from "./lib/i18n.js";

const THEME_KEY = "job-search:theme";
const LANG_KEY = "job-search:lang";

const FAMILY_KEYS = {
  "qa-automation": "familyQa",
  "tech-support": "familySupport",
  developer: "familyDeveloper",
};

const SCOPE_KEYS = {
  latam: "scopeLatam",
  worldwide: "scopeWorldwide",
  unknown: "scopeUnknown",
  us: "scopeUs",
  eu: "scopeEu",
  apac: "scopeApac",
  mea: "scopeMea",
};

const state = {
  query: "",
  family: "all",
  onlyNew: false,
  withUnstated: false,
  data: null,
  lang: "en",
  theme: "light",
};

const el = {
  meta: document.getElementById("meta"),
  search: document.getElementById("search"),
  families: document.getElementById("families"),
  onlyNew: document.getElementById("only-new"),
  withUnstated: document.getElementById("with-unstated"),
  count: document.getElementById("count"),
  jobs: document.getElementById("jobs"),
  empty: document.getElementById("empty"),
  updated: document.getElementById("updated"),
  themeToggle: document.getElementById("theme-toggle"),
  langToggle: document.getElementById("lang-toggle"),
};

function t(key, vars) {
  return translate(state.lang, key, vars);
}

function readStore(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStore(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private mode: the choice just will not persist */
  }
}

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function allJobs() {
  if (!state.data) return [];
  return [...state.data.jobs, ...(state.withUnstated ? state.data.unspecified : [])];
}

function visibleJobs() {
  const query = state.query.trim().toLowerCase();

  return allJobs().filter((job) => {
    if (state.onlyNew && !job.isNew) return false;
    if (state.family !== "all" && job.family !== state.family) return false;
    if (!query) return true;

    return `${job.company} ${job.title} ${job.location}`.toLowerCase().includes(query);
  });
}

function applyTheme() {
  const root = document.documentElement;
  const dark = state.theme === "dark";

  if (dark) root.dataset.theme = "dark";
  else delete root.dataset.theme;

  el.themeToggle.textContent = t(dark ? "themeToLight" : "themeToDark");
  el.themeToggle.setAttribute("aria-label", t("themeLabel"));
  el.themeToggle.setAttribute("title", t("themeLabel"));
}

function applyLanguage() {
  document.documentElement.lang = state.lang;
  document.title = t("docTitle");
  el.langToggle.textContent = t("langTo");
  el.langToggle.setAttribute("aria-label", t("langLabel"));
  el.langToggle.setAttribute("title", t("langLabel"));
  el.search.placeholder = t("placeholder");
  el.empty.textContent = t("empty");

  for (const target of document.querySelectorAll("[data-i18n]")) {
    target.textContent = t(target.dataset.i18n);
  }
}

function renderMeta() {
  const { totals, generatedAt } = state.data;
  el.meta.replaceChildren();

  if (generatedAt) el.updated.textContent = formatUpdatedAt(generatedAt, state.lang);

  const entries = [
    ["metaJunior", totals.junior],
    ["metaUnstated", totals.unspecified],
    ["metaNew", totals.new],
    ["metaSources", totals.sources ?? "—"],
  ];

  for (const [key, value] of entries) {
    const wrapper = node("div");
    wrapper.append(node("dt", null, t(key)), node("dd", null, String(value)));
    el.meta.append(wrapper);
  }
}

function renderFamilies() {
  const counts = state.data.families ?? {};
  const families = ["all", ...Object.keys(FAMILY_KEYS).filter((family) => counts[family])];

  el.families.replaceChildren();
  for (const family of families) {
    const chip = node("button", "chip", family === "all" ? t("all") : t(FAMILY_KEYS[family]));
    chip.type = "button";
    chip.setAttribute("aria-pressed", String(state.family === family));
    chip.addEventListener("click", () => {
      state.family = family;
      render();
    });
    el.families.append(chip);
  }
}

function renderJob(job) {
  const item = node("li", `job${job.isNew ? " is-new" : ""}`);

  item.append(node("span", `badge${job.isNew ? " new" : ""}`, job.isNew ? t("badgeNew") : "—"));

  const body = node("div");
  const heading = node("h2", "job-title");
  const title = node("a", null, job.title);
  title.href = job.url;
  title.target = "_blank";
  title.rel = "noopener noreferrer";
  heading.append(title);
  body.append(heading);

  const details = [job.company, job.location].filter(Boolean).join(" · ");
  body.append(node("p", "job-sub", details));

  const tags = node("ul", "tags");
  tags.append(node("li", "tag", t(FAMILY_KEYS[job.family] ?? "familyDeveloper")));
  tags.append(node("li", "tag", t(SCOPE_KEYS[job.scope] ?? "scopeUnknown")));
  if (job.seniority !== "junior") tags.append(node("li", "tag", t("levelUnstated")));
  body.append(tags);

  const side = node("div", "job-side");
  side.append(node("span", "posted", relativeDate(job.postedAt, state.lang)));
  side.append(node("span", "source", (job.sources ?? [job.source]).join(" + ")));

  item.append(body, side);
  return item;
}

function render() {
  if (!state.data) return;

  renderFamilies();
  const jobs = visibleJobs();

  el.jobs.replaceChildren(...jobs.map(renderJob));
  el.empty.hidden = jobs.length > 0;
  el.count.textContent = rolesListedCount(jobs.length, state.lang);
}

function renderError(message) {
  el.count.textContent = "";
  el.empty.hidden = false;
  el.empty.textContent = message;
}

function renderAll() {
  applyLanguage();
  applyTheme();
  if (state.data) {
    renderMeta();
    render();
  }
}

el.search.addEventListener("input", (event) => {
  state.query = event.target.value;
  render();
});

el.onlyNew.addEventListener("change", (event) => {
  state.onlyNew = event.target.checked;
  render();
});

el.withUnstated.addEventListener("change", (event) => {
  state.withUnstated = event.target.checked;
  render();
});

el.themeToggle.addEventListener("click", () => {
  state.theme = state.theme === "dark" ? "light" : "dark";
  writeStore(THEME_KEY, state.theme);
  renderAll();
});

el.langToggle.addEventListener("click", () => {
  state.lang = state.lang === "es" ? "en" : "es";
  writeStore(LANG_KEY, state.lang);
  renderAll();
});

async function main() {
  const browserLanguages = typeof navigator === "undefined" ? [] : (navigator.languages ?? [navigator.language]);
  state.lang = readStore(LANG_KEY) ?? detectLanguage(browserLanguages);

  const prefersDark =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  state.theme = readStore(THEME_KEY) ?? (prefersDark ? "dark" : "light");

  renderAll();

  try {
    const response = await fetch("./data/jobs.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    state.data = await response.json();
    renderAll();
  } catch (error) {
    renderError(t("loadError", { detail: error.message }));
  }
}

main();
