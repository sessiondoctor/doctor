import { isObject, isSettings, parseJson, type Json } from "../config"
import { clip, lineOf } from "../text"
import type { FileEntry, Finding } from "../types"

const BROAD_TOOLS = new Set(["Bash", "PowerShell", "Write", "Edit", "MultiEdit"])
const ANY_ARG = /^(?:\*+|:\*+|\/?\*\*?)$/

// Pure: true for entries that allow every command or every file for a shell or write tool.
export const isBroadAllow = (entry: string): boolean => {
	const e = entry.trim()
	if (e === "*") return true
	const m = /^([A-Za-z]+)(?:\((.*)\))?$/.exec(e)
	if (!m || !BROAD_TOOLS.has(m[1])) return false
	return m[2] === undefined || ANY_ARG.test(m[2].trim())
}

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [])

export const allowList = (doc: Json): string[] => [...strings(isObject(doc.permissions) ? doc.permissions.allow : undefined), ...strings(doc.allowedTools)]

const BYPASS_MODE = /^bypass/i

export const checkPermissions = (files: FileEntry[]): Finding[] => {
	const out: Finding[] = []
	for (const f of files.filter((x) => isSettings(x.path))) {
		const doc = parseJson(f.text)
		if (!doc) {
			out.push({ id: "perm.parse", severity: "low", file: f.path, evidence: `could not parse ${f.path}`, fix: "Fix the JSON so permissions in this file can be checked." })
			continue
		}
		for (const entry of allowList(doc)) {
			if (!isBroadAllow(entry)) continue
			out.push({
				id: "perm.wildcard",
				severity: "high",
				file: f.path,
				line: lineOf(f.text, JSON.stringify(entry)),
				evidence: `allow entry ${clip(JSON.stringify(entry))} permits every call to this tool`,
				fix: "Replace the wildcard with the narrow commands or paths that are needed.",
			})
		}
		const mode = isObject(doc.permissions) ? doc.permissions.defaultMode : undefined
		const skip = doc.skipDangerousModePermissionPrompt === true || doc.dangerouslySkipPermissions === true
		if ((typeof mode === "string" && BYPASS_MODE.test(mode)) || skip) {
			const needle = typeof mode === "string" && BYPASS_MODE.test(mode) ? "defaultMode" : "kipDangerous"
			out.push({
				id: "perm.bypass",
				severity: "high",
				file: f.path,
				line: lineOf(f.text, needle) ?? lineOf(f.text, "ermission"),
				evidence: typeof mode === "string" && BYPASS_MODE.test(mode) ? `defaultMode is ${clip(mode)}` : "a skip-permissions flag is set",
				fix: "Use a default mode that asks before risky actions.",
			})
		}
	}
	return out
}
