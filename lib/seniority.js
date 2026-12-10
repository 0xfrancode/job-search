import { normalizeText } from "./text.js";

/**
 * Seniority inference. A job board API never tells you the level, so it is
 * derived from two signals, in strict priority order:
 *
 *   1. The title, when it states the level explicitly.
 *   2. The body, only when the title says nothing, by reading the first
 *      "N years" or "N-M years" range it finds.
 *
 * Title beats body on purpose: "Junior Developer" with a boilerplate
 * "5+ years" line in the footer is still a junior role.
 */

const SENIOR_WORDS = [
  "senior",
  "sr",
  "staff",
  "principal",
  "lead",
  "head",
  "director",
  "vp",
  "vice president",
  "chief",
  "manager",
  "architect",
  "president",
  "experienced",
  "ii",
  "iii",
  "iv",
];

const JUNIOR_WORDS = [
  "junior",
  "jr",
  "entry level",
  "entry",
  "trainee",
  "graduate",
  "apprentice",
  "intern",
  "internship",
  "associate",
  "fresher",
  "no experience",
];

const SENIOR_RE = new RegExp(`\\b(${SENIOR_WORDS.join("|")})\\b`);
const JUNIOR_RE = new RegExp(`\\b(${JUNIOR_WORDS.join("|")})\\b`);

const YEARS_RANGE = /\b(\d{1,2})\s+(\d{1,2})\s+years?\b/;
const YEARS_SINGLE = /\b(\d{1,2})\s+years?\b/;

/**
 * @param {string} title
 * @param {string} [description]
 * @returns {"junior" | "senior" | "unspecified"}
 */
export function inferSeniority(title, description = "") {
  const normalizedTitle = normalizeText(title);

  if (SENIOR_RE.test(normalizedTitle)) return "senior";
  if (JUNIOR_RE.test(normalizedTitle)) return "junior";

  const body = normalizeText(description);
  if (!body) return "unspecified";

  const range = body.match(YEARS_RANGE);
  if (range) {
    const low = Math.min(Number(range[1]), Number(range[2]));
    const high = Math.max(Number(range[1]), Number(range[2]));
    if (high <= 3) return "junior";
    if (low >= 4) return "senior";
    return "unspecified";
  }

  const single = body.match(YEARS_SINGLE);
  if (single) {
    const years = Number(single[1]);
    if (years <= 3) return "junior";
    if (years >= 5) return "senior";
  }

  return "unspecified";
}
