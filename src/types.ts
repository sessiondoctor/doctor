import type { Coverage } from "./coverage"

export type Severity = "high" | "medium" | "low" | "info"

export type Finding = {
	id: string
	severity: Severity
	file: string
	line?: number
	evidence: string
	fix: string
}

export type FileEntry = { path: string; text: string }

export type Report = {
	root: string
	files: number
	findings: Finding[]
	checked: string[]
	notChecked: string[]
	gaps: Coverage
}
