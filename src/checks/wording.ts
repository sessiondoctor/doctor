import { isObject, isSettings, parseJson } from "../config"
import { instructionFiles } from "../text"
import type { FileEntry } from "../types"

// Heuristic wording lists. A match is a hint, a non-match is "not found", never proof of absence.
export const APPROVAL_WORDING = /\b(?:approval|approve|confirm\w*)\b[^.\n]{0,60}\bbefore\b|\bbefore\b[^.\n]{0,80}\b(?:approval|approve|confirm\w*)\b|\b(?:ask|get|require|requires|wait for|obtain|need)\b[^.\n]{0,40}\b(?:approval|permission|confirmation|confirm)\b|\bhuman[- ]in[- ]the[- ]loop\b|\bask (?:the user|me|first)\b/i

export const DRY_RUN_WORDING = /\bdry[- ]?run\b|\bsandbox\w*\b/i

export const LOGGING_WORDING = /\b(?:audit\w*|logging|logged|receipts?|journal\w*|keep a record|record (?:every|all|each))\b/i

// Pure: true when any instruction file matches.
export const instructionsMatch = (files: FileEntry[], re: RegExp): boolean => instructionFiles(files).some((f) => re.test(f.text))

const hookEntries = (files: FileEntry[]): { event: string; count: number }[] => {
	const out: { event: string; count: number }[] = []
	for (const f of files.filter((x) => isSettings(x.path))) {
		const hooks = parseJson(f.text)?.hooks
		if (!isObject(hooks)) continue
		for (const [event, v] of Object.entries(hooks)) out.push({ event, count: Array.isArray(v) ? v.length : 0 })
	}
	return out
}

// Pure: a PreToolUse hook is configured in a settings file.
export const hasPreToolUseHook = (files: FileEntry[]): boolean => hookEntries(files).some((h) => h.event === "PreToolUse" && h.count > 0)

// Pure: any hook is configured in settings, or hook scripts exist under .claude/hooks.
export const hasAnyHook = (files: FileEntry[]): boolean => hookEntries(files).some((h) => h.count > 0) || files.some((f) => f.path.startsWith(".claude/hooks/"))
