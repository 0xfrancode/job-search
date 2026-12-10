const FAMILY_LABELS = {
  "qa-automation": "QA automation",
  "tech-support": "tech support",
  developer: "developer",
};

const SCOPE_LABELS = {
  latam: "LatAm",
  worldwide: "worldwide",
  unknown: "region unstated",
  us: "US",
  eu: "EU",
  apac: "APAC",
  mea: "MEA",
};

const state = {
  query: "",
  family: "all",
  onlyNew: false,
  withUnstated: false,
  data: null,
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
};

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function relativeDate(iso) {
  if (!iso) return "date unknown";
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return "date unknown";

  const days = Math.floor((Date.now() - then) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "1 day ago";
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? "1 month ago" : `${months} months ago`;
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

function renderMeta() {
  const { totals, generatedAt } = state.data;
  el.meta.replaceChildren();
  el.updated.textContent = generatedAt
    ? new Date(generatedAt).toISOString().slice(0, 16).replace("T", " ") + " UTC"
    : "unknown";

  const entries = [
    ["junior roles", String(totals.junior)],
    ["unstated level", String(totals.unspecified)],
    ["new today", String(totals.new)],
    ["sources scanned", String(totals.sources ?? "—")],
  ];

  for (const [label, value] of entries) {
    const wrapper = node("div");
    wrapper.append(node("dt", null, label), node("dd", null, value));
    el.meta.append(wrapper);
  }
}

function renderFamilies() {
  const counts = state.data.families ?? {};
  const families = ["all", ...Object.keys(FAMILY_LABELS).filter((family) => counts[family])];

  el.families.replaceChildren();
  for (const family of families) {
    const chip = node("button", "chip", family === "all" ? "All" : FAMILY_LABELS[family]);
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

  item.append(node("span", `badge${job.isNew ? " new" : ""}`, job.isNew ? "new" : "—"));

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
  tags.append(node("li", "tag", FAMILY_LABELS[job.family] ?? job.family));
  tags.append(node("li", "tag", SCOPE_LABELS[job.scope] ?? job.scope));
  if (job.seniority !== "junior") tags.append(node("li", "tag", "level not stated"));
  body.append(tags);

  const side = node("div", "job-side");
  side.append(node("span", "posted", relativeDate(job.postedAt)));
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
  el.count.textContent = `${jobs.length} role${jobs.length === 1 ? "" : "s"} listed`;
}

function renderError(message) {
  el.count.textContent = "data unavailable";
  el.empty.hidden = false;
  el.empty.textContent = `${message} The daily ingest has probably not run yet; check the GitHub Actions tab.`;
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

async function main() {
  try {
    const response = await fetch("./data/jobs.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    state.data = await response.json();
    renderMeta();
    render();
  } catch (error) {
    renderError(`Could not load data/jobs.json (${error.message}).`);
  }
}

main();
