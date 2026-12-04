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
