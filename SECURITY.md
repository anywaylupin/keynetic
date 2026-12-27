# What Keynetic does on your computer

It's a program that your coding agent starts, on your computer, with your rights. This is all it does there.

## What it opens

- The pages you or your agent name, and what they load. It uses the Chrome or Edge you have, without your profile: no
  cookies, passwords or extensions of yours are in it.
- A page's own scripts run, as they do in your browser, inside Chrome's own sandbox. On Linux, where a container gives
  Chrome no sandbox, they run without it, and the server says so. Open pages you'd also open yourself.
- Its own sample pages, when you ask for one. They load their fonts from Google Fonts.
- Files in the folder of a website, when you name that folder. Hidden files, like `.env`, are never read.
- While it films a folder, it hands out that folder's files on `127.0.0.1`, which only programs on your computer can
  reach, and stops when the film is done.

## What it writes

- `.keynetic` in your home folder: copies of the last 20 pages with your changes, so you can go on with them. Pages from
  behind a sign-in are never kept. `KEYNETIC_HOME` names another folder. Deleting it is fine at any time.
- Your website's files, only when it's told to put an animation or an explosion in. It adds one marked block, and can
  take it out again.
- The files you ask it to export, where you ask for them.

## What leaves your computer

- Nothing goes to the people who make Keynetic. There's no account, no counting and no service behind it.
- What it reads on a page, texts and pictures, goes to the agent that asked, and with it to the company that runs the
  model. That's the same as pasting it into the chat.
- The websites you open see a visit from your address, and sometimes notice that a program is steering the browser.

## What it never does

- Ask for a password or type one. A page that needs a sign-in opens in a window, and you sign in there yourself. The
  sign-in is gone when that window closes.
- Change a website on the internet. It works on a copy.
- Update itself. You get a new version when you update the plugin or the package.

## Found a hole?

Please don't open an issue for it. Use **Report a vulnerability** on the
[Security tab](https://github.com/anywaylupin/keynetic/security), which only the maintainer can read. The newest version
gets the fix.
