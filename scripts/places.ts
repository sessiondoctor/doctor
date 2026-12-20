// The one list of places that carry the release version. A bump edits exactly these.
export type Place = { file: string; prefix: string; count: number }

export const PLACES: readonly Place[] = [
	{ file: "package.json", prefix: "\"version\": \"", count: 1 },
	{ file: "server.json", prefix: "\"version\": \"", count: 2 },
	{ file: "src/identity.ts", prefix: "export const VERSION = \"", count: 1 },
	{ file: "README.md", prefix: "@sessiondoctor/sessiondoctor@", count: 5 },
	{ file: "LISTING.md", prefix: "@sessiondoctor/sessiondoctor@", count: 3 },
]

const PLAIN = /^(\d+)\.(\d+)\.(\d+)$/
const LEADING = /^\d+\.\d+\.\d+/

export const isPlainVersion = (text: string): boolean => PLAIN.test(text)

const parts = (version: string): number[] => (PLAIN.exec(version) ?? []).slice(1).map(Number)

export const isGreater = (next: string, current: string): boolean => {
	const [a, b] = [parts(next), parts(current)]
	const at = a.findIndex((n, i) => n !== b[i])
	return at >= 0 && a[at] > b[at]
}

// Every version that follows the prefix, in order. Only the pinned forms are looked at.
export const versionsAt = (text: string, prefix: string): string[] => {
	const found: string[] = []
	for (let at = text.indexOf(prefix); at >= 0; at = text.indexOf(prefix, at + 1)) {
		const match = LEADING.exec(text.slice(at + prefix.length))
		if (match) found.push(match[0])
	}
	return found
}

// New text and the number of replacements; each pin form followed by the old version is replaced.
export const replaceAt = (text: string, prefix: string, from: string, to: string): { text: string; count: number } => {
	const needle = prefix + from
	let out = ""
	let count = 0
	let last = 0
	for (let at = text.indexOf(needle); at >= 0; at = text.indexOf(needle, at + 1)) {
		const after = text.slice(at + needle.length)
		if (/^(\d|\.\d)/.test(after)) continue
		out += text.slice(last, at) + prefix + to
		last = at + needle.length
		count += 1
	}
	return { text: out + text.slice(last), count }
}

export const bumpText = (text: string, place: Place, from: string, to: string): { text: string; count: number } =>
	replaceAt(text, place.prefix, from, to)

// Problems with a bump request, empty when it is fine.
export const validate = (next: string, current: string): string[] => [
	...(isPlainVersion(next) ? [] : [`${next} is not a plain x.y.z version`]),
	...(isPlainVersion(next) && !isGreater(next, current) ? [`${next} is not greater than ${current}`] : []),
]

export type Planned = { file: string; text: string; count: number; problem?: string }

// Plan every place from a map of file text; a count other than the expected one is a problem.
export const plan = (read: (file: string) => string, from: string, to: string): Planned[] =>
	PLACES.map((place) => {
		const done = bumpText(read(place.file), place, from, to)
		const problem = done.count === place.count ? undefined : `${place.file}: expected ${place.count} replacements, found ${done.count}`
		return { file: place.file, text: done.text, count: done.count, problem }
	})
