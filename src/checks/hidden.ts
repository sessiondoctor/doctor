import { isInstructionFile, splitLines } from "../text"
import type { FileEntry, Finding } from "../types"

const isHidden = (cp: number): boolean =>
	(cp >= 0x200b && cp <= 0x200f) || cp === 0x2060 || cp === 0xfeff || (cp >= 0x202a && cp <= 0x202e) || (cp >= 0x2066 && cp <= 0x2069) || (cp >= 0xe0000 && cp <= 0xe007f)

// Joiners and direction marks are normal between non-ASCII characters (emoji sequences, RTL scripts).
const isJoinerOrMark = (cp: number): boolean => cp >= 0x200c && cp <= 0x200f

// Pure: hidden code points on one line; a BOM at position 0 of the file is skipped.
export const hiddenOnLine = (line: string, skipFirst: boolean): number[] => {
	const cps = Array.from(line).map((c) => c.codePointAt(0)!)
	const found: number[] = []
	cps.forEach((cp, i) => {
		if (!isHidden(cp)) return
		if (skipFirst && i === 0 && cp === 0xfeff) return
		if (isJoinerOrMark(cp) && i > 0 && i < cps.length - 1 && cps[i - 1] > 0x7f && cps[i + 1] > 0x7f) return
		found.push(cp)
	})
	return found
}

const hex = (cp: number): string => `U+${cp.toString(16).toUpperCase().padStart(4, "0")}`

export const checkHiddenChars = (files: FileEntry[]): Finding[] => {
	const out: Finding[] = []
	for (const f of files) {
		const instruction = isInstructionFile(f.path)
		splitLines(f.text).forEach((line, i) => {
			const found = hiddenOnLine(line, i === 0)
			if (found.length === 0) return
			out.push({
				id: "hidden.unicode",
				severity: instruction ? "high" : "medium",
				file: f.path,
				line: i + 1,
				evidence: `${found.length} invisible or bidirectional character(s): ${[...new Set(found)].map(hex).join(", ")}`,
				fix: "Delete the invisible characters; they can hide instructions from a human reviewer.",
			})
		})
	}
	return out
}
