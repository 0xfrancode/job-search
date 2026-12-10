import * as greenhouse from "./greenhouse.js";
import * as lever from "./lever.js";
import * as ashby from "./ashby.js";
import * as remotive from "./remotive.js";
import * as remoteok from "./remoteok.js";
import * as arbeitnow from "./arbeitnow.js";
import * as himalayas from "./himalayas.js";
import * as jobicy from "./jobicy.js";

/**
 * Adapter registry.
 *
 * Adding a site is two steps: create sources/<name>.js exporting `id` and
 * `fetchJobs(config)`, then add one line here. Nothing else in the pipeline
 * changes — the ingest script only knows this list.
 *
 * Contract for fetchJobs(config):
 *   => { jobs: NormalizedJob[], warnings: string[] }
 * A source that throws is reported and skipped; it never aborts the run.
 *
 * A normalized job carries `source`, `externalId`, `company`, `title`, `url`,
 * `location`, `postedAt`, `description`, `remoteHint` (true/false/null), and
 * optionally `seniorityHint` and `scopeHint` when the source states the level or
 * the eligible countries explicitly.
 */
export const ADAPTERS = {
  greenhouse,
  lever,
  ashby,
  remotive,
  remoteok,
  arbeitnow,
  himalayas,
  jobicy,
};

export function adapterIds() {
  return Object.keys(ADAPTERS);
}
