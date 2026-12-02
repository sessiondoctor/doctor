import { afterEach, describe, expect, test } from "bun:test"
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { collectFiles, decodeText, isScanTarget, MAX_BYTES } from "./walk"

const dirs: string[] = []
const temp = (): string => {
	const d = mkdtempSync(join(tmpdir(), "doctor-walk-"))
	dirs.push(d)
	return d
}
const put = (root: string, rel: string, data: string | Uint8Array): void => {
	const p = join(root, rel)
	mkdirSync(join(p, ".."), { recursive: true })
	writeFileSync(p, data)
}
afterEach(() => {
	while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true })
})

describe("collectFiles", () => {
	test("collectFiles returns instruction and config files with relative paths", () => {
		const r = temp()
		put(r, "CLAUDE.md", "# rules")
		put(r, "AGENTS.md", "a")
		put(r, ".cursorrules", "c")
		put(r, ".cursor/rules/one.mdc", "d")
		put(r, ".claude/settings.json", "{}")
		put(r, ".claude/hooks/pre.sh", "echo")
		put(r, ".mcp.json", "{}")
		put(r, ".vscode/mcp.json", "{}")
		put(r, "package.json", "{}")
		put(r, "scripts/run.sh", "echo")
		put(r, "src/code.ts", "ignored")
		put(r, "sub/CLAUDE.md", "nested")
		const got = collectFiles(r).map((f) => f.path)
		expect(got).toEqual([
			".claude/hooks/pre.sh",
			".claude/settings.json",
			".cursor/rules/one.mdc",
			".cursorrules",
			".mcp.json",
			".vscode/mcp.json",
			"AGENTS.md",
			"CLAUDE.md",
			"package.json",
			"scripts/run.sh",
			"sub/CLAUDE.md",
		])
		expect(collectFiles(r).find((f) => f.path === "CLAUDE.md")!.text).toBe("# rules")
	})

	test("collectFiles skips node_modules, .git, and files over 1 MiB", () => {
		const r = temp()
		put(r, "node_modules/x/CLAUDE.md", "x")
		put(r, ".git/CLAUDE.md", "x")
		put(r, "CLAUDE.md", "a".repeat(MAX_BYTES + 1))
		put(r, "AGENTS.md", "ok")
		expect(collectFiles(r).map((f) => f.path)).toEqual(["AGENTS.md"])
	})

	test("collectFiles does not follow a symlink outside the root", () => {
		const outside = temp()
		put(outside, "CLAUDE.md", "outside")
		put(outside, "secret.md", "outside")
		const r = temp()
		put(r, "AGENTS.md", "inside")
		let linked = 0
		try {
			symlinkSync(outside, join(r, "linked"), "junction")
			linked++
		} catch {
			console.log("directory link creation not permitted here; that part skipped")
		}
		try {
			symlinkSync(join(outside, "CLAUDE.md"), join(r, "GEMINI.md"), "file")
			linked++
		} catch {
			console.log("file symlink creation not permitted here; that part skipped")
		}
		console.log("links created: " + linked)
		expect(collectFiles(r).map((f) => f.path)).toEqual(["AGENTS.md"])
	})

	test("collectFiles skips binary files", () => {
		const r = temp()
		put(r, "CLAUDE.md", new Uint8Array([0x23, 0x00, 0x41]))
		put(r, "AGENTS.md", new Uint8Array([0xff, 0xfe, 0xfa]))
		put(r, "GEMINI.md", "text")
		expect(collectFiles(r).map((f) => f.path)).toEqual(["GEMINI.md"])
	})

	test("collectFiles on an empty directory returns an empty list", () => {
		expect(collectFiles(temp())).toEqual([])
	})

	test("collectFiles handles unicode file names", () => {
		const r = temp()
		put(r, "sub/éè/CLAUDE.md", "x")
		expect(collectFiles(r).map((f) => f.path)).toEqual(["sub/éè/CLAUDE.md"])
	})
})

describe("pure helpers", () => {
	test("isScanTarget rules", () => {
		expect(isScanTarget("settings.json")).toBe(true)
		expect(isScanTarget("a/settings.json")).toBe(false)
		expect(isScanTarget(".claude/worktrees/x/CLAUDE.md")).toBe(false)
		expect(isScanTarget(".claude/worktrees/x/notes.txt")).toBe(false)
		expect(isScanTarget("scripts/a.txt")).toBe(false)
	})

	test("decodeText keeps a BOM and rejects binary", () => {
		expect(decodeText(new Uint8Array([0xef, 0xbb, 0xbf, 0x41]))).toBe("﻿A")
		expect(decodeText(new Uint8Array([0x00]))).toBeUndefined()
	})
})
