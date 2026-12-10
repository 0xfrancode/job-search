import { getJSON, stripHtml } from "../lib/http.js";
import { scopeFromCountries } from "../lib/scope.js";

export const id = "jobicy";

/**
 * Jobicy publishes an explicit `jobLevel` and the countries a role is open to
 * (`jobGeo`), both of which are more reliable than a title guess.
 *
 * The pool leans senior, which is exactly why the explicit level matters: the
 * handful of entry-level roles are invisible to keyword matching.
 */
export async function fetchJobs(config) {
  const count = Math.max(1, Math.min(Number(config.count ?? 100), 100));
  const data = await getJSON(`https://jobicy.com/api/v2/remote-jobs?count=${count}`);
  const list = data.jobs ?? [];

  const jobs = list.map((job) => {
    const level = String(job.jobLevel ?? "").toLowerCase();
    const seniorityHint = /junior|entry/.test(level)
      ? "junior"
      : /senior|director|executive|lead|principal|staff/.test(level)
        ? "senior"
        : null;

    return {
      source: id,
      externalId: String(job.id ?? job.jobSlug ?? job.url),
      company: job.companyName ?? "",
      title: String(job.jobTitle ?? "").trim(),
      url: job.url ?? "",
      location: job.jobGeo ?? "",
      postedAt: job.pubDate ? new Date(job.pubDate).toISOString() : null,
      description: stripHtml(job.jobDescription ?? job.jobExcerpt ?? ""),
      remoteHint: true,
      seniorityHint,
      scopeHint: scopeFromCountries(job.jobGeo ? String(job.jobGeo).split(",") : []),
    };
  });

  return { jobs, warnings: [] };
}
