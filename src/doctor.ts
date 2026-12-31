import { statSync } from "node:fs"
import { resolve } from "node:path"

import { checkSafeDefaults } from "./checks/defaults"
import { checkHiddenChars } from "./checks/hidden"
import { checkMcpServers } from "./checks/mcp"
import { checkOutbound } from "./checks/outbound"
import { checkPermissions } from "./checks/permissions"
import { checkRecords } from "./checks/records"
import { checkSecrets } from "./checks/secrets"
import { coverageLines, reviewCoverage } from "./coverage"
import { FEEDBACK_URL, PRODUCT } from "./identity"
import type { FileEntry, Finding, Report, Severity } from "./types"
import { collectFiles } from "./walk"

type Check = { name: string; run: (files: FileEntry[]) => Finding[] }

export const CHECKS: Check[] = [
	{ name: "secrets: key and token patterns in instruction, config, and script files", run: checkSecrets },
	{ name: "hidden characters: invisible or bidirectional Unicode", run: checkHiddenChars },
	{ name: "MCP servers: unpinned launches, non-https remotes, inline secrets", run: checkMcpServers },
	{ name: "permissions: wildcard allow entries and bypass modes", run: checkPermissions },
	{ name: "outbound actions: outside-action tools with no approval hook or wording found", run: checkOutbound },
	{ name: "safe defaults: dry-run, sandbox, or approval wording found in instruction files", run: checkSafeDefaults },
	{ name: "records: hooks or logging wording found", run: checkRecords },
]

export const NOT_CHECKED = [
	"RAG or database quality",
	"sub-agent delegation",
	"network behavior",
	"runtime behavior",
	"files outside the scanned directory",
	"files skipped by the scanner: node_modules, .git, files over 1 MiB, binary or non-UTF-8 files, symlinks leaving the scanned directory",
	"text-match checks (outbound actions, safe defaults, records) are heuristics: a match or a no-match is a hint, not proof",
]

export const NO_FILES = "no instruction or config files found in the scanned directory; nothing was analyzed"

const RANK: Record<Severity, number> = { high: 0, medium: 1, low: 2, info: 3 }

// Pure: severity, then file, then line, then id.
export const sortFindings = (findings: Finding[]): Finding[] =>
	[...findings].sort((a, b) => RANK[a.severity] - RANK[b.severity] || (a.file < b.file ? -1 : a.file > b.file ? 1 : 0) || (a.line ?? 0) - (b.line ?? 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))

// Pure: the report for files already collected.
export const buildReport = (root: string, files: FileEntry[]): Report => ({
	root,
	files: files.length,
	findings: sortFindings(CHECKS.flatMap((c) => c.run(files))),
	checked: CHECKS.map((c) => c.name),
	notChecked: files.length === 0 ? [NO_FILES, ...NOT_CHECKED] : NOT_CHECKED,
	gaps: reviewCoverage(files),
})

// Throws an Error with a clear message when the path is missing or is not a directory.
export const runDoctor = (root: string): Report => {
	const abs = resolve(root)
	let isDir = false
	try {
		isDir = statSync(abs).isDirectory()
	} catch {
		throw new Error(`path not found: ${root}`)
	}
	if (!isDir) throw new Error(`path is not a directory: ${root}`)
	return buildReport(abs, collectFiles(abs))
}

// Pure: replaces every non-ASCII character with a \uXXXX escape.
export const asciiOnly = (s: string): string => s.replace(/[^\x00-\x7f]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`)

export const formatJson = (r: Report): string => asciiOnly(JSON.stringify(r, null, "\t"))

const TITLES: Record<Severity, string> = { high: "High", medium: "Medium", low: "Low", info: "Info" }

export const formatMarkdown = (r: Report): string => {
	const L: string[] = []
	const counts = (["high", "medium", "low", "info"] as Severity[]).map((s) => `${s} ${r.findings.filter((f) => f.severity === s).length}`)
	L.push(`# ${PRODUCT} report`, "", `Scanned: ${r.root}`, `Files read: ${r.files}`, `Findings: ${r.findings.length} (${counts.join(", ")})`, "")
	if (r.findings.length === 0) L.push("No findings.", "")
	for (const s of ["high", "medium", "low", "info"] as Severity[]) {
		const group = r.findings.filter((f) => f.severity === s)
		if (group.length === 0) continue
		L.push(`## ${TITLES[s]} (${group.length})`, "")
		for (const f of group) {
			L.push(`- ${f.id} at ${f.file}${f.line ? `:${f.line}` : ""}`, `  - Evidence: ${f.evidence}`, `  - Fix: ${f.fix}`)
		}
		L.push("")
	}
	L.push(...coverageLines(r.gaps))
	L.push("## Checked", "", ...r.checked.map((c) => `- ${c}`), "")
	L.push("## Not checked", "", ...r.notChecked.map((c) => `- ${c}`), "")
	L.push(`Missing a rule, or a wrong finding? Tell us: ${FEEDBACK_URL} (public page: leave out private names and paths)`, "")
	L.push("An empty report is not proof of safety. This tool reads files locally, sends nothing anywhere, and checks only what is listed above.")
	return asciiOnly(L.join("\n")) + "\n"
}
