# Submit SessionDoctor to the lists

For Devan. Prepared 2026-12-23. Nothing here has been submitted. Do the steps in order. All of it is free.

## 1. Publish version 0.2.3 on npm

npm still has 0.2.2. The registry reads the version from npm, so this comes first. In a command prompt:

```
cd /d D:\projects\sessiondoctor-doctor
git push origin main
npm publish --access public
```

Check: https://www.npmjs.com/package/@sessiondoctor/sessiondoctor shows 0.2.3.

## 2. Official MCP registry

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

`glama.json` must be in the GitHub repository first (branch `listing-entries`, merge it before the push in step 1).
Open https://glama.ai/mcp/servers, sign in with GitHub, choose "Add MCP Server".

- Repository: `https://github.com/sessiondoctor/doctor`
- Name: `SessionDoctor`
- Description: `Local MCP server: scans an agent setup folder for seven safety gaps. Reads files, sends nothing.`

Copy the address of the finished page. Step 4 needs it. The address below is a guess at its form; use the real one.

## 4. awesome-mcp-servers (after Glama)

Edit https://github.com/punkpeye/awesome-mcp-servers/blob/main/README.md in the browser; GitHub makes the fork. Section "Security", near the other names that start with "se". One line:

```
- [sessiondoctor/doctor](https://github.com/sessiondoctor/doctor) [![sessiondoctor/doctor MCP server](https://glama.ai/mcp/servers/sessiondoctor/doctor/badges/score.svg)](https://glama.ai/mcp/servers/sessiondoctor/doctor) 🎖️ 📇 🏠 🍎 🪟 🐧 - Scans an AI agent setup folder for seven safety gaps, such as secrets, unpinned MCP servers and wildcard permissions. Read-only, makes no network calls, and lists what it did not check.
```

Tested by us on Windows only. Remove the Apple and penguin icons if you want to claim only that.

Title: `Add sessiondoctor/doctor`
Text:

```
Adds SessionDoctor: a local stdio MCP server with one read-only tool that scans an agent setup folder for secrets, hidden characters, unpinned MCP servers, wildcard permissions, outbound actions with no approval, and missing safe-default and records wording. No network calls, no telemetry. I am the author.

Glama listing: PASTE THE REAL ADDRESS
```

## 5. awesome-claude-code

Fill in this form yourself in the browser. The list requires its web form, and its checklist asks you to confirm things you did in person, such as visiting the list and reading its rules: https://github.com/hesreallyhim/awesome-claude-code/issues/new?template=recommend-resource.yml
One entry at a time. The list is selective, so no answer is normal. Read the last checkbox before you tick anything: it must stay empty.

- Display Name: `SessionDoctor`
- Category: `Security`
- Link: `https://github.com/sessiondoctor/doctor`
- Author Name: `tranzium`
- Author Link: `https://github.com/tranzium`
- Description: `Local, read-only scanner for a Claude Code setup. It reads CLAUDE.md, .claude settings, hooks and MCP config, and reports secrets, hidden Unicode characters, unpinned MCP servers, wildcard permissions and outbound tools with no approval hook. It makes no network calls and lists what it did not check in every report.`

## 6. GitHub organization

https://github.com/organizations/sessiondoctor/settings/profile

- Description: `Checks how your AI agent is set up. Free local scanner, open to read.`
- URL: `https://sessiondoctor.com`

On the page of the `doctor` repository, press the gear next to "About":

- Description: `Local MCP server that scans an AI agent setup folder for seven safety gaps. Reads files, sends nothing.`
- Website: `https://sessiondoctor.com`
- Topics: `mcp`, `mcp-server`, `claude-code`, `ai-agents`, `security`, `linter`

Your own profile, https://github.com/settings/profile: set URL to `https://sessiondoctor.com`.
