# do-it-again

How this repo was built, so it can be rebuilt.

- Plan: D:/projects/hoodwink.ai/docs/superpowers/plans/2026-12-02-mcp-doctor.md
- Spec: D:/projects/hoodwink.ai/docs/superpowers/specs/2026-12-02-mcp-doctor-design.md

## Rebuild

```
mkdir D:/projects/hoodwink-doctor
cd D:/projects/hoodwink-doctor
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

Worktree: `git worktree add ../hoodwink-doctor-rename -b feature/rename-sessiondoctor main`, then `bun install`.

Steps: replace the old names in `src/identity.ts`, `src/doctor.ts` (report heading is `# SessionDoctor report`), `src/doctor.test.ts`, `package.json`, `server.json`, `README.md`, `LISTING.md`; homepage is https://sessiondoctor.com; repo URLs unchanged. `src/package.test.ts` gained tests that fail when "Honest Receipt", "honest-receipt" or "hr.tranzium.com" appear in package.json, server.json, README.md, LICENSE, or the built `dist/server.js` and `dist/cli.js`.

Ran and result:

```
bun test                 97 pass, 0 fail (includes the MCP stdio initialize and tools/list round trip against dist/server.js)
bun x tsc --noEmit       clean
bun run build            dist/server.js and dist/cli.js
bun pm pack --dry-run    6 files: package.json, LICENSE, README.md, dist/cli.js, dist/server.js, server.json
```

Search for leftovers: `git grep -i -E "honest.?receipt|hr\.tranzium|hr-doctor"`. Only the GitHub repo URLs (`hr-doctor`) survive; the repo name is stale and the remote is unchanged.
