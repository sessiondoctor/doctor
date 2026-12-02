import { describe, expect, test } from "bun:test"

import { checkHiddenChars } from "./hidden"

const zw = String.fromCodePoint(0x200b)
const bidi = String.fromCodePoint(0x202e)

describe("checkHiddenChars", () => {
	test("a BOM at the start of a file is not flagged", () => {
		expect(checkHiddenChars([{ path: "CLAUDE.md", text: "﻿hello" }])).toEqual([])
	})

	test("a BOM after the first position is flagged", () => {
		expect(checkHiddenChars([{ path: "CLAUDE.md", text: "a﻿b" }]).length).toBe(1)
	})

	test("checkHiddenChars reports file and line for a zero-width character in CLAUDE.md", () => {
		const f = checkHiddenChars([{ path: "CLAUDE.md", text: "ok\r\nbad" + zw + "line\nok" }])
		expect(f.length).toBe(1)
		expect(f[0]).toMatchObject({ id: "hidden.unicode", file: "CLAUDE.md", line: 2, severity: "high" })
		expect(f[0].evidence).toContain("U+200B")
	})

	test("bidi override in an instruction file is high severity", () => {
		const f = checkHiddenChars([{ path: ".cursor/rules/a.mdc", text: "x" + bidi + "y" }])
		expect(f[0].severity).toBe("high")
		expect(f[0].evidence).toContain("U+202E")
	})

	test("tag characters are flagged", () => {
		const tag = String.fromCodePoint(0xe0041)
		expect(checkHiddenChars([{ path: "AGENTS.md", text: "hi" + tag }]).length).toBe(1)
	})

	test("outside instruction files severity is medium", () => {
		expect(checkHiddenChars([{ path: "package.json", text: "a" + zw }])[0].severity).toBe("medium")
	})

	test("plain text and emoji produce no hidden finding", () => {
		const family = String.fromCodePoint(0x1f468, 0x200d, 0x1f469, 0x200d, 0x1f467)
		const text = "plain text " + String.fromCodePoint(0x1f600) + " " + family + " caf" + String.fromCodePoint(0xe9)
		expect(checkHiddenChars([{ path: "CLAUDE.md", text }])).toEqual([])
	})

	test("a zero-width joiner between ASCII letters is flagged", () => {
		expect(checkHiddenChars([{ path: "CLAUDE.md", text: "a‍b" }]).length).toBe(1)
	})
})
