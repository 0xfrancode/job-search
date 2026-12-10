import { getJSON, stripHtml } from "../lib/http.js";

export const id = "lever";

/**
 * Lever's postings endpoint returns a bare array per company slug.
 * Title lives in `text`, not `title`.
 */
export async function fetchJobs(config) {
  const companies = config.companies ?? [];
  const warnings = [];

  const results = await Promise.allSettled(
    companies.map(async (slug) => {
      const data = await getJSON(`https://api.lever.co/v0/postings/${slug}?mode=json`);
      if (!Array.isArray(data)) return [];
      return data.map((job) => ({
        source: id,
        externalId: String(job.id),
        company: slug,
        title: String(job.text ?? "").trim(),
        url: job.hostedUrl ?? job.applyUrl ?? "",
        location: job.categories?.location ?? "",
        postedAt: job.createdAt ? new Date(job.createdAt).toISOString() : null,
        description: stripHtml(job.descriptionPlain ?? job.description ?? ""),
        remoteHint:
          job.workplaceType === "remote"
            ? true
            : job.workplaceType
              ? false
              : null,
      }));
    }),
  );

  const jobs = [];
  results.forEach((result, index) => {
    if (result.status === "fulfilled") {
      jobs.push(...result.value);
    } else {
      warnings.push(`lever/${companies[index]}: ${result.reason?.message ?? result.reason}`);
    }
  });

  return { jobs, warnings };
}
