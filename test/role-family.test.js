import test from "node:test";
import assert from "node:assert/strict";

import { inferRoleFamily, ROLE_FAMILIES } from "../lib/role-family.js";

test("the three target families are exported", () => {
  assert.deepEqual([...ROLE_FAMILIES].sort(), ["developer", "qa-automation", "tech-support"]);
});

const CASES = [
  ["QA Automation Engineer", "qa-automation"],
  ["SDET", "qa-automation"],
  ["Test Automation Engineer", "qa-automation"],
  ["Manual Tester", "qa-automation"],
  ["Technical Support Specialist", "tech-support"],
  ["Customer Support Engineer", "tech-support"],
  ["Support Engineer", "tech-support"],
  ["IT Help Desk Technician", "tech-support"],
  ["Application Support Analyst", "tech-support"],
  ["Junior Software Engineer", "developer"],
  ["Full Stack Developer", "developer"],
  ["Software Engineer", "developer"],
  ["Data Engineer", "developer"],
  ["Frontend Engineer", "developer"],
  ["Sales Manager", null],
  ["Accountant", null],
  ["Technical Program Manager", null],
  ["Inside Sales Contractor", null],
];

for (const [title, expected] of CASES) {
  test(`family of "${title}" is ${expected}`, () => {
    assert.equal(inferRoleFamily(title), expected);
  });
}

test("QA beats developer when both keywords appear", () => {
  assert.equal(inferRoleFamily("QA Automation Engineer"), "qa-automation");
});

test("support beats developer when both keywords appear", () => {
  assert.equal(inferRoleFamily("Support Engineer"), "tech-support");
});
