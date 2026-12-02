import type { FileEntry } from "./types"

// Pure: LF and CRLF files give the same lines and numbers.
export const splitLines = (text: string): string[] => text.split("\n").map((l) => (l.endsWith("\r") ? l.slice(0, -1) : l))

// Pure: first 4 characters and the length only; a full secret is never printed.
export const redact = (secret: string): string => `${Array.from(secret).slice(0, 4).join("")}... (length ${Array.from(secret).length})`

// Pure: evidence lines can be very long; cap them.
export const clip = (s: string, max = 120): string => (s.length > max ? `${s.slice(0, max)}...` : s)

const base = (path: string): string => path.slice(path.lastIndexOf("/") + 1)

export const isInstructionFile = (path: string): boolean => {
	const name = base(path)
	if (name === "CLAUDE.md" || name === "AGENTS.md" || name === "GEMINI.md" || name === ".cursorrules") return true
	if (path.startsWith(".cursor/rules/")) return true
	return path.startsWith(".claude/") && /\.(md|mdc|txt)$/i.test(name)
}

export const instructionFiles = (files: FileEntry[]): FileEntry[] => files.filter((f) => isInstructionFile(f.path))

// Pure: 1-based line of the first line containing needle, if any.
export const lineOf = (text: string, needle: string): number | undefined => {
	const i = splitLines(text).findIndex((l) => l.includes(needle))
	return i < 0 ? undefined : i + 1
}
