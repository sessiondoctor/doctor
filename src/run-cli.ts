import { formatJson, formatMarkdown, runDoctor } from "./doctor"

export const USAGE = "usage: bun src/cli.ts <dir> [--json]"

// Pure: argv (without runtime and script) to an exit code and the text for each stream.
export const runCli = (argv: string[]): { code: number; out: string; err: string } => {
	const json = argv.includes("--json")
	const dirs = argv.filter((a) => a !== "--json")
	if (dirs.length !== 1) return { code: 2, out: "", err: `${USAGE}\n` }
	try {
		const report = runDoctor(dirs[0])
		return { code: 0, out: json ? formatJson(report) + "\n" : formatMarkdown(report), err: "" }
	} catch (e) {
		return { code: 2, out: "", err: `error: ${e instanceof Error ? e.message : String(e)}\n` }
	}
}

// Pure: what the package binary does. A folder argument runs the doctor once and prints the report. No arguments and a person at a
// terminal (not an MCP client on a pipe) prints how to use it, instead of waiting silently. Otherwise it is the MCP server.
export type Launch = { mode: "report"; argv: string[] } | { mode: "hint" } | { mode: "serve" }
export const chooseLaunch = (argv: string[], stdinIsTerminal: boolean): Launch => (argv.length > 0 ? { mode: "report", argv } : stdinIsTerminal ? { mode: "hint" } : { mode: "serve" })

export const TERMINAL_HINT = [
	"SessionDoctor is an MCP server: it waits for an agent (an MCP client) to talk to it, so on its own it prints nothing.",
	"",
	"Check a folder from this terminal:  npx -y @sessiondoctor/sessiondoctor <folder>   (add --json for JSON)",
	"Use it from an agent:  claude mcp add sessiondoctor -- npx -y @sessiondoctor/sessiondoctor",
	"Docs: https://sessiondoctor.com/builders.html#doctor",
	"",
].join("\n")
