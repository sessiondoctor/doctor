import { afterAll, beforeAll, describe, expect, test } from "bun:test"
import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"

import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js"

import { NAME, VERSION } from "./identity"

const repo = resolve(import.meta.dir, "..")
const readJson = (file: string) => JSON.parse(readFileSync(resolve(repo, file), "utf8"))
const pkg = readJson("package.json")
const manifest = readJson("server.json")
const dash = (...parts: string[]) => parts.join("-")
const retiredNames = [
	/honest[ -]?receipt/i,
	/hr[.]tranzium[.]com/i,
	new RegExp(dash("hr", "(doctor|intake)"), "i"),
	new RegExp(dash("hood" + "wink", "(doctor|intake|site)"), "i"),
	new RegExp("tranzium/" + dash("hr", ""), "i"),
]
const retired = (text: string) => retiredNames.filter((re) => re.test(text)).map(String)

describe("package and registry manifest agree with the identity", () => {
	test("package.json", () => {
		expect(pkg.name).toBe(`@sessiondoctor/${NAME}`)
		expect(pkg.version).toBe(VERSION)
		expect(Object.keys(pkg.bin)).toEqual([NAME])
		expect(pkg.mcpName).toBe(`io.github.tranzium/${NAME}`)
		expect(pkg.private).toBeUndefined()
		expect(pkg.license).toBe("PolyForm-Shield-1.0.0")
		expect(existsSync(resolve(repo, "LICENSE"))).toBe(true)
		expect(pkg.files).toContain("LICENSE")
		expect(pkg.publishConfig).toEqual({ access: "public" })
	})

	test("server.json", () => {
		expect(manifest.name).toBe(pkg.mcpName)
		expect(manifest.version).toBe(VERSION)
		expect(manifest.description.length).toBeLessThanOrEqual(100)
		expect(manifest.packages).toHaveLength(1)
		const p = manifest.packages[0]
		expect(p).toMatchObject({ registryType: "npm", identifier: pkg.name, version: VERSION, transport: { type: "stdio" } })
		expect(manifest.repository.url).toBe(pkg.repository.url.replace(/^git\+/, "").replace(/\.git$/, ""))
	})

	test("pinned snippets in the README use the exact version", () => {
		const readme = readFileSync(resolve(repo, "README.md"), "utf8")
		const launches = readme.match(/@sessiondoctor\/[a-z-]+(@[^\s"`]*)?/g) ?? []
		expect(launches.length).toBeGreaterThan(0)
		for (const l of launches.filter((x) => x.includes("/" + NAME))) expect(l).toBe(`${pkg.name}@${VERSION}`)
	})

	test("retired names do not appear in shipped files", () => {
		for (const f of ["package.json", "server.json", "README.md", "LICENSE"]) expect(retired(readFileSync(resolve(repo, f), "utf8")), f).toEqual([])
	})
})

describe("built bundle answers MCP over stdio", () => {
	const client = new Client({ name: "test", version: "0.0.0" })

	beforeAll(async () => {
		const build = Bun.spawnSync(["bun", "run", "build"], { cwd: repo })
		expect(build.exitCode).toBe(0)
		await client.connect(new StdioClientTransport({ command: "bun", args: [resolve(repo, "dist", "server.js")] }))
	})

	afterAll(async () => {
		await client.close()
	})

	test("bundles start with a node shebang", () => {
		for (const f of ["server.js", "cli.js"]) expect(readFileSync(resolve(repo, "dist", f), "utf8").startsWith("#!/usr/bin/env node")).toBe(true)
		expect(existsSync(resolve(repo, "dist", "server.js"))).toBe(true)
	})

	test("retired names do not appear in the built bundle", () => {
		for (const f of ["server.js", "cli.js"]) expect(retired(readFileSync(resolve(repo, "dist", f), "utf8")), f).toEqual([])
	})

	test("initialize reports the identity", () => {
		expect(client.getServerVersion()).toMatchObject({ name: NAME, version: VERSION })
	})

	test("tools/list returns the annotated doctor tool", async () => {
		const { tools } = await client.listTools()
		expect(tools.map((t) => t.name)).toEqual(["doctor"])
		expect(tools[0].annotations?.readOnlyHint).toBe(true)
	})
})
