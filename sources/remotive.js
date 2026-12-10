import { getJSON, stripHtml } from "../lib/http.js";

export const id = "remotive";

/** Remotive is remote-only by definition, so every posting is remote. */
export async function fetchJobs() {
  const data = await getJSON("https://remotive.com/api/remote-jobs");
  const list = data.jobs ?? [];

  const jobs = list.map((job) => ({
    source: id,
    externalId: String(job.id),
    company: job.company_name ?? "",
    title: String(job.title ?? "").trim(),
    url: job.url ?? "",
    location: job.candidate_required_location ?? "",
    postedAt: job.publication_date ? new Date(job.publication_date).toISOString() : null,
    description: stripHtml(job.description ?? ""),
    remoteHint: true,
  }));

  return { jobs, warnings: [] };
}
