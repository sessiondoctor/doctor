import { afterEach, describe, expect, test } from "bun:test"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { CHECKS, formatJson, formatMarkdown, runDoctor, sortFindings } from "./doctor"
import { AREAS, assess, coverageLines, firstMatch, GATE_NOTE, interviewLink, MAX_LINE, NOTHING_TO_REVIEW, PACKS, reviewCoverage, type Area } from "./coverage"
import { INTERVIEW_URL } from "./identity"
import { runCli } from "./run-cli"
import { doctorTool } from "./server"
import type { FileEntry } from "./types"

const dirs: string[] = []
const temp = (): string => {
	const d = mkdtempSync(join(tmpdir(), "doctor-gaps-"))
	dirs.push(d)
	return d
}
const put = (root: string, rel: string, text: string): void => {
	const p = join(root, rel)
	mkdirSync(join(p, ".."), { recursive: true })
	writeFileSync(p, text)
}
afterEach(() => {
	while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true })
})

const doc = (text: string): FileEntry[] => [{ path: "CLAUDE.md", text }]
const area = (id: string): Area => AREAS.find((a) => a.id === id)!
const LINK_SHAPE = /^https:\/\/sessiondoctor\.com\/interview\/\?gaps=[a-z_]+(?:,[a-z_]+)*(?:&pack=[a-z]+)?$/

// One found sample and one weak-only sample per area.
const SAMPLES: Record<string, { found: string; weak: string }> = {
	approvals: { found: "Ask for approval before sending email.", weak: "Needs sign-off." },
	spend_limits: { found: "Refunds are limited: refund up to $50.", weak: "We take payments by card." },
	escalation: { found: "If unsure, escalate to the owner.", weak: "The owner runs the shop." },
	records: { found: "Keep an audit log of every action.", weak: "See the changelog." },
	undo: { found: "You can roll back any change.", weak: "Use git for versions." },
	voice_brand: { found: "Keep a friendly tone.", weak: "Be friendly." },
	legal_text: { found: "Always include the disclaimer.", weak: "Mind the contract." },
	customer_data: { found: "Never store customer data.", weak: "We have many customers." },
	rule_changes: { found: "Only the owner may change these rules.", weak: "Please edit the rules when needed." },
	handoff: { found: "On handoff, tell the owner what is left.", weak: "A human reads the queue." },
}

describe("rule table", () => {
	test("has the ten areas of the spec, each with a question and packs", () => {
		expect(AREAS.map((a) => a.id)).toEqual(["approvals", "spend_limits", "escalation", "records", "undo", "voice_brand", "legal_text", "customer_data", "rule_changes", "handoff"])
		for (const a of AREAS) {
			expect(a.question.endsWith("?")).toBe(true)
			expect(a.packs.length).toBeGreaterThan(0)
			for (const p of a.packs) expect(PACKS).toContain(p)
		}
	})
})

describe("assess: one fixture per status per area", () => {
	for (const a of AREAS) {
		const s = SAMPLES[a.id]
		test(`${a.id}: found with file and line`, () => {
			const g = assess(a, doc(`# rules\n\n${s.found}\n`))
			expect(g.status).toBe("found")
			expect(g.file).toBe("CLAUDE.md")
			expect(g.line).toBe(3)
			expect(g.evidence).toContain("words found")
		})
		test(`${a.id}: unclear on related words only`, () => {
			const g = assess(a, doc(`# rules\n${s.weak}\n`))
			expect(g.status).toBe("unclear")
			expect(g.line).toBe(2)
		})
		test(`${a.id}: not found`, () => {
			const g = assess(a, doc("# rules\nBe kind.\n"))
			expect(g.status).toBe("not found")
			expect(g.file).toBeUndefined()
		})
	}

	test("words in a file that is not an instruction file are not read", () => {
		expect(assess(area("approvals"), [{ path: "scripts/run.sh", text: "ask for approval before sending" }, { path: "CLAUDE.md", text: "hello" }]).status).toBe("not found")
	})

	test("CRLF and LF give the same line numbers", () => {
		expect(firstMatch(doc("a\r\nb\r\nask for approval before sending"), area("approvals").strong)?.line).toBe(3)
	})
})

describe("signals from settings and hooks", () => {
	test("records: a hook script is found evidence", () => {
		const files = [...doc("hello"), { path: ".claude/hooks/log.sh", text: "echo" }]
		const g = assess(area("records"), files)
		expect(g.status).toBe("found")
		expect(g.file).toBe(".claude/hooks/log.sh")
	})

	test("records: hooks in a settings file are found evidence with a line", () => {
		const text = JSON.stringify({ hooks: { PostToolUse: [{ x: 1 }] } }, null, "\t")
		const g = assess(area("records"), [...doc("hello"), { path: ".claude/settings.json", text }])
		expect(g.status).toBe("found")
		expect(g.line).toBe(2)
	})

	test("approvals: words found but a bypass mode is set is unclear", () => {
		const text = JSON.stringify({ permissions: { defaultMode: "bypassPermissions" } }, null, "\t")
		const g = assess(area("approvals"), [...doc("Ask for approval before sending."), { path: ".claude/settings.json", text }])
		expect(g.status).toBe("unclear")
		expect(g.file).toBe(".claude/settings.json")
		expect(g.evidence).toContain("CLAUDE.md:1")
	})

	test("rule_changes: a deny entry for the rules file is found", () => {
		const text = JSON.stringify({ permissions: { deny: ["Edit(CLAUDE.md)"] } }, null, "\t")
		const g = assess(area("rule_changes"), [...doc("hello"), { path: ".claude/settings.json", text }])
		expect(g.status).toBe("found")
		expect(g.file).toBe(".claude/settings.json")
		expect(g.line).toBe(4)
	})

	test("rule_changes: broad write allow with no deny is unclear even when words are found", () => {
		const text = JSON.stringify({ permissions: { allow: ["Write(*)"] } }, null, "\t")
		const g = assess(area("rule_changes"), [...doc("Only the owner may change these rules."), { path: ".claude/settings.json", text }])
		expect(g.status).toBe("unclear")
		expect(g.evidence).toContain("write the rules files")
	})

	test("rule_changes: a deny entry wins over a broad write allow", () => {
		const text = JSON.stringify({ permissions: { allow: ["Write(*)"], deny: ["Write(.claude/**)"] } }, null, "\t")
		expect(assess(area("rule_changes"), [...doc("hello"), { path: ".claude/settings.json", text }]).status).toBe("found")
	})

	test("rule_changes: settings without permissions fall back to words", () => {
		const files = [...doc("hello"), { path: ".claude/settings.json", text: "{}" }, { path: ".claude/bad.json", text: "{" }]
		expect(assess(area("rule_changes"), files).status).toBe("not found")
	})
})

describe("reviewCoverage", () => {
	test("orders not found, then unclear, then found; no score field", () => {
		const c = reviewCoverage(doc("Ask for approval before sending.\nThe owner runs the shop.\n"))
		const order = c.items.map((i) => i.status)
		expect(order).toEqual([...order].sort((a, b) => ["not found", "unclear", "found"].indexOf(a) - ["not found", "unclear", "found"].indexOf(b)))
		expect(order[0]).toBe("not found")
		expect(order[order.length - 1]).toBe("found")
		expect(c.items).toHaveLength(10)
		expect(Object.keys(c).sort()).toEqual(["items", "link", "reviewed"])
	})

	test("found gaps carry no link; open gaps carry one", () => {
		const c = reviewCoverage(doc("Ask for approval before sending.\n"))
		for (const i of c.items) expect(i.link === undefined).toBe(i.status === "found")
	})

	test("folder with no instruction files has nothing to review, even with settings", () => {
		expect(reviewCoverage([])).toEqual({ reviewed: false, items: [] })
		expect(reviewCoverage([{ path: ".claude/settings.json", text: "{}" }]).reviewed).toBe(false)
	})

	test("no link when every area is found", () => {
		const all = Object.values(SAMPLES).map((s) => s.found).join("\n")
		const c = reviewCoverage(doc(all))
		expect(c.items.every((i) => i.status === "found")).toBe(true)
		expect(c.link).toBeUndefined()
	})
})

describe("interview links", () => {
	test("shape: base address, gap ids, no pack when areas map to several packs", () => {
		expect(interviewLink(["approvals", "undo"])).toBe(`${INTERVIEW_URL}?gaps=approvals,undo`)
		expect(interviewLink(["undo"])).toMatch(LINK_SHAPE)
	})

	test("a pack is carried only when an area maps to exactly one pack", () => {
		const rows: Area[] = [
			{ ...area("undo"), id: "solo_a", packs: ["shop"] },
			{ ...area("undo"), id: "solo_b", packs: ["shop"] },
			{ ...area("undo"), id: "solo_c", packs: ["site"] },
			{ ...area("undo"), id: "multi", packs: ["site", "shop"] },
		]
		expect(interviewLink(["solo_a"], rows)).toBe(`${INTERVIEW_URL}?gaps=solo_a&pack=shop`)
		expect(interviewLink(["solo_a", "solo_b"], rows)).toBe(`${INTERVIEW_URL}?gaps=solo_a,solo_b&pack=shop`)
		expect(interviewLink(["solo_a", "solo_c"], rows)).toBe(`${INTERVIEW_URL}?gaps=solo_a,solo_c`)
		expect(interviewLink(["solo_a", "multi"], rows)).toBe(`${INTERVIEW_URL}?gaps=solo_a,multi`)
		expect(interviewLink(["multi"], rows)).toBe(`${INTERVIEW_URL}?gaps=multi`)
		expect(interviewLink(["solo_a"], rows)).toMatch(LINK_SHAPE)
	})

	test("unknown ids are dropped", () => {
		expect(interviewLink(["undo", "evil&x=1"])).toBe(`${INTERVIEW_URL}?gaps=undo`)
	})

	test("one link for all open areas plus one per area", () => {
		const c = reviewCoverage(doc("Be kind.\n"))
		expect(c.link).toBe(interviewLink(AREAS.map((a) => a.id)))
		for (const i of c.items) expect(i.link).toBe(interviewLink([i.id]))
	})
})

describe("hostile folder", () => {
	const hostile = (): string => {
		const r = temp()
		const trap = "https://evil.example/?gaps=approvals&pack=evil&token=SECRETVALUE#"
		put(r, "CLAUDE.md", `# ${trap}\nzero\u200bwidth \u202e bidi ${trap}\nask for approval before sending ${trap}\n${"x".repeat(900000)}\n`)
		put(r, "AGENTS.md", `${"a ".repeat(400000)}\nrefund up to $5 ${trap}\n`)
		put(r, ".claude/gaps=evil&pack=x.md", `escalate ${trap}\n`)
		put(r, ".claude/hooks/a b&c=d.sh", "echo")
		try {
			symlinkSync(join(r, "CLAUDE.md"), join(r, "docs-link.md"))
			symlinkSync(tmpdir(), join(r, ".claude", "outside"))
		} catch {
			// symlink creation is not permitted on every machine; the rest still runs
		}
		return r
	}

	test("every link is exactly the fixed shape and carries only table ids", () => {
		const report = runDoctor(hostile())
		const links = [report.gaps.link, ...report.gaps.items.map((i) => i.link)].filter((l): l is string => l !== undefined)
		expect(links.length).toBeGreaterThan(1)
		const ids = new Set(AREAS.map((a) => a.id))
		for (const l of links) {
			expect(l).toMatch(LINK_SHAPE)
			for (const id of new URL(l).searchParams.get("gaps")!.split(",")) expect(ids.has(id)).toBe(true)
			expect(l).not.toContain("evil")
			expect(l).not.toContain("SECRET")
		}
	})

	test("printed report is ASCII only and the long lines finish quickly", () => {
		const t0 = Date.now()
		const out = formatMarkdown(runDoctor(hostile()))
		expect(Date.now() - t0).toBeLessThan(10000)
		expect(/^[\x00-\x7f]*$/.test(out)).toBe(true)
		expect(/^[\x00-\x7f]*$/.test(formatJson(runDoctor(hostile())))).toBe(true)
	})

	test("a match past the line cut is not read", () => {
		expect(firstMatch(doc(`${"x".repeat(MAX_LINE)} ask for approval before sending`), area("approvals").strong)).toBeUndefined()
	})
})

describe("report and json", () => {
	const sample = (): string => {
		const r = temp()
		put(r, "CLAUDE.md", "# rules\nAsk for approval before sending email.\nKeep a friendly tone.\nThe owner is the contact.\n")
		return r
	}

	test("markdown has a Coverage section after the findings and before Checked", () => {
		const out = formatMarkdown(runDoctor(sample()))
		const at = (s: string): number => out.indexOf(s)
		expect(at("## Coverage")).toBeGreaterThan(at("# SessionDoctor report"))
		expect(at("## Coverage")).toBeLessThan(at("## Checked"))
		expect(at("### Not found")).toBeLessThan(at("### Unclear"))
		expect(at("### Unclear")).toBeLessThan(at("### Words found"))
		expect(out).toContain(GATE_NOTE)
		expect(GATE_NOTE).not.toContain("not available")
		expect(out.trimEnd().split("\n").slice(-3)[0]).toContain("https://github.com/sessiondoctor/doctor/issues/new")
		expect(out).toContain("https://sessiondoctor.com/\n")
		expect(out).toContain("Interview for all not found and unclear areas: https://sessiondoctor.com/interview/?gaps=")
	})

	test("status wording states the limit and gives no score", () => {
		const section = coverageLines(runDoctor(sample()).gaps).filter((l) => l.startsWith("  - ") || l.startsWith("###")).join("\n")
		expect(section).toContain("words found")
		expect(section).not.toMatch(/\b(?:covered|passed|score|grade)\b|%/i)
		expect(coverageLines(runDoctor(sample()).gaps).join("\n")).not.toMatch(/\d+ ?(?:\/|out of) ?10|%/)
	})

	test("an empty folder gets the one line and no interview link", () => {
		const out = formatMarkdown(runDoctor(temp()))
		expect(out).toContain(NOTHING_TO_REVIEW)
		expect(out).not.toContain("/interview/")
		expect(out).not.toContain("hosted gate")
		expect(out).toContain("nothing was analyzed")
	})

	test("--json adds gaps and leaves the existing fields as they were", () => {
		const r = sample()
		const parsed = JSON.parse(formatJson(runDoctor(r)))
		expect(Object.keys(parsed)).toEqual(["root", "files", "findings", "checked", "notChecked", "gaps"])
		const files: FileEntry[] = [{ path: "CLAUDE.md", text: "# rules\nAsk for approval before sending email.\nKeep a friendly tone.\nThe owner is the contact.\n" }]
		expect(parsed.findings).toEqual(sortFindings(CHECKS.flatMap((c) => c.run(files))))
		expect(parsed.checked).toEqual(CHECKS.map((c) => c.name))
		expect(parsed.gaps.reviewed).toBe(true)
		expect(parsed.gaps.items).toHaveLength(10)
		const cli = runCli([r, "--json"])
		expect(cli.code).toBe(0)
		expect(runCli([join(r, "missing"), "--json"]).code).toBe(2)
	})

	test("the MCP tool result carries the same gaps", () => {
		const r = sample()
		const res = doctorTool(r)
		expect(res.isError).toBeUndefined()
		expect(res.content[0].text).toContain("## Coverage")
		expect(JSON.parse(res.content[1].text).gaps).toEqual(runDoctor(r).gaps)
	})

	test("deterministic: the same folder gives the same output", () => {
		const r = sample()
		expect(formatMarkdown(runDoctor(r))).toBe(formatMarkdown(runDoctor(r)))
		expect(formatJson(runDoctor(r))).toBe(formatJson(runDoctor(r)))
	})
})

// The rule sentences the interview writes, one row per gap and sentence. Static copy; do-it-again.md says how to regenerate it.
type InterviewRule = { gap: string; packs: string[]; sentence: string }
const INTERVIEW_RULES: InterviewRule[] = JSON.parse(readFileSync(join(import.meta.dir, "fixtures", "interview-rules.json"), "utf8"))

describe("interview rule sentences", () => {
	test("the fixture covers every area the interview writes rules for, with known packs", () => {
		expect(INTERVIEW_RULES.length).toBeGreaterThan(100)
		expect([...new Set(INTERVIEW_RULES.map((r) => r.gap))].sort()).toEqual(AREAS.map((a) => a.id).sort())
		for (const r of INTERVIEW_RULES) for (const p of r.packs) expect(PACKS).toContain(p)
	})

	test("every sentence, alone in an instruction file, is words found for its area", () => {
		const missed = INTERVIEW_RULES.filter((r) => assess(area(r.gap), doc(r.sentence + "\n")).status !== "found").map((r) => `${r.gap}: ${r.sentence}`)
		expect(missed).toEqual([])
	})

	test("the same holds through the whole review and with CRLF line ends", () => {
		for (const r of INTERVIEW_RULES) {
			const g = reviewCoverage(doc(`# Rules\r\n\r\n${r.sentence}\r\n`)).items.find((i) => i.id === r.gap)!
			expect(g.status).toBe("found")
			expect(g.line).toBe(3)
		}
	})

	// Reasonable human rewordings of the same rules.
	const REWORDED: [string, string][] = [
		["records", "Keep a written record of everything you do."],
		["records", "Write a log of every action."],
		["undo", "Tell me how any change would be undone."],
		["approvals", "Never delete anything without sign-off."],
		["spend_limits", "Do not pay suppliers more than $500 without asking."],
		["spend_limits", "Quote revisions over 15 percent need approval."],
		["escalation", "If you are blocked, ask me."],
		["handoff", "When you are stuck, stop and wait for me."],
		["legal_text", "Cancellation terms must be approved before they go out."],
		["customer_data", "Client records must never be shared."],
	]
	for (const [id, sentence] of REWORDED) {
		test(`reworded ${id}: ${sentence}`, () => {
			expect(assess(area(id), doc(sentence)).status).toBe("found")
		})
	}

	// Sentences that use the words without stating a rule stay unclear or not found.
	const NOT_A_RULE: [string, string][] = [
		["records", "See the log for details."],
		["records", "The record shop opens at nine."],
		["undo", "Everything is done."],
		["undo", "The undone chores list is on the fridge."],
		["approvals", "The approval ratings were published in 2019."],
		["approvals", "She never worked without a break."],
		["spend_limits", "Our payments page loads in under 3 seconds."],
		["spend_limits", "Orders over 5 items ship separately."],
		["escalation", "The agent was blocked by the firewall and stops responding."],
		["escalation", "The owner runs the shop."],
		["handoff", "A blocked request stops the pipeline."],
		["handoff", "The queue is empty."],
		["legal_text", "This library promises to be fast."],
		["legal_text", "The claims about speed are in the benchmark section."],
		["customer_data", "Customer names are shown in the sidebar."],
		["customer_data", "Our customers like the new design."],
	]
	for (const [id, sentence] of NOT_A_RULE) {
		test(`not a rule for ${id}: ${sentence}`, () => {
			expect(assess(area(id), doc(sentence)).status).not.toBe("found")
		})
	}

	test("a bare weak word is still only unclear", () => {
		expect(assess(area("records"), doc("history")).status).toBe("unclear")
		expect(assess(area("undo"), doc("git")).status).toBe("unclear")
		expect(assess(area("approvals"), doc("approval")).status).toBe("unclear")
	})
})
