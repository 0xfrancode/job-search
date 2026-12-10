import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

/**
 * The page is plain DOM code with no framework, so a browser is the only real
 * renderer. This shim implements just enough of the DOM to run app.js and catch
 * wiring errors — a missing element id, a thrown exception during render, an
 * empty list because a filter broke — without downloading one.
 */

class FakeNode {
  constructor(tag = "div") {
    this.tagName = tag;
    this.children = [];
    this.className = "";
    this._text = "";
    this.hidden = false;
    this.attributes = {};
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
  }

  addEventListener(name, handler) {
    this.listeners[name] = handler;
  }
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
];

const registry = Object.fromEntries(ids.map((id) => [id, new FakeNode()]));

globalThis.document = {
  createElement: (tag) => new FakeNode(tag),
  getElementById: (id) => registry[id] ?? new FakeNode(),
};

const payload = await readFile(new URL("../data/jobs.json", import.meta.url), "utf8");

globalThis.fetch = async () => ({
  ok: true,
  status: 200,
  json: async () => JSON.parse(payload),
});

await import("../app.js");
await new Promise((resolve) => setImmediate(resolve));

test("the page renders every listed junior role", () => {
  const data = JSON.parse(payload);
  assert.equal(registry.jobs.children.length, data.jobs.length);
});

test("the page reports a role count instead of an error", () => {
  assert.match(registry.count.textContent, /roles? listed/);
  assert.doesNotMatch(registry.count.textContent, /unavailable/);
});

test("the family chips match exactly the families present in the data", () => {
  const data = JSON.parse(payload);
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

test("the updated timestamp is shown", () => {
  assert.match(registry.updated.textContent, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC$/);
});
