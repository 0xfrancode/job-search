import { dedupeJobs, dedupeKey } from "./dedupe.js";
import { inferRoleFamily } from "./role-family.js";
import { inferSeniority } from "./seniority.js";
import { isRemote } from "./remote.js";
import { inferScope, isEligibleScope, DEFAULT_SCOPES } from "./scope.js";

const HISTORY_TTL_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Turns raw normalized postings into the digest the page shows: deduped,
 * labelled, and cut down to roles a junior can apply to.
 *
 * Senior and mid-level roles are dropped outright. Roles with no stated level
 * survive, because on an ATS board a bare "Software Engineer" is often open to
 * 1-3 years; the page lists them separately so the honest junior list stays
 * honest and the wider list is still one click away.
 *
 * `scopes` is the set of regions the reader can be hired from. A remote role
 * restricted to the US or the EU is remote but unusable, so it is dropped.
 */
export function selectJobs(jobs, { scopes = DEFAULT_SCOPES } = {}) {
  const labelled = dedupeJobs(jobs).map((job) => ({
    ...job,
    uid: dedupeKey(job),
    family: inferRoleFamily(job.title),
    seniority: job.seniorityHint ?? inferSeniority(job.title, job.description),
    scope: job.scopeHint ?? inferScope(job.location),
  }));

  return labelled
    .filter((job) => job.family !== null)
    .filter((job) => job.seniority === "junior" || job.seniority === "unspecified")
    .filter((job) => isRemote(job))
    .filter((job) => isEligibleScope(job.scope, scopes))
    .sort(compareJobs);
}

/** @returns {{ junior: object[], unspecified: object[] }} */
export function splitByLevel(jobs) {
  return {
    junior: jobs.filter((job) => job.seniority === "junior"),
    unspecified: jobs.filter((job) => job.seniority === "unspecified"),
  };
}

function compareJobs(a, b) {
  if (a.seniority !== b.seniority) return a.seniority === "junior" ? -1 : 1;

  const aTime = a.postedAt ? Date.parse(a.postedAt) : 0;
  const bTime = b.postedAt ? Date.parse(b.postedAt) : 0;
  if (aTime !== bTime) return bTime - aTime;

  return a.company.localeCompare(b.company);
}

/**
 * Persists when each role was first and last seen, so the page can flag what is
 * new today. Only the keys currently present are refreshed; the rest expire
 * after 30 days so the file does not grow forever.
 */
export function updateHistory(jobs, previousHistory = {}, now = new Date()) {
  const stamp = now.toISOString();
  const cutoff = now.getTime() - HISTORY_TTL_DAYS * DAY_MS;

  const history = {};
  for (const [key, entry] of Object.entries(previousHistory)) {
    if (Date.parse(entry.lastSeen) >= cutoff) history[key] = entry;
  }

  const out = jobs.map((job) => {
    const known = history[job.uid];
    history[job.uid] = {
      firstSeen: known?.firstSeen ?? stamp,
      lastSeen: stamp,
    };
    return {
      ...job,
      firstSeen: history[job.uid].firstSeen,
      isNew: !known,
    };
  });

  return { jobs: out, history };
}
