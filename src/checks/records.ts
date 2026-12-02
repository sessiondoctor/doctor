import { isSettings } from "../config"
import { instructionFiles } from "../text"
import type { FileEntry, Finding } from "../types"
import { hasAnyHook, instructionsMatch, LOGGING_WORDING } from "./wording"

export const checkRecords = (files: FileEntry[]): Finding[] => {
	if (instructionFiles(files).length === 0 && !files.some((f) => isSettings(f.path))) return []
	if (hasAnyHook(files) || instructionsMatch(files, LOGGING_WORDING)) return []
	return [
		{
			id: "records.not-found",
			severity: "info",
			file: "(instruction and settings files)",
			evidence: "no hooks configured and no logging or audit wording found (a text match, not proof)",
			fix: "Add a hook or a stated practice that records what the agent did, such as an action log.",
		},
	]
}
