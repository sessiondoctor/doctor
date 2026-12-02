import { describe, expect, test } from "bun:test"

import { checkOutbound } from "./outbound"
import { checkRecords } from "./records"
import { checkSafeDefaults } from "./defaults"

const mcp = { path: ".mcp.json", text: JSON.stringify({ mcpServers: { "gmail-sender": { command: "bun" }, files: { command: "bun" } } }, null, "\t") }
const hooked = { path: ".claude/settings.json", text: JSON.stringify({ hooks: { PreToolUse: [{ matcher: "*", hooks: [] }] } }) }
const postOnly = { path: ".claude/settings.json", text: JSON.stringify({ hooks: { PostToolUse: [{ matcher: "*" }] } }) }
const doc = (text: string) => ({ path: "CLAUDE.md", text })

describe("checkOutbound", () => {
	test("email server without approval hook is flagged", () => {
		const f = checkOutbound([mcp, doc("# project")])
		expect(f.map((x) => x.id)).toEqual(["outbound.no-approval"])
		expect(f[0]).toMatchObject({ file: ".mcp.json", line: 3, severity: "medium" })
		expect(f[0].evidence).toContain("gmail-sender")
	})

	test("same server with a PreToolUse hook is not flagged", () => {
		expect(checkOutbound([mcp, hooked])).toEqual([])
	})

	test("a PostToolUse hook alone does not count as approval", () => {
		expect(checkOutbound([mcp, postOnly]).length).toBe(1)
	})

	test("same server with approval wording in CLAUDE.md is not flagged", () => {
		expect(checkOutbound([mcp, doc("Always ask for approval before sending email.")])).toEqual([])
	})

	test("a broad allow entry that publishes is flagged", () => {
		const s = { path: ".claude/settings.json", text: JSON.stringify({ permissions: { allow: ["Bash(npm publish)", "Bash(git status)"] } }, null, "\t") }
		const f = checkOutbound([s])
		expect(f.length).toBe(1)
		expect(f[0].evidence).toContain("npm publish")
	})

	test("a read-only WebFetch entry that mentions a service domain is not flagged", () => {
		const s = { path: ".claude/settings.local.json", text: JSON.stringify({ permissions: { allow: ["WebFetch(domain:discordeno.js.org)", "Read(//d/slack-export/**)"] } }) }
		expect(checkOutbound([s])).toEqual([])
	})

	test("servers with unrelated names are not flagged", () => {
		expect(checkOutbound([{ path: ".mcp.json", text: JSON.stringify({ mcpServers: { files: {} } }) }])).toEqual([])
	})
})

describe("checkSafeDefaults", () => {
	test("defaults finding appears when no dry-run wording exists and is absent when it does", () => {
		const f = checkSafeDefaults([doc("# project\nBe nice.")])
		expect(f.map((x) => x.id)).toEqual(["defaults.not-found"])
		expect(f[0].severity).toBe("info")
		expect(checkSafeDefaults([doc("Dry-run is the default.")])).toEqual([])
		expect(checkSafeDefaults([doc("Use a sandbox.")])).toEqual([])
		expect(checkSafeDefaults([doc("Get confirmation before deploying.")])).toEqual([])
	})

	test("no instruction files yields no defaults finding", () => {
		expect(checkSafeDefaults([])).toEqual([])
		expect(checkSafeDefaults([{ path: "package.json", text: "{}" }])).toEqual([])
	})
})

describe("checkRecords", () => {
	test("records finding appears with no hooks and no logging wording", () => {
		const f = checkRecords([doc("# project")])
		expect(f.map((x) => x.id)).toEqual(["records.not-found"])
		expect(f[0].severity).toBe("info")
	})

	test("hooks or logging wording clear the records finding", () => {
		expect(checkRecords([doc("# project"), postOnly])).toEqual([])
		expect(checkRecords([doc("Keep an audit trail.")])).toEqual([])
		expect(checkRecords([doc("# project"), { path: ".claude/hooks/log.sh", text: "echo" }])).toEqual([])
	})

	test("an empty scan yields no records finding", () => {
		expect(checkRecords([])).toEqual([])
	})
})

describe("wording", () => {
	test("findings use the words not found, never absent", () => {
		const all = [...checkSafeDefaults([doc("x")]), ...checkRecords([doc("x")]), ...checkOutbound([mcp, doc("x")])]
		expect(all.length).toBe(3)
		for (const f of all.filter((x) => x.severity === "info" || x.id.startsWith("outbound"))) {
			expect(f.evidence).toContain("found")
			expect(f.evidence + f.fix).not.toMatch(/absent|missing/i)
		}
	})
})
