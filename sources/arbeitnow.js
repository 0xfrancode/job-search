import { getJSON, stripHtml } from "../lib/http.js";

export const id = "arbeitnow";

/**
 * Arbeitnow is a free job-board API with a mixed pool (a lot of German onsite
 * roles). It ships an explicit `remote` boolean, which we trust over the
 * location label.
 */
export async function fetchJobs() {
  const data = await getJSON("https://www.arbeitnow.com/api/job-board-api");
  const list = data.data ?? [];

  const jobs = list.map((job) => ({
    source: id,
    externalId: job.slug ?? "",
    company: job.company_name ?? "",
    title: String(job.title ?? "").trim(),
    url: job.url ?? "",
    location: job.location ?? "",
    postedAt: job.created_at ? new Date(job.created_at * 1000).toISOString() : null,
    description: stripHtml(job.description ?? ""),
    remoteHint: typeof job.remote === "boolean" ? job.remote : null,
  }));

  return { jobs, warnings: [] };
}
