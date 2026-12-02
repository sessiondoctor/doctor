# hoodwink-doctor

A local MCP server with one tool, `doctor`. It scans an agent setup directory for safety gaps and returns a report that always says what it did not check.

It reads files on this machine and sends nothing anywhere: no network calls, no LLM, no telemetry. It is not a security guarantee. An empty report is not proof of safety.

## Install (local only)

```
git clone D:/projects/hoodwink-doctor
cd hoodwink-doctor
bun install
```

Add this to `.mcp.json` in the project that should use it (change the path to where the repo lives):

```json
{
	"mcpServers": {
		"hoodwink-doctor": {
			"command": "bun",
			"args": ["D:/projects/hoodwink-doctor/src/server.ts"]
		}
	}
}
```

Then ask the agent to run the `doctor` tool with a directory path.

## CLI

```
bun src/cli.ts <dir>           markdown report
bun src/cli.ts <dir> --json    JSON report
```

Exit code 0 on success, 2 on bad usage or a missing or non-directory path.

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

## Develop

```
bun test
bun x tsc --noEmit
```
