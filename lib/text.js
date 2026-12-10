/**
 * Text normalization shared by every rule in this project.
 *
 * Both the seniority and the role-family classifiers work on this shape:
 * lowercase, only [a-z0-9] survives, single spaces. It makes "Jr." and
 * "jr", "Full-Stack" and "full stack", "Entry-Level" and "entry level"
 * collapse into the same tokens, so the regexes stay readable.
 */
export function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function slug(value) {
  return normalizeText(value).replace(/\s+/g, "-");
}
