import test from "node:test";
import assert from "node:assert/strict";

import { selectJobs, splitByLevel, updateHistory } from "../lib/select.js";

const job = (over = {}) => ({
  source: "greenhouse",
  externalId: "1",
  company: "Sezzle",
  title: "Junior Software Engineer",
  url: "https://example.com/1",
  location: "Argentina, Remote",
  postedAt: "2026-12-04T00:00:00.000Z",
  description: "",
  remoteHint: null,
  ...over,
});

test("a remote junior developer is kept", () => {
  const out = selectJobs([job()]);
  assert.equal(out.length, 1);
  assert.equal(out[0].family, "developer");
  assert.equal(out[0].seniority, "junior");
});

test("a senior role is dropped", () => {
  assert.equal(selectJobs([job({ title: "Senior Software Engineer" })]).length, 0);
});

test("an onsite role is dropped even when junior", () => {
  assert.equal(selectJobs([job({ location: "Buenos Aires, Argentina" })]).length, 0);
});

test("a title with no target family is dropped", () => {
  assert.equal(selectJobs([job({ title: "Junior Accountant" })]).length, 0);
});

test("an unspecified seniority is kept but ranked after junior", () => {
  const out = selectJobs([
    job({ title: "Software Engineer", postedAt: "2026-12-09T00:00:00.000Z" }),
    job({ title: "Junior QA Automation Engineer", postedAt: "2026-12-01T00:00:00.000Z" }),
  ]);
  assert.equal(out.length, 2);
  assert.equal(out[0].seniority, "junior");
  assert.equal(out[1].seniority, "unspecified");
});

test("splitByLevel separates the junior list from the wider list", () => {
  const out = selectJobs([
    job({ title: "Junior Software Engineer" }),
    job({ title: "Software Engineer" }),
  ]);
  const { junior, unspecified } = splitByLevel(out);

  assert.equal(junior.length, 1);
  assert.equal(unspecified.length, 1);
  assert.equal(junior[0].title, "Junior Software Engineer");
});

test("an explicit junior hint wins over a senior-looking title", () => {
  const out = selectJobs([job({ title: "Senior Software Engineer", seniorityHint: "junior" })]);
  assert.equal(out.length, 1);
  assert.equal(out[0].seniority, "junior");
});

test("an explicit senior hint drops the role", () => {
  assert.equal(selectJobs([job({ title: "Junior Software Engineer", seniorityHint: "senior" })]).length, 0);
});

test("an explicit mid-level hint drops the role", () => {
  assert.equal(selectJobs([job({ title: "Junior Software Engineer", seniorityHint: "mid" })]).length, 0);
});

test("an explicit latam scope hint wins over a US location label", () => {
  const out = selectJobs([job({ location: "Remote within United States", scopeHint: "latam" })]);
  assert.equal(out.length, 1);
  assert.equal(out[0].scope, "latam");
});

test("an unspecified seniority is kept when asked for", () => {
  assert.equal(
    selectJobs([job({ title: "Software Engineer" })], { includeUnspecified: true }).length,
    1,
  );
});

test("junior roles are ordered before the rest", () => {
  const out = selectJobs(
    [
      job({ title: "Software Engineer", postedAt: "2026-12-09T00:00:00.000Z" }),
      job({ title: "Junior QA Automation Engineer", postedAt: "2026-12-01T00:00:00.000Z" }),
    ],
    { includeUnspecified: true },
  );
  assert.equal(out[0].seniority, "junior");
});

test("a job seen for the first time is marked as new", () => {
  const { jobs } = updateHistory(selectJobs([job()]), {}, new Date("2026-12-10T00:00:00.000Z"));
  assert.equal(jobs[0].isNew, true);
  assert.equal(jobs[0].firstSeen, "2026-12-10T00:00:00.000Z");
});

test("a US-only remote role is dropped", () => {
  const out = selectJobs([job({ location: "Remote within United States" })]);
  assert.equal(out.length, 0);
});

test("a LATAM remote role is kept", () => {
  const out = selectJobs([job({ location: "Remote - Latin America" })]);
  assert.equal(out.length, 1);
  assert.equal(out[0].scope, "latam");
});

test("a role with no region label is kept", () => {
  const out = selectJobs([job({ location: "Remote" })]);
  assert.equal(out.length, 1);
  assert.equal(out[0].scope, "worldwide");
});

test("a job carried over from yesterday is not new and keeps its firstSeen", () => {
  const first = updateHistory(selectJobs([job()]), {}, new Date("2026-12-08T00:00:00.000Z"));
  const second = updateHistory(selectJobs([job()]), first.history, new Date("2026-12-10T00:00:00.000Z"));

  assert.equal(second.jobs[0].isNew, false);
  assert.equal(second.jobs[0].firstSeen, "2026-12-08T00:00:00.000Z");
});

test("history records lastSeen for carried jobs", () => {
  const first = updateHistory(selectJobs([job()]), {}, new Date("2026-12-08T00:00:00.000Z"));
  const second = updateHistory(selectJobs([job()]), first.history, new Date("2026-12-10T00:00:00.000Z"));

  const [entry] = Object.values(second.history);
  assert.equal(entry.firstSeen, "2026-12-08T00:00:00.000Z");
  assert.equal(entry.lastSeen, "2026-12-10T00:00:00.000Z");
});

test("history entries unseen for more than 30 days are pruned", () => {
  const stale = { "sezzle|junior software engineer": { firstSeen: "2026-10-01T00:00:00.000Z", lastSeen: "2026-10-01T00:00:00.000Z" } };
  const { history } = updateHistory(selectJobs([job()]), stale, new Date("2026-12-10T00:00:00.000Z"));

  assert.equal(Object.keys(history).length, 1);
  assert.ok(history["sezzle|junior software engineer"]);
});

