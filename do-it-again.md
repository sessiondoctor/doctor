# do-it-again

How this repo was built, so it can be rebuilt.

- Plan: D:/projects/sessiondoctor-api/docs/superpowers/plans/2026-12-02-mcp-doctor.md
- Spec: D:/projects/sessiondoctor-api/docs/superpowers/specs/2026-12-02-mcp-doctor-design.md

## Rebuild

```
mkdir D:/projects/sessiondoctor-doctor
cd D:/projects/sessiondoctor-doctor
git init -b main
git checkout -b feature/doctor
bun add @modelcontextprotocol/sdk zod
bun add -d typescript bun-types
```

Then one commit per plan task: types and walk, secrets and hidden, mcp and permissions, outbound and defaults and records, runner and CLI, server and README and dogfood.

## Verify

```
bun test
bun x tsc --noEmit
bun src/cli.ts <dir>
```

## Dogfood again

Run `bun src/cli.ts D:/projects/<folder> --json` for each folder (never inside folders holding client or private work), count findings per id, and hand-check each finding against the folder's own files. Results are in DOGFOOD.md.

## Notes

- bun only. Python is unavailable on this machine.
- Local only: no registry publish, no runtime network calls.
- Heredocs that contain some escape sequences failed in the Bash tool here; files were written with the Write tool.

## Package build

```
bun run build
bun pm pack --dry-run
```

See LISTING.md for provisional names, packaging status, and the pre-publish checklist. Never run npm publish or mcp-publisher without the owner.

## Rename to SessionDoctor (feature/rename-sessiondoctor)

Worktree: `git worktree add ../sessiondoctor-doctor-rename -b feature/rename-sessiondoctor main`, then `bun install`.

Steps: replace the old names in `src/identity.ts`, `src/doctor.ts` (report heading is `# SessionDoctor report`), `src/doctor.test.ts`, `package.json`, `server.json`, `README.md`, `LISTING.md`; homepage is https://sessiondoctor.com; repo URLs at that time unchanged (see the folder rename section below). `src/package.test.ts` gained tests that fail when "Honest Receipt", "honest-receipt" or "hr.tranzium.com" appear in package.json, server.json, README.md, LICENSE, or the built `dist/server.js` and `dist/cli.js`.

Ran and result:

```
bun test                 97 pass, 0 fail (includes the MCP stdio initialize and tools/list round trip against dist/server.js)
bun x tsc --noEmit       clean
bun run build            dist/server.js and dist/cli.js
bun pm pack --dry-run    6 files: package.json, LICENSE, README.md, dist/cli.js, dist/server.js, server.json
```

Search for leftovers: `git grep -i -E "honest.?receipt|hr[.]tranzium"`. None survive.

## Folder and repo rename (feature/folder-rename)

Worktree: `git worktree add ../sessiondoctor-doctor-names -b feature/folder-rename main`.

Current names: local folders sessiondoctor-doctor, sessiondoctor-intake, sessiondoctor-website, sessiondoctor-api (control plane). GitHub org sessiondoctor, repos doctor, intake, website. Clone: `git clone https://github.com/sessiondoctor/doctor`, then `cd doctor`.

Steps: replaced the old repo and folder names in package.json, server.json, README.md, LISTING.md, DOGFOOD.md, do-it-again.md, bun.lock. `src/package.test.ts` now also fails when the old repo or folder names appear in package.json, server.json, README.md, LICENSE, or the built bundles (patterns are assembled from parts so the test file does not trip itself).

## Gap review: Coverage section (feature/gap-review)

Spec: sessiondoctor-website/docs/superpowers/specs/2026-12-20-doctor-gap-review-design.md.

Worktree: `git worktree add ../sessiondoctor-doctor-gaps -b feature/gap-review main`, then `bun install`.

Built:
- `src/coverage.ts`: pure rule table AREAS (one row per area: id, question, strong words, weak words, packs, optional signal and contradiction), assess, reviewCoverage, interviewLink, coverageLines. Adding an area is adding a row.
- Statuses: found (strong words, or a hook or settings signal), unclear (weak words only, a contradiction, or rule files writable by the agent), not found. Only instruction files are read for words. Lines are cut at 2000 characters before matching.
- rule_changes reads settings: a deny entry for Edit or Write on the rules files is found, a broad Write or Edit allow with no such deny is unclear, else words.
- `src/doctor.ts`: Report.gaps, a Coverage section after the findings and before Checked. `src/identity.ts`: SITE_URL and INTERVIEW_URL.
- Interview links carry only gap ids from the table and a pack id when the area maps to exactly one pack. No area maps to exactly one pack today, so no pack is sent yet.
- `--json` and the MCP tool result gain `gaps` ({ reviewed, items, link }); other fields and exit codes are unchanged.
- `src/coverage.test.ts`: per-status fixtures per area, signals, links, hostile folder, json additivity, determinism.

Verify: `bun test`, `bun x tsc --noEmit`, `bun run build`, `bun pm pack --dry-run`, `bun dist/cli.js <folder>` and `--json`.
Version bump to 0.2.0 is a separate final commit (package.json, server.json twice, src/identity.ts, README.md, LISTING.md).

## Bump the version (one command)

Places and rules live in `scripts/places.ts` (one list: package.json, server.json twice, src/identity.ts, README.md pins, LISTING.md pins). Pins in docs stay on purpose: the doctor flags unpinned launches.

1. Plan: `bun scripts/bump.ts 0.2.1` (dry-run, writes nothing; shows replacements per file).
2. Apply: `bun scripts/bump.ts 0.2.1 --apply` (or `bun run bump 0.2.1 --apply`). Fails if a place has an unexpected count or the version is not plain x.y.z and greater than the current one.
3. Verify: `bun test` (`scripts/bump.test.ts` fails when any place disagrees with package.json), `bun x tsc --noEmit`, `bun run build`, `bun pm pack --dry-run` (the scripts folder must not appear).
4. Commit the bump on its own, then the owner runs `npm publish`.
5. Site step after the owner publishes: in the website repo, the assistant edits DOCTOR_VERSION in `site.config.ts` and the same value in `test/site.test.ts`, then runs that repo tests and rebuilds.

## Interview rule fixture (0.2.2)

`src/fixtures/interview-rules.json` holds every rule sentence the interview can write, per gap and pack. `src/coverage.test.ts` asserts each is words found for its gap, so the review loop closes. The doctor has no import from the interview repo; the file is a static copy.

Regenerate when the interview changes its rule wording:
1. In a scratch folder, write a Bun script that imports (read only) `GAPS_OF` from sessiondoctor-intake/src/packs/gapmap, `PACKS` from src/packs/index, `compileFor` from src/packs/compile and `rulesOf` from src/packs/rulemap.
2. For each pack, gap and question id in `GAPS_OF`, compile with each option value of the question (blank and a sample value for text and number questions, alone and with the detail answers filled), keep rules whose id is in `rulesOf(pack, question)`.
3. Dedupe by gap and sentence, collect the packs, write `[{ gap, packs, sentence }]` as JSON with tabs and CRLF.
4. `bun test`. A sentence that is not found means widen the matching word list in `src/coverage.ts` (stems and phrases, never a copy of the sentence) and add a rewording to the tests.

## Glama build values (fix/glama-listing, 2026-12-31)

Values and clicks: SUBMIT.md, step 7. No Dockerfile in the repo: the Glama admin page takes fields and makes its own.

Tested in a fresh clone in a scratch folder:
1. `bun install --frozen-lockfile`, `bun run build` with bun 1.4.2.
2. `node dist/server.js` on Node 24.24.0 and 26.15.1 (Windows), with the SDK client: initialize, tools/list, one `doctor` call on a folder with an unpinned server.
3. The same calls on Node 24.24.0 through `mcp-proxy` 6.11.9, which Glama images use.

All passed. Not tested: the Linux image and `npm install -g bun@1.4.2` (no Docker here). The Deploy test on Glama covers both.
