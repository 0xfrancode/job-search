import test from "node:test";
import assert from "node:assert/strict";

import { inferScope, isEligibleScope, scopeFromCountries } from "../lib/scope.js";

const CASES = [
  ["Argentina, Remote", "latam"],
  ["Remote - Latin America", "latam"],
  ["LATAM", "latam"],
  ["Brazil", "latam"],
  ["Mexico City, Mexico", "latam"],
  ["Bogota, Colombia", "latam"],
  ["Remote", "worldwide"],
  ["Worldwide", "worldwide"],
  ["Anywhere", "worldwide"],
  ["Global", "worldwide"],
  ["US-Remote", "us"],
  ["Remote within United States", "us"],
  ["Toronto, Canada", "us"],
  ["Remote - US or Canada", "us"],
  ["New York, NY", "us"],
  ["Remote - Europe", "eu"],
  ["EMEA", "eu"],
  ["Berlin, Germany", "eu"],
  ["London, United Kingdom", "eu"],
  ["", "unknown"],
];

for (const [location, expected] of CASES) {
  test(`scope of "${location}" is ${expected}`, () => {
    assert.equal(inferScope(location), expected);
  });
}

test("latam wins over a US mention in the same string", () => {
  assert.equal(inferScope("Remote - LATAM (not US)"), "latam");
});

test("an unlabelled location is unknown, never worldwide", () => {
  assert.equal(inferScope("Somewhere"), "unknown");
});

test("latam, worldwide and unknown are eligible for an Argentina-based search", () => {
  for (const scope of ["latam", "worldwide", "unknown"]) {
    assert.equal(isEligibleScope(scope), true, scope);
  }
});

test("us and eu are not eligible for an Argentina-based search", () => {
  for (const scope of ["us", "eu"]) {
    assert.equal(isEligibleScope(scope), false, scope);
  }
});

test("a country list containing a LatAm country is latam", () => {
  assert.equal(scopeFromCountries(["United States", "Brazil"]), "latam");
  assert.equal(scopeFromCountries(["Argentina"]), "latam");
  assert.equal(scopeFromCountries(["Peru", "Colombia"]), "latam");
});

test("a country list with only unrelated countries is other", () => {
  assert.equal(scopeFromCountries(["United States"]), "other");
  assert.equal(scopeFromCountries(["Poland", "Germany"]), "other");
});

test("a country list naming worldwide is worldwide", () => {
  assert.equal(scopeFromCountries(["Worldwide"]), "worldwide");
  assert.equal(scopeFromCountries(["Anywhere"]), "worldwide");
});

test("an empty country list means no hint", () => {
  assert.equal(scopeFromCountries([]), null);
  assert.equal(scopeFromCountries(undefined), null);
});
