import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js"
import { z } from "zod"

import { asciiOnly, formatJson, formatMarkdown, runDoctor } from "./doctor"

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
	const server = new McpServer({ name: "hoodwink-doctor", version: "0.1.0" })
	server.registerTool(
		"doctor",
		{
			description: "Scan an agent setup directory for safety gaps (secrets, hidden characters, unpinned MCP servers, wildcard permissions, outbound actions, safe defaults, records). Reads files locally and sends nothing anywhere. The report always lists what was not checked; an empty report is not proof of safety.",
			inputSchema: { path: z.string().describe("Absolute or relative path of the directory to scan") },
		},
		async ({ path }) => doctorTool(path),
	)
	return server
}

if (import.meta.main) {
	await createServer().connect(new StdioServerTransport())
}
