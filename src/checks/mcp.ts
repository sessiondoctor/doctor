import { isMcpConfig, isObject, jsonConfigs, parseJson, serversOf, type Json, type Server } from "../config"
import { clip, lineOf, redact } from "../text"
import type { FileEntry, Finding } from "../types"
import { looksSecret, matchSecret } from "./secrets"

const LAUNCHERS = new Set(["npx", "bunx", "uvx"])
const VALUE_FLAGS = new Set(["-p", "--package", "--from", "--with", "-c", "--call"])
const SPEC_FLAGS = new Set(["-p", "--package", "--from"])
const SECRET_KEY = /key|token|secret|passw|auth|credential/i
const EXACT = /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.+-]*)?$/

// Pure: the launcher and its arguments, seeing through `cmd /c` and a single-string command.
export const launchOf = (config: Json): { tool: string; args: string[] } | undefined => {
	const command = typeof config.command === "string" ? config.command : undefined
	if (!command) return undefined
	const args = Array.isArray(config.args) ? config.args.filter((a): a is string => typeof a === "string") : []
	let tokens = args.length === 0 && /\s/.test(command.trim()) ? command.trim().split(/\s+/) : [command, ...args]
	const name = (t: string): string => t.replace(/^.*[\\/]/, "").replace(/\.(cmd|exe|bat)$/i, "").toLowerCase()
	if (name(tokens[0]) === "cmd" && /^\/[ck]$/i.test(tokens[1] ?? "")) tokens = tokens.slice(2)
	const tool = name(tokens[0] ?? "")
	if (tool === "pnpm" && tokens[1] === "dlx") return { tool: "pnpm dlx", args: tokens.slice(2) }
	return LAUNCHERS.has(tool) ? { tool, args: tokens.slice(1) } : undefined
}

// Pure: the package spec a launcher runs (first non-flag argument, or the value of --from and friends).
export const packageSpec = (args: string[]): string | undefined => {
	let first: string | undefined
	for (let i = 0; i < args.length; i++) {
		const a = args[i]
		const eq = a.indexOf("=")
		const flag = a.startsWith("-") ? (eq > 0 ? a.slice(0, eq) : a) : undefined
		if (flag) {
			if (SPEC_FLAGS.has(flag)) return eq > 0 ? a.slice(eq + 1) : args[i + 1]
			if (VALUE_FLAGS.has(flag) && eq < 0) i++
			continue
		}
		first ??= a
	}
	return first
}

// Pure: only an exact version counts as pinned; latest, ranges, tags, and no version do not.
export const isPinned = (spec: string): boolean => {
	const m = /^(?:@[^/@]+\/)?[^@=]+(?:@|==)(.+)$/.exec(spec)
	return m !== null && EXACT.test(m[1])
}

const isRemoteInsecure = (url: string): boolean => {
	const m = /^(http|ws):\/\/([^/:?#]+|\[[^\]]*\])/i.exec(url.trim())
	return m !== null && !/^(localhost|127\.0\.0\.1|\[::1\])$/i.test(m[2])
}

const stringMap = (v: unknown): [string, string][] => (isObject(v) ? Object.entries(v).filter((e): e is [string, string] => typeof e[1] === "string") : [])

const isReference = (v: string): boolean => /^\$\{?[A-Za-z_]/.test(v.trim()) || /^\$\{.*\}$/.test(v.trim())

const serversIn = (f: FileEntry): { doc?: Json; servers: Server[] } => {
	const doc = parseJson(f.text)
	return { doc, servers: doc ? serversOf(doc) : [] }
}

export const checkMcpServers = (files: FileEntry[]): Finding[] => {
	const out: Finding[] = []
	for (const f of jsonConfigs(files)) {
		const { doc, servers } = serversIn(f)
		if (!doc) {
			if (isMcpConfig(f.path) || f.path === ".vscode/mcp.json") {
				out.push({ id: "mcp.parse", severity: "low", file: f.path, evidence: `could not parse ${f.path}`, fix: "Fix the JSON so servers in this file can be checked." })
			}
			continue
		}
		for (const s of servers) {
			const where = (needle: string): number | undefined => lineOf(f.text, needle) ?? lineOf(f.text, `"${s.name}"`)
			const launch = launchOf(s.config)
			if (launch) {
				const spec = packageSpec(launch.args)
				if (spec && !isPinned(spec)) {
					out.push({
						id: "mcp.unpinned",
						severity: "medium",
						file: f.path,
						line: where(spec),
						evidence: `server "${s.name}" runs ${launch.tool} ${clip(spec)} without an exact version`,
						fix: "Pin the package to an exact version, for example name@1.2.3.",
					})
				}
			}
			const url = typeof s.config.url === "string" ? s.config.url : undefined
			if (url && isRemoteInsecure(url)) {
				out.push({
					id: "mcp.http",
					severity: "high",
					file: f.path,
					line: where(url),
					evidence: `server "${s.name}" uses a non-https remote url ${clip(url.replace(/\/\/[^/@]*@/, "//***@"))}`,
					fix: "Use an https url so traffic is encrypted.",
				})
			}
			for (const [k, v] of [...stringMap(s.config.env), ...stringMap(s.config.headers)]) {
				if (isReference(v) || v === "") continue
				const hit = matchSecret(v)
				if (hit || (SECRET_KEY.test(k) && v.length >= 16 && looksSecret(v))) {
					out.push({
						id: "mcp.inline-secret",
						severity: "high",
						file: f.path,
						line: where(`"${k}"`),
						evidence: `server "${s.name}" sets ${k} to a literal value ${redact(v)}`,
						fix: "Reference an environment variable instead of a literal secret, and rotate this one.",
					})
				}
			}
		}
	}
	return out
}

// Pure: sorted unique server names across all parsed MCP and settings files.
export const mcpServerNames = (files: FileEntry[]): string[] => {
	const names = new Set<string>()
	for (const f of jsonConfigs(files)) for (const s of serversIn(f).servers) names.add(s.name)
	return [...names].sort()
}
