import { createInterface } from "node:readline/promises"

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js"
import { z } from "zod"

import { asciiOnly, formatJson, formatMarkdown, runDoctor } from "./doctor"
import { NAME, VERSION } from "./identity"
import { isMain } from "./is-main"
import { askText, chooseLaunch, isYes, runCli, TERMINAL_HINT } from "./run-cli"

// The one question of a bare terminal run. It writes to stderr so --json output stays clean, and a closed input (Ctrl+D) is a no.
const ask = (text: string): Promise<string> =>
	new Promise((resolve) => {
		const rl = createInterface({ input: process.stdin, output: process.stderr })
		rl.once("close", () => resolve(""))
		rl.question(text).then((answer) => {
			resolve(answer)
			rl.close()
		})
	})

type ToolResult = { content: { type: "text"; text: string }[]; isError?: boolean }

// Pure: the tool result for a path; errors become tool errors with a clear message.
export const doctorTool = (path: string): ToolResult => {
	try {
		const report = runDoctor(path)
		return { content: [{ type: "text", text: formatMarkdown(report) }, { type: "text", text: formatJson(report) }] }
	} catch (e) {
		return { content: [{ type: "text", text: asciiOnly(`doctor failed: ${e instanceof Error ? e.message : String(e)}`) }], isError: true }
	}
}

export const createServer = (): McpServer => {
	const server = new McpServer({ name: NAME, version: VERSION })
	server.registerTool(
		"doctor",
		{
			title: "Agent setup doctor",
			description: "Scan a local agent setup folder for safety gaps. Read-only; sends nothing anywhere. The report lists what was not checked; an empty report is not proof of safety.",
			annotations: { title: "Agent setup doctor", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
			inputSchema: { path: z.string().describe("Absolute or relative path of the directory to scan") },
		},
		async ({ path }) => doctorTool(path),
	)
	return server
}

if (isMain(import.meta.url, process.argv[1])) {
	const launch = chooseLaunch(process.argv.slice(2), process.stdin.isTTY === true)
	if (launch.mode === "report") {
		const { code, out, err } = runCli(launch.argv)
		process.stdout.write(out)
		process.stderr.write(err)
		process.exitCode = code
	} else if (launch.mode === "ask") {
		const folder = process.cwd()
		const answer = await ask(askText(folder))
		if (isYes(answer)) {
			const { code, out, err } = runCli(launch.json ? [folder, "--json"] : [folder])
			process.stdout.write(out)
			process.stderr.write(err)
			process.exitCode = code
		} else {
			process.stderr.write(TERMINAL_HINT)
		}
	} else {
		await createServer().connect(new StdioServerTransport())
	}
}
