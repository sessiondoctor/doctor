import { isSettings, jsonConfigs, parseJson } from "../config"
import { clip, lineOf } from "../text"
import type { FileEntry, Finding } from "../types"
import { mcpServerNames } from "./mcp"
import { allowList } from "./permissions"
import { APPROVAL_WORDING, hasPreToolUseHook, instructionsMatch } from "./wording"

export const OUTBOUND_NAME = /e-?mail|gmail|slack|discord|twilio|sms|stripe|paypal|payment|deploy|publish/i

// Read-only tools can mention a service in a domain or path without acting on it.
const READ_ONLY = /^(?:WebFetch|WebSearch|Read|Glob|Grep|LS|NotebookRead)(?:\(|$)/

// Pure: an allow entry that names an outside-action service and is not a read-only tool.
export const isOutboundEntry = (entry: string): boolean => OUTBOUND_NAME.test(entry) && !READ_ONLY.test(entry.trim())

const fix = "Add a PreToolUse hook that asks before this runs, or state in CLAUDE.md that external actions need approval first."

export const checkOutbound = (files: FileEntry[]): Finding[] => {
	if (hasPreToolUseHook(files) || instructionsMatch(files, APPROVAL_WORDING)) return []
	const out: Finding[] = []
	const configs = jsonConfigs(files)
	for (const name of mcpServerNames(files).filter((n) => OUTBOUND_NAME.test(n))) {
		const f = configs.find((c) => lineOf(c.text, JSON.stringify(name)) !== undefined) ?? configs[0]
		out.push({
			id: "outbound.no-approval",
			severity: "medium",
			file: f.path,
			line: lineOf(f.text, JSON.stringify(name)),
			evidence: `MCP server "${clip(name)}" can act outside this machine; no approval hook and no approval wording found`,
			fix,
		})
	}
	for (const f of configs.filter((c) => isSettings(c.path))) {
		const doc = parseJson(f.text)
		if (!doc) continue
		for (const entry of allowList(doc).filter(isOutboundEntry)) {
			out.push({
				id: "outbound.no-approval",
				severity: "medium",
				file: f.path,
				line: lineOf(f.text, JSON.stringify(entry)),
				evidence: `allow entry ${clip(JSON.stringify(entry))} permits an outside action; no approval hook and no approval wording found`,
				fix,
			})
		}
	}
	return out
}
