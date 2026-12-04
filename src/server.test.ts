import { afterAll, beforeAll, describe, expect, test } from "bun:test"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js"

const SECRET = "ghp_" + "abcdefghijklmnopqrstuvwxyz0123456789"
const root = mkdtempSync(join(tmpdir(), "doctor-server-"))
const client = new Client({ name: "test", version: "0.0.0" })

type Part = { type: string; text: string }
const textOf = (r: unknown): Part[] => (r as { content: Part[] }).content

beforeAll(async () => {
	mkdirSync(join(root, "proj"))
	writeFileSync(join(root, "proj", "CLAUDE.md"), `# p\ntoken ${SECRET}\n`)
	writeFileSync(join(root, "afile.txt"), "x")
	await client.connect(new StdioClientTransport({ command: "bun", args: [resolve(import.meta.dir, "server.ts")] }))
})

afterAll(async () => {
	await client.close()
	rmSync(root, { recursive: true, force: true })
})

describe("doctor server over stdio", () => {
	test("tools/list contains doctor", async () => {
		const { tools } = await client.listTools()
		expect(tools.map((t) => t.name)).toEqual(["doctor"])
	})

	test("tools/list carries title and read-only annotations", async () => {
		const { tools } = await client.listTools()
		expect(tools[0].title).toBe("Agent setup doctor")
		expect(tools[0].annotations).toEqual({ title: "Agent setup doctor", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false })
	})

	test("doctor on a fixture directory returns the report", async () => {
		const r = await client.callTool({ name: "doctor", arguments: { path: join(root, "proj") } })
		const parts = textOf(r)
		expect(parts.length).toBe(2)
		expect(parts[0].text).toContain("## Not checked")
		expect(parts[0].text).toContain("secret.github")
		const json = JSON.parse(parts[1].text)
		expect(json.findings.some((f: { id: string }) => f.id === "secret.github")).toBe(true)
		expect(parts[0].text + parts[1].text).not.toContain(SECRET)
		expect((r as { isError?: boolean }).isError).toBeFalsy()
	})

	test("doctor on a missing path returns a tool error", async () => {
		const r = await client.callTool({ name: "doctor", arguments: { path: join(root, "nope") } })
		expect((r as { isError?: boolean }).isError).toBe(true)
		expect(textOf(r)[0].text).toContain("path not found")
		expect(textOf(r)[0].text).not.toContain("    at ")
	})

	test("doctor on a file path returns a tool error", async () => {
		const r = await client.callTool({ name: "doctor", arguments: { path: join(root, "afile.txt") } })
		expect((r as { isError?: boolean }).isError).toBe(true)
		expect(textOf(r)[0].text).toContain("path is not a directory")
	})
})
