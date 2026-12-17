import { afterAll, describe, expect, test } from "bun:test"
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { pathToFileURL } from "node:url"

import { isMain } from "./is-main"

const dir = mkdtempSync(join(tmpdir(), "is-main-"))
const script = join(dir, "script.js")
writeFileSync(script, "")
const other = join(dir, "other.js")
writeFileSync(other, "")

afterAll(() => rmSync(dir, { recursive: true, force: true }))

describe("isMain", () => {
	test("true when argv1 is the module file", () => {
		expect(isMain(pathToFileURL(script).href, script)).toBe(true)
	})

	test("false for a different file", () => {
		expect(isMain(pathToFileURL(script).href, other)).toBe(false)
	})

	test("false when argv1 is missing or empty", () => {
		expect(isMain(pathToFileURL(script).href, undefined)).toBe(false)
		expect(isMain(pathToFileURL(script).href, "")).toBe(false)
	})

	test("false when argv1 does not exist", () => {
		expect(isMain(pathToFileURL(script).href, join(dir, "missing.js"))).toBe(false)
	})

	test("true through a symlink (npx style bin link)", () => {
		const link = join(dir, "link.js")
		try {
			symlinkSync(script, link)
		} catch {
			return
		}
		expect(isMain(pathToFileURL(script).href, link)).toBe(true)
	})
})
