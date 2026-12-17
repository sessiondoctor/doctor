import { isMain } from "./is-main"
import { runCli } from "./run-cli"

export { runCli, USAGE } from "./run-cli"

if (isMain(import.meta.url, process.argv[1])) {
	const { code, out, err } = runCli(process.argv.slice(2))
	process.stdout.write(out)
	process.stderr.write(err)
	process.exitCode = code
}
