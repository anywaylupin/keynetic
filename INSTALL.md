# Installing Keynetic

You need [Node](https://nodejs.org) 20 or later, and Chrome or Edge. Without Node the skills still work, and your agent
writes the CSS by hand.

| Where | You get | Tried on 27 December 2026 |
|---|---|---|
| [Claude Code](#claude-code) | Skills, tools, reviewer | Installed into an empty one, 2.1.358 on Windows |
| [Claude app and Cowork](#claude-app-and-cowork) | Skills. In Cowork on your computer also tools and reviewer | Not yet, files checked |
| [Claude Desktop, as a file](#claude-desktop-as-a-file) | Tools, and the skills through `read_guide` | Packed, and its server used by an MCP client |
| [Codex](#codex) | Skills, tools | Files checked |
| [GitHub Copilot in the terminal](#github-copilot-in-the-terminal) | Skills, tools | Files checked |
| [VS Code](#vs-code) | Skills, tools | Files checked |
| [Grok Build](#grok-build), which was Cursor | Skills, tools, reviewer | Files checked |
| [Antigravity](#antigravity) | Skills, tools | Files checked |
| [Gemini CLI](#gemini-cli) | Skills, tools, reviewer | Files checked |
| [Any app that takes MCP servers](#any-app-that-takes-mcp-servers) | Tools, and the skills through `read_guide` | The packed package, used by an MCP client |
| [Only the skills](#only-the-skills), for 78 agents | Skills | Files checked |

"Files checked" means that they follow that tool's own guide, and nobody has installed them there yet. If you do, an
[issue](https://github.com/anywaylupin/keynetic/issues) that says how it went is worth a lot.

## Claude Code

```
/plugin marketplace add anywaylupin/keynetic
```

```
/plugin install keynetic@keynetic
```

This is for all your projects. In a terminal, it's one line:

```bash
claude plugin install keynetic --marketplace anywaylupin/keynetic
```

- One project, for everybody in it: add `--scope project` to that line, and commit `.claude/settings.json`.
- Update: `claude plugin update keynetic@keynetic`
- Remove: `claude plugin uninstall keynetic@keynetic`

## Claude app and Cowork

On the [plugins page](https://claude.ai/customize/plugins), add the marketplace `anywaylupin/keynetic` and install
Keynetic from it. In Cowork on your computer you get all of it. Chat can't start programs, so it has the skills only.

Update and remove it on the same page.

## Claude Desktop, as a file

Download `keynetic.mcpb` from the [newest release](https://github.com/anywaylupin/keynetic/releases/latest) and open it
with Claude Desktop. It asks whether you'd like another browser than Chrome or Edge. Leave that empty if not.

- Update: open the newer file.
- Remove: in the settings, under Extensions.

## Codex

```bash
codex plugin marketplace add anywaylupin/keynetic
```

```bash
codex plugin add keynetic@keynetic
```

- Update: `codex plugin marketplace upgrade keynetic`
- Remove: `codex plugin remove keynetic`
- Only the tools: `codex mcp add keynetic -- npx -y keynetic`

## GitHub Copilot in the terminal

```bash
copilot plugin marketplace add anywaylupin/keynetic
```

```bash
copilot plugin install keynetic@keynetic
```

- Update: `copilot plugin update keynetic`
- Remove: `copilot plugin uninstall keynetic`

## VS Code

Run *Chat: Install Plugin from Source* from the Command Palette, and give it
`https://github.com/anywaylupin/keynetic`.

- One project: in the Agent Customizations editor, open Plugins and press + next to Workspace.
- Update and remove: in the same place.

## Grok Build

```bash
grok plugin install anywaylupin/keynetic --trust
```

It's switched off at first. Type `/plugins` and switch it on.

- Remove: `grok plugin uninstall keynetic`

## Antigravity

```bash
agy plugin install https://github.com/anywaylupin/keynetic
```

- Remove: `agy plugin uninstall keynetic`

## Gemini CLI

```bash
gemini extensions install https://github.com/anywaylupin/keynetic
```

- One project: `gemini extensions disable keynetic --scope user`, then in the project
  `gemini extensions enable keynetic --scope workspace`
- Update: `gemini extensions update keynetic`
- Remove: `gemini extensions uninstall keynetic`

## Any app that takes MCP servers

The command is `npx`, and its arguments are `-y keynetic`. Most apps have a file for it, like this:

```json
{
  "mcpServers": {
    "keynetic": { "command": "npx", "args": ["-y", "keynetic"] }
  }
}
```

OpenCode writes it another way, in `opencode.json`:

```json
{
  "mcp": {
    "keynetic": { "type": "local", "command": ["npx", "-y", "keynetic"] }
  }
}
```

- In Claude Code, for all your projects: `claude mcp add --scope user keynetic -- npx -y keynetic`
- Update: write `keynetic@latest` instead of `keynetic`, and it's always the newest.
- Remove: take it out of the file again.

## Only the skills

```bash
npx skills add anywaylupin/keynetic -g
```

`-g` is for all your projects. Without it, they go into the one you're in. This needs Node 22.20 or later. For the
tools, add the MCP server as above.

- Update: `npx skills update -g`
- Remove: `npx skills remove -g`, then pick the ones that start with `keynetic`

## Settings

Two, and nobody needs them. They go where the app keeps the `env` of the server.

| Setting | What it is |
|---|---|
| `KEYNETIC_BROWSER` | The program file of another Chromium browser, like Brave |
| `KEYNETIC_HOME` | Another folder for the pages it keeps, instead of `.keynetic` in your home folder |

After removing Keynetic you can delete `.keynetic` in your home folder. Nothing else is left.
