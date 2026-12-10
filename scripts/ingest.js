import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ADAPTERS } from "../sources/index.js";
import { selectJobs, splitByLevel, updateHistory } from "../lib/select.js";
import { DEFAULT_SCOPES } from "../lib/scope.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONFIG_PATH = path.join(ROOT, "config", "sources.json");
const DATA_DIR = path.join(ROOT, "data");

async function readJson(file, fallback) {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch {
    return fallback;
  }
}

/**
 * Every enabled adapter is fetched in parallel. A source that throws is reported
 * and skipped, because a single dead board must never blank the whole digest.
 */
async function fetchAll(config) {
  const jobs = [];
  const warnings = [];

  const active = Object.entries(ADAPTERS).filter(
    ([id, adapter]) => adapter && config[id]?.enabled === true,
  );

  const results = await Promise.allSettled(
    active.map(async ([id, adapter]) => {
      const result = await adapter.fetchJobs(config[id] ?? {});
      return { id, jobs: result.jobs ?? [], warnings: result.warnings ?? [] };
    }),
  );

  results.forEach((result, index) => {
    const id = active[index][0];
    if (result.status === "fulfilled") {
      jobs.push(...result.value.jobs);
      warnings.push(...result.value.warnings);
      console.log(`  ${id.padEnd(12)} ${String(result.value.jobs.length).padStart(5)} jobs`);
    } else {
      warnings.push(`${id}: ${result.reason?.message ?? result.reason}`);
      console.log(`  ${id.padEnd(12)} FAILED`);
    }
  });

  return { jobs, warnings, scanned: active.length };
}

function groupCounts(jobs, key) {
  const counts = {};
  for (const job of jobs) counts[job[key]] = (counts[job[key]] ?? 0) + 1;
  return counts;
}

async function main() {
  const config = await readJson(CONFIG_PATH, null);
  if (!config) {
    console.error(`Missing or invalid ${CONFIG_PATH}`);
    process.exit(1);
  }

  console.log("Fetching sources:");
  const { jobs: raw, warnings, scanned } = await fetchAll(config);

  const selection = config.selection ?? {};
  const selected = selectJobs(raw, { scopes: selection.scopes ?? DEFAULT_SCOPES });

  const historyPath = path.join(DATA_DIR, "history.json");
  const previousHistory = await readJson(historyPath, {});
  const { jobs: tracked, history } = updateHistory(selected, previousHistory, new Date());
  const { junior, unspecified } = splitByLevel(tracked);

  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(
    path.join(DATA_DIR, "jobs.json"),
    `${JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        totals: {
          fetched: raw.length,
          sources: scanned,
          junior: junior.length,
          unspecified: unspecified.length,
          new: tracked.filter((job) => job.isNew).length,
        },
        families: groupCounts(tracked, "family"),
        jobs: junior,
        unspecified,
      },
      null,
      2,
    )}\n`,
  );
  await writeFile(historyPath, `${JSON.stringify(history, null, 2)}\n`);

  if (warnings.length > 0) {
    console.log("\nWarnings:");
    for (const warning of warnings) console.log(`  - ${warning}`);
  }

  console.log(
    `\n${raw.length} fetched -> ${junior.length} junior + ${unspecified.length} unstated level (${tracked.filter((job) => job.isNew).length} new)`,
  );
  console.log(`Families: ${JSON.stringify(groupCounts(tracked, "family"))}`);
  console.log(`Written: data/jobs.json, data/history.json`);
}

if (!existsSync(DATA_DIR)) await mkdir(DATA_DIR, { recursive: true });
await main();
