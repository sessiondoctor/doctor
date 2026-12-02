import { describe, expect, test } from "bun:test"

import { checkMcpServers, isPinned, launchOf, mcpServerNames, packageSpec } from "./mcp"

const mcp = (servers: object, path = ".mcp.json") => [{ path, text: JSON.stringify({ mcpServers: servers }, null, "\t") }]
const ids = (f: { id: string }[]) => f.map((x) => x.id)

describe("checkMcpServers", () => {
	test("unpinned npx -y package is flagged", () => {
		const f = checkMcpServers(mcp({ a: { command: "npx", args: ["-y", "some-mcp"] } }))
		expect(ids(f)).toEqual(["mcp.unpinned"])
		expect(f[0].file).toBe(".mcp.json")
		expect(f[0].line).toBe(7)
	})

	test("package@1.2.3 is not flagged", () => {
		expect(checkMcpServers(mcp({ a: { command: "npx", args: ["-y", "some-mcp@1.2.3"] } }))).toEqual([])
		expect(checkMcpServers(mcp({ a: { command: "npx", args: ["-y", "@scope/pkg@1.2.3"] } }))).toEqual([])
	})

	test("@latest is flagged", () => {
		expect(ids(checkMcpServers(mcp({ a: { command: "bunx", args: ["some-mcp@latest"] } })))).toEqual(["mcp.unpinned"])
	})

	test("ranges and unpinned scoped packages are flagged", () => {
		expect(ids(checkMcpServers(mcp({ a: { command: "npx", args: ["@scope/pkg"] } })))).toEqual(["mcp.unpinned"])
		expect(ids(checkMcpServers(mcp({ a: { command: "npx", args: ["pkg@^1.2.3"] } })))).toEqual(["mcp.unpinned"])
	})

	test("uvx and pnpm dlx launches are checked", () => {
		expect(ids(checkMcpServers(mcp({ a: { command: "uvx", args: ["tool"] } })))).toEqual(["mcp.unpinned"])
		expect(checkMcpServers(mcp({ a: { command: "uvx", args: ["tool==1.0.0"] } }))).toEqual([])
		expect(ids(checkMcpServers(mcp({ a: { command: "pnpm", args: ["dlx", "tool"] } })))).toEqual(["mcp.unpinned"])
		expect(checkMcpServers(mcp({ a: { command: "pnpm", args: ["dlx", "tool@2.0.0"] } }))).toEqual([])
	})

	test("cmd /c npx wrapper is seen through", () => {
		expect(ids(checkMcpServers(mcp({ a: { command: "cmd", args: ["/c", "npx", "-y", "tool"] } })))).toEqual(["mcp.unpinned"])
	})

	test("local commands are not flagged", () => {
		expect(checkMcpServers(mcp({ a: { command: "bun", args: ["run", "D:/x/server.ts"] } }))).toEqual([])
	})

	test("http remote url is flagged and https is not", () => {
		expect(ids(checkMcpServers(mcp({ a: { url: "http://example.test/mcp" } })))).toEqual(["mcp.http"])
		expect(checkMcpServers(mcp({ a: { url: "https://example.test/mcp" } }))).toEqual([])
	})

	test("http to localhost is not remote", () => {
		expect(checkMcpServers(mcp({ a: { url: "http://localhost:3000/mcp" } }))).toEqual([])
		expect(checkMcpServers(mcp({ a: { url: "http://127.0.0.1:3000/mcp" } }))).toEqual([])
	})

	test("inline secret in env is flagged and redacted", () => {
		const secret = "ghp_" + "abcdefghijklmnopqrstuvwxyz0123456789"
		const f = checkMcpServers(mcp({ a: { command: "bun", env: { GITHUB_TOKEN: secret } } }))
		expect(ids(f)).toEqual(["mcp.inline-secret"])
		expect(f[0].evidence).not.toContain(secret)
		expect(f[0].evidence).toContain("ghp_")
	})

	test("env references and placeholders are not flagged", () => {
		expect(checkMcpServers(mcp({ a: { command: "bun", env: { API_KEY: "${API_KEY}", TOKEN: "your-token-here" } } }))).toEqual([])
	})

	test("invalid JSON yields one parse finding", () => {
		const f = checkMcpServers([{ path: ".mcp.json", text: "{ nope" }])
		expect(ids(f)).toEqual(["mcp.parse"])
		expect(f[0].evidence).toBe("could not parse .mcp.json")
	})

	test("vscode servers key and BOM are handled", () => {
		const text = "\ufeff" + JSON.stringify({ servers: { v: { command: "npx", args: ["x"] } } })
		expect(ids(checkMcpServers([{ path: ".vscode/mcp.json", text }]))).toEqual(["mcp.unpinned"])
	})

	test("mcpServerNames lists names sorted and unique", () => {
		const files = [...mcp({ b: {}, a: {} }), ...mcp({ a: {} }, "sub/mcp.json")]
		expect(mcpServerNames(files)).toEqual(["a", "b"])
	})
})

describe("pure helpers", () => {
	test("packageSpec and isPinned", () => {
		expect(packageSpec(["-y", "pkg@1.0.0", "--flag"])).toBe("pkg@1.0.0")
		expect(packageSpec(["--from", "pkg==1.0.0", "cmd"])).toBe("pkg==1.0.0")
		expect(isPinned("pkg@1.0.0-beta.1")).toBe(true)
		expect(isPinned("pkg@next")).toBe(false)
	})

	test("launchOf reads a single-string command", () => {
		expect(launchOf({ command: "npx -y tool" })).toEqual({ tool: "npx", args: ["-y", "tool"] })
		expect(launchOf({ command: "node" })).toBeUndefined()
	})
})
