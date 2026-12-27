# Working on this repository

- People install it as it is, so what's built is in it: `server/`, `agents/`,
  `skills/keynetic-explosion/assets/explosion.js` and the files by which each tool knows the plugin. Never change those.
  Change `source/` or `skills/` and run `npm run build`. CONTRIBUTING.md says where everything is.
- `npm run setup` once, then `npm run check --prefix source` before you say it's done: types, lint and tests. It needs
  Chrome or Edge.
- Every file that a model reads has a size limit in `source/checks/files.test.ts`. Make room before you raise one.
- Skills have to work in every agent, and without the tools. What only one app can do gets a part of its own.
- The version is in `package.json` and nowhere else. A new one needs a part in `CHANGELOG.md`.
- `show_page` and `sign_in` open a window on somebody's screen. Leave them out of tests.
- Nothing may be added that people would have to install, and no `bin/` folder. Some apps refuse the plugin then.
