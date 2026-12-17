import { formatJson, formatMarkdown, runDoctor } from "./doctor"
import { isMain } from "./is-main"

export const USAGE = "usage: bun src/cli.ts <dir> [--json]"

// Pure: argv (without runtime and script) to an exit code and the text for each stream.
export const runCli = (argv: string[]): { code: number; out: string; err: string } => {
	const json = argv.includes("--json")
	const dirs = argv.filter((a) => a !== "--json")
	if (dirs.length !== 1) return { code: 2, out: "", err: `${USAGE}\n` }
	try {
		const report = runDoctor(dirs[0])
		return { code: 0, out: json ? formatJson(report) + "\n" : formatMarkdown(report), err: "" }
	} catch (e) {
		return { code: 2, out: "", err: `error: ${e instanceof Error ? e.message : String(e)}\n` }
	}
}

if (isMain(import.meta.url, process.argv[1])) {
	const { code, out, err } = runCli(process.argv.slice(2))
	process.stdout.write(out)
	process.stderr.write(err)
	process.exitCode = code
}
