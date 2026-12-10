# job//search

A personal, daily-refreshed list of **remote junior roles** in QA automation, tech support and
software development that someone living in Latin America can actually apply to.

It exists because every job board answers a different question than "what can I apply to today?".
The big boards are dominated by senior roles, and the remote boards rarely say where a role is
allowed to be performed from. This project fetches the same public feeds, then answers that one
question and nothing else.

## How it works

```
GitHub Actions (daily cron)
  -> fetch 8 public, keyless job APIs
  -> normalize every posting to one shape
  -> drop senior / mid-level roles
  -> drop roles restricted to the US, the EU, APAC or MEA
  -> drop onsite roles and non-target role families
  -> dedupe, label, flag what is new
  -> write data/jobs.json
Vercel
  -> serves index.html, styles.css, app.js and data/jobs.json as static files
```

No server, no database, no API keys, and no cost. The page is static; the only thing that changes
daily is one JSON file. Nothing is fetched per visit.

## Quick start

```bash
npm test        # 132 tests, no dependencies to install
npm run ingest  # fetch, filter and write data/jobs.json
npm run serve   # http://localhost:4321
```

Node 20 or newer. There are no runtime dependencies.

## Interface

The page is plain HTML, CSS and one ES module. No framework, no bundler, no build step.

- **Theme.** Follows `prefers-color-scheme` on the first visit, then the reader's own choice wins. The
  header button toggles light and dark; the choice is stored in `localStorage` under
  `job-search:theme` and applied by an inline script before the first paint, so a dark reader never
  sees a white flash.
- **Language.** English and Spanish, stored under `job-search:lang`. The first visit follows
  `navigator.languages`, so a Spanish browser opens in Spanish. Every string lives in
  `lib/i18n.js`; a test fails if the two dictionaries ever diverge.
- **Icon.** `assets/icon-{32,256,180}.png` are resized from the source art and wired as `favicon`
  and `apple-touch-icon`, plus a masthead mark. The source art is a white mark on a black tile, so
  the masthead applies `filter: invert(1)` in the dark theme; otherwise the tile would disappear
  into the background.

## What "junior" means here

A role is listed on the main list only when at least one of these is true:

- the source states the level explicitly (`himalayas` seniority array, `jobicy` job level), or
- the title says it (`junior`, `jr`, `entry level`, `trainee`, `graduate`, `associate`, `intern`), or
- the description states a range of 0–3 years.

Everything else — a plain "Software Engineer" with no level and no years line — is kept out of the
main list and stored separately under `unspecified`. The page has a switch for it, so the honest
list stays honest and the wider list is still one click away.

## What "remote from Latin America" means

The location label is bucketed into `latam`, `worldwide`, `us`, `eu`, `apac`, `mea` or `unknown`.
A remote role restricted to the United States is remote but unusable from Argentina, so it is
dropped. `latam`, `worldwide` and `unknown` are kept. When a source states eligible countries
instead of a location, that list wins, because it is more reliable than a label.

## Sources

| Source | What it gives | Key needed |
| --- | --- | --- |
| Greenhouse | Per-company ATS boards, with descriptions | No |
| Lever | Per-company ATS boards | No |
| Ashby | Per-company ATS boards, with descriptions | No |
| Remotive | Curated remote board | No |
| Remote OK | Large remote board | No (attribution required) |
| Arbeitnow | Mixed board with an explicit `remote` flag | No |
| Himalayas | Explicit seniority and country restrictions | No |
| Jobicy | Explicit job level and geography | No |

Company ATS boards are configured by slug in `config/sources.json`:

```json
"greenhouse": {
  "enabled": true,
  "companies": ["sezzle", "stripe", "coinbase"]
}
```

The slug is the one in the company's careers URL
(`boards-api.greenhouse.io/v1/boards/<slug>/jobs`). A wrong slug produces a warning, never a failed
run.

## Adding a source

1. Create `sources/<name>.js` exporting `id` and `fetchJobs(config)`.
2. Return `{ jobs, warnings }`, where each job has `source`, `externalId`, `company`, `title`,
   `url`, `location`, `postedAt`, `description`, `remoteHint`.
3. Optionally set `seniorityHint` (`junior` / `mid` / `senior`) and `scopeHint` when the source
   states them explicitly — those win over the heuristics.
4. Add one line to `sources/index.js` and enable it in `config/sources.json`.

A source that throws is reported and skipped. One dead board never blanks the digest.

## Filters and their tests

| Module | Rule |
| --- | --- |
| `lib/seniority.js` | Title beats body: "Junior Developer" stays junior even with a boilerplate "5+ years" footer |
| `lib/role-family.js` | QA and support are tested before developer, because "Support Engineer" contains "engineer" |
| `lib/scope.js` | A named country beats the word "remote"; LatAm beats everything |
| `lib/remote.js` | An explicit source flag beats the location string; a city plus country is not remote |
| `lib/dedupe.js` | A country in parentheses is a different opening; "(Contract)" is noise |
| `lib/select.js` | Everything above, assembled in one place |

Each rule is covered by tests that state the rule as a sentence, so a change in behavior fails a
test with the reason written next to it.

## Deployment

1. Push the repository to GitHub.
2. Import it on Vercel as a static project — no build command, no framework preset.
3. The workflow in `.github/workflows/daily-ingest.yml` runs the tests, runs the ingest and commits
   `data/`. It needs `permissions: contents: write`, which is already set.

The cron is `17 10 * * *` UTC, about 07:17 in Argentina. GitHub's scheduled runs are best effort
and can drift by several minutes; that is fine for a daily digest.

To run it by hand, use **Actions → daily-ingest → Run workflow**.

## Data shape

`data/jobs.json`:

```json
{
  "generatedAt": "2026-12-10T17:20:00.000Z",
  "totals": { "fetched": 4319, "junior": 18, "unspecified": 19, "new": 30 },
  "families": { "developer": 32, "tech-support": 5 },
  "jobs": [],
  "unspecified": []
}
```

Each job carries `uid`, `family`, `seniority`, `scope`, `sources`, `firstSeen`, `isNew` and
`postedAt`. `data/history.json` keeps `firstSeen` / `lastSeen` per role and expires entries after
30 days, which is what powers the "new" flag.

## Attribution

Remote OK's API terms require a visible, followed link back to them. The footer links to every
source with `rel="follow"`. Do not remove that section: they suspend API access for sites that
strip it.

## Notes

- Descriptions are flattened to plain text and capped at 4,000 characters. They are used only for
  the years-of-experience heuristic.
- Greenhouse descriptions are requested per company (`?content=true`), which is the heaviest part
  of a run: Stripe alone goes from 0.4 MB to 5.4 MB. It is the only way to read the years line.
- Seniority and geography are heuristics over text. They will make mistakes. The wider list exists
  so a mistake never hides a role entirely.
