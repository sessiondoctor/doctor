import { formatJson, formatMarkdown, runDoctor } from "./doctor"
import { VERSION } from "./identity"

export const USAGE = `usage: npx -y @sessiondoctor/sessiondoctor@${VERSION} <folder> [--json]`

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

// Pure: what the package binary does. A folder argument runs the doctor once and prints the report. No folder and a person at a
// terminal (not an MCP client on a pipe) asks whether to scan the current folder, instead of waiting silently. Otherwise it is the MCP server.
export type Launch = { mode: "report"; argv: string[] } | { mode: "ask"; json: boolean } | { mode: "serve" }
export const chooseLaunch = (argv: string[], stdinIsTerminal: boolean): Launch => {
	if (argv.some((a) => a !== "--json")) return { mode: "report", argv }
	if (stdinIsTerminal) return { mode: "ask", json: argv.includes("--json") }
	return argv.length > 0 ? { mode: "report", argv } : { mode: "serve" }
}

// Pure: the question shown before a bare terminal run scans the current folder.
export const askText = (folder: string): string => `Scan this folder?\n  ${folder}\nIt reads instruction, config and script files here and sends nothing anywhere. [y/N] `

// Pure: only an explicit yes scans; an empty answer, anything else, or a closed input does not.
export const isYes = (answer: string): boolean => /^y(es)?$/i.test(answer.trim())

export const TERMINAL_HINT = [
	"SessionDoctor is an MCP server: an agent (an MCP client) talks to it. From a terminal it checks one folder at a time.",
	"",
	`Check a folder:  npx -y @sessiondoctor/sessiondoctor@${VERSION} <folder>   (add --json for JSON)`,
	`Use it from an agent:  claude mcp add sessiondoctor -- npx -y @sessiondoctor/sessiondoctor@${VERSION}`,
	"Docs: https://sessiondoctor.com/builders/#doctor",
	"",
].join("\n")
