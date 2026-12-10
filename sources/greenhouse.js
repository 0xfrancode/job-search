import { getJSON, stripHtml } from "../lib/http.js";

export const id = "greenhouse";

/**
 * Greenhouse boards are public per company: no key, no auth, one slug.
 * Add a company by adding its board slug to config/sources.json.
 *
 * `?content=true` multiplies the payload (Stripe alone goes from 0.4 MB to
 * 5.4 MB) but it is the only way to read the years-of-experience line, which is
 * what separates a plain "Software Engineer" from a 1-3 years role. Descriptions
 * are flattened and capped right away, so the stored JSON stays small.
 */
export async function fetchJobs(config) {
  const companies = config.companies ?? [];
  const warnings = [];

  const results = await Promise.allSettled(
    companies.map(async (slug) => {
      const data = await getJSON(
        `https://boards-api.greenhouse.io/v1/boards/${slug}/jobs?content=true`,
        { timeoutMs: 60000 },
      );
      return (data.jobs ?? []).map((job) => ({
        source: id,
        externalId: String(job.id),
        company: job.company_name || slug,
        title: String(job.title ?? "").trim(),
        url: job.absolute_url ?? "",
        location: job.location?.name ?? "",
        postedAt: job.first_published || job.updated_at || null,
        description: stripHtml(job.content ?? ""),
        remoteHint: null,
      }));
    }),
  );

  const jobs = [];
  results.forEach((result, index) => {
    if (result.status === "fulfilled") {
      jobs.push(...result.value);
    } else {
      warnings.push(`greenhouse/${companies[index]}: ${result.reason?.message ?? result.reason}`);
    }
  });

  return { jobs, warnings };
}
