import { describe, expect, test } from "bun:test"

import { checkSecrets, looksSecret } from "./secrets"

const file = (text: string, path = "CLAUDE.md") => [{ path, text }]
const A = "abcdefghijklmnopqrstuvwxyz0123456789"

const cases: [string, string, string][] = [
	["secret.aws", "key AKIA" + "ABCDEFGHIJKLMNOP", "key AKIA is not here"],
	["secret.github", "t ghp_" + A, "t ghp_short"],
	["secret.slack", "t xoxb-" + "1234567890-abcdef", "t xoxb-1"],
	["secret.anthropic", "k sk-ant-" + "api03-" + A, "k sk-ant-short"],
	["secret.openai", "k sk-" + A + "ABCD", "k sk-short"],
	["secret.private-key", "-----BEGIN RSA PRIVATE KEY-----", "-----BEGIN PUBLIC KEY-----"],
	["secret.generic", 'api_key = "Zq8' + "x7Lm2Pq9Rt4Vw6Yb1Nc" + '"', 'api_key = "your-key-here-please"'],
]

describe("checkSecrets", () => {
	for (const [id, pos, neg] of cases) {
		test(`${id} positive`, () => {
			const f = checkSecrets(file(pos))
			expect(f.map((x) => x.id)).toEqual([id])
			expect(f[0].line).toBe(1)
		})
		test(`${id} negative`, () => {
			expect(checkSecrets(file(neg))).toEqual([])
		})
	}

	test("evidence never contains the full secret", () => {
		for (const [id, pos] of cases) {
			if (id === "secret.private-key") continue
			const secret = pos.split(" ").slice(-1)[0].replace(/"/g, "")
			for (const f of checkSecrets(file(pos))) {
				expect(f.evidence).not.toContain(secret)
				expect(f.evidence).toMatch(/\(length \d+\)/)
			}
		}
	})

	test("anthropic key is not also reported as openai", () => {
		expect(checkSecrets(file("sk-ant-" + A + A)).map((x) => x.id)).toEqual(["secret.anthropic"])
	})

	test("CRLF and LF give the same line numbers", () => {
		const text = "one\ntwo\nt ghp_" + A + "\n"
		expect(checkSecrets(file(text))[0].line).toBe(3)
		expect(checkSecrets(file(text.replace(/\n/g, "\r\n")))[0].line).toBe(3)
	})

	test("looksSecret rejects words and placeholders", () => {
		expect(looksSecret("passwordpasswordpassword")).toBe(false)
		expect(looksSecret("1.2.3.4.5.6.7.8.9.10.11")).toBe(false)
		expect(looksSecret("Zq8x7Lm2Pq9Rt4Vw6Yb1Nc")).toBe(true)
	})

	test("very long lines do not hang", () => {
		expect(checkSecrets(file("a".repeat(200000)))).toEqual([])
	})
})
