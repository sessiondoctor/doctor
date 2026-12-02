# Dogfood

Run: `bun src/cli.ts D:/projects/<folder> --json`, read-only, 93 folders directly under D:/projects.

Skipped on purpose: every `autoview.com-*` folder and the plain `autoview.com` folder (never read inside). Also skipped: `@` and `hoodwink-doctor` itself.

Result: no crash, no error on any of the 93 folders. Slowest: taskflow 16 s and meristem 11 s (large trees, few scanned files).

The required set is the four named folders plus six mcp-* folders (mcp-bugle, mcp-git, mcp-viz, mcp-yt, mcp-locker, mcp-herald). It produced zero findings, so there was nothing to hand-check there. The scan was widened to every other folder to get findings to check.

## Required set (4 named folders + 6 mcp-* folders chosen)

| folder | files read | secrets | hidden | mcp | perms | outbound | defaults | records | total |
|---|---|---|---|---|---|---|---|---|---|
| hoodwink.ai | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| scale-playbook | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| hoodwink-intake | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| agent-me | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| mcp-bugle | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| mcp-git | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| mcp-viz | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| mcp-yt | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| mcp-locker | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| mcp-herald | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| TOTAL (10 folders) | 9 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

## Extra folders with instruction or settings files

| folder | files read | secrets | hidden | mcp | perms | outbound | defaults | records | total |
|---|---|---|---|---|---|---|---|---|---|
| Pink2 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 1 |
| chief | 4 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 1 |
| coach | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| cosmiclottery-discord | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 1 |
| ecosystem | 28 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| frei | 2 | 0 | 0 | 0 | 0 | 0 | 1 | 1 | 2 |
| mcp | 3 | 0 | 0 | 0 | 0 | 0 | 1 | 1 | 2 |
| meristem | 198 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| mycelium | 1 | 0 | 0 | 0 | 0 | 0 | 1 | 1 | 2 |
| phporange | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| price.with.pink | 3 | 0 | 0 | 0 | 0 | 0 | 1 | 1 | 2 |
| sales | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| taskflow | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| uuid.ca | 2 | 0 | 0 | 0 | 0 | 0 | 1 | 1 | 2 |
| with.pink | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| wrift | 6 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 1 |
| TOTAL (16 folders) | 264 | 0 | 0 | 0 | 0 | 0 | 7 | 7 | 14 |

## Remaining folders

| folder | files read | secrets | hidden | mcp | perms | outbound | defaults | records | total |
|---|---|---|---|---|---|---|---|---|---|
| accounting-data | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| accounting | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| autom8edecom | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| bakehouse.ca | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| bouncing | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| branding | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| budget | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| callback | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| cf | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| clay.with.pink | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| co | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| common | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| cosmiclottery | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| da | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| dashboard | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| data.with.pink | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| dating | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| devan.pw | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| do | 1 | 0 | 0 | 0 | 0 | 0 | 1 | 1 | 2 |
| docs | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| donate.with.pink | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| fiverr | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| games | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| glow | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| jwt | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| kraken | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| lib-fountain | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| licenselandscape.com | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| listen | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| localflow | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| localhost | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| lucidreleased.com | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| lwc-plugin-countdown | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| mcp-browser | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| mcp-nudge | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| mcplandscape.com | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| metadata | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| ollama | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| pay.with.pink | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| pet-adoption | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| pink2-tranzium | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| pinkarmy.ml | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| pinkcoin | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| pinkdev | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| pinkjs | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| pixelsandsprouts-plan | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| pixelsandsprouts | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| play-dough | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| pma | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| poe | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| post | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| raven | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| relayworks | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| resumelandscape.com | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| risingfactor.com | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| sites | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| smartgit | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| spotthedifference-plan | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| test | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| toolbox | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| tranzium.com | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| understudy | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| video | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| warden | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| workflow-templates | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| ws.risingfactor.com | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| ws | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| TOTAL (67 folders) | 37 | 0 | 0 | 0 | 0 | 0 | 1 | 1 | 2 |

## Hand check

Only 16 findings exist across all 93 folders (fewer than the 20 the plan asked for), so all 16 were checked. Method: read the folder's scanned files and grep them for approval, confirm, dry-run, sandbox, hook, log, audit, and record wording.

| # | folder | finding | verdict | note |
|---|---|---|---|---|
| 1 | Pink2 | records.not-found | true | only settings.local.json found; no hooks, no logging wording |
| 2 | chief | defaults.not-found | FALSE POSITIVE | window/CLAUDE.md gates on a `needs-approval` result of chief_spark_start; the approval gate exists but the wording does not match "approval before an action" |
| 3 | cosmiclottery-discord | records.not-found | true | only settings.local.json found |
| 4 | frei | records.not-found | true | no hooks, no logging wording |
| 5 | frei | defaults.not-found | true | .claude/excel.txt has no such wording |
| 6 | mcp | records.not-found | true | |
| 7 | mcp | defaults.not-found | true | CLAUDE.md is 11 lines, no such wording |
| 8 | mycelium | records.not-found | true | |
| 9 | mycelium | defaults.not-found | true | |
| 10 | price.with.pink | records.not-found | true | |
| 11 | price.with.pink | defaults.not-found | true | |
| 12 | uuid.ca | records.not-found | true | |
| 13 | uuid.ca | defaults.not-found | true | |
| 14 | wrift | defaults.not-found | true (literal) | the only instruction-type file is a Claude memory note; deploy.sh asks for confirmation on rollback but scripts are not instruction files |
| 15 | do | records.not-found | true | |
| 16 | do | defaults.not-found | true | |

Precision: 15 of 16 = 93.8 percent after the fix below. The proposed line was 80 percent.

A 17th finding was a false positive and led to a fix before the final run: cosmiclottery-discord `outbound.no-approval` fired on the read-only allow entry `WebFetch(domain:discordeno.js.org)` because the domain contains "discord". Fixed: read-only tools (WebFetch, WebSearch, Read, Glob, Grep, LS, NotebookRead) are not matched; test added. Before the fix precision was 15 of 17 = 88.2 percent.

## What this run does not show

- All true findings are info level and say "not found". The dogfood produced no secret, hidden character, MCP, or permission finding, so those checks were exercised only by the fixture tests, not by real data.
- Recall was not measured. A folder with zero findings has not been shown safe.
- Opinion: `records.not-found` fires for a folder whose only scanned file is a permissions-only settings.local.json (Pink2, cosmiclottery-discord). It is literally true and low value.
- Opinion: wrift has no records finding, but only because the word "journal" appears in a memory note about a database migration journal. A wording match can clear a finding for the wrong reason.

## What every report says it did not check

- RAG or database quality
- sub-agent delegation
- network behavior
- runtime behavior
- files outside the scanned directory
- files skipped by the scanner: node_modules, .git, files over 1 MiB, binary or non-UTF-8 files, symlinks leaving the scanned directory
- text-match checks (outbound actions, safe defaults, records) are heuristics: a match or a no-match is a hint, not proof
- when no file is read, the first line is: no instruction or config files found in the scanned directory; nothing was analyzed
