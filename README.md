<div align="center">

![Keynetic](assets/logo.svg)

# Keynetic

Lost in Transition

</div>

Give your coding agent a website. It finds what should move, shows it on the real page, and writes the CSS into your
files.

![A product page stands still. Its parts get marked, then the recorder on it wakes up: the lamp is pressed and the meters jump. Below, the keyframes turn into a few lines of CSS in the website's own file.](assets/film.webp)

- **0** packages to install
- **0.1 s** until the tools are ready
- **4,200** tokens for a whole recommendation, pictures and a second try included

[How these were counted](CONTRIBUTING.md#the-numbers)

## Install

In Claude Code, one after the other:

```
/plugin marketplace add anywaylupin/keynetic
```

```
/plugin install keynetic@keynetic
```

You need [Node](https://nodejs.org) 20 or later, and Chrome or Edge. Then tell it what you want, like in the pictures
below.

| Somewhere else | |
|---|---|
| Claude app, Cowork | Add `anywaylupin/keynetic` on the [plugins page](https://claude.ai/customize/plugins) |
| Codex | `codex plugin marketplace add anywaylupin/keynetic`, then `codex plugin add keynetic@keynetic` |
| GitHub Copilot | `copilot plugin marketplace add anywaylupin/keynetic`, then `copilot plugin install keynetic@keynetic` |
| VS Code | *Chat: Install Plugin from Source*, then this page's address |
| Grok Build | `grok plugin install anywaylupin/keynetic --trust` |
| Antigravity | `agy plugin install https://github.com/anywaylupin/keynetic` |
| Gemini CLI | `gemini extensions install https://github.com/anywaylupin/keynetic` |
| Any app that takes MCP servers | Command `npx`, arguments `-y keynetic` |
| Only the skills, for 78 agents | `npx skills add anywaylupin/keynetic -g` |

[INSTALL.md](INSTALL.md) has the rest: one project or all of them, updating, removing, and which of these were tried.

## Six things to ask for

| ![The recorder's lamp is pressed and its meters jump](assets/moment.webp) | ![Scenes of a homepage turn into each other while a playhead moves along a timeline](assets/timeline.webp) |
|:---|:---|
| **Recommend animations for http://localhost:3000 and show me the best one.**<br>One moment that's made for the page, or a ready set. `keynetic` | **Make my homepage scroll like a film.**<br>Every scene turns into the next, and any point can be dragged to. `keynetic-timeline` |
| ![A web page burns from the middle and bursts into a dark universe](assets/explosion.webp) | ![A homepage grows into the app behind it without a cut](assets/passage.webp) |
| **Let this card burn like paper, and bring it back.**<br>Ready code, no libraries, 20 KB zipped. `keynetic-explosion` | **Turn the homepage into the app when I press Start.**<br>Nothing gets replaced, everything moves over. `keynetic-passage` |
| ![Two phones load the same page. One is white for seconds, the other has a first screen right away](assets/loading.webp) | ![A film strip of a page while it loads, with the moment marked where something jumps](assets/review.webp) |
| **My website stays white for too long. Find out why.**<br>Loads it like a slow phone, and says what to fix first. `keynetic-loading` | **Look at what moves on my website and say what to fix.**<br>Films it, and changes nothing. `keynetic-review` |

## How it works

![Open: the page in your own Chrome. Suggest: its parts, marked and numbered. Make: frames of one moment. Put in: a marked block of CSS in the website's file.](assets/how.webp)

Your agent gets 22 small tools for this, and answers in lines and small pictures instead of whole pages, which is what
keeps it cheap. The skills tell it what good motion is. Without the tools they still work, and the agent writes the CSS
by hand.

In apps that show panels in the chat, like Claude's, ask to see it there: the page plays with a timeline to drag, and you
change how long, when and how each part moves yourself.

## On your computer

- **It opens** the pages you name, in the Chrome or Edge you have, without your profile. Pages from a folder too.
- **It writes** into your website only when you ask for that: one marked block, which it can take out again. The last 20
  pages stay in `.keynetic` in your home folder, so you can go on with them.
- **It sends** nothing home. There's no account and no service behind it. What it reads on a page goes to the agent that
  asked.
- **It never** asks for a password. A page that needs a sign-in opens in a window, and you sign in there yourself.

[SECURITY.md](SECURITY.md) has every detail.

## Questions

**Does it work with React, Next.js or Tailwind?** Yes. It writes plain CSS, into the HTML file or into the stylesheet
that every page loads, such as `app/globals.css`.

**What do people see who ask their computer for less motion?** Everything in its place, at once. That's in all it writes.

**Does my website need JavaScript for it?** Only for what starts on scroll, about 45 lines, and for the explosion.

**Can I try it on somebody else's website?** Yes, it works on a copy. It can also write a page about your proposal, to
share with them.

**Will it redesign my page?** No. It changes how things move, not the words, the colours or the layout.

## Licence

[MIT](LICENSE). Keynetic stands on [Playwright](https://playwright.dev), the
[MCP SDK](https://github.com/modelcontextprotocol/typescript-sdk) and [Zod](https://zod.dev), which are inside, so that
you don't have to install them. [NOTICE.md](NOTICE.md) names everybody. Ideas and bugs are welcome:
[CONTRIBUTING.md](CONTRIBUTING.md).
