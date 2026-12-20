import { describe, expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import { resolve } from "node:path"

import { PLACES, bumpText, isGreater, isPlainVersion, plan, validate, versionsAt } from "./places"

const repo = resolve(import.meta.dir, "..")
const read = (file: string) => readFileSync(resolve(repo, file), "utf8")
const current: string = JSON.parse(read("package.json")).version

describe("release places agree", () => {
	for (const place of PLACES) {
		test(`${place.file} pins the package.json version the expected number of times`, () => {
			const found = versionsAt(read(place.file), place.prefix)
			expect(found).toEqual(Array(place.count).fill(current))
		})
	}
})

describe("version rules", () => {
	test("plain x.y.z only", () => {
		expect(["0.2.1", "10.0.0"].every(isPlainVersion)).toBe(true)
		expect(["0.2", "v0.2.1", "0.2.1-beta", "0.2.1.1", ""].some(isPlainVersion)).toBe(false)
	})
	test("strictly greater, numeric not textual", () => {
		expect(isGreater("0.2.1", "0.2.0")).toBe(true)
		expect(isGreater("0.10.0", "0.9.0")).toBe(true)
		expect(isGreater("0.2.0", "0.2.0")).toBe(false)
		expect(isGreater("0.1.9", "0.2.0")).toBe(false)
	})
	test("validate reports each problem", () => {
		expect(validate("0.2.1", "0.2.0")).toEqual([])
		expect(validate("0.2.0", "0.2.0")).toHaveLength(1)
		expect(validate("v1", "0.2.0")).toHaveLength(1)
	})
})

describe("bumpText", () => {
	const json = PLACES[1]
	const md = PLACES[3]
	const ts = PLACES[2]

	test("keeps CRLF and tabs, touches only the version fields", () => {
		const text = "{\r\n\t\"version\": \"0.2.0\",\r\n\t\"dependencies\": {\r\n\t\t\"zod\": \"^0.2.0\",\r\n\t\t\"version\": \"^0.2.0\"\r\n\t},\r\n\t\"version\": \"0.2.0\"\r\n}\r\n"
		const done = bumpText(text, json, "0.2.0", "0.2.1")
		expect(done.count).toBe(2)
		expect(done.text).toBe(text.replace("\"version\": \"0.2.0\",", "\"version\": \"0.2.1\",").replace("\t\"version\": \"0.2.0\"\r\n}", "\t\"version\": \"0.2.1\"\r\n}"))
		expect(done.text).toContain("\"^0.2.0\"")
		expect(done.text.split("\r\n")).toHaveLength(text.split("\r\n").length)
	})
	test("dependency versions that look like the old version are not touched", () => {
		const text = "\t\"@modelcontextprotocol/sdk\": \"^1.32.2\",\r\n\t\"version\": \"1.32.2\"\r\n"
		const done = bumpText(text, json, "1.32.2", "1.32.3")
		expect(done.count).toBe(1)
		expect(done.text).toContain("\"^1.32.2\"")
	})
	test("markdown pins change, other mentions of the old version stay", () => {
		const text = "npx -y @sessiondoctor/sessiondoctor@0.2.0 <dir>\r\nReleased 0.2.0 on a day.\r\n@sessiondoctor/sessiondoctor@0.2.0.\r\n@sessiondoctor/sessiondoctor@0.2.01\r\n@sessiondoctor/sessiondoctor@0.2.0.1\r\n"
		const done = bumpText(text, md, "0.2.0", "0.2.1")
		expect(done.count).toBe(2)
		expect(done.text).toContain("Released 0.2.0 on")
		expect(done.text).toContain("@0.2.01")
		expect(done.text).toContain("@0.2.0.1")
	})
	test("identity constant", () => {
		const text = "export const NAME = \"x\"\r\nexport const VERSION = \"0.2.0\"\r\n"
		expect(bumpText(text, ts, "0.2.0", "0.2.1")).toEqual({ text: "export const NAME = \"x\"\r\nexport const VERSION = \"0.2.1\"\r\n", count: 1 })
	})
	test("no match counts zero and returns the text unchanged", () => {
		expect(bumpText("nothing here\r\n", md, "0.2.0", "0.2.1")).toEqual({ text: "nothing here\r\n", count: 0 })
	})
})

describe("plan", () => {
	test("the real files plan cleanly, keep line endings, and read back as the new version", () => {
		const planned = plan(read, current, "99.0.0")
		expect(planned.flatMap((p) => (p.problem ? [p.problem] : []))).toEqual([])
		for (const [i, p] of planned.entries()) {
			expect(versionsAt(p.text, PLACES[i].prefix)).toEqual(Array(PLACES[i].count).fill("99.0.0"))
			expect(p.text.split("\n").length).toBe(read(p.file).split("\n").length)
			expect(p.text.split("\r").length).toBe(read(p.file).split("\r").length)
		}
	})
	test("a place with the wrong count is a problem", () => {
		const planned = plan((file) => (file === "README.md" ? "no pins\r\n" : read(file)), current, "99.0.0")
		expect(planned.filter((p) => p.problem).map((p) => p.file)).toEqual(["README.md"])
	})
})
