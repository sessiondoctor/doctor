import { readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"

import { plan, validate } from "./places"

const repo = resolve(import.meta.dir, "..")
const read = (file: string) => readFileSync(resolve(repo, file), "utf8")
const USAGE = "usage: bun scripts/bump.ts <x.y.z> [--apply]"

const main = (args: string[]): number => {
	const next = args.find((a) => !a.startsWith("--"))
	const apply = args.includes("--apply")
	if (!next) {
		console.error(USAGE)
		return 2
	}
	const current: string = JSON.parse(read("package.json")).version
	const bad = validate(next, current)
	if (bad.length) {
		bad.forEach((b) => console.error(b))
		return 2
	}
	const planned = plan(read, current, next)
	console.log(`${apply ? "apply" : "dry-run"}: ${current} -> ${next}`)
	planned.forEach((p) => console.log(`  ${p.file}: ${p.count} replacement${p.count === 1 ? "" : "s"}`))
	const problems = planned.flatMap((p) => (p.problem ? [p.problem] : []))
	if (problems.length) {
		problems.forEach((p) => console.error(p))
		return 1
	}
	if (!apply) {
		console.log("nothing written; add --apply to write")
		return 0
	}
	planned.forEach((p) => writeFileSync(resolve(repo, p.file), p.text))
	console.log("written")
	return 0
}

process.exit(main(process.argv.slice(2)))
