import { afterEach, describe, expect, test } from "bun:test"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { runCli } from "./cli"
import { VERSION } from "./identity"
import { askText, chooseLaunch, isYes, TERMINAL_HINT, USAGE } from "./run-cli"
import { asciiOnly, formatJson, formatMarkdown, NO_FILES, runDoctor, sortFindings } from "./doctor"

const dirs: string[] = []
const temp = (): string => {
	const d = mkdtempSync(join(tmpdir(), "doctor-run-"))
	dirs.push(d)
	return d
}
const put = (root: string, rel: string, text: string): void => {
	const p = join(root, rel)
	mkdirSync(join(p, ".."), { recursive: true })
	writeFileSync(p, text)
}
afterEach(() => {
	while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true })
})

const SECRET = "ghp_" + "abcdefghijklmnopqrstuvwxyz0123456789"
const SECRET2 = "sk-ant-" + "api03-abcdefghijklmnopqrstuvwxyz0123456789"

const fixture = (): string => {
	const r = temp()
	put(r, "CLAUDE.md", `# project\ntoken ${SECRET}\nhidden​char\n`)
	put(r, ".mcp.json", JSON.stringify({ mcpServers: { "email-server": { command: "npx", args: ["-y", "mail-mcp"], env: { ANTHROPIC_API_KEY: SECRET2 } } } }, null, "\t"))
	put(r, ".claude/settings.json", JSON.stringify({ permissions: { allow: ["Bash(*)"] } }, null, "\t"))
	return r
}

describe("runDoctor", () => {
	test("runDoctor on a fixture with one issue per check returns each finding", () => {
		const ids = new Set(runDoctor(fixture()).findings.map((f) => f.id))
		for (const id of ["secret.github", "hidden.unicode", "mcp.unpinned", "mcp.inline-secret", "perm.wildcard", "outbound.no-approval", "defaults.not-found", "records.not-found"]) {
			expect(ids.has(id)).toBe(true)
		}
	})

	test("runDoctor on an empty directory lists notChecked and no findings", () => {
		const r = runDoctor(temp())
		expect(r.findings).toEqual([])
		expect(r.files).toBe(0)
		expect(r.notChecked[0]).toBe(NO_FILES)
		expect(r.notChecked.join("\n")).toContain("RAG or database quality")
		expect(r.notChecked.join("\n")).toContain("sub-agent delegation")
		expect(r.notChecked.join("\n")).toContain("network behavior")
		expect(r.notChecked.join("\n")).toContain("runtime behavior")
		expect(r.notChecked.join("\n")).toContain("files outside the scanned directory")
		expect(formatMarkdown(r)).toContain("not proof of safety")
	})

	test("runDoctor throws clear errors for a missing path and a file", () => {
		const r = temp()
		put(r, "a.txt", "x")
		expect(() => runDoctor(join(r, "nope"))).toThrow("path not found")
		expect(() => runDoctor(join(r, "a.txt"))).toThrow("path is not a directory")
	})

	test("findings are sorted by severity", () => {
		const f = runDoctor(fixture()).findings
		const rank = { high: 0, medium: 1, low: 2, info: 3 }
		expect(f.map((x) => rank[x.severity])).toEqual([...f.map((x) => rank[x.severity])].sort())
		expect(f[0].severity).toBe("high")
		expect(f[f.length - 1].severity).toBe("info")
	})

	test("sortFindings orders by file then line within a severity", () => {
		const mk = (file: string, line?: number) => ({ id: "x", severity: "low" as const, file, line, evidence: "", fix: "" })
		expect(sortFindings([mk("b", 1), mk("a", 9), mk("a", 2)]).map((f) => `${f.file}${f.line}`)).toEqual(["a2", "a9", "b1"])
	})

	test("CRLF and LF fixtures report the same lines", () => {
		const a = temp()
		const b = temp()
		put(a, "CLAUDE.md", `x\ntoken ${SECRET}\n`)
		put(b, "CLAUDE.md", `x\r\ntoken ${SECRET}\r\n`)
		const line = (d: string) => runDoctor(d).findings.find((f) => f.id === "secret.github")!.line
		expect(line(a)).toBe(2)
		expect(line(b)).toBe(2)
	})
})

describe("formatMarkdown", () => {
	test("formatMarkdown always includes the Not checked section", () => {
		expect(formatMarkdown(runDoctor(temp()))).toContain("## Not checked")
		expect(formatMarkdown(runDoctor(fixture()))).toContain("## Not checked")
	})

	test("formatMarkdown output is ASCII only", () => {
		const r = temp()
		put(r, "sub/éè/CLAUDE.md", "a​b " + "x".repeat(5000))
		const md = formatMarkdown(runDoctor(r))
		expect(/^[\x00-\x7f]*$/.test(md)).toBe(true)
		expect(md).toContain("\\u00e9")
		expect(/^[\x00-\x7f]*$/.test(formatJson(runDoctor(r)))).toBe(true)
	})

	test("no full secret appears in formatMarkdown or JSON output", () => {
		const report = runDoctor(fixture())
		for (const out of [formatMarkdown(report), formatJson(report)]) {
			expect(out).not.toContain(SECRET)
			expect(out).not.toContain(SECRET2)
			expect(out).toContain("ghp_...")
		}
	})

	test("asciiOnly escapes astral characters", () => {
		expect(asciiOnly("a\u{1F600}")).toBe("a\\ud83d\\ude00")
	})
})

describe("runCli", () => {
	test("markdown by default, json with the flag", () => {
		const r = fixture()
		const md = runCli([r])
		expect(md.code).toBe(0)
		expect(md.out).toContain("# SessionDoctor report")
		const js = runCli([r, "--json"])
		expect(JSON.parse(js.out).files).toBe(3)
	})

	test("bad usage and bad paths exit 2 without a stack trace", () => {
		expect(runCli([]).code).toBe(2)
		const bad = runCli([join(temp(), "missing")])
		expect(bad.code).toBe(2)
		expect(bad.err).toContain("path not found")
		expect(bad.err).not.toContain(" at ")
	})
})

describe("package binary launch", () => {
	test("a folder argument reports, a bare terminal asks, a pipe serves", () => {
		expect(chooseLaunch(["./x"], true)).toEqual({ mode: "report", argv: ["./x"] })
		expect(chooseLaunch(["./x", "--json"], false)).toEqual({ mode: "report", argv: ["./x", "--json"] })
		expect(chooseLaunch([], true)).toEqual({ mode: "ask", json: false })
		expect(chooseLaunch(["--json"], true)).toEqual({ mode: "ask", json: true })
		expect(chooseLaunch([], false)).toEqual({ mode: "serve" })
		expect(chooseLaunch(["--json"], false)).toEqual({ mode: "report", argv: ["--json"] })
	})

	test("the question names the folder and only a yes scans", () => {
		expect(askText("C:\\work\\app")).toContain("C:\\work\\app")
		expect(askText("x")).toContain("sends nothing anywhere")
		for (const yes of ["y", "Y", "yes", " Yes \n"]) expect(isYes(yes)).toBe(true)
		for (const no of ["", "n", "no", "yep", "ye", "\n"]) expect(isYes(no)).toBe(false)
	})

	test("the hint and usage pin the running version and the clean docs address", () => {
		expect(TERMINAL_HINT).toContain(`npx -y @sessiondoctor/sessiondoctor@${VERSION} <folder>`)
		expect(TERMINAL_HINT).toContain(`claude mcp add sessiondoctor -- npx -y @sessiondoctor/sessiondoctor@${VERSION}`)
		expect(TERMINAL_HINT).toContain("https://sessiondoctor.com/builders/#doctor")
		expect(TERMINAL_HINT).not.toContain(".html")
		expect(USAGE).toContain(`@${VERSION} <folder>`)
	})
})
