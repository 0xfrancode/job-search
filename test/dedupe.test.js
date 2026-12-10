import test from "node:test";
import assert from "node:assert/strict";

import { dedupeKey, dedupeJobs } from "../lib/dedupe.js";

const job = (over = {}) => ({
  source: "greenhouse",
  company: "Sezzle",
  title: "Junior Software Engineer (Argentina)",
  url: "https://example.com/1",
  location: "Argentina, Remote",
  postedAt: "2026-12-04T00:00:00.000Z",
  description: "short",
  ...over,
});

test("trailing remote words do not change the key", () => {
  assert.equal(
    dedupeKey(job({ title: "Junior Software Engineer" })),
    dedupeKey(job({ title: "Junior Software Engineer - Remote" })),
  );
});

test("a non-geographic parenthetical does not change the key", () => {
  assert.equal(
    dedupeKey(job({ title: "Junior Software Engineer" })),
    dedupeKey(job({ title: "Junior Software Engineer (Contract)" })),
  );
});

test("a country parenthetical produces a different key", () => {
  assert.notEqual(
    dedupeKey(job({ title: "Junior Software Engineer (Argentina)" })),
    dedupeKey(job({ title: "Junior Software Engineer (Brazil)" })),
  );
});

test("a country parenthetical is not the same role as the bare title", () => {
  assert.notEqual(
    dedupeKey(job({ title: "Junior Software Engineer (Argentina)" })),
    dedupeKey(job({ title: "Junior Software Engineer" })),
  );
});

test("a different title produces a different key", () => {
  assert.notEqual(dedupeKey(job()), dedupeKey(job({ title: "Junior QA Automation Engineer" })));
});

test("a different company produces a different key", () => {
  assert.notEqual(dedupeKey(job()), dedupeKey(job({ company: "Brex" })));
});

test("the same role on two boards collapses into one record", () => {
  const out = dedupeJobs([
    job({ source: "greenhouse", description: "x".repeat(50) }),
    job({ source: "remotive", description: "x".repeat(200), url: "https://example.com/2" }),
  ]);
  assert.equal(out.length, 1);
});

test("merged record keeps the richest description and both sources", () => {
  const out = dedupeJobs([
    job({ source: "greenhouse", description: "x".repeat(50) }),
    job({ source: "remotive", description: "x".repeat(200), url: "https://example.com/2" }),
  ]);
  assert.equal(out[0].description.length, 200);
  assert.equal(out[0].url, "https://example.com/2");
  assert.deepEqual([...out[0].sources].sort(), ["greenhouse", "remotive"]);
});

test("merged record keeps the earliest posting date", () => {
  const out = dedupeJobs([
    job({ source: "greenhouse", postedAt: "2026-12-04T00:00:00.000Z" }),
    job({ source: "remotive", postedAt: "2026-11-01T00:00:00.000Z" }),
  ]);
  assert.equal(out[0].postedAt, "2026-11-01T00:00:00.000Z");
});

test("distinct roles are not collapsed", () => {
  const out = dedupeJobs([job(), job({ title: "Support Engineer" })]);
  assert.equal(out.length, 2);
});
