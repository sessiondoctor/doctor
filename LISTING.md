# LISTING

Prepared for directory listings. Nothing is published. Branch: feature/listing-metadata. Source research: D:/projects/hoodwink.ai/reports/mcp-directory-listing-research.md (sections cited as "research").

## Provisional until the name is decided

Every identifier below carries the provisional name. A rename is one code file (`src/identity.ts`, constant `NAME`) plus the text files in this list. `src/package.test.ts` fails when `package.json`, `server.json`, and `src/identity.ts` disagree, so a half rename is caught.

| Identifier | Value | Where |
|---|---|---|
| Product and bin name | agent-doctor | `src/identity.ts` (NAME), `package.json` bin, README |
| npm package | @tranzium/agent-doctor | `package.json` name, `server.json` packages[0].identifier, README snippets, tests |
| MCP registry name | io.github.tranzium/agent-doctor | `package.json` mcpName, `server.json` name |
| Server name reported over MCP | agent-doctor | `src/identity.ts` (NAME) |
| Display titles | "Agent setup doctor" (tool), "Agent Doctor" (registry) | `src/server.ts`, `server.json` |
| npm scope @tranzium | UNCONFIRMED | owner confirms the scope exists and is owned; the npm search API for the scope returned zero results (inconclusive); package name @tranzium/agent-doctor returned 404 (free) |
| Repository URL | https://github.com/tranzium/hr-doctor | `package.json`, `server.json`; the repo name `hr-doctor` may also change |
| Homepage | https://hr.tranzium.com | `package.json`, `server.json` websiteUrl; confirm it is live |
| Report heading "MCP Doctor report" | existing text, not renamed | report formatter in `src/`; decide with the name |

Rename steps: change `NAME` in `src/identity.ts`; search the repo for the old name (`package.json`, `server.json`, `README.md`, `LISTING.md`; test expectations derive from NAME); run `bun test`.

## Packaging status

- Build: `bun run build` bundles `src/server.ts` and `src/cli.ts` to `dist/` with `bun build --target node` and a `#!/usr/bin/env node` banner passed from the package.json script (Git Bash rewrites that banner into a Windows path, so run the script, not the raw command).
- Verified: the built `dist/server.js` answers MCP initialize and tools/list over stdio when started with bun (`src/package.test.ts`).
- NOT verified: running the bundle under real Node. This machine does not use node. Check where node exists:
  `npx -y @modelcontextprotocol/inspector node dist/server.js` and list tools (or `node dist/server.js` and confirm it waits on stdin).
- Risk to check under Node: bun compiles `import.meta.main` into `__require.main == __require.module`, where `__require` comes from `createRequire(import.meta.url)`. Under Node that comparison should be `undefined == undefined` (true), so the server starts; this is reasoning, not a test. If the server exits at once under Node, this is the cause.
- engines: `"node": ">=18"` is the floor in the installed MCP SDK (1.32.2) package.json. The floor the bundle itself needs was not tested. TODO: confirm on Node 18 and Node 20 and raise `engines` if the bundle needs more.
- `dependencies` still lists the SDK and zod although the bundle inlines them (research: harmless, npx downloads them for nothing). Left as is; move to devDependencies after a clean-machine test.
- bin points at the server (`dist/server.js`). `dist/cli.js` ships but has no bin; add a second bin if wanted.
- Package contents (`bun pm pack --dry-run`): `package.json`, `README.md`, `dist/cli.js`, `dist/server.js`, `server.json`. 5 files, 0.78 MB unpacked. `DOGFOOD.md`, `do-it-again.md`, `src/`, tests, fixtures do not ship (files whitelist). A LICENSE file is added to `files` in the license steps below.
- Registry manifest: `server.json` checked offline against the schema fetched from https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json (required fields, max lengths, name pattern, no extra fields). Not a full JSON Schema run (no validator installed; bun only). Description is 96 characters (limit 100). `runtimeHint` "npx" is in the schema examples. No environment variables or arguments are needed, so none are declared.
- Not done: npm provenance, SHA-256 of the tarball for release notes (compute after the real pack).

## License: steps to apply Apache-2.0 on approval

Not applied. No LICENSE file and no license field exist yet.

1. Add `LICENSE` at the repo root with the unmodified Apache License 2.0 text from https://www.apache.org/licenses/LICENSE-2.0.txt. Copyright line for the appendix, if used: `Copyright 2026 Tranzium Inc`.
2. `package.json`: add `"license": "Apache-2.0"` and add `"LICENSE"` to `files`.
3. `src/package.test.ts`: the test "package.json" currently asserts `pkg.license` is undefined; change it to `"Apache-2.0"` and add a check that the `LICENSE` file exists.
4. `server.json`: nothing. The registry schema has no license field (ServerDetail properties: $schema, _meta, description, icons, name, packages, remotes, repository, title, version, websiteUrl).
5. README: add a `## License` section linking `LICENSE`. Optional badge line: `[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)`.
6. Optional NOTICE file (Apache-2.0 allows one; not required).
7. Check dependency licenses first (the SDK is MIT per its package.json; zod, bun-types, typescript not checked). Only the SDK and zod are inlined in the shipped bundle.
8. Commit as its own change; re-run the tests; this changes package contents, so it must land before the first publish.

## Listing copy

Check wording before the first publish: registry metadata is immutable per version. Name-dependent values use the provisional name above.

- Short description (96 characters, limit 100): `Local MCP server: scans an agent setup folder for seven safety gaps. Reads files, sends nothing.`
- Long description:

> agent-doctor is a local stdio MCP server with one tool, `doctor(path)`. It reads the instruction, MCP config, settings, hook and script files in a folder on your machine and returns a report of findings in seven areas: secrets, hidden Unicode characters, MCP server launch problems (unpinned, plain http, inline secrets), wildcard permissions and bypass defaults, outbound actions with no approval hook or wording, missing safe-default wording, and missing records wording. It makes no network calls, uses no LLM, and has no telemetry. Every report lists what it did not check, and an empty report is not proof of safety. Three of the seven checks are text matches and report hints, not proof. Version 0.1.0 is early software.

- Honest scope text (verbatim near the install snippet):

> Reads files in the folder you point it at, on your machine. Sends nothing anywhere: no network calls, no LLM, no telemetry. Checks seven things only and lists what it did not check in every report. It does not scan files outside the folder, runtime behavior, network behavior, RAG or database quality, or sub-agent delegation. An empty report is not proof of safety. It is not a security guarantee.

- Tags: mcp, security, audit, agents, claude-code, local, stdio, config-scanner, privacy
- Category: Security (first), Developer Tools (second)
- Install snippet (`.mcp.json` style, exact version):

```json
{
	"mcpServers": {
		"agent-doctor": {
			"command": "npx",
			"args": ["-y", "@tranzium/agent-doctor@0.1.0"]
		}
	}
}
```

- Claude Code: `claude mcp add agent-doctor -- npx -y @tranzium/agent-doctor@0.1.0`
- bunx variant: `"command": "bunx", "args": ["@tranzium/agent-doctor@0.1.0"]`
- Cursor deeplink (valid only after the package is published; format from research source S25, unverified today):
  `cursor://anysphere.cursor-deeplink/mcp/install?name=agent-doctor&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsIkB0cmFueml1bS9hZ2VudC1kb2N0b3JAMC4xLjAiXX0=`
- Tool facts for forms that ask: one tool `doctor`, input `path` (string), read-only, non-destructive, idempotent, closed-world (annotations set in `src/server.ts`). Transport stdio. No auth. No environment variables.

### Per directory fields

1. Official MCP Registry (priority 1). No form. Needs: published npm package, `server.json` (done), `mcpName` in package.json (done), GitHub login as tranzium. Fields: name `io.github.tranzium/agent-doctor`, description (short, above), repository, version, package entry. Immutable per version.
2. Glama (priority 2). Form at glama.ai/mcp/servers, "Add MCP Server": repository URL https://github.com/tranzium/hr-doctor, name, short description (above). The repo needs a recognized license (blocked until chosen), a README (done), and `glama.json` in the root (schema contents unverified: fetch the current format from glama.ai before adding; typically maintainer GitHub usernames). Glama builds from a Dockerfile or infers one; no Dockerfile was made. Scans: license, security, health, tool quality; the annotations help the tool score.
3. awesome-mcp-servers (priority 3, after Glama). Pull request against github.com/punkpeye/awesome-mcp-servers. One line under the Security category, alphabetical, with the legend icons the list uses (copy them from neighbouring entries; not typed here to keep this file ASCII). Line text: `[tranzium/hr-doctor](https://github.com/tranzium/hr-doctor) - Local MCP server that scans an agent setup folder for seven safety gaps. Reads files, sends nothing.`
   PR title: `Add agent-doctor`. PR body:
   > Adds agent-doctor: a local stdio MCP server with one read-only tool that scans an agent setup folder for secrets, hidden characters, unpinned MCP servers, wildcard permissions, unapproved outbound actions, and missing safe-default and records wording. No network, no telemetry.
   >
   > Glama listing: PASTE THE GLAMA SERVER URL OR BADGE HERE

   The Glama backlink is required by the list rules, so open the PR only after the Glama page exists.
4. Anthropic plugin directory (priority 4, extra work). Needs `.claude-plugin/plugin.json`, a README of 40+ words (done), a license, and a pinned launcher `.mcp.json` (the snippet above). Submit at claude.ai/directory/manage, "Submit new", "Plugin bundle". Expect a reviewer hold even when pinned. No plugin manifest was created.
5. Cursor, Cline, mcp.so, others (optional, research priority 6 and later). Cursor: deeplink above on the site and README; directory submission host unverified. Cline: issue template at github.com/cline/mcp-marketplace (needs a 400x400 PNG logo, which does not exist). mcp.so: mcp.so/submit takes repo URL, name, type; paid path $39 per research.

## Pre-publish checklist (in order)

- [ ] License chosen and applied (steps above); Glama and the plugin route need it
- [ ] npm scope @tranzium confirmed (npm website or `npm access`; owner)
- [ ] Product name decided; rename done (provisional table above); repo name decided
- [ ] https://hr.tranzium.com is live (homepage and websiteUrl)
- [ ] Copy final: description, long description, README. Registry and npm metadata are immutable per version and a fix needs a new version, which is the owner's call
- [ ] README: remove the "Status: pre-release ... not published yet" line at publish time
- [ ] `engines` floor confirmed under real Node (see Packaging status); bundle run under Node
- [ ] Clean tree on main after merge; `bun test` and `bun x tsc --noEmit` pass; `bun run build`; `bun pm pack --dry-run` lists the 5 expected files (6 with LICENSE)
- [ ] npm login (owner, interactive; 2FA)
- [ ] Publish the package: `bun publish --access public` (runs `prepublishOnly`; whether bun can attach provenance is unverified). The package must be live on npm before the registry step
- [ ] Install mcp-publisher (release from github.com/modelcontextprotocol/registry; not installed here)
- [ ] `mcp-publisher login github` (device flow; GitHub account tranzium owns the `io.github.tranzium/*` namespace)
- [ ] `mcp-publisher publish` from the repo root (reads `server.json`)
- [ ] Verify: https://registry.modelcontextprotocol.io/v0.1/servers?search=agent-doctor shows the entry
- [ ] Glama: sign in, "Add MCP Server" with the repo URL and short description; wait for the scan; fix findings; copy the server URL or badge
- [ ] awesome-mcp-servers: fork, add the line, open the PR with the Glama backlink (text above)
- [ ] Optional: Anthropic plugin submission, Cursor deeplink on the site, SHA-256 of the tarball in release notes
- [ ] Do not claim signed, provenance, or verified anywhere until true

## Could not verify

- npm scope @tranzium ownership
- The bundle under real Node, and the minimum Node it needs
- Full JSON Schema validation of server.json (partial manual check only)
- Whether the registry or VS Code path behaves today as the 2025 sources describe
- `glama.json` contents, Glama auto-import of stdio entries, awesome list legend icons, Cursor deeplink and directory behavior
- Whether `bun publish` attaches provenance
- Dependency licenses other than the SDK
