import { readdirSync, readFileSync, realpathSync, statSync } from "node:fs"
import { join, relative, sep } from "node:path"

import type { FileEntry } from "./types"

export const MAX_BYTES = 1024 * 1024
const SKIP_DIRS = new Set(["node_modules", ".git"])
const INSTRUCTION_NAMES = new Set(["CLAUDE.md", "AGENTS.md", "GEMINI.md", ".cursorrules", ".mcp.json", "mcp.json", "package.json"])
const SETTINGS_NAMES = new Set(["settings.json", "settings.local.json"])
const SCRIPT_EXT = /\.(sh|bash|zsh|ps1|bat|cmd)$/i

// Pure: decides from a root-relative forward-slash path whether a file is scanned.
export const isScanTarget = (rel: string): boolean => {
	const parts = rel.split("/")
	const name = parts[parts.length - 1]
	const top = parts[0]
	if (parts.length === 1) return INSTRUCTION_NAMES.has(name) || SETTINGS_NAMES.has(name)
	if (top === ".claude" && parts[1] === "worktrees") return false
	if (name === "CLAUDE.md" || name === "AGENTS.md" || name === "GEMINI.md" || name === ".mcp.json" || name === "mcp.json") return true
	if (top === ".claude") return true
	if (top === ".cursor") return parts[1] === "rules"
	if (top === ".vscode") return rel === ".vscode/mcp.json"
	if (top === "scripts") return SCRIPT_EXT.test(name)
	return false
}

// Pure: undefined when the bytes are binary or not valid UTF-8.
export const decodeText = (bytes: Uint8Array): string | undefined => {
	if (bytes.includes(0)) return undefined
	try {
		return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes)
	} catch {
		return undefined
	}
}

const inside = (root: string, p: string): boolean => {
	const r = relative(root, p)
	return r === "" || (!r.startsWith("..") && !r.includes(":") && !r.startsWith(sep))
}

export const collectFiles = (root: string): FileEntry[] => {
	const realRoot = realpathSync(root)
	const out: FileEntry[] = []
	const seen = new Set<string>()
	const walk = (dir: string, rel: string): void => {
		let real: string
		try {
			real = realpathSync(dir)
		} catch {
			return
		}
		if (!inside(realRoot, real) || seen.has(real)) return
		seen.add(real)
		let entries
		try {
			entries = readdirSync(dir, { withFileTypes: true })
		} catch {
			return
		}
		for (const e of entries) {
			const childRel = rel === "" ? e.name : `${rel}/${e.name}`
			const full = join(dir, e.name)
			let isDir = e.isDirectory()
			let isFile = e.isFile()
			if (e.isSymbolicLink()) {
				try {
					if (!inside(realRoot, realpathSync(full))) continue
					const s = statSync(full)
					isDir = s.isDirectory()
					isFile = s.isFile()
				} catch {
					continue
				}
			}
			if (isDir) {
				if (!SKIP_DIRS.has(e.name)) walk(full, childRel)
			} else if (isFile && isScanTarget(childRel)) {
				try {
					if (statSync(full).size > MAX_BYTES) continue
					const text = decodeText(readFileSync(full))
					if (text !== undefined) out.push({ path: childRel, text })
				} catch {
					continue
				}
			}
		}
	}
	walk(root, "")
	return out.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
}
