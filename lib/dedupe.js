import { normalizeText, slug } from "./text.js";
import { mentionsRegion } from "./scope.js";

/**
 * The same opening shows up on several boards with slightly different titles:
 * "Junior Software Engineer (Argentina)" on Greenhouse and
 * "Junior Software Engineer - Remote" on a remote board are the same job.
 *
 * The key drops parentheticals, punctuation and location noise from the title,
 * then joins it to the company. It is a heuristic, and it is deliberately
 * conservative: when in doubt it keeps two records instead of merging wrong.
 */

const LOCATION_NOISE = /\b(remote|worldwide|anywhere|global|wfh)\b/g;

/**
 * A parenthetical or bracketed group is dropped as noise unless it names a
 * country or region: "Junior Engineer (Argentina)" and "Junior Engineer
 * (Brazil)" are two openings, while "(Contract)" is the same job.
 */
function coreTitle(title) {
  return String(title ?? "")
    .replace(/\(([^)]*)\)/g, (_, inner) => (mentionsRegion(inner) ? ` ${inner} ` : " "))
    .replace(/\[([^\]]*)\]/g, (_, inner) => (mentionsRegion(inner) ? ` ${inner} ` : " "));
}

export function dedupeKey(job) {
  const base = normalizeText(coreTitle(job.title))
    .replace(LOCATION_NOISE, " ")
    .replace(/\s+/g, " ")
    .trim();

  return `${slug(job.company)}|${base}`;
}

function descriptionLength(job) {
  return job.description ? job.description.length : 0;
}

function earliestPosting(a, b) {
  if (!a) return b ?? null;
  if (!b) return a;
  return new Date(a) <= new Date(b) ? a : b;
}

/**
 * @param {Array<object>} jobs
 * @returns {Array<object>} one record per unique company+title, with a merged
 *   `sources` array, the richest description, and the earliest posting date.
 */
export function dedupeJobs(jobs) {
  const byKey = new Map();

  for (const job of jobs) {
    const key = dedupeKey(job);
    const existing = byKey.get(key);

    if (!existing) {
      byKey.set(key, { ...job, sources: [job.source] });
      continue;
    }

    const winner = descriptionLength(job) > descriptionLength(existing) ? job : existing;

    byKey.set(key, {
      ...existing,
      ...winner,
      sources: [...new Set([...existing.sources, job.source])],
      postedAt: earliestPosting(existing.postedAt, job.postedAt),
    });
  }

  return [...byKey.values()];
}
