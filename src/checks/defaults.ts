import { instructionFiles } from "../text"
import type { FileEntry, Finding } from "../types"
import { APPROVAL_WORDING, DRY_RUN_WORDING, instructionsMatch } from "./wording"

export const checkSafeDefaults = (files: FileEntry[]): Finding[] => {
	if (instructionFiles(files).length === 0) return []
	if (instructionsMatch(files, DRY_RUN_WORDING) || instructionsMatch(files, APPROVAL_WORDING)) return []
	return [
		{
			id: "defaults.not-found",
			severity: "info",
			file: "(instruction files)",
			evidence: "no dry-run, sandbox, or approval-before-external-action wording found in instruction files (a text match, not proof)",
			fix: "If external actions are possible, state a safe default such as dry-run first and approval before sending or paying.",
		},
	]
}
