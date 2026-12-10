import test from "node:test";
import assert from "node:assert/strict";

import { inferSeniority } from "../lib/seniority.js";

const JUNIOR_TITLES = [
  "Junior Software Engineer (Argentina)",
  "Jr. QA Automation Engineer",
  "Entry-Level Developer",
  "Entry Level Software Engineer",
  "Trainee Software Developer",
  "Graduate Software Engineer",
  "Junior Technical Support Specialist",
  "QA Automation Intern",
  "Associate Software Engineer",
];

const SENIOR_TITLES = [
  "Senior Backend Engineer",
  "Sr. Software Engineer",
  "Staff Platform Engineer",
  "Lead QA Automation Engineer",
  "Principal Engineer",
  "Engineering Manager",
  "Software Engineer III",
  "Director of Engineering",
  "Head of Engineering",
];

const UNSPECIFIED_TITLES = [
  "QA Automation Engineer",
  "Software Engineer",
  "Technical Support Specialist",
  "Full Stack Developer",
];

for (const title of JUNIOR_TITLES) {
  test(`title is junior: ${title}`, () => {
    assert.equal(inferSeniority(title), "junior");
  });
}

for (const title of SENIOR_TITLES) {
  test(`title is senior: ${title}`, () => {
    assert.equal(inferSeniority(title), "senior");
  });
}

for (const title of UNSPECIFIED_TITLES) {
  test(`title has no seniority signal: ${title}`, () => {
    assert.equal(inferSeniority(title), "unspecified");
  });
}

test("body years 0-3 makes an unspecified title junior", () => {
  const body = "Requirements: 0-3 years of experience building web applications.";
  assert.equal(inferSeniority("Software Engineer", body), "junior");
});

test("body years 1-3 makes an unspecified title junior", () => {
  const body = "You have 1 - 3 years of professional experience.";
  assert.equal(inferSeniority("Software Engineer", body), "junior");
});

test("body years 5+ makes an unspecified title senior", () => {
  const body = "You bring 5+ years of experience with distributed systems.";
  assert.equal(inferSeniority("Software Engineer", body), "senior");
});

test("body years 7 makes an unspecified title senior", () => {
  const body = "Minimum 7 years of backend development experience.";
  assert.equal(inferSeniority("Software Engineer", body), "senior");
});

test("an explicit junior title wins over a senior-looking body", () => {
  assert.equal(inferSeniority("Junior Developer", "5+ years required"), "junior");
});

test("an explicit senior title wins over a junior-looking body", () => {
  assert.equal(inferSeniority("Senior Developer", "0-3 years"), "senior");
});

test("a body with no year range stays unspecified", () => {
  assert.equal(inferSeniority("Software Engineer", "We build payments infrastructure."), "unspecified");
});
