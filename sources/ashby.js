import { getJSON, stripHtml } from "../lib/http.js";

export const id = "ashby";

/**
 * Ashby exposes a public posting API per organisation.
 *
 * Warning baked into this adapter: `isRemote` is unreliable (it is true for
 * hybrid onsite roles), so `workplaceType` is the only trusted remote signal.
 */
export async function fetchJobs(config) {
  const companies = config.companies ?? [];
  const warnings = [];

  const results = await Promise.allSettled(
    companies.map(async (slug) => {
      const data = await getJSON(`https://api.ashbyhq.com/posting-api/job-board/${slug}`);
      const list = data.jobs ?? [];

      return list
        .filter((job) => job.isListed !== false)
        .map((job) => ({
          source: id,
          externalId: String(job.id),
          company: slug,
          title: String(job.title ?? "").trim(),
          url: job.jobUrl ?? "",
          location: job.location ?? "",
          postedAt: job.publishedAt ?? null,
          description: stripHtml(job.descriptionPlain ?? job.descriptionHtml ?? ""),
          remoteHint:
            job.workplaceType === "Remote"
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
      warnings.push(`ashby/${companies[index]}: ${result.reason?.message ?? result.reason}`);
    }
  });

  return { jobs, warnings };
}
