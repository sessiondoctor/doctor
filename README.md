# SessionDoctor

A local MCP server with one tool, `doctor`. It scans an agent setup directory for safety gaps and returns a report that always says what it did not check.

It reads files on this machine and sends nothing anywhere: no network calls, no LLM, no telemetry. It is not a security guarantee. An empty report is not proof of safety.

Status: pre-release.

## What it does

Reads the instruction, MCP config, settings, hook, and script files in a folder you point it at, and reports findings in seven areas: secrets, hidden Unicode characters, MCP server launch problems, wildcard permissions and bypass modes, outbound actions with no approval, missing safe-default wording, and missing records wording. See "What is checked" for the exact ids. The report then adds a Coverage section: ten areas (approvals, spend limits, escalation, records, undo, voice and brand, legal text, customer data, rule changes, handoff) shown as words found, not found or unclear, with the file and line when words are found. It is a text match with no score, and each open area has a printed link to the interview at https://sessiondoctor.com/interview/ that carries only area ids. `--json` has the same data in a `gaps` field.

## Install

Every snippet pins the exact version. Do not remove the version: a launcher with no pinned version runs whatever is newest, and this tool flags that pattern in other projects.

Claude Code:

```
claude mcp add sessiondoctor -- npx -y @sessiondoctor/sessiondoctor@0.2.3
```

Claude Desktop (`claude_desktop_config.json`), Cursor (`.cursor/mcp.json`), or any client that uses `mcpServers`:

```json
{
	"mcpServers": {
		"sessiondoctor": {
			"command": "npx",
			"args": ["-y", "@sessiondoctor/sessiondoctor@0.2.3"]
		}
	}
}
```

VS Code (`.vscode/mcp.json`):

```json
{
	"servers": {
		"sessiondoctor": {
			"type": "stdio",
			"command": "npx",
			"args": ["-y", "@sessiondoctor/sessiondoctor@0.2.3"]
		}
	}
}
```

Then ask the agent to run the `doctor` tool with a directory path.

## On Glama

To look at the tool in a directory first, see [SessionDoctor on Glama](https://glama.ai/mcp/servers/sessiondoctor/doctor). The page shows this README, maintenance information and similar servers. To scan your own folder, install the tool on your machine with the commands above.

## From source

```
git clone https://github.com/sessiondoctor/doctor
cd doctor
bun install
```

Add this to `.mcp.json` in the project that should use it (change the path to where the repo lives):

```json
{
	"mcpServers": {
		"sessiondoctor": {
			"command": "bun",
			"args": ["/path/to/doctor/src/server.ts"]
		}
	}
}
```

## CLI

```
bun src/cli.ts <dir>           markdown report
bun src/cli.ts <dir> --json    JSON report
```

From the published package, with a folder argument it prints the report and exits. With no folder in a terminal it asks "Scan this folder?" and shows the current folder; answer y to scan it, anything else prints a short how-to and exits 0. An MCP client on a pipe gets the server.

```
npx -y @sessiondoctor/sessiondoctor@0.2.3 <dir>           markdown report
npx -y @sessiondoctor/sessiondoctor@0.2.3 <dir> --json    JSON report
```

Exit code 0 on success, 2 on bad usage or a missing or non-directory path.

## Sample report (illustrative)

Abbreviated output for a folder with one unpinned MCP server. Not a real project.

```
# SessionDoctor report

Scanned: /work/example
Files read: 2
Findings: 3 (high 0, medium 1, low 0, info 2)

## Medium (1)

- mcp.unpinned at .mcp.json:1
  - Evidence: server "x" runs npx some-pkg without an exact version
  - Fix: Pin the package to an exact version, for example name@1.2.3.

## Not checked

- RAG or database quality
- sub-agent delegation
- network behavior
- runtime behavior
- files outside the scanned directory

An empty report is not proof of safety.
```

## What is checked

Files read: `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `.cursorrules`, `.cursor/rules/**`, `.claude/**` (not `.claude/worktrees`), `.mcp.json`, `mcp.json`, `.vscode/mcp.json`, `settings.json` and `settings.local.json` (root and `.claude/`), root `package.json`, and shell scripts in `scripts/`.

| id | meaning |
|---|---|
| secret.aws, secret.github, secret.slack, secret.anthropic, secret.openai, secret.private-key, secret.generic | key and token patterns; only the first 4 characters and the length are shown |
| hidden.unicode | zero-width, bidirectional, and tag characters |
| mcp.unpinned, mcp.http, mcp.inline-secret, mcp.parse | MCP server launch and config problems |
| perm.wildcard, perm.bypass, perm.parse | broad allow entries and bypass modes in settings |
| outbound.no-approval | email, messaging, payment, or deploy tools with no PreToolUse hook and no approval wording found |
| defaults.not-found | no dry-run, sandbox, or approval wording found in instruction files |
| records.not-found | no hooks and no logging wording found |

The last three are text matches. They report "not found", which is a hint and not proof.

## What is not checked

- RAG or database quality
- sub-agent delegation
- network behavior
- runtime behavior
- files outside the scanned directory
- files the scanner skips: `node_modules`, `.git`, files over 1 MiB, binary or non-UTF-8 files, symlinks that leave the scanned directory

Every report repeats this list.

## Not proof of safety

A report with no findings means these checks found nothing. It does not mean the setup is safe. This tool is early software and gives hints, not guarantees.

## Privacy

- No network calls, no telemetry, no LLM.
- Reads only the folder you give it, and only the files listed above.
- Secrets in the report are redacted: only the first 4 characters and the length are printed.
- Nothing is written to disk.

## License

PolyForm Shield 1.0.0. Use it freely, including in a business. Do not use it to build a product that competes with SessionDoctor. See [LICENSE](LICENSE).

## Security contact

hello@sessiondoctor.com

## Develop

```
bun test
bun x tsc --noEmit
bun run build
```
