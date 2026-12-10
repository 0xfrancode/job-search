import test from "node:test";
import assert from "node:assert/strict";

import {
  DICTIONARIES,
  LANGUAGES,
  detectLanguage,
  formatUpdatedAt,
  relativeDate,
  rolesListedCount,
  translate,
} from "../lib/i18n.js";

test("every language has exactly the same keys", () => {
  const reference = Object.keys(DICTIONARIES.en).sort();
  for (const language of LANGUAGES) {
    assert.deepEqual(Object.keys(DICTIONARIES[language]).sort(), reference, language);
  }
});

test("no translation is empty in any language", () => {
  for (const language of LANGUAGES) {
    for (const [key, value] of Object.entries(DICTIONARIES[language])) {
      assert.ok(String(value).trim().length > 0, `${language}.${key}`);
    }
  }
});

test("translate fills placeholders", () => {
  assert.equal(translate("en", "rolesOther", { n: 7 }), "7 roles listed");
  assert.equal(translate("es", "rolesOther", { n: 7 }), "7 roles listados");
});

test("translate throws on an unknown key instead of rendering undefined", () => {
  assert.throws(() => translate("en", "nope"), /Missing translation key/);
});

test("an unknown language falls back to english", () => {
  assert.equal(translate("fr", "all"), "All");
});

test("a spanish browser is detected as spanish", () => {
  assert.equal(detectLanguage(["es-AR", "en"]), "es");
  assert.equal(detectLanguage(["es"]), "es");
});

test("anything else falls back to english", () => {
  assert.equal(detectLanguage(["en-US"]), "en");
  assert.equal(detectLanguage(["pt-BR"]), "en");
  assert.equal(detectLanguage([]), "en");
});

const now = new Date("2026-12-10T12:00:00.000Z");

test("relative dates are localized", () => {
  assert.equal(relativeDate("2026-12-10T09:00:00.000Z", "en", now), "today");
  assert.equal(relativeDate("2026-12-10T09:00:00.000Z", "es", now), "hoy");
  assert.equal(relativeDate("2026-12-09T09:00:00.000Z", "en", now), "1 day ago");
  assert.equal(relativeDate("2026-12-09T09:00:00.000Z", "es", now), "hace 1 día");
  assert.equal(relativeDate("2026-12-03T09:00:00.000Z", "en", now), "7 days ago");
  assert.equal(relativeDate("2026-12-03T09:00:00.000Z", "es", now), "hace 7 días");
  assert.equal(relativeDate("2026-11-05T09:00:00.000Z", "en", now), "1 month ago");
  assert.equal(relativeDate("2026-11-05T09:00:00.000Z", "es", now), "hace 1 mes");
  assert.equal(relativeDate("2026-02-05T09:00:00.000Z", "en", now), "10 months ago");
});

test("a missing date is reported, not rendered as invalid", () => {
  assert.equal(relativeDate(null, "en", now), "date unknown");
  assert.equal(relativeDate("nope", "es", now), "fecha desconocida");
});

test("the listed count is pluralized per language", () => {
  assert.equal(rolesListedCount(1, "en"), "1 role listed");
  assert.equal(rolesListedCount(2, "en"), "2 roles listed");
  assert.equal(rolesListedCount(1, "es"), "1 rol listado");
  assert.equal(rolesListedCount(2, "es"), "2 roles listados");
});

test("the updated sentence is localized", () => {
  assert.equal(
    formatUpdatedAt("2026-12-10T22:10:00.000Z", "en"),
    "Updated 2026-12-10 22:10 UTC.",
  );
  assert.equal(
    formatUpdatedAt("2026-12-10T22:10:00.000Z", "es"),
    "Actualizado 2026-12-10 22:10 UTC.",
  );
});
