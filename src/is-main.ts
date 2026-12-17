import { realpathSync } from "node:fs"
import { fileURLToPath } from "node:url"

const real = (path: string) => {
	try {
		return realpathSync(path)
	} catch {
		return path
	}
}

// True when the module at importMetaUrl is the script the process was started with (argv1). Works on Node 18+ and Bun; follows symlinks such as npx bin links.
export const isMain = (importMetaUrl: string, argv1: string | undefined): boolean =>
	argv1 !== undefined && argv1 !== "" && real(fileURLToPath(importMetaUrl)) === real(argv1)
