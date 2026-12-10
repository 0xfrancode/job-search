import { getJSON, stripHtml } from "../lib/http.js";
import { scopeFromCountries } from "../lib/scope.js";

export const id = "himalayas";

/**
 * Himalayas is one of the few boards that states the level explicitly, in a
 * `seniority` array. That is far better evidence than a title keyword, so it is
 * passed through as a hint and wins over the title heuristic.
 *
 * It also states `locationRestrictions` as a country list, which is the only
 * honest way to know whether a remote role is reachable from Argentina.
 *
 * The API pages 20 at a time through an opaque cursor, so pages are fetched
 * sequentially: a cursor cannot be guessed.
 */

const SENIORITY_MAP = {
  "entry-level": "junior",
  entry: "junior",
  junior: "junior",
  "mid-level": "mid",
  mid: "mid",
  intermediate: "mid",
  senior: "senior",
  staff: "senior",
  lead: "senior",
  principal: "senior",
  director: "senior",
  executive: "senior",
};

function mapSeniority(seniority) {
  const list = Array.isArray(seniority) ? seniority : [seniority];
  const mapped = list
    .map((value) => SENIORITY_MAP[String(value ?? "").trim().toLowerCase()])
    .filter(Boolean);

  if (mapped.includes("junior")) return "junior";
  if (mapped.includes("senior")) return "senior";
  if (mapped.includes("mid")) return "mid";
  return null;
}

function toIsoDate(value) {
  if (!value) return null;
  const number = Number(value);
  if (Number.isFinite(number) && number > 0) {
    return new Date(number > 1e11 ? number : number * 1000).toISOString();
  }
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : new Date(parsed).toISOString();
}

export async function fetchJobs(config) {
  const pages = Math.max(1, Math.min(Number(config.pages ?? 5), 20));
  const jobs = [];
  const warnings = [];

  let cursor = null;
  for (let page = 0; page < pages; page += 1) {
    const url = new URL("https://himalayas.app/jobs/api");
    if (cursor) url.searchParams.set("cursor", cursor);

    let data;
    try {
      data = await getJSON(url.toString());
    } catch (error) {
      warnings.push(`himalayas page ${page + 1}: ${error.message}`);
      break;
    }

    const list = data.jobs ?? [];
    jobs.push(
      ...list.map((job) => ({
        source: id,
        externalId: String(job.guid ?? job.applicationLink ?? job.title),
        company: job.companyName ?? "",
        title: String(job.title ?? "").trim(),
        url: job.applicationLink ?? job.guid ?? "",
        location: (job.locationRestrictions ?? []).join(", "),
        postedAt: toIsoDate(job.pubDate),
        description: stripHtml(job.description ?? job.excerpt ?? ""),
        remoteHint: true,
        seniorityHint: mapSeniority(job.seniority),
        scopeHint: scopeFromCountries(job.locationRestrictions),
      })),
    );

    cursor = data.nextCursor;
    if (!cursor || list.length === 0) break;
  }

  return { jobs, warnings };
}
