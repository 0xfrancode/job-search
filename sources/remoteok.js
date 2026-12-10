import { getJSON, stripHtml } from "../lib/http.js";

export const id = "remoteok";

/**
 * RemoteOK returns a bare array whose first element is a legal notice, not a job.
 * We filter on `id` to drop it.
 *
 * Their API terms require a visible, followed link back to RemoteOK. The UI
 * renders that attribution in the footer and in each RemoteOK card. Do not
 * remove it: they suspend API access for sites that strip it.
 */
export async function fetchJobs() {
  const data = await getJSON("https://remoteok.com/api");
  const list = Array.isArray(data) ? data.filter((item) => item && item.id) : [];

  const jobs = list.map((job) => ({
    source: id,
    externalId: String(job.id),
    company: job.company ?? "",
    title: String(job.position ?? "").trim(),
    url: job.url ?? job.apply_url ?? "",
    location: job.location ?? "Remote",
    postedAt: job.date ? new Date(job.date).toISOString() : null,
    description: stripHtml(job.description ?? ""),
    remoteHint: true,
  }));

  return { jobs, warnings: [] };
}
