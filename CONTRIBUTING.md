# Contributing

Ideas and bugs are welcome as an [issue](https://github.com/anywaylupin/keynetic/issues). For a change that takes more
than an hour, please ask there first.

## What is where

| Where | What |
|---|---|
| `skills/` | What an agent reads. One folder for each skill, `references/` for what it only needs sometimes |
| `source/server/` | The MCP server. `server.ts` has the tools, `studio.ts` the pages that are open |
| `source/engine/` | What happens to a page: presets, keyframes, the exported CSS |
| `source/explosion/` | The paper explosion |
| `source/listing.json` | What people read about Keynetic in a store |
| `source/manifests.ts` | Writes the files by which each tool knows the plugin, and the reviewers |
| `source/checks/` | What has to be right before anybody gets it |
| `server/`, `agents/`, `plugin.json` and the like | Built from the above. Never by hand |

## Changing something

You need Node 22.18 or later, and Chrome or Edge.

```bash
npm run setup
```

```bash
npm run build
```

```bash
npm run check --prefix source
```

The last one checks the types, the style and the behaviour, in real browsers. It also installs the plugin into an empty
Claude Code, if you have that. GitHub does the same on Windows, macOS and Linux.

To try your change, start the server from its source: `node source/server/main.ts` in place of `npx -y keynetic`.

A change is ready when:

- the checks pass, and new behaviour has a test,
- built files are in it, from `npm run build`,
- a skill is still short. Every file that a model reads has a limit.

Keynetic also has an app and a homepage, which are built from this folder in a private repository. An accepted change is
merged here first and then taken over there, so it stays yours.

By sending a change you agree that it's under the [MIT licence](LICENSE).

## The numbers

The README has three. `npm run measure --prefix source` counts them on your computer.

- **Packages to install.** What `package.json` asks for: nothing. The download is 1.7 MB, and 8.9 MB on disk.
- **Time until the tools are ready.** From starting the server to the list of its tools, the middle of eleven starts.
  91 to 98 ms on Windows 11 with Node 26, on 27 December 2026.
- **Tokens for a recommendation.** Everything that's said between agent and tools: opening the page, finding its parts, a
  moment, a second try at it, and the CSS. A token is 3.5 characters, or
  [28 x 28 pixels](https://platform.claude.com/docs/en/build-with-claude/vision) of a picture. The skill (1,500) and what
  the model thinks come on top. On nine websites it was 3,400 to 4,600, and 4,200 on average: Vite, Svelte, Python,
  Mozilla, React, Astro, Node.js, Rust and Wikipedia. For others, name them:
  `npm run measure --prefix source -- https://example.com`.

## Releases

1. The new version goes into `package.json`, what's new into `CHANGELOG.md`, and `npm run build` into all the files.
2. A tag like `v1.1.0` starts it. GitHub checks everything on three systems, hands the package to npm as a draft and
   prepares a release page.
3. A person approves the draft on npm and publishes the release page. That also updates the MCP Registry.

No password for npm is on GitHub. npm trusts `release.yml` in this repository, and only with drafts.
