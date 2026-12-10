import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

/**
 * The page is plain DOM code with no framework, so a browser is the only real
 * renderer. This shim implements just enough of the DOM to run app.js and catch
 * wiring errors — a missing element id, a thrown exception during render, a
 * broken toggle — without downloading one.
 *
 * It does not parse index.html, so static `[data-i18n]` text is not covered
 * here; lib/i18n.js owns that contract and has its own tests.
 */

class FakeNode {
  constructor(tag = "div") {
    this.tagName = tag;
    this.children = [];
    this.className = "";
    this._text = "";
    this.hidden = false;
    this.attributes = {};
    this.dataset = {};
    this.listeners = {};
  }

  set textContent(value) {
    this._text = String(value);
    this.children = [];
  }

  get textContent() {
    return this._text + this.children.map((child) => child.textContent).join("");
  }

  append(...nodes) {
    for (const node of nodes) if (node) this.children.push(node);
  }

  replaceChildren(...nodes) {
    this.children = [];
    this.append(...nodes);
  }

  setAttribute(name, value) {
    this.attributes[name] = value;
    if (name.startsWith("data-")) {
      this.dataset[name.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())] = String(value);
    }
  }

  addEventListener(name, handler) {
    this.listeners[name] = handler;
  }
}

function walk(node, matches) {
  for (const child of node.children) {
    if (child.attributes["data-i18n"]) matches.push(child);
    walk(child, matches);
  }
  return matches;
}

const ids = [
  "meta",
  "search",
  "families",
  "only-new",
  "with-unstated",
  "count",
  "jobs",
  "empty",
  "updated",
  "theme-toggle",
  "lang-toggle",
];

const registry = Object.fromEntries(ids.map((id) => [id, new FakeNode()]));
const documentElement = new FakeNode("html");
const body = new FakeNode("body");

const store = new Map();

globalThis.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
};

globalThis.window = { matchMedia: () => ({ matches: false }) };

globalThis.document = {
  title: "",
  documentElement,
  body,
  createElement: (tag) => new FakeNode(tag),
  getElementById: (id) => registry[id] ?? new FakeNode(),
  querySelectorAll: (selector) =>
    selector === "[data-i18n]" ? walk(document.body, []) : [],
};

const payload = await readFile(new URL("../data/jobs.json", import.meta.url), "utf8");

globalThis.fetch = async () => ({
  ok: true,
  status: 200,
  json: async () => JSON.parse(payload),
});

await import("../app.js");
await new Promise((resolve) => setImmediate(resolve));

const data = JSON.parse(payload);

test("the page renders every listed junior role", () => {
  assert.equal(registry.jobs.children.length, data.jobs.length);
});

test("the page reports a role count in english by default", () => {
  assert.equal(registry.count.textContent, `${data.jobs.length} roles listed`);
});

test("the family chips match exactly the families present in the data", () => {
  const labels = registry.families.children.map((chip) => chip.textContent);
  const known = ["QA automation", "tech support", "developer"];

  assert.equal(labels.length, 1 + Object.keys(data.families).length);
  assert.equal(labels[0], "All");
  for (const label of labels.slice(1)) assert.ok(known.includes(label), label);
});

test("a rendered job links out to its posting", () => {
  const first = registry.jobs.children[0];
  const anchor = first.children[1].children[0].children[0];

  assert.match(anchor.href, /^https?:\/\//);
  assert.equal(anchor.target, "_blank");
});

test("the updated sentence is shown with a UTC timestamp", () => {
  assert.match(registry.updated.textContent, /^Updated \d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC\.$/);
});

test("the meta block shows four totals", () => {
  assert.equal(registry.meta.children.length, 4);
});

test("the theme button switches to dark and persists the choice", () => {
  assert.equal(documentElement.dataset.theme, undefined);

  registry["theme-toggle"].listeners.click();
  assert.equal(documentElement.dataset.theme, "dark");
  assert.equal(store.get("job-search:theme"), "dark");
  assert.equal(registry["theme-toggle"].textContent, "light");

  registry["theme-toggle"].listeners.click();
  assert.equal(documentElement.dataset.theme, undefined);
  assert.equal(store.get("job-search:theme"), "light");
});

test("the language button switches the whole page to spanish and back", () => {
  registry["lang-toggle"].listeners.click();

  assert.equal(documentElement.lang, "es");
  assert.equal(store.get("job-search:lang"), "es");
  assert.equal(registry.count.textContent, `${data.jobs.length} roles listados`);
  assert.equal(registry["theme-toggle"].textContent, "oscuro");

  registry["lang-toggle"].listeners.click();

  assert.equal(documentElement.lang, "en");
  assert.equal(registry.count.textContent, `${data.jobs.length} roles listed`);
});
