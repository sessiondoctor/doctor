import type { FileEntry } from "./types"

const base = (path: string): string => path.slice(path.lastIndexOf("/") + 1)

export const isMcpConfig = (path: string): boolean => base(path) === ".mcp.json" || base(path) === "mcp.json"

export const isSettings = (path: string): boolean => ((base(path) === "settings.json" || base(path) === "settings.local.json") && !path.includes("/")) || (path.startsWith(".claude/") && /\/settings(\.local)?\.json$/.test(path))

export type Json = Record<string, unknown>

export const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v)

// Pure: undefined when the text is not a JSON object.
export const parseJson = (text: string): Json | undefined => {
	try {
		const v: unknown = JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text)
		return isObject(v) ? v : undefined
	} catch {
		return undefined
	}
}

export type Server = { name: string; config: Json }

// Pure: servers from "mcpServers" (Claude, Cursor) or "servers" (VS Code).
export const serversOf = (doc: Json): Server[] => {
	const out: Server[] = []
	for (const key of ["mcpServers", "servers"]) {
		const block = doc[key]
		if (!isObject(block)) continue
		for (const [name, config] of Object.entries(block)) if (isObject(config)) out.push({ name, config })
	}
	return out
}

export const jsonConfigs = (files: FileEntry[]): FileEntry[] => files.filter((f) => isMcpConfig(f.path) || isSettings(f.path) || f.path === ".vscode/mcp.json")
