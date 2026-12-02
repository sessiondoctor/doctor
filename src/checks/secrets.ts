import { redact, splitLines } from "../text"
import type { FileEntry, Finding } from "../types"

type Kind = { id: string; label: string; re: RegExp }

const SPECIFIC: Kind[] = [
	{ id: "secret.aws", label: "AWS access key id", re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
	{ id: "secret.github", label: "GitHub token", re: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,})/ },
	{ id: "secret.slack", label: "Slack token", re: /\bxox[abprs]-[A-Za-z0-9-]{10,}/ },
	{ id: "secret.anthropic", label: "Anthropic API key", re: /\bsk-ant-[A-Za-z0-9_-]{20,}/ },
	{ id: "secret.openai", label: "OpenAI API key", re: /\bsk-(?!ant-)(?:proj-)?[A-Za-z0-9_-]{32,}/ },
	{ id: "secret.private-key", label: "private key block", re: /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/ },
]

const GENERIC = /(?:api[_-]?key|secret|token|passw(?:or)?d|auth)["']?\s*[:=]\s*["']?([A-Za-z0-9_\-+=.]{20,})["']?/i
const PLACEHOLDER = /example|your|xxx|changeme|placeholder|dummy|sample|redacted|\*\*\*/i

// Pure: a generic value must look random, not like a word, path, or placeholder.
export const looksSecret = (v: string): boolean => /[A-Za-z]/.test(v) && /\d/.test(v) && !PLACEHOLDER.test(v) && !/^(.)\1+$/.test(v) && !/^[\d.]+$/.test(v)

// Pure: the first specific secret pattern found in a string, if any.
export const matchSecret = (s: string): { id: string; label: string; match: string } | undefined => {
	for (const k of SPECIFIC) {
		const m = k.re.exec(s)
		if (m) return { id: k.id, label: k.label, match: m[0] }
	}
	return undefined
}

const FIX = "Remove the secret from this file, rotate it, and load it from the environment or a secret store."

export const checkSecrets = (files: FileEntry[]): Finding[] => {
	const out: Finding[] = []
	for (const f of files) {
		splitLines(f.text).forEach((line, i) => {
			let hit = false
			for (const k of SPECIFIC) {
				const m = k.re.exec(line)
				if (!m) continue
				hit = true
				out.push({ id: k.id, severity: "high", file: f.path, line: i + 1, evidence: `${k.label} ${redact(m[0])}`, fix: FIX })
			}
			if (hit) return
			const g = GENERIC.exec(line)
			if (g && looksSecret(g[1])) {
				out.push({ id: "secret.generic", severity: "medium", file: f.path, line: i + 1, evidence: `value assigned to a secret-like name ${redact(g[1])}`, fix: FIX })
			}
		})
	}
	return out
}
