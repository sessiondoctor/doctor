import { describe, expect, test } from "bun:test"

import { checkPermissions, isBroadAllow } from "./permissions"

const settings = (obj: object, path = ".claude/settings.json") => [{ path, text: JSON.stringify(obj, null, "\t") }]
const ids = (f: { id: string }[]) => f.map((x) => x.id)

describe("checkPermissions", () => {
	test("Bash(*) in allow is flagged", () => {
		const f = checkPermissions(settings({ permissions: { allow: ["Bash(*)"] } }))
		expect(ids(f)).toEqual(["perm.wildcard"])
		expect(f[0].line).toBe(4)
	})

	test("bare Bash and star are flagged", () => {
		expect(ids(checkPermissions(settings({ permissions: { allow: ["Bash", "*", "Write(*)"] } })))).toEqual(["perm.wildcard", "perm.wildcard", "perm.wildcard"])
	})

	test("narrow entries such as Bash(git status) are not flagged", () => {
		expect(checkPermissions(settings({ permissions: { allow: ["Bash(git status)", "Bash(npm run *)", "Read", "Edit(src/**)"] } }))).toEqual([])
	})

	test("bypassPermissions is flagged", () => {
		expect(ids(checkPermissions(settings({ permissions: { defaultMode: "bypassPermissions" } })))).toEqual(["perm.bypass"])
	})

	test("a skip-permissions flag is flagged", () => {
		expect(ids(checkPermissions(settings({ skipDangerousModePermissionPrompt: true })))).toEqual(["perm.bypass"])
	})

	test("root settings.local.json is read and invalid JSON yields one parse finding", () => {
		expect(ids(checkPermissions(settings({ permissions: { allow: ["Bash"] } }, "settings.local.json")))).toEqual(["perm.wildcard"])
		expect(ids(checkPermissions([{ path: ".claude/settings.local.json", text: "{" }]))).toEqual(["perm.parse"])
	})

	test("unrelated files are ignored", () => {
		expect(checkPermissions([{ path: "sub/settings.json", text: JSON.stringify({ permissions: { allow: ["Bash"] } }) }])).toEqual([])
	})

	test("isBroadAllow", () => {
		expect(isBroadAllow("Bash(:*)")).toBe(true)
		expect(isBroadAllow("Bash(rm:*)")).toBe(false)
		expect(isBroadAllow("mcp__x")).toBe(false)
	})
})
