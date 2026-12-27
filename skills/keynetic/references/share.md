# Sign-ins, the website's own files, exports and links

## A website that needs a sign-in, or turns away automated browsers

1. `sign_in` opens a window on the person's screen. Tell them to sign in there themselves and go
   to the page they want, and wait until they say it's ready.
2. `open_page` with `window: true`.

Never ask for a password or a code. Don't look for ways around a website that still refuses: ask
them to save the page in their own browser and give you the file. A page from behind a sign-in
can hold personal things, which end up in an exported file too. Say so before they share it.

## Into the website's own files

`add_to_website` puts one marked block into one file, and only when the person wants that.

- A page opened from a folder: it knows the file. A page opened by its address, such as a local
  server: pass `file`, the project's folder. When it finds no HTML file or stylesheet there that it
  knows, look for the stylesheet that every page loads, and pass that.
- "isn't on … yet" means that the website has to be built or its server started first. Do that the
  way the project does, then call it again: that is the check on the page itself.
- Class names that a build tool made up change with the next edit of the styles. Give those elements
  an id in the source, open the page again, and make the animation for the ids.
- A stylesheet can't hold the script that starts things on scroll. Put it in a script that every
  page loads, or ask whether those may play when the page loads.
- After more changes call it again instead of changing the block by hand. `undo` takes it out.

Nothing is published by this. The person does that the way they always do.

## Export

- `css`: keyframes and rules for the site's stylesheet. Each selector finds one element on the
  page as it was read; ask the developer to swap long ones for a class of their own. A `script`
  goes at the end of the page: it starts what waits for scrolling.
- `standalone`: one HTML file with the page's assets and the changes inside it, to send or to put
  online. It's the way to share a page, except in Claude.
- `state`: the changes as JSON. `apply_state` puts them back on the same page opened again.

`checks` in the answer is what's still wrong. Fix it, or tell the person.

When the `note` from `open_page` says that scripts built the page, the file is a picture of it:
menus and sliders don't work there. `show_page` is the better check, as the site's scripts may
move the same things.

## In Claude: share with a link

`make_artifact` writes the files of a Claude artifact. Whose page it is decides which kind:

- `as: "page"`, the whole page: the person's own website, a local file or a sample. For a website,
  ask whose it is first, and pass `mine: true` only after they said it's theirs. A file they saved
  from somebody else's website is still somebody else's.
- `as: "proposal"`, a page about the animations: somebody else's website, such as a client's or
  one they admire. Put the animations on first, and pass `by` if they want their name on it.

1. Pass a new `folder` inside the working folder, and `about`.
2. If it returns `private`, the page came from behind a sign-in. Go through what it shows with
   the person, and go on only after they said yes.
3. Read the `index.html`, then make the artifact with your tool that publishes files from disk:
   each of the `files` under its `as`, with the `title`. Without such a tool, tell the person
   where the folder is.
4. Give them the link. Say that only they can see it until they share it from its page on
   claude.ai, and what `wontLoad` leaves out.

After more changes, write to the same folder and update the same artifact, replacing its files.

## Good to know

- `open_page` runs the page's scripts. Only open pages the person asked for.
- If no browser was found, the person needs Chrome or Edge, or `KEYNETIC_BROWSER` set to a
  Chromium executable.
