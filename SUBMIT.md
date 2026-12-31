# Submit SessionDoctor to the lists

For Devan. Prepared 2026-12-23, updated 2026-12-31. All of it is free.

State on 2026-12-31: steps 1, 2 and 3 done. Step 4 submitted, not merged yet. Step 5 blocked for now. Step 6 done, except the topics. Step 7 done; the quality score is being calculated.

## 1. Publish version 0.2.3 on npm

Done 2026-12-31.

The registry reads the version from npm, so this comes first. In a command prompt:

```
cd /d D:\projects\sessiondoctor-doctor
git push origin main
npm publish --access public
```

Check: https://www.npmjs.com/package/@sessiondoctor/sessiondoctor shows 0.2.3.

## 2. Official MCP registry

Done 2026-12-31 (0.2.3).

`server.json` is ready. Sign in as `tranzium`: the entry name starts with `io.github.tranzium/`.

1. Open https://github.com/modelcontextprotocol/registry/releases/latest and download the Windows amd64 file of `mcp-publisher`. Put `mcp-publisher.exe` in a folder of its own, for example `D:\tools\mcp-publisher`.
2. In a command prompt:

```
cd /d D:\projects\sessiondoctor-doctor
D:\tools\mcp-publisher\mcp-publisher.exe validate
D:\tools\mcp-publisher\mcp-publisher.exe login github
D:\tools\mcp-publisher\mcp-publisher.exe publish
```

Check: https://registry.modelcontextprotocol.io/v0.1/servers?search=sessiondoctor shows the entry.
An entry cannot be changed for the same version. A correction needs a new version.

## 3. Glama

Done 2026-12-31: https://glama.ai/mcp/servers/sessiondoctor/doctor

`glama.json` must be in the GitHub repository first (branch `listing-entries`, merge it before the push in step 1).
Open https://glama.ai/mcp/servers, sign in with GitHub, choose "Add MCP Server".

- Repository: `https://github.com/sessiondoctor/doctor`
- Name: `SessionDoctor`
- Description: `Local MCP server: scans an agent setup folder for seven safety gaps. Reads files, sends nothing.`

The address above is the real one. Step 4 uses it.

## 4. awesome-mcp-servers (after Glama)

Submitted 2026-12-31: https://github.com/punkpeye/awesome-mcp-servers/pull/25787. Not merged yet. Made with a fork and git, because the file is too large for the browser editor. They check for a backlink before merging, and their bot asks for a Glama quality score: see step 7.

File: https://github.com/punkpeye/awesome-mcp-servers/blob/main/README.md. Section "Security", near the other names that start with "se". One line:

```
- [sessiondoctor/doctor](https://github.com/sessiondoctor/doctor) [![sessiondoctor/doctor MCP server](https://glama.ai/mcp/servers/sessiondoctor/doctor/badges/score.svg)](https://glama.ai/mcp/servers/sessiondoctor/doctor) 🎖️ 📇 🏠 🍎 🪟 🐧 - Scans an AI agent setup folder for seven safety gaps, such as secrets, unpinned MCP servers and wildcard permissions. Read-only, makes no network calls, and lists what it did not check.
```

Tested by us on Windows only. Remove the Apple and penguin icons if you want to claim only that.

Title: `Add sessiondoctor/doctor`
Text:

```
Adds SessionDoctor: a local stdio MCP server with one read-only tool that scans an agent setup folder for secrets, hidden characters, unpinned MCP servers, wildcard permissions, outbound actions with no approval, and missing safe-default and records wording. No network calls, no telemetry. I am the author.

Glama listing: https://glama.ai/mcp/servers/sessiondoctor/doctor
```

## 5. awesome-claude-code

Blocked on 2026-12-31. GitHub says: "An owner of this repository has limited the ability to create an issue to users that are collaborators on this repository." Try again later. No workaround.

Fill in this form yourself in the browser. The list requires its web form, and its checklist asks you to confirm things you did in person, such as visiting the list and reading its rules: https://github.com/hesreallyhim/awesome-claude-code/issues/new?template=recommend-resource.yml
One entry at a time. The list is selective, so no answer is normal. Read the last checkbox before you tick anything: it must stay empty.

- Display Name: `SessionDoctor`
- Category: `Security`
- Link: `https://github.com/sessiondoctor/doctor`
- Author Name: `tranzium`
- Author Link: `https://github.com/tranzium`
- Description: `Local, read-only scanner for a Claude Code setup. It reads CLAUDE.md, .claude settings, hooks and MCP config, and reports secrets, hidden Unicode characters, unpinned MCP servers, wildcard permissions and outbound tools with no approval hook. It makes no network calls and lists what it did not check in every report.`

## 6. GitHub organization

Done 2026-12-31, except the topics: GitHub showed none on the `doctor` repository when checked that day.

https://github.com/organizations/sessiondoctor/settings/profile

- Description: `Checks how your AI agent is set up. Free local scanner, open to read.`
- URL: `https://sessiondoctor.com`

On the page of the `doctor` repository, press the gear next to "About":

- Description: `Local MCP server that scans an AI agent setup folder for seven safety gaps. Reads files, sends nothing.`
- Website: `https://sessiondoctor.com`
- Topics: `mcp`, `mcp-server`, `claude-code`, `ai-agents`, `security`, `linter`

Your own profile, https://github.com/settings/profile: set URL to `https://sessiondoctor.com`.

## 7. Glama release (for the quality score)

Done 2026-12-31. The Glama page then showed "Deploy Server", one tool, and for quality "Score is being calculated."

Glama grades quality only after it has built and started the server. It calls that a release. It is not a GitHub release and not an npm version. Push local main first.

1. Open https://glama.ai/mcp/servers/sessiondoctor/doctor/admin/dockerfile, signed in with GitHub as `tranzium`.
2. Fill in the build fields. The page needs a sign-in, so we have not seen it; the names on it can differ a little.

- Node.js version: `24`
- Python version: leave as it is
- Build steps: `["npm install -g bun@1.4.2", "bun install --frozen-lockfile", "bun run build"]`
- CMD arguments: `["node", "dist/server.js"]`
- Environment variables JSON schema: `{"type": "object", "properties": {}, "required": []}`
- Placeholder parameters: `{}`
- Pinned commit: leave empty

3. Press "Deploy". Glama builds the server and starts it as a test.
4. When the test succeeds, press "Make Release" in the test list.
5. Version: `0.2.3`. Press "Create & Publish Release".

Check: https://glama.ai/mcp/servers/sessiondoctor/doctor no longer says that there is no deployable release, and quality has a grade.

License: Glama grades ours F (seen 2026-12-31), and its FAQ says servers without a recognized license cannot be deployed. It accepted this release anyway. The F is still there. The SPDX id it asks for is already in `package.json`. To get the F removed, ask Glama to recognize `PolyForm-Shield-1.0.0`. Do not change the license for it.

Badge: not in README.md for now, because it shows that F. If you want it later, put this line under "On Glama":

```
[![SessionDoctor on Glama](https://glama.ai/mcp/servers/sessiondoctor/doctor/badges/score.svg)](https://glama.ai/mcp/servers/sessiondoctor/doctor)
```
