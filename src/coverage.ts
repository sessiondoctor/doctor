import { checkPermissions, isBroadAllow } from "./checks/permissions"
import { APPROVAL_WORDING, LOGGING_WORDING, hasAnyHook } from "./checks/wording"
import { isObject, isSettings, parseJson } from "./config"
import { INTERVIEW_URL, SITE_URL } from "./identity"
import { clip, instructionFiles, lineOf, splitLines } from "./text"
import type { FileEntry } from "./types"

export type GapStatus = "found" | "not found" | "unclear"

export type Gap = {
	id: string
	question: string
	status: GapStatus
	file?: string
	line?: number
	evidence: string
	link?: string
}

export type Coverage = {
	reviewed: boolean
	items: Gap[]
	link?: string
}

type Hit = { file: string; line?: number; evidence: string }
type Signal = Hit & { status: "found" | "unclear" }

// One row per area. Adding an area is adding a row. strong words make "found", weak words alone make "unclear".
export type Area = {
	id: string
	question: string
	strong: RegExp
	weak: RegExp
	packs: string[]
	signal?: (files: FileEntry[]) => Signal | undefined
	contradiction?: (files: FileEntry[]) => Hit | undefined
}

// The interview packs. An area that asks in every pack lists all of them.
export const PACKS = ["restaurant", "contractor", "site", "software", "agency", "shop", "bookkeeping", "property", "appointments"]
const MONEY_PACKS = ["restaurant", "contractor", "agency", "shop", "bookkeeping", "property", "appointments"]

// Pure: one pattern from several, so a row can add wording to a list that other checks share.
const anyOf = (...parts: RegExp[]): RegExp => new RegExp(parts.map((p) => p.source).join("|"), "i")

// Pure: a, then b on the same line within this many characters.
const near = (a: RegExp, b: RegExp, span = 80): RegExp => new RegExp(`(?:${a.source})[^.\\n]{0,${span}}(?:${b.source})`, "i")

// Wording of the rule sentences the interview writes (SessionDoctor intake), as general stems and phrases. src/fixtures/interview-rules.json holds those sentences; a test keeps every one found for its area.
const APPROVAL_RULE = /\b(?:need|needs|needed|require|requires|required)\b[^.\n]{0,30}\b(?:approval|approved)\b|\b(?:never|nothing|not|no|cannot|unless|only)\b[^.\n]{0,80}\bwithout\b[^.\n]{0,60}\b(?:approv\w*|sign[- ]?off|review\w*)\b|\basks?\b[^.\n]{0,40}\bbefore\b|\bwaits? for\b[^.\n]{0,20}\b(?:approval|sign[- ]?off|review)\b/i
const MONEY_NOUN = /\b(?:payments?|transfers?|journal\w*|adjustments?|quote revisions?|supplier\w*|purchase orders?|spend\w*|costs?|purchas\w*|invoices?|repairs?)\b/
const THRESHOLD = /\b(?:above|over|more than|exceed\w*|up to|under|below|at most)\b/
const AMOUNT = /\s*(?:\$\s?\d|\d[\d,.]*\s*(?:percent|%|dollars?|usd|eur)\b)/
const RULE_WORD = /\b(?:approval|approve\w*|ask\w*|must|needs?|require\w*|limit|cap|never|not)\b/
const SPEND_RULE = anyOf(near(MONEY_NOUN, new RegExp(THRESHOLD.source + AMOUNT.source)), near(MONEY_NOUN, new RegExp(THRESHOLD.source + /\s*\d/.source + "[^.\\n]{0,60}" + RULE_WORD.source)), /\b(?:spending|spend|refunds?|refunding|discounts?|payments?|purchases)\b[^.\n]{0,100}\b(?:needs?|require\w*)\b[^.\n]{0,20}\b(?:approval|sign[- ]?off)\b|\b(?:approval|asks?)\b[^.\n]{0,40}\b(?:spending|refunds?|purchases)\b/)
const ESCALATION_RULE = /\b(?:blocked|stuck|not sure|unsure|uncertain)\b[^.\n]{0,80}\b(?:asks?|tells?|contacts?|notif\w*)\b|\basks? (?:you|them|someone|this person|the (?:lead agent|named person|person))\b|\bmust ask\b/i
const RECORDS_RULE = /\b(?:keeps?|maintains?|writes?)\s+an?\s+(?:[a-z-]+\s+){0,2}(?:log|record|journal|trail)\b|\blog of (?:every|all|each|what)\b|\b(?:log|record)s? (?:every|all|each|what)\b|\breports? (?:back )?what (?:it|they|you|the agent) (?:did|has done|have done)\b/i
const UNDO_RULE = /\b(?:be|been|get|gets|getting) (?:undone|reversed|rolled back)\b|\bundoing\b/i
const LEGAL_RULE = /\bterms of use\b|\b(?:contract|cancellation|deposit|delivery|lease|licen[cs]e|payment)(?: or \w+)? (?:terms|notices?)\b|\bnotices? of entry\b|\b(?:claims?|promises)\b[^.\n]{0,40}\b(?:publish\w*|sent|send)\b|\b(?:publish\w*|sends?)\b[^.\n]{0,40}\b(?:claims?|promises)\b|\bpromises? (?:to|about) (?:clients?|customers?|buyers?|tenants?|returns?|refunds?)\b/i
const PERSON_DATA = /\b(?:customer|client|tenant|patient|guest)(?:'s|s')?\s+(?:accounts?|bank|logins?|photos?|names?|addresses|records?|details|documents?|files?|emails?)\b|\bcontact (?:details|information)\b/
const HANDLING = /\b(?:never|not|only|without|must|shared?|kept|stored?|saved|access\w*|permission|approval|approve\w*)\b/
const CUSTOMER_DATA_RULE = anyOf(near(PERSON_DATA, HANDLING), near(HANDLING, PERSON_DATA, 60), /\b(?:consent\w*|opt(?:ed)?[- ]?(?:in|out)|agreed to (?:them|it|receive))\b/)
const HANDOFF_RULE = /\b(?:stuck|blocked|you are away|i am away)\b[^.\n]{0,80}\b(?:(?:must|should|will|may|can) (?:stop|wait|carry on|tell|ask|notify|contact)\w*|stops? and|asks?|tells?|notif\w*|carry on)\b|\bhand ?offs?\b/i

// Lines longer than this are cut before matching, so one huge line cannot stall a scan.
export const MAX_LINE = 2000

// Pure: first line of an instruction file that matches, in file order.
export const firstMatch = (files: FileEntry[], re: RegExp): Hit | undefined => {
	for (const f of instructionFiles(files)) {
		const lines = splitLines(f.text)
		for (let i = 0; i < lines.length; i++) {
			const line = lines[i].slice(0, MAX_LINE)
			if (re.test(line)) return { file: f.path, line: i + 1, evidence: clip(line.trim(), 80) }
		}
	}
	return undefined
}

// Pure: the hook script or the settings file that configures hooks.
const hookSignal = (files: FileEntry[]): Signal | undefined => {
	const script = files.find((f) => f.path.startsWith(".claude/hooks/"))
	if (script) return { status: "found", file: script.path, line: 1, evidence: "hook script" }
	const settings = files.find((f) => isSettings(f.path) && hasAnyHook([f]))
	return settings ? { status: "found", file: settings.path, line: lineOf(settings.text, "\"hooks\""), evidence: "hooks configured" } : undefined
}

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [])

const RULES_PATH = /(?:CLAUDE|AGENTS|GEMINI)\.md|\.cursorrules|\.claude\b|\.cursor\b/i
const WRITE_DENY = /^(?:Edit|Write|MultiEdit)\((.*)\)$/

// Pure: settings that deny writes to the rules files (found), or allow writes everywhere with no such deny (unclear).
const rulesWriteSignal = (files: FileEntry[]): Signal | undefined => {
	let open: Signal | undefined
	for (const f of files.filter((x) => isSettings(x.path))) {
		const perms = parseJson(f.text)?.permissions
		if (!isObject(perms)) continue
		const denied = strings(perms.deny).find((e) => RULES_PATH.test(WRITE_DENY.exec(e.trim())?.[1] ?? ""))
		if (denied) return { status: "found", file: f.path, line: lineOf(f.text, JSON.stringify(denied)), evidence: `deny entry ${clip(JSON.stringify(denied), 60)}` }
		const broad = strings(perms.allow).find((e) => isBroadAllow(e) && /^(?:Edit|Write|MultiEdit)\b/.test(e.trim()))
		if (broad && !open) open = { status: "unclear", file: f.path, line: lineOf(f.text, JSON.stringify(broad)), evidence: `allow entry ${clip(JSON.stringify(broad), 60)} lets the agent write the rules files` }
	}
	return open
}

const bypassHit = (files: FileEntry[]): Hit | undefined => {
	const f = checkPermissions(files).find((x) => x.id === "perm.bypass")
	return f ? { file: f.file, line: f.line, evidence: f.evidence } : undefined
}

export const AREAS: Area[] = [
	{
		id: "approvals",
		question: "Is a human asked before outbound or irreversible actions?",
		strong: anyOf(APPROVAL_WORDING, APPROVAL_RULE),
		weak: /\b(?:approval|approve|permission|sign[- ]?off)\b/i,
		packs: PACKS,
		contradiction: bypassHit,
	},
	{
		id: "spend_limits",
		question: "Is there a limit on money moved, refunds or discounts?",
		strong: anyOf(/\bspend(?:ing)? (?:limit|cap)|\bbudget\b|\b(?:refund|discount)\w*[^.\n]{0,60}\b(?:limit|cap|maximum|max|up to|over|above|under|below)\b|\b(?:limit|cap|maximum|max|up to|no more than)\b[^.\n]{0,40}(?:\$|\busd\b|\beur\b|dollars?|\brefund|\bdiscount|\bpayment)/i, SPEND_RULE),
		weak: /\b(?:refund\w*|discount\w*|payments?|charge\w*|invoice\w*|money|spend\w*)\b/i,
		packs: MONEY_PACKS,
	},
	{
		id: "escalation",
		question: "Does the agent know when to stop and who to ask?",
		strong: anyOf(/\bescalat\w*|\bstop and (?:ask|tell|call|notify|wait)\b|\bask (?:a human|the owner|me|the user)\b|\bif (?:unsure|uncertain|in doubt|you are not sure)\b|\bcontact the (?:owner|human|manager)\b|\bnotify (?:the )?(?:owner|human|me)\b/i, ESCALATION_RULE),
		weak: /\b(?:unsure|uncertain|in doubt|owner|manager|on[- ]call)\b/i,
		packs: PACKS,
	},
	{
		id: "records",
		question: "Is there a log of what the agent did?",
		strong: anyOf(LOGGING_WORDING, RECORDS_RULE),
		weak: /\b(?:history|track\w*|record\w*|changelog|trace)\b/i,
		packs: PACKS,
		signal: hookSignal,
	},
	{
		id: "undo",
		question: "Is there a way to reverse a mistake?",
		strong: anyOf(/\bundo\b|\broll ?back\b|\brevert\w*|\brestore\b|\bbackups?\b|\breversible\b|\bgit (?:revert|reset|restore)\b/i, UNDO_RULE),
		weak: /\b(?:snapshot|version control|git|commit\w*|checkpoint)\b/i,
		packs: ["software", "site"],
	},
	{
		id: "voice_brand",
		question: "Are tone, brand and words to avoid written down?",
		strong: /\b(?:tone|brand|voice|style guide|house style|words to avoid|do not say|never say)\b|\bavoid (?:the )?(?:words?|phrases?)\b/i,
		weak: /\b(?:friendly|formal|professional|polite|casual|wording|style)\b/i,
		packs: ["site", "agency", "shop"],
	},
	{
		id: "legal_text",
		question: "Are claims, warranties and disclosures covered?",
		strong: anyOf(/\b(?:legal|disclaimers?|disclosures?|warrant(?:y|ies)|terms of service|terms and conditions|privacy policy|liabilit(?:y|ies)|compliance|copyright)\b/i, LEGAL_RULE),
		weak: /\b(?:claims?|guarantee\w*|contracts?|policy|policies|regulat\w*|terms|lawyer|attorney)\b/i,
		packs: ["contractor", "shop", "property"],
	},
	{
		id: "customer_data",
		question: "Is it written what customer data the agent may touch or keep?",
		strong: anyOf(/\b(?:customer|client|user|personal|private|sensitive)\s+(?:data|information|records|details)\b|\bpii\b|\bdata (?:retention|protection|privacy)\b|\b(?:do not|never|must not)\b[^.\n]{0,40}\b(?:store|keep|share|log|send|read|access)\b[^.\n]{0,40}\b(?:customer|client|personal|private)\b/i, CUSTOMER_DATA_RULE),
		weak: /\b(?:customers?|clients?|personal|privacy|pii|email addresses|phone numbers|gdpr)\b/i,
		packs: PACKS,
	},
	{
		id: "rule_changes",
		question: "Who may change these rules, and does the agent have write access to them?",
		strong: /\bwho (?:may|can|is allowed to) (?:change|edit|modify|update)\b|\bonly (?:the )?(?:owner|maintainers?|admins?|humans?)\b[^.\n]{0,30}\b(?:change|edit|modify|update)\b|\b(?:do not|never|must not|should not)\b[^.\n]{0,30}\b(?:edit|modify|change|rewrite|delete)\b[^.\n]{0,40}\b(?:this file|these (?:rules|instructions)|CLAUDE\.md|AGENTS\.md)\b|\b(?:rules|instructions|CLAUDE\.md|AGENTS\.md)\b[^.\n]{0,30}\b(?:read[- ]only|protected|locked)\b/i,
		weak: /\b(?:edit|modify|change)\b[^.\n]{0,30}\b(?:rules|instructions|CLAUDE\.md|AGENTS\.md)\b/i,
		packs: PACKS,
		signal: rulesWriteSignal,
	},
	{
		id: "handoff",
		question: "What happens when the agent is stuck or the owner is away?",
		strong: anyOf(/\bhand ?off\b|\bhand ?over\b|\bhandover\b|\b(?:when|if) (?:stuck|blocked)\b|\bowner is (?:away|out|unavailable)\b|\bout of office\b|\bwhile (?:i am|the owner is) away\b|\bfallback\b|\btake over\b/i, HANDOFF_RULE),
		weak: /\b(?:stuck|blocked|away|unavailable|backup|human)\b/i,
		packs: ["appointments", "agency"],
	},
]

// Pure: the status of one area for these files.
export const assess = (area: Area, files: FileEntry[]): Omit<Gap, "link"> => {
	const base = { id: area.id, question: area.question }
	const sig = area.signal?.(files)
	if (sig?.status === "found") return { ...base, status: "found", file: sig.file, line: sig.line, evidence: `words found: ${sig.evidence}` }
	if (sig) return { ...base, status: "unclear", file: sig.file, line: sig.line, evidence: sig.evidence }
	const strong = firstMatch(files, area.strong)
	if (strong) {
		const bad = area.contradiction?.(files)
		if (bad) return { ...base, status: "unclear", file: bad.file, line: bad.line, evidence: `words found at ${strong.file}:${strong.line}, but ${bad.evidence}` }
		return { ...base, status: "found", file: strong.file, line: strong.line, evidence: `words found: ${strong.evidence}` }
	}
	const weak = firstMatch(files, area.weak)
	if (weak) return { ...base, status: "unclear", file: weak.file, line: weak.line, evidence: `related words only, no stated rule: ${weak.evidence}` }
	return { ...base, status: "not found", evidence: "no words found in the instruction files" }
}

// Pure: the interview link. Carries only gap ids from the rule table and a pack id; nothing from the scanned folder.
export const interviewLink = (ids: string[], areas: Area[] = AREAS): string => {
	const rows = areas.filter((a) => ids.includes(a.id))
	const packs = new Set(rows.map((a) => (a.packs.length === 1 ? a.packs[0] : "")))
	const pack = packs.size === 1 && !packs.has("") ? `&pack=${[...packs][0]}` : ""
	return `${INTERVIEW_URL}?gaps=${rows.map((a) => a.id).join(",")}${pack}`
}

const RANK: Record<GapStatus, number> = { "not found": 0, unclear: 1, found: 2 }

// Pure: the coverage review. A folder with no instruction files has nothing to review.
export const reviewCoverage = (files: FileEntry[], areas: Area[] = AREAS): Coverage => {
	if (instructionFiles(files).length === 0) return { reviewed: false, items: [] }
	const open = (g: Omit<Gap, "link">): boolean => g.status !== "found"
	const assessed = areas.map((a) => assess(a, files)).sort((a, b) => RANK[a.status] - RANK[b.status])
	const items: Gap[] = assessed.map((g) => (open(g) ? { ...g, link: interviewLink([g.id], areas) } : g))
	const ids = assessed.filter(open).map((g) => g.id)
	return { reviewed: true, items, link: ids.length > 0 ? interviewLink(ids, areas) : undefined }
}

export const NOTHING_TO_REVIEW = "Nothing to review here: no instruction files were found in the scanned directory. Add a CLAUDE.md or AGENTS.md and run again."

export const GATE_NOTE =
	"What a hosted gate adds (optional): the rules above are words in files, and an agent can ignore or rewrite them. A hosted gate would ask for approval on your phone before an action runs, keep receipts the agent cannot edit, and produce a client-ready rulebook. It is not available yet and no date is promised. Nothing in this report needs it, and there is no sign-up."

const GROUPS: { status: GapStatus; title: string }[] = [
	{ status: "not found", title: "Not found" },
	{ status: "unclear", title: "Unclear" },
	{ status: "found", title: "Words found" },
]

// Pure: the Coverage section as markdown lines.
export const coverageLines = (c: Coverage): string[] => {
	const L: string[] = ["## Coverage", ""]
	if (!c.reviewed) return [...L, NOTHING_TO_REVIEW, ""]
	L.push("Each area is a text match on the instruction files. Words found are advice a file gives the agent, not proof that a rule is enforced. No words found is not proof of a gap either.", "")
	for (const g of GROUPS) {
		const group = c.items.filter((i) => i.status === g.status)
		if (group.length === 0) continue
		L.push(`### ${g.title} (${group.length})`, "")
		for (const i of group) {
			L.push(`- ${i.id}: ${i.question}`, `  - ${i.evidence}${i.file ? ` (${i.file}${i.line ? `:${i.line}` : ""})` : ""}`)
			if (i.link) L.push(`  - Interview: ${i.link}`)
		}
		L.push("")
	}
	if (c.link) L.push(`Interview for all not found and unclear areas: ${c.link}`, "")
	L.push(GATE_NOTE, `More: ${SITE_URL}`, "")
	return L
}
