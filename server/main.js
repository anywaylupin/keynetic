#!/usr/bin/env node
// Built from ../source. Change it there, then run `npm run build`.
var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// server/panel/build.ts
var build_exports = {};
__export(build_exports, {
  buildPanel: () => buildPanel
});
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
async function buildPanel() {
  const { build } = await import("esbuild");
  const script = async (name) => {
    const { outputFiles } = await build({
      bundle: true,
      minify: true,
      format: "iife",
      platform: "browser",
      target: "es2022",
      logLevel: "silent",
      charset: "utf8",
      write: false,
      entryPoints: [fileURLToPath(new URL(`./${name}.ts`, import.meta.url))]
    });
    return outputFiles[0].text.trim().replace(/<\/(?=script)/gi, "<\\/").replaceAll("<!--", "<\\!--");
  };
  const [html, stage, panel2] = await Promise.all([
    readFile(new URL("./panel.html", import.meta.url), "utf8"),
    script("stage"),
    script("panel")
  ]);
  return html.replaceAll("\r", "").replace("/*stage*/", () => stage).replace("/*panel*/", () => panel2);
}
var init_build = __esm({
  "server/panel/build.ts"() {
    "use strict";
  }
});

// server/main.ts
import { StdioServerTransport } from "./libraries.js";

// server/server.ts
import { basename as basename5, dirname as dirname6 } from "node:path";

// ../package.json
var package_default = {
  name: "keynetic",
  version: "1.0.0",
  description: "Finds what should move on a website, shows it on the real page, and writes the CSS into your files.",
  keywords: [
    "animation",
    "css",
    "motion",
    "website",
    "mcp",
    "mcp-server",
    "model-context-protocol",
    "agent-skills",
    "claude",
    "claude-code",
    "codex",
    "copilot",
    "gemini"
  ],
  homepage: "https://github.com/anywaylupin/keynetic#readme",
  bugs: "https://github.com/anywaylupin/keynetic/issues",
  repository: {
    type: "git",
    url: "git+https://github.com/anywaylupin/keynetic.git"
  },
  license: "MIT",
  author: {
    name: "Lupin",
    url: "https://github.com/anywaylupin"
  },
  mcpName: "io.github.anywaylupin/keynetic",
  type: "module",
  bin: {
    keynetic: "server/main.js"
  },
  files: [
    "server",
    "skills",
    "NOTICE.md"
  ],
  engines: {
    node: ">=20"
  },
  scripts: {
    setup: "npm ci --prefix source",
    build: "npm run build --prefix source",
    test: "npm test --prefix source",
    prepublishOnly: "npm run setup && npm run check --prefix source"
  }
};

// engine/presets.ts
var PRESETS = {
  fadeIn: "from{opacity:0}to{opacity:1}",
  slideUp: "from{opacity:0;translate:0 24px}to{opacity:1;translate:0 0}",
  slideDown: "from{opacity:0;translate:0 -24px}to{opacity:1;translate:0 0}",
  slideLeft: "from{opacity:0;translate:24px 0}to{opacity:1;translate:0 0}",
  slideRight: "from{opacity:0;translate:-24px 0}to{opacity:1;translate:0 0}",
  zoomIn: "from{opacity:0;scale:.6}to{opacity:1;scale:1}",
  pop: "0%{scale:0}70%{scale:1.08}100%{scale:1}",
  settle: "from{opacity:0;scale:1.3}to{opacity:1;scale:1}",
  blurIn: "from{opacity:0;filter:blur(16px)}to{opacity:1;filter:blur(0px)}",
  elastic: "0%{scale:0}40%{scale:1.22}60%{scale:.9}78%{scale:1.05}90%{scale:.98}100%{scale:1}",
  bounceIn: "0%{opacity:0;translate:0 -80px}30%{opacity:1}45%{translate:0 0}62%{translate:0 -20px}78%{translate:0 0}89%{translate:0 -5px}100%{opacity:1;translate:0 0}",
  swingIn: "0%{opacity:0;rotate:-28deg}30%{opacity:1}45%{rotate:14deg}70%{rotate:-7deg}87%{rotate:3deg}100%{opacity:1;rotate:0deg}",
  rollIn: "from{opacity:0;translate:-120px 0;rotate:-180deg}to{opacity:1;translate:0 0;rotate:0deg}",
  flipIn: "0%{opacity:0;rotate:x 90deg}55%{opacity:1;rotate:x -14deg}100%{opacity:1;rotate:x 0deg}",
  unfold: "from{scale:0 1}to{scale:1 1}",
  wipeIn: "from{clip-path:inset(-20% 100% -20% -20%)}to{clip-path:inset(-20% -20% -20% -20%)}",
  fadeOut: "from{opacity:1}to{opacity:0}",
  sink: "from{opacity:1;translate:0 0}to{opacity:0;translate:0 24px}",
  flyUp: "from{opacity:1;translate:0 0}to{opacity:0;translate:0 -24px}",
  exitLeft: "from{opacity:1;translate:0 0}to{opacity:0;translate:-24px 0}",
  exitRight: "from{opacity:1;translate:0 0}to{opacity:0;translate:24px 0}",
  shrink: "from{opacity:1;scale:1}to{opacity:0;scale:.6}",
  popOut: "0%{scale:1}30%{scale:1.08}100%{scale:0}",
  blurOut: "from{opacity:1;filter:blur(0px)}to{opacity:0;filter:blur(16px)}",
  flipOut: "0%{opacity:1;rotate:x 0deg}45%{opacity:1;rotate:x -14deg}100%{opacity:0;rotate:x 90deg}",
  wipeOut: "from{clip-path:inset(-20% -20% -20% -20%)}to{clip-path:inset(-20% -20% -20% 100%)}",
  bounce: "0%{translate:0 0}20%{translate:0 0}40%{translate:0 -18px}53%{translate:0 0}70%{translate:0 -9px}80%{translate:0 0}90%{translate:0 -3px}100%{translate:0 0}",
  shake: "0%{translate:0 0}20%{translate:-6px 0}40%{translate:6px 0}60%{translate:-6px 0}80%{translate:6px 0}100%{translate:0 0}",
  wobble: "0%{translate:0 0;rotate:0deg}20%{translate:-14px 0;rotate:-5deg}40%{translate:10px 0;rotate:4deg}60%{translate:-6px 0;rotate:-3deg}80%{translate:3px 0;rotate:1deg}100%{translate:0 0;rotate:0deg}",
  jello: "0%{scale:1 1}25%{scale:1.18 .84}42%{scale:.86 1.14}58%{scale:1.1 .92}72%{scale:.96 1.04}86%{scale:1.02 .98}100%{scale:1 1}",
  tada: "0%{scale:1;rotate:0deg}15%{scale:.92;rotate:-4deg}35%{scale:1.1;rotate:4deg}50%{scale:1.1;rotate:-4deg}65%{scale:1.1;rotate:4deg}80%{scale:1.1;rotate:-4deg}100%{scale:1;rotate:0deg}",
  heartbeat: "0%{scale:1}14%{scale:1.12}28%{scale:1}42%{scale:1.12}70%{scale:1}100%{scale:1}",
  nod: "0%{rotate:x 0deg}30%{rotate:x 28deg}60%{rotate:x -10deg}100%{rotate:x 0deg}",
  flash: "0%{opacity:1}25%{opacity:.15}50%{opacity:1}75%{opacity:.15}100%{opacity:1}",
  pulse: "0%{scale:1}50%{scale:1.06}100%{scale:1}",
  float: "0%{translate:0 0}50%{translate:0 -8px}100%{translate:0 0}",
  spin: "from{rotate:0deg}to{rotate:360deg}",
  sway: "0%{rotate:-4deg}50%{rotate:4deg}100%{rotate:-4deg}",
  breathe: "0%{opacity:.7;scale:.97}50%{opacity:1;scale:1.03}100%{opacity:.7;scale:.97}",
  glow: "0%{filter:drop-shadow(0 0 0px currentcolor)}50%{filter:drop-shadow(0 0 12px currentcolor)}100%{filter:drop-shadow(0 0 0px currentcolor)}",
  orbit: "0%{translate:0 -8px}12.5%{translate:5.7px -5.7px}25%{translate:8px 0}37.5%{translate:5.7px 5.7px}50%{translate:0 8px}62.5%{translate:-5.7px 5.7px}75%{translate:-8px 0}87.5%{translate:-5.7px -5.7px}100%{translate:0 -8px}",
  drift: "0%{translate:0 0;rotate:0deg}25%{translate:7px -6px;rotate:1.5deg}50%{translate:-3px -11px;rotate:-1deg}75%{translate:-8px -4px;rotate:-2deg}100%{translate:0 0;rotate:0deg}",
  blink: "0%{opacity:1}50%{opacity:0}100%{opacity:1}",
  rainbow: "from{filter:hue-rotate(0deg)}to{filter:hue-rotate(360deg)}"
};
var PRESET_NAMES = Object.keys(PRESETS);
var GENTLE = "cubic-bezier(.65,0,.35,1)";
var PRESET_INFO = {
  fadeIn: { label: "Fade in", kind: "entrance" },
  slideUp: { label: "Rise", kind: "entrance" },
  slideDown: { label: "Drop", kind: "entrance" },
  slideLeft: { label: "From right", kind: "entrance" },
  slideRight: { label: "From left", kind: "entrance" },
  zoomIn: { label: "Grow", kind: "entrance" },
  pop: { label: "Pop", kind: "entrance" },
  settle: { label: "Settle", kind: "entrance" },
  blurIn: { label: "Blur in", kind: "entrance", duration: 800 },
  elastic: { label: "Elastic", kind: "entrance", duration: 1e3, easing: GENTLE },
  bounceIn: { label: "Bounce in", kind: "entrance", duration: 1e3, easing: GENTLE },
  swingIn: { label: "Swing in", kind: "entrance", duration: 1e3, easing: GENTLE },
  rollIn: { label: "Roll in", kind: "entrance", duration: 900 },
  flipIn: { label: "Flip in", kind: "entrance", duration: 700 },
  unfold: { label: "Unfold", kind: "entrance" },
  wipeIn: { label: "Wipe in", kind: "entrance", duration: 900 },
  fadeOut: { label: "Fade out", kind: "exit" },
  sink: { label: "Sink", kind: "exit" },
  flyUp: { label: "Fly up", kind: "exit" },
  exitLeft: { label: "To left", kind: "exit" },
  exitRight: { label: "To right", kind: "exit" },
  shrink: { label: "Shrink", kind: "exit" },
  popOut: { label: "Pop out", kind: "exit" },
  blurOut: { label: "Blur out", kind: "exit", duration: 800 },
  flipOut: { label: "Flip out", kind: "exit", duration: 700 },
  wipeOut: { label: "Wipe out", kind: "exit", duration: 900 },
  bounce: { label: "Bounce", kind: "attention", duration: 1e3 },
  shake: { label: "Shake", kind: "attention" },
  wobble: { label: "Wobble", kind: "attention", duration: 900, easing: GENTLE },
  jello: { label: "Jello", kind: "attention", duration: 900, easing: GENTLE },
  tada: { label: "Tada", kind: "attention", duration: 900 },
  heartbeat: { label: "Heartbeat", kind: "attention", duration: 1200, easing: GENTLE },
  nod: { label: "Nod", kind: "attention", duration: 700, easing: GENTLE },
  flash: { label: "Flash", kind: "attention", duration: 900, easing: GENTLE },
  pulse: { label: "Pulse", kind: "loop", duration: 1600, easing: GENTLE },
  float: { label: "Float", kind: "loop", duration: 2600, easing: GENTLE },
  spin: { label: "Spin", kind: "loop", duration: 3e3, easing: "linear" },
  sway: { label: "Sway", kind: "loop", duration: 2600, easing: GENTLE },
  breathe: { label: "Breathe", kind: "loop", duration: 3e3, easing: GENTLE },
  glow: { label: "Glow", kind: "loop", duration: 2200, easing: GENTLE },
  orbit: { label: "Orbit", kind: "loop", duration: 3e3, easing: "linear" },
  drift: { label: "Drift", kind: "loop", duration: 6e3, easing: GENTLE },
  blink: { label: "Blink", kind: "loop", duration: 1200, easing: GENTLE },
  rainbow: { label: "Rainbow", kind: "loop", duration: 4e3, easing: "linear" }
};

// engine/keys.ts
var EDGE = { from: 0, to: 1 };
function parseKeys(css) {
  const keys = {};
  for (const [, stops2, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const { "animation-timing-function": easing2, ...rules } = Object.fromEntries(
      body.split(";").map((rule) => rule.split(/:(.*)/s).map((x) => x.trim()))
    );
    for (const stop of stops2.split(",")) {
      const at2 = EDGE[stop.trim()] ?? Number.parseFloat(stop) / 100;
      for (const [property, value] of Object.entries(rules))
        if (value) keys[property] = [...keys[property] ?? [], { at: at2, value, ...easing2 && { easing: easing2 } }];
    }
  }
  for (const list of Object.values(keys)) list.sort((a, b) => a.at - b.at);
  return keys;
}
var PRESET_KEYS = Object.fromEntries(Object.entries(PRESETS).map(([name, css]) => [name, parseKeys(css)]));
var keysOf = (spec) => spec.keys ?? PRESET_KEYS[spec.preset] ?? {};

// engine/engine.ts
var NONE = "none";
var EASINGS = [
  { label: "Ease out", value: "cubic-bezier(.2,.8,.2,1)" },
  { label: "Ease in-out", value: "cubic-bezier(.65,0,.35,1)" },
  { label: "Back out", value: "cubic-bezier(.34,1.56,.64,1)" },
  { label: "Ease", value: "ease" },
  { label: "Linear", value: "linear" },
  { label: "Steps (8)", value: "steps(8)" }
];
var DEFAULT_SPEC = {
  preset: "fadeIn",
  duration: 600,
  delay: 0,
  easing: EASINGS[0].value,
  repeat: "once",
  times: 2,
  direction: "normal"
};
var animationsOf = (s2) => [s2, ...s2.and ?? []].filter((a) => a.preset !== NONE);
function withBase(html, url) {
  const own = /<base\s[^>]*?href=["']?([^"'\s>]+)/i.exec(html.replace(/<!--[\s\S]*?-->/g, ""))?.[1] ?? "";
  const href = new URL(URL.canParse(own, url) ? own : "", url).href.replaceAll('"', "%22");
  return /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => `${m}<base href="${href}">`) : `<base href="${href}">${html}`;
}

// engine/standalone.ts
var MAX_INLINE_BYTES = 5 * 1024 * 1024;
var inBlock = (css) => css.replace(/<\/(?=style)/gi, "<\\/");

// engine/block.ts
var BLOCK = /(?<![ \t])[ \t]*(?:<!--|\/\*) keynetic:start (\w+) [\s\S]*?keynetic:end (?:-->|\*\/)(?:\r?\n)?/g;
var NOTE = "Animations made with Keynetic. Delete this block to take them out.";
var blocksIn = (text2) => [...text2.matchAll(BLOCK)].map(([, of]) => of);
var withoutBlocks = (text2, pages) => text2.replace(BLOCK, (block, of) => pages.includes(of) ? "" : block);
function headOf(html) {
  const bare = html.replace(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>/gi, (x) => " ".repeat(x.length));
  const tag = bare.search(/<\/head\s*>|<body\b/i);
  let at2 = tag < 0 ? html.length : tag;
  while (/[ \t]/.test(html[at2 - 1] ?? "")) at2--;
  return at2;
}
function lettersOf(bytes) {
  let text2 = "";
  for (let i = 0; i < bytes.length; i += 32768) text2 += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return text2;
}
function withBlock(before, page, { css, script }, sheet2 = false) {
  const text2 = withoutBlocks(before, [page]);
  const lines2 = sheet2 ? [`/* keynetic:start ${page} ${NOTE} */`, css, "/* keynetic:end */", ""] : [
    `<!-- keynetic:start ${page} ${NOTE} -->`,
    "<style>",
    inBlock(css),
    "</style>",
    // As a module it runs once the whole page is there.
    ...script ? ['<script type="module">', script, "</script>"] : [],
    "<!-- keynetic:end -->",
    ""
  ];
  const block = lines2.join("\n").replaceAll("\n", before.includes("\r\n") ? "\r\n" : "\n");
  const at2 = sheet2 ? text2.length : headOf(text2);
  return text2.slice(0, at2) + lettersOf(new TextEncoder().encode(block)) + text2.slice(at2);
}

// engine/folder.ts
var TYPES = {
  html: "text/html",
  htm: "text/html",
  xhtml: "application/xhtml+xml",
  css: "text/css",
  js: "text/javascript",
  mjs: "text/javascript",
  json: "application/json",
  webmanifest: "application/manifest+json",
  wasm: "application/wasm",
  svg: "image/svg+xml",
  png: "image/png",
  apng: "image/apng",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  avif: "image/avif",
  bmp: "image/bmp",
  ico: "image/x-icon",
  woff: "font/woff",
  woff2: "font/woff2",
  ttf: "font/ttf",
  otf: "font/otf",
  mp4: "video/mp4",
  m4v: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  ogg: "audio/ogg",
  wav: "audio/wav",
  vtt: "text/vtt",
  glb: "model/gltf-binary",
  gltf: "model/gltf+json",
  lottie: "application/zip",
  riv: "application/octet-stream"
};
var typeOf = (path) => TYPES[/\.([^./\\]+)$/.exec(path)?.[1].toLowerCase() ?? ""];
var PAGE = /\.x?html?$/i;
var ROOTS = ["", "dist/", "build/", "out/", "_site/", "public/"];
async function fileAt(folder, base, address) {
  const path = address.startsWith(base) ? address.slice(base.length) : address.slice(1);
  const name = path.replace(/\/+$/, "");
  for (const file of name ? [name, `${name}.html`, `${name}/index.html`] : ["index.html", "index.htm"]) {
    const blob = await folder(file);
    if (blob) return { file, blob };
  }
  return null;
}
var isShell = (html) => /<script\b/i.test(html) && html.replace(/<!--[\s\S]*?-->|<(script|style|noscript|template|title)\b[\s\S]*?<\/\1>|<[^>]*>/gi, "").trim().length < 20;
var BUILDS = /\b(?:import|from)\s*["'](?!https?:|[./][^"']*(?:\.m?js(?:\?[^"']*)?["']|["']\s*with\b))/;
async function sourceIn(folder, file, html) {
  const [blank] = /%PUBLIC_URL%|<%=[^%]*%>/.exec(html) ?? [];
  if (blank) return blank;
  for (const [tag, src] of html.matchAll(/<script\b[^>]*?\ssrc=["']?([^"'\s>]+)[^>]*>/gi)) {
    if (/\.(tsx?|jsx|vue|svelte)(\?|$)/i.test(src)) return src;
    const from = `http://here/${file}`;
    const url = URL.canParse(src, from) ? new URL(src, from) : void 0;
    if (url?.host !== "here" || !/\stype=["']?module/i.test(tag) || /type=["']?importmap/i.test(html)) continue;
    const script = await folder(url.pathname.slice(1));
    if (script && await folder("package.json") && BUILDS.test((await script.text()).slice(0, 2e3))) return src;
  }
}
async function baseOf(folder, html) {
  for (const [, path] of html.matchAll(/<(?:script|link)\b[^>]*?\s(?:src|href)=["']?\/([^/"'\s>?#][^"'\s>?#]*)/gi)) {
    if (await folder(path)) return "/";
    for (let i = path.indexOf("/"); i > 0; i = path.indexOf("/", i + 1))
      if (await folder(path.slice(i + 1))) return `/${path.slice(0, i + 1)}`;
  }
  return "/";
}
async function findPage(folder, page = "") {
  const name = page.replace(/^\/+|\/+$/g, "");
  let needs;
  for (const root of ROOTS) {
    const inside = (path) => folder(root + path);
    const found = await fileAt(inside, "/", `/${name}`);
    if (!found || !PAGE.test(found.file)) continue;
    const { file } = found;
    const html = await found.blob.text();
    const source = await sourceIn(inside, file, html);
    if (source) {
      needs ??= source;
      continue;
    }
    const base = await baseOf(inside, html);
    const at2 = file === `${name}.html` ? name : file.replace(/(^|\/)index\.html?$/i, "$1");
    return { place: { root, file, base, address: base + at2.split("/").map(encodeURIComponent).join("/") }, needs };
  }
  if (name && !/\.[^/]+$/.test(name)) {
    const { place } = await findPage(folder);
    const home = place && await folder(place.root + place.file);
    if (home && isShell(await home.text())) return { place: { ...place, address: place.base + name }, needs };
  }
  return { needs };
}
function fromFolder(html, origin, { base, file }) {
  const up = "../".repeat(file.split("/").length - 1) || "./";
  return html.replace(new RegExp(`<base href="${origin}[^"]*">`), "").replaceAll(origin + base, up).replaceAll(origin, "");
}

// engine/samples.ts
var LAUNCH = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Marlow M1 field recorder</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400..700&family=Newsreader:opsz@6..72&display=swap"><style>
:root{--ink:#14161a;--paper:#f2f1ee;--line:rgba(20,22,26,.12);--signal:#e8562a}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;background:var(--paper);color:var(--ink);font:15px/1.5 "Hanken Grotesk","Helvetica Neue",Arial,sans-serif;overflow:hidden}
.nav{display:flex;align-items:center;gap:32px;padding:22px 56px;border-bottom:1px solid var(--line);animation:fade .6s ease-out both}
.brand{font-weight:700;letter-spacing:.02em;font-size:17px;margin-right:auto}
.nav a{color:inherit;text-decoration:none;opacity:.7}
.preorder{border:1px solid var(--ink);border-radius:999px;padding:8px 18px;opacity:1!important}
.hero{display:grid;grid-template-columns:1.05fr 1fr;align-items:center;gap:48px;padding:56px 56px 0}
.headline{font:400 64px/1.02 Newsreader,"Iowan Old Style","Palatino Linotype",Georgia,serif;letter-spacing:-.03em;margin:0 0 20px;animation:rise .9s .15s cubic-bezier(.2,.8,.2,1) both}
.lede{max-width:30em;margin:0 0 32px;color:#4a4d55;font-size:17px;animation:rise .9s .3s cubic-bezier(.2,.8,.2,1) both}
.actions{display:flex;gap:12px;animation:rise .9s .45s cubic-bezier(.2,.8,.2,1) both}
.buy{background:var(--ink);color:#fff;border:0;border-radius:999px;padding:14px 26px;font:inherit;font-weight:600;line-height:1}
.listen{background:transparent;border:1px solid var(--line);border-radius:999px;padding:14px 22px;font:inherit;font-weight:500;line-height:1;color:var(--ink)}
.specs{display:flex;gap:40px;margin-top:48px;padding-top:20px;border-top:1px solid var(--line);animation:fade .8s .7s ease-out both}
.spec b{display:block;font:400 28px/1.1 Newsreader,"Iowan Old Style",Georgia,serif}
.spec span{color:#6b6e76;font-size:13px}
.stage{position:relative;height:460px;display:grid;place-items:center}
.halo{position:absolute;width:380px;height:380px;border-radius:50%;background:radial-gradient(circle,#fff 0,#fff0 70%);animation:breathe 6s ease-in-out infinite}
.device{position:relative;width:250px;height:380px;border-radius:34px;background:linear-gradient(160deg,#2b2e35,#101216 70%);box-shadow:0 40px 80px -30px rgba(20,22,26,.6),inset 0 1px 0 rgba(255,255,255,.12);padding:22px;animation:lift 1.1s .2s cubic-bezier(.2,.8,.2,1) both}
.grille{height:120px;border-radius:18px;background:radial-gradient(circle,#3a3e47 1.6px,transparent 2px) 0 0/9px 9px,#1a1c21}
.screen{margin-top:18px;height:96px;border-radius:12px;background:#0b0c0f;padding:14px;display:flex;align-items:flex-end;gap:6px}
.meter{flex:1;height:100%;border-radius:3px;background:linear-gradient(to top,#3ccf8e 0 60%,#f5c542 60% 85%,var(--signal) 85%);transform-origin:bottom;animation:level 1.1s ease-in-out infinite alternate}
.meter:nth-child(2){animation-duration:.8s}.meter:nth-child(3){animation-duration:1.3s}.meter:nth-child(4){animation-duration:.95s}
.rec{position:absolute;right:30px;bottom:34px;width:46px;height:46px;border-radius:50%;background:var(--signal);box-shadow:0 0 0 6px #23262c;animation:pulse 2.4s ease-in-out infinite}
.knob{position:absolute;left:30px;bottom:38px;width:38px;height:38px;border-radius:50%;background:conic-gradient(from 200deg,#4a4e58,#1b1d22,#4a4e58);animation:turn 8s linear infinite}
@keyframes fade{from{opacity:0}}
@keyframes rise{from{opacity:0;transform:translateY(18px)}}
@keyframes lift{from{opacity:0;transform:translateY(40px) rotate(-4deg)}}
@keyframes breathe{50%{transform:scale(1.08);opacity:.7}}
@keyframes level{from{transform:scaleY(.25)}to{transform:scaleY(1)}}
@keyframes pulse{50%{box-shadow:0 0 0 6px #23262c,0 0 0 14px rgba(232,86,42,.25)}}
@keyframes turn{to{transform:rotate(360deg)}}
</style></head><body>
<nav class="nav"><span class="brand">Marlow</span><a href="#">Recorders</a><a href="#">Microphones</a><a href="#">Support</a><a class="preorder" href="#">Pre-order</a></nav>
<main class="hero">
<section class="copy">
<h1 class="headline">Record the room, not the noise.</h1>
<p class="lede">M1 is a four-input field recorder with 32-bit float capture, so a whisper and a slammed door land clean on the same take.</p>
<div class="actions"><button class="buy">Pre-order for $649</button><button class="listen">Hear a sample</button></div>
<div class="specs"><div class="spec"><b>32-bit</b><span>Float recording</span></div><div class="spec"><b>4</b><span>XLR inputs</span></div><div class="spec"><b>14 h</b><span>Battery life</span></div></div>
</section>
<section class="stage"><div class="halo"></div><div class="device"><div class="grille"></div><div class="screen"><i class="meter"></i><i class="meter"></i><i class="meter"></i><i class="meter"></i></div><span class="knob"></span><span class="rec"></span></div></section>
</main>
</body></html>`;
var AD = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Aeris Lisbon to Kyoto, 300x250</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jost:wght@400..700&display=swap"><style>
*{box-sizing:border-box}
body{margin:0;width:300px;height:250px;overflow:hidden;font:13px/1.3 Jost,"Helvetica Neue",Arial,sans-serif}
.ad{position:relative;width:300px;height:250px;overflow:hidden;color:#fff;background:linear-gradient(180deg,#1b2a4a 0,#3c4e7a 48%,#e9a77c 100%)}
.sun{position:absolute;left:182px;top:128px;width:150px;height:150px;border-radius:50%;background:radial-gradient(circle,#ffe2b8 0,#f6b07a 55%,#f6b07a00 72%);animation:sunrise 2.4s .2s cubic-bezier(.2,.8,.2,1) both}
.route{position:absolute;left:18px;top:92px;width:264px;height:80px;border-top:1.5px dashed rgba(255,255,255,.55);border-radius:50%/100% 100% 0 0;clip-path:inset(0 100% 0 0);animation:draw 1.6s .5s ease-in-out both}
.plane{position:absolute;left:18px;top:86px;width:14px;height:14px;offset-path:path("M0 8 C 80 -40, 190 -40, 264 8");animation:fly 1.6s .5s ease-in-out both}
.plane::before{content:"";position:absolute;inset:3px 0;background:#fff;clip-path:polygon(0 40%,70% 40%,100% 50%,70% 60%,0 60%);}
.city{position:absolute;top:110px;font-weight:600;font-size:11px;letter-spacing:.04em;opacity:.85;animation:fade .6s ease-out both}
.from{left:14px;animation-delay:.3s}.to{right:14px;animation-delay:2s}
.logo{position:absolute;left:16px;top:14px;font-weight:700;font-size:14px;letter-spacing:.08em;animation:fade .6s ease-out both}
.offer{position:absolute;left:16px;top:38px;margin:0;font-size:22px;font-weight:500;line-height:1.1;letter-spacing:-.01em;animation:rise .7s .9s cubic-bezier(.2,.8,.2,1) both}
.price{position:absolute;left:16px;bottom:18px;animation:rise .7s 2.1s cubic-bezier(.2,.8,.2,1) both}
.price b{display:block;font-size:20px}
.cta{position:absolute;right:14px;bottom:16px;border:0;border-radius:999px;padding:9px 14px;background:#fff;color:#1b2a4a;font:inherit;font-size:12px;font-weight:700;line-height:1;animation:rise .7s 2.3s cubic-bezier(.2,.8,.2,1) both,nudge 2.6s 3.4s ease-in-out infinite}
@keyframes fade{from{opacity:0}}
@keyframes rise{from{opacity:0;transform:translateY(10px)}}
@keyframes sunrise{from{transform:translateY(60px);opacity:0}}
@keyframes draw{to{clip-path:inset(0 0 0 0)}}
@keyframes fly{from{offset-distance:0%}to{offset-distance:100%}}
@keyframes nudge{0%,80%,100%{transform:none}88%{transform:translateX(3px)}}
</style></head><body>
<div class="ad"><div class="sun"></div><span class="logo">AERIS</span><h1 class="offer">Lisbon to Kyoto,<br>direct.</h1><div class="route"></div><span class="plane"></span><span class="city from">LIS</span><span class="city to">KIX</span><p class="price">From<b>\u20AC689 return</b></p><button class="cta">Book now</button></div>
</body></html>`;
var ONBOARD = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Fold onboarding, step 2</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito:wght@400..800&display=swap"><style>
*{box-sizing:border-box}
body{margin:0;height:100vh;display:flex;flex-direction:column;background:#f6f4fb;color:#1e1a2b;font:15px/1.45 Nunito,-apple-system,"Segoe UI",Roboto,sans-serif}
.top{display:flex;justify-content:space-between;align-items:center;padding:18px 22px;animation:fade .5s ease-out both}
.steps{display:flex;gap:6px}.steps i{width:22px;height:4px;border-radius:2px;background:#d9d3ea}.steps i.on{background:#5b3fd6}
.skip{color:#6f6886;font-size:14px}
.art{position:relative;flex:1;display:grid;place-items:center}
.card{position:absolute;width:210px;height:132px;border-radius:16px;padding:16px;color:#fff;box-shadow:0 18px 40px -18px rgba(40,20,90,.55)}
.c1{background:linear-gradient(135deg,#5b3fd6,#8a6cf2);transform:rotate(-8deg) translate(-26px,-8px);animation:deal .8s .2s cubic-bezier(.2,.8,.2,1) both}
.c2{background:linear-gradient(135deg,#1e1a2b,#3a3350);transform:rotate(6deg) translate(24px,18px);animation:deal2 .8s .35s cubic-bezier(.2,.8,.2,1) both}
.card b{display:block;font-size:13px;opacity:.75;font-weight:500}.card span{display:block;margin-top:34px;font-size:22px;font-weight:650;letter-spacing:.01em}
.chip{position:absolute;top:34%;right:18%;background:#fff;color:#1e1a2b;border-radius:999px;padding:8px 12px;font-size:13px;font-weight:600;box-shadow:0 10px 24px -12px rgba(40,20,90,.5);animation:pop .5s 1s cubic-bezier(.34,1.56,.64,1) both,float 3s 1.6s ease-in-out infinite}
.copy{padding:0 26px 18px}
h1{font-size:27px;line-height:1.15;margin:0 0 10px;font-weight:800;letter-spacing:-.01em;animation:rise .6s .5s cubic-bezier(.2,.8,.2,1) both}
p{margin:0;color:#5d5672;animation:rise .6s .62s cubic-bezier(.2,.8,.2,1) both}
.next{margin:22px 26px 30px;border:0;border-radius:14px;padding:16px;background:#5b3fd6;color:#fff;font:inherit;font-size:16px;font-weight:700;line-height:1;animation:rise .6s .75s cubic-bezier(.2,.8,.2,1) both}
@keyframes fade{from{opacity:0}}
@keyframes rise{from{opacity:0;transform:translateY(14px)}}
@keyframes deal{from{opacity:0;transform:rotate(-20deg) translate(-90px,40px)}}
@keyframes deal2{from{opacity:0;transform:rotate(18deg) translate(90px,60px)}}
@keyframes pop{from{opacity:0;transform:scale(.6)}}
@keyframes float{50%{transform:translateY(-6px)}}
</style></head><body>
<header class="top"><div class="steps"><i></i><i class="on"></i><i></i></div><span class="skip">Skip</span></header>
<div class="art"><div class="card c1"><b>Groceries, shared</b><span>\u20AC 412.60</span></div><div class="card c2"><b>Personal</b><span>\u20AC 1 280.00</span></div><span class="chip">Split with Ana</span></div>
<section class="copy"><h1>Split a bill without the maths.</h1><p>Add who was there and Fold works out who owes what, down to the cent.</p></section>
<button class="next">Continue</button>
</body></html>`;
var SAMPLES = [
  {
    id: "launch",
    label: "Product launch page",
    hint: "Hero with staggered copy and a looping device",
    viewport: "1280x720",
    file: "marlow-m1.html",
    html: LAUNCH
  },
  {
    id: "ad",
    label: "Display ad, 300\xD7250",
    hint: "A timed banner with a route that draws on",
    viewport: "300x250",
    file: "aeris-300x250.html",
    html: AD
  },
  {
    id: "onboarding",
    label: "App onboarding screen",
    hint: "Mobile step with cards dealt onto the screen",
    viewport: "375x667",
    file: "fold-onboarding.html",
    html: ONBOARD
  }
];

// server/address.ts
import { createServer } from "node:http";
import { basename as basename2, dirname as dirname2, join as join2 } from "node:path";
import { promisify } from "node:util";
import { gzip } from "node:zlib";

// server/browser.ts
import { isUtf8 } from "node:buffer";
import { readFile as readFile2 } from "node:fs/promises";
import { fileURLToPath as fileURLToPath2 } from "node:url";

// server/error.ts
var StudioError = class extends Error {
};
function inWords(e) {
  if (e instanceof StudioError) return e.message;
  const [, code, url] = /net::ERR_(\w+) at (\S+)/.exec(e.message) ?? [];
  if (/^(NAME_NOT_RESOLVED|INTERNET_DISCONNECTED|ADDRESS_UNREACHABLE)$/.test(code))
    return `There is no way to ${url} from this computer. Check the address, and whether the computer is online.`;
  if (/^(CONNECTION_\w+|EMPTY_RESPONSE|UNSAFE_PORT)$/.test(code))
    return `Nothing answers at ${url}. If it's a project on this computer, start it first, then try again.`;
  return `Failed: ${e.message.split("\nCall log:")[0]}`;
}

// server/browser.ts
async function start(options) {
  const { chromium } = await import("./playwright-core/index.mjs");
  return chromium.launch({ ...options, chromiumSandbox: true }).catch((e) => {
    if (process.platform !== "linux" || !/sandbox/i.test(e.message)) throw e;
    console.error("Chrome can't start its sandbox here, so pages run without it.");
    return chromium.launch(options);
  });
}
async function launchBrowser(headless = true, ...more) {
  const path = process.env.KEYNETIC_BROWSER;
  const options = { headless, args: ["--window-size=1296,820", ...more] };
  if (path)
    return start({ ...options, executablePath: path }).catch((e) => {
      throw new StudioError(
        `KEYNETIC_BROWSER names ${path}, and that doesn't start. Name a Chromium browser there, or take the setting out to use Chrome or Edge. (${e.message.split("\n")[0]})`
      );
    });
  const errors = [];
  for (const channel of ["chrome", "msedge", "chromium"]) {
    try {
      return await start({ ...options, channel });
    } catch (e) {
      errors.push(`${channel}: ${e.message.split("\n")[0]}`);
    }
  }
  throw new StudioError(
    `No Chromium browser found. Install Chrome or Edge, or set KEYNETIC_BROWSER to a Chromium executable.
${errors.join("\n")}`
  );
}
async function withGraphics(work) {
  const browser = await launchBrowser(true, "--enable-gpu", "--ignore-gpu-blocklist");
  try {
    return await work(browser);
  } finally {
    await browser.close();
  }
}
var agent;
var AGENT_BUILD = {
  bundle: true,
  format: "iife",
  platform: "browser",
  target: "chrome120",
  logLevel: "silent"
};
function agentScript() {
  agent ??= readFile2(new URL("./agent.js", import.meta.url), "utf8").catch(async () => {
    const { build } = await import("esbuild");
    const r = await build({
      ...AGENT_BUILD,
      entryPoints: [fileURLToPath2(new URL("./page/agent.ts", import.meta.url))],
      write: false
    });
    return r.outputFiles[0].text;
  });
  return agent;
}
var panel;
function panelPage() {
  panel ??= readFile2(new URL("./panel.html", import.meta.url), "utf8").catch(
    async () => (await Promise.resolve().then(() => (init_build(), build_exports))).buildPanel()
  );
  return panel;
}
async function fetchAsset(url) {
  try {
    if (url.startsWith("file:")) {
      const bytes = await readFile2(fileURLToPath2(url));
      return {
        status: 200,
        type: typeOf(new URL(url).pathname) ?? "application/octet-stream",
        base64: bytes.toString("base64")
      };
    }
    const res = await fetch(url);
    if (!res.ok) return { status: res.status, type: "", base64: "" };
    return {
      status: 200,
      type: res.headers.get("content-type")?.split(";")[0] ?? "",
      base64: Buffer.from(await res.arrayBuffer()).toString("base64")
    };
  } catch {
    return { status: 502, type: "", base64: "" };
  }
}
async function fetchAsPage(context, url) {
  try {
    const res = await context.request.get(url);
    if (!res.ok()) return { status: res.status(), type: "", base64: "" };
    return {
      status: 200,
      type: res.headers()["content-type"]?.split(";")[0] ?? "",
      base64: (await res.body()).toString("base64")
    };
  } catch {
    return { status: 502, type: "", base64: "" };
  }
}
async function answer({ folder, base }, url) {
  try {
    const found = await fileAt(folder, base, decodeURIComponent(new URL(url).pathname));
    if (!found) return null;
    return {
      type: typeOf(found.file) ?? "application/octet-stream",
      bytes: Buffer.from(await found.blob.arrayBuffer())
    };
  } catch {
    return null;
  }
}
async function serve(context, site, missing) {
  const here = `${site.origin}/**`;
  await context.unroute(here);
  await context.route(here, async (route) => {
    const url = route.request().url();
    const { pathname } = new URL(url);
    const app = route.request().isNavigationRequest() && !/\.[^/]+$/.test(pathname);
    const got = await answer(site, url) ?? (app ? await answer(site, site.origin + site.base) : null);
    if (!got) missing?.add(pathname);
    const text2 = got?.type.startsWith("text/") && isUtf8(got.bytes) ? "; charset=utf-8" : "";
    await route.fulfill(
      got ? { contentType: got.type + text2, body: got.bytes } : { status: 404, contentType: "text/plain", body: `There is no ${pathname} in this folder.` }
    ).catch(() => {
    });
  });
}
var bytesOf = (drawn) => Buffer.from(drawn.slice(drawn.indexOf(",") + 1), "base64");
var SHEETS = {
  one: { area: 784 * 441, across: 1554 },
  page: { area: 560 * 315, across: 1126 },
  frames: { area: 384 * 216, across: 1554 }
};
async function sheet(page, shots, size) {
  const { drawn, same } = await page.evaluate(
    async ({ list, area: area2, across }) => {
      const pictures = await Promise.all(
        list.map(async ({ png }) => {
          const img = new Image();
          img.src = `data:image/png;base64,${png}`;
          await img.decode();
          return img;
        })
      );
      const [{ width, height }] = pictures;
      const w = Math.round(Math.min(width, Math.sqrt(area2 * width / height)));
      const k = w / width;
      const h = Math.round(height * k);
      const [gap, bar, tag] = [6, 18, 14];
      const cols = Math.max(1, Math.min(list.length, Math.floor((across + gap) / (w + gap))));
      const canvas = document.createElement("canvas");
      canvas.width = cols * (w + gap) - gap;
      canvas.height = Math.ceil(list.length / cols) * (bar + h + gap) - gap;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.fillStyle = "#111";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingQuality = "high";
      let before;
      let same2 = true;
      for (const [i, { about, marks = [] }] of list.entries()) {
        const left = i % cols * (w + gap);
        const top2 = Math.floor(i / cols) * (bar + h + gap) + bar;
        ctx.save();
        ctx.fillStyle = "#fff";
        ctx.font = "600 13px system-ui";
        ctx.fillText(about, left + 5, top2 - 5, w - 10);
        ctx.beginPath();
        ctx.rect(left, top2, w, h);
        ctx.clip();
        ctx.drawImage(pictures[i], left, top2, w, h);
        const now = ctx.getImageData(left, top2, w, h).data;
        same2 &&= !before || now.every((v, at2) => Math.abs(v - before[at2]) < 8);
        before = now;
        ctx.font = "700 12px system-ui";
        for (const { id, box, also } of marks) {
          const [x, y] = [Math.max(1, box[0] * k), Math.max(1, box[1] * k)];
          const [right, bottom] = [Math.min(w - 1, (box[0] + box[2]) * k), Math.min(h - 1, (box[1] + box[3]) * k)];
          const wide = ctx.measureText(id).width + 6;
          const across2 = left + Math.min(x, w - wide);
          const down = top2 + (bottom - y < 40 && y > tag ? y - tag : y);
          ctx.fillStyle = ctx.strokeStyle = also ? "#0a7cff" : "#ff2d78";
          ctx.lineWidth = 2;
          ctx.strokeRect(left + x, top2 + y, right - x, bottom - y);
          ctx.fillRect(across2, down, wide, tag);
          ctx.fillStyle = "#fff";
          ctx.fillText(id, across2 + 3, down + 11);
        }
        ctx.restore();
      }
      return { drawn: canvas.toDataURL("image/jpeg", 0.85), same: same2 };
    },
    { ...size, list: shots.map((s2) => ({ ...s2, png: s2.png.toString("base64") })) }
  );
  return { picture: bytesOf(drawn), same };
}
async function strip(page, frames) {
  const drawn = await page.evaluate(
    async (list) => {
      const pictures = await Promise.all(
        list.map(async (base64) => {
          const img = new Image();
          img.src = `data:image/jpeg;base64,${base64}`;
          await img.decode();
          return img;
        })
      );
      const [{ width, height }] = pictures;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = pictures.length * (height + 2);
      const ctx = canvas.getContext("2d");
      for (const [i, img] of pictures.entries()) {
        const top2 = i * (height + 2);
        ctx.drawImage(img, 0, top2);
        ctx.drawImage(img, 0, height - 1, width, 1, 0, top2 + height, width, 2);
      }
      return canvas.toDataURL("image/jpeg", 0.75);
    },
    frames.map((f) => f.toString("base64"))
  );
  return bytesOf(drawn);
}

// server/folder.ts
import { readdir, readFile as readFile3, realpath, stat } from "node:fs/promises";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
var HIDDEN = /^\.|~\d/;
function onDisk(dir, parts = false) {
  return async (path) => {
    if (path.split(/[\\/]/).some((name) => HIDDEN.test(name)) || parts && !typeOf(path)) return null;
    try {
      const [top2, file] = await Promise.all([realpath(dir), realpath(join(dir, path))]);
      const way = relative(top2, file);
      return way.startsWith("..") || isAbsolute(way) ? null : new Blob([await readFile3(file)]);
    } catch {
      return null;
    }
  };
}
var MOST = { folders: 2e3, pages: 60 };
async function pagesIn(dir) {
  const found = [];
  const folders = [""];
  for (const [i, at2] of folders.entries()) {
    if (i > MOST.folders || found.length > MOST.pages) break;
    for (const e of await readdir(join(dir, at2), { withFileTypes: true }).catch(() => [])) {
      if (e.name.startsWith(".") || e.name === "node_modules") continue;
      if (e.isDirectory()) folders.push(`${at2}${e.name}/`);
      else if (PAGE.test(e.name)) found.push(at2 + e.name);
    }
  }
  return found;
}
var some = (list) => `${list.slice(0, 12).join(", ")}${list.length > 12 ? " and more" : ""}`;
async function nothingIn(dir, page, needs) {
  if (needs)
    return `${dir} is a project that has to be built first: its page loads ${needs}, which no browser can run, and no built website is in it (dist, build or out). Run its build, or start it and open its http://localhost address with url.`;
  const pages = await pagesIn(dir);
  if (pages.length)
    return `There is no ${page ?? "index.html"} in ${dir}. It has these pages: ${some(pages)}. Give one as page, or the folder it's in as path.`;
  return `There is no HTML page in ${dir}.${await onDisk(dir)("package.json") ? " If it is a project, start it and open its http://localhost address with url, or build it first." : ""}`;
}
var NEEDS_ADDRESS = /<(?:script|link|img|source|video)\b[^>]*?\s(?:src|href)=["']?\/(?!\/)|<script\b[^>]*?\stype=["']?module/i;
async function findLocal(path, page) {
  const full = resolve(path);
  const there = await stat(full).catch(() => null);
  if (!there) throw new StudioError(`There is nothing at ${full}.`);
  const parts = there.isFile();
  if (parts && page !== void 0) throw new StudioError("page goes with a folder. Give the folder as path.");
  if (parts && !PAGE.test(full))
    throw new StudioError(`${full} isn't an HTML page. Give an .html file, or the folder of a website.`);
  if (parts && !NEEDS_ADDRESS.test(await readFile3(full, "utf8"))) return { file: full, pages: [], notes: [] };
  const dir = parts ? dirname(full) : full;
  const { place, needs } = await findPage(onDisk(dir, parts), parts ? basename(full) : page);
  if (!place) throw new StudioError(await nothingIn(dir, page, needs));
  const file = join(dir, place.root, place.file);
  const notes = [];
  if (needs)
    notes.push(
      `The folder's own page loads ${needs}, which has to be built first. So this is the built page, from ${(await stat(file)).mtime.toLocaleString("sv")}. Build it again if the project changed since.`
    );
  if (!await fileAt(onDisk(join(dir, place.root), parts), place.base, decodeURIComponent(place.address)))
    notes.push(`There is no file for ${page}, so this is ${place.file} at that address, as web hosts do it for apps.`);
  return {
    file,
    local: { dir, parts, place },
    // The folder of a single page may not be where its website starts.
    pages: parts ? [] : (await pagesIn(join(dir, place.root))).filter((p) => p !== place.file),
    notes
  };
}

// server/address.ts
var packed = promisify(gzip);
async function host({ dir, parts, place }) {
  const site = { origin: "", folder: onDisk(join2(dir, place.root), parts), base: place.base };
  const server2 = createServer(async (req, res) => {
    const url = `http://site${req.url}`;
    if (!/^127\.0\.0\.1:\d+$/.test(req.headers.host ?? "")) return void res.writeHead(403).end();
    const app = req.headers["sec-fetch-dest"] === "document" && !/\.[^/]+$/.test(new URL(url).pathname);
    const got = await answer(site, url) ?? (app ? await answer(site, `http://site${place.base}`) : null);
    if (!got) return void res.writeHead(404).end();
    const text2 = /^text\/|javascript|json|svg/.test(got.type);
    res.writeHead(200, {
      // Or a script that's fetched ahead would come twice.
      "cache-control": "max-age=600",
      "content-type": got.type + (text2 ? "; charset=utf-8" : ""),
      ...text2 ? { "content-encoding": "gzip" } : {}
    });
    res.end(text2 ? await packed(got.bytes) : got.bytes);
  });
  await new Promise((done) => server2.listen(0, "127.0.0.1", done));
  return {
    origin: `http://127.0.0.1:${server2.address().port}`,
    close: () => {
      server2.closeAllConnections();
      server2.close();
    }
  };
}
async function localAt(path, page) {
  const found = await findLocal(path, page);
  if (found.local) return found.local;
  const file = basename2(found.file);
  return {
    dir: dirname2(found.file),
    parts: true,
    place: { root: "", file, base: "/", address: `/${encodeURIComponent(file)}` }
  };
}
async function atAddress({ url, path, page, local }, work) {
  if ([url, path, local].filter((v) => v !== void 0).length !== 1) throw new StudioError("Give either url or path.");
  if (url !== void 0) {
    if (!/^https?:/i.test(url)) throw new StudioError("url must be http(s). For a file on this computer, use path.");
    return work(url, false);
  }
  const there = local ?? await localAt(path, page);
  const { origin, close } = await host(there);
  try {
    return await work(origin + there.place.address, true);
  } finally {
    close();
  }
}

// server/brief.ts
var MOST_KINDS = 12;
var MOST_LOWER = 12;
var MOST_WORDS = 48;
var short = (words) => words.length > MOST_WORDS ? `${words.slice(0, MOST_WORDS).replace(/\s+\S*$/, "")}\u2026` : words;
function grouped(list, key) {
  const groups = /* @__PURE__ */ new Map();
  for (const item of list) groups.set(key(item), [...groups.get(key(item)) ?? [], item]);
  return [...groups];
}
function moving(rows) {
  const kinds = grouped(rows, ({ animation }) => {
    const [name, duration] = (animation ?? "").split(" ");
    return `${name.replace(/[-_]?\d+$/, "")} ${duration}`;
  });
  const lines2 = kinds.slice(0, MOST_KINDS).map(
    ([, [{ id, label: label2, animation }, ...more]]) => `${id} ${label2}${more.length ? ` and ${more.length} more like it` : ""}: ${animation}`
  );
  const left = kinds.length - lines2.length;
  return left > 0 ? [...lines2, `${left} more kinds. list_layers with animatedOnly has them.`] : lines2;
}
var alike = (byLayer) => Object.fromEntries(
  grouped(Object.entries(byLayer), ([, value]) => JSON.stringify(value)).map(([, list]) => [
    list.map(([id]) => id).join(" "),
    list[0][1]
  ])
);
function lines(parts) {
  const rows = [];
  for (const p of parts) {
    const [first] = rows.at(-1) ?? [];
    const same = first?.part === p.part && first.moves === p.moves && Math.abs(first.box[1] - p.box[1]) < 8 && Math.abs(first.box[2] - p.box[2]) < p.box[2] * 0.06;
    if (same) rows.at(-1)?.push(p);
    else rows.push([p]);
  }
  return rows.map((row) => {
    const [{ part, box, moves, words }] = row;
    const [left, top2, width, height] = box;
    return [
      row.map((p) => p.id).join(" "),
      row.length > 1 ? `${row.length} ${part}s in a row, each` : part,
      `${width}x${height} at ${left},${top2}${moves ? ", moves already" : ""}`,
      words && `"${short(words)}"`
    ].filter(Boolean).join(" ");
  });
}
function setLine(name, { overrides, end, fits }, parts) {
  const does = (scroll) => grouped(
    Object.entries(overrides).filter(([, { when: when2 }]) => when2 === "scroll" === scroll).sort(([, a], [, b]) => a.delay - b.delay),
    ([id, { preset, and }]) => `${parts.find((p) => p.id === id)?.part} ${preset}${and ? `, then ${and[0].preset} without end` : ""}`
  ).map(([what, list]) => list.length > 1 ? `${list.length} ${what}` : what).join(", ");
  const [now, later] = [does(false), does(true)];
  return `${name}: ${[now && `${now}, all in by ${end} ms`, later && `on scroll ${later}`].filter(Boolean).join("; ") || "nothing is free to move"}. ${fits}`;
}
function overview(parts, sets) {
  if (!parts.length) return "No main parts found. list_layers says what stands at a point of the screen.";
  const block = (title, list) => list.length ? [title, ...lines(list)] : [];
  const lower = block(
    "Further down:",
    parts.filter((p) => p.lower)
  );
  return [
    ...block(
      "First screen (width x height at left,top in pixels):",
      parts.filter((p) => !p.lower && !p.also)
    ),
    ...block(
      "Also there, blue in the picture:",
      parts.filter((p) => p.also)
    ),
    ...lower.slice(0, MOST_LOWER + 1),
    ...lower.length > MOST_LOWER + 1 ? [`and ${lower.length - MOST_LOWER - 1} more like these.`] : [],
    parts.every((p) => p.moves) ? "The page already animates all of these itself. retime_animation can change how." : "Now decide what people come to this page for, and use make_moment. These ready sets are for when nothing about the page suggests a moment. They leave headings, menus and blue parts still, and words and buttons never fade:",
    ...Object.entries(sets).map(([name, set]) => setLine(name, set, parts))
  ].join("\n");
}
var checked = (problems) => problems.length ? `The checks found:
- ${problems.join("\n- ")}` : "The checks found nothing to fix.";
var some2 = (list) => `${list.slice(0, 5).join("; ")}${list.length > 5 ? ` and ${list.length - 5} more` : ""}`;
function added({
  file,
  from,
  own,
  script,
  size,
  real,
  problems,
  also,
  madeUp: madeUp2
}) {
  const there = () => {
    if (!real) return "The page was read behind a sign-in, so it could not be checked there.";
    if (real.picture)
      return [
        `Checked on the page itself, at desktop and phone size: ${real.missing.length + real.other.length ? "most of it plays" : "all of it plays"}. The picture is at ${size} size.`,
        real.missing.length && `Not found there: ${some2(real.missing)}.`,
        real.other.length && `Something else plays there on: ${some2(real.other)}.`
      ];
    if (own && !real.why)
      return "But the page doesn't play it. Its security policy (CSP) may not allow styles inside the page. Take this out with undo, and give one of the website's stylesheets as file.";
    return `It isn't on ${from} yet${real.why ? ` (${real.why})` : ""}. Build, start or publish the website the way that's usually done, then call this again to check it there.`;
  };
  return [
    `Added to ${file}, as one block between two comments that say keynetic. undo takes it out again.`,
    there(),
    (problems.length > 0 || !also.length) && checked(problems),
    also.length && `The checks found, only at ${size} size:
- ${also.join("\n- ")}`,
    !own && "Other pages use this file too, and the same selectors can find something else there. Look at those as well.",
    madeUp2.length && `A build tool made up these class names: ${some2(madeUp2)}. They change when the styles do, and then this stops. Give what has them an id in the website's source, open the page again, and add it once more.`,
    script && `What starts on scroll needs this script in a file that every page loads. Without it, that plays when the page loads.
${script}`
  ].flat().filter(Boolean).join("\n");
}

// server/seen.ts
var SLOW = 90;
var BLIND = 400;
var LATE = 120;
var mean = (list) => list.reduce((sum, v) => sum + v, 0) / list.length;
var differ = (a, b) => mean(a.map((v, i) => Math.abs(v - b[i])));
function pick(pictures, most) {
  if (pictures.length <= most) return [...pictures.keys()];
  const steps = pictures.map((p, i) => i ? differ(p.light, pictures[i - 1].light) : 0);
  const [all, long] = [steps.reduce((a, b) => a + b, 0) || 1, pictures[pictures.length - 1].t - pictures[0].t || 1];
  let sum = 0;
  const along = pictures.map((p, i) => {
    sum += steps[i];
    return 0.5 * (sum / all) + 0.5 * ((p.t - pictures[0].t) / long);
  });
  const picked = Array.from({ length: most }, (_, k) => {
    const goal = k / (most - 1);
    return along.reduce((best, v, i) => Math.abs(v - goal) < Math.abs(along[best] - goal) ? i : best, 0);
  });
  return [...new Set(picked)];
}
function flashesIn(light, times2, grid, viewport) {
  const [across, down] = grid;
  const count = across * down;
  const [low, high, way] = [Uint8Array.from(light[0]), Uint8Array.from(light[0]), new Int8Array(count)];
  const turned = new Float64Array(count).fill(-1e9);
  const w = Math.min(across, Math.round(341 * across / viewport.width));
  const h = Math.min(down, Math.round(256 * down / viewport.height));
  const parts = [];
  for (let y = 0; y <= down - h; y += 6)
    for (let x = 0; x <= across - w; x += 6) parts.push({ x, y, way: 0, turns: [] });
  const wide = across + 1;
  const sums = new Int32Array(wide * (down + 1));
  for (const [i, now] of light.entries()) {
    const t = times2[i];
    for (let c = 0; c < count; c++) {
      const v = now[c];
      if (v < low[c]) low[c] = v;
      if (v > high[c]) high[c] = v;
      const next = v - low[c] >= 25 && way[c] !== 1 ? 1 : high[c] - v >= 25 && way[c] !== -1 ? -1 : 0;
      if (!next) continue;
      turned[c] = (next === 1 ? low[c] : v) < 204 ? t : -1e9;
      way[c] = next;
      low[c] = v;
      high[c] = v;
    }
    for (let y = 0; y < down; y++) {
      let row = 0;
      for (let x = 0; x < across; x++) {
        const c = y * across + x;
        if (t - turned[c] < 60) row += way[c];
        sums[(y + 1) * wide + x + 1] = sums[y * wide + x + 1] + row;
      }
    }
    for (const part of parts) {
      const [top2, bottom] = [part.y * wide + part.x, (part.y + h) * wide + part.x];
      const more = sums[bottom + w] - sums[bottom] - sums[top2 + w] + sums[top2];
      if (Math.abs(more) < w * h / 4 || Math.sign(more) === part.way) continue;
      part.way = Math.sign(more);
      part.turns.push(t);
    }
  }
  let worst = { count: 0, t: 0 };
  for (const { turns } of parts)
    for (const [i, t] of turns.entries()) {
      const flashes = Math.floor(turns.slice(i).filter((at2) => at2 < t + 1e3).length / 2);
      if (flashes > worst.count) worst = { count: flashes, t };
    }
  return worst;
}
function blink({ pictures }) {
  const level = pictures.map((p) => mean(p.light));
  for (const [i, { t }] of pictures.entries()) {
    const before = pictures.findLastIndex((p) => p.t < t - 10 && p.t > t - 400);
    const after = pictures.findIndex((p) => p.t > t + 10 && p.t < t + 300);
    if (before < 0 || after < 0) continue;
    const [a, b] = [level[i] - level[before], level[i] - level[after]];
    if (a * b > 0 && Math.min(Math.abs(a), Math.abs(b)) > 60) return { t, to: a > 0 ? "white" : "black" };
  }
}
function changes({ pictures, grid: [across, down], viewport }, from, to, box) {
  const before = pictures.findLast((p) => p.t < from) ?? pictures[0];
  const next = pictures.find((p) => p.t > to + LATE) ?? pictures[pictures.length - 1];
  const after = [...pictures.filter((p) => p.t > to + 20 && p.t <= to + LATE), next];
  const [x, y] = [across / viewport.width, down / viewport.height];
  const inside = before.light.flatMap((_, i) => {
    const [cx, cy] = [i % across + 0.5, Math.floor(i / across) + 0.5];
    const isIn = cx > box[0] * x && cx < (box[0] + box[2]) * x && cy > box[1] * y && cy < (box[1] + box[3]) * y;
    return isIn ? [i] : [];
  });
  if (!inside.length) return true;
  return after.some((p) => mean(inside.map((i) => Math.abs(before.light[i] - p.light[i]))) > 6);
}
function find(footage) {
  const { pictures, samples, names, viewport, most, flashes } = footage;
  const paths = /* @__PURE__ */ new Map();
  for (const [at2, { t, scroll, things }] of samples.entries())
    for (const [id, x, y, w, h, seen, busy = false] of things) {
      const list = paths.get(id) ?? [];
      list.push({ t, scroll, box: [x, y, w, h], seen, busy, at: at2 });
      paths.set(id, list);
    }
  const screen = viewport.width * viewport.height;
  const far = Math.max(48, 0.06 * Math.hypot(viewport.width, viewport.height));
  const [jumps, pops] = [[], []];
  const fades = [];
  const wayOf = (a, b) => {
    const [dx, dy, dw, dh] = b.box.map((v, i) => Math.abs(v - a.box[i]));
    const along = Math.abs(b.box[1] + b.scroll - a.box[1] - a.scroll);
    return Math.max(dx, Math.min(dy, along), dw, dh);
  };
  for (const [id, path] of paths) {
    const steps = path.slice(1).map((b, i) => b.at === path[i].at + 1 ? wayOf(path[i], b) : 0);
    const speed = (i) => steps[i] ? steps[i] / Math.max(path[i + 1].t - path[i].t, 1) : 0;
    const atOnce = (from, to, i, ...there) => to.t - from.t < SLOW || to.t - from.t < BLIND && from.page === to.page && from.scroll === to.scroll && !steps[i] && there.every((p) => p.seen > 0.95 && !p.busy);
    for (const [i, step] of steps.entries()) {
      const [a, b] = [path[i], path[i + 1]];
      const area2 = Math.min(b.box[2] * b.box[3], screen);
      if (step < far || Math.min(a.seen, b.seen) < 0.3) continue;
      if (!atOnce(samples[a.at], samples[b.at], i - 1, a, b)) continue;
      if (step < 4 * Math.max((b.t - a.t) * Math.max(speed(i - 1), speed(i + 1)), 1)) continue;
      if (area2 > 2e-3 * screen && changes(footage, a.t, b.t, b.box))
        jumps.push({ t: b.t, id, area: area2, text: `${names[id]} by ${Math.round(step)} px` });
    }
    const [first, last] = [path[0], path[path.length - 1]];
    const ends = [
      ...first.at > 0 && atOnce(samples[first.at - 1], samples[first.at], 0, first) ? [{ ...first, from: samples[first.at - 1].t, to: first.t, how: "appears" }] : [],
      ...last.at < samples.length - 1 && atOnce(samples[last.at], samples[last.at + 1], steps.length - 1, last) ? [{ ...last, from: last.t, to: samples[last.at + 1].t, how: "is gone" }] : []
    ];
    for (const { t, from, to, box, seen, how } of ends) {
      const [x, y, w, h] = box;
      const [wide, tall] = [
        Math.min(x + w, viewport.width) - Math.max(x, 0),
        Math.min(y + h, viewport.height) - Math.max(y, 0)
      ];
      if (seen > 0.6 && Math.min(wide, tall) > 24 && wide * tall > 0.03 * screen && changes(footage, from, to, box))
        pops.push({ t, id, area: wide * tall, text: `${names[id]} ${how}` });
    }
    for (const into of [true, false]) {
      const [low, high] = [
        path.findIndex((p, i) => p.seen < 0.15 && (path[i + 1]?.seen ?? 0) >= 0.15),
        path.findLastIndex((p, i) => p.seen < 0.15 && (path[i - 1]?.seen ?? 0) >= 0.15)
      ];
      const turn = path[into ? low : high];
      if (!turn) continue;
      const full = into ? path.find((p) => p.t > turn.t && p.seen > 0.8) : path.findLast((p) => p.t < turn.t && p.seen > 0.8);
      if (full && full.box[2] * full.box[3] > 0.02 * screen)
        fades.push({ id, from: Math.min(turn.t, full.t), to: Math.max(turn.t, full.t), into, box: full.box });
    }
  }
  const outer = (list) => list.sort((a, b) => b.area - a.area).filter((e, i, all) => !all.slice(0, i).some((o) => Math.abs(o.t - e.t) < 120)).sort((a, b) => a.t - b.t).slice(0, 5).map((e) => `${Math.round(e.t)} ms: ${e.text}`);
  const shared = (a, b) => {
    const wide = Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]);
    const tall = Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]);
    const both = Math.max(0, wide) * Math.max(0, tall);
    return both / (a[2] * a[3] + b[2] * b[3] - both);
  };
  const swaps = fades.filter((f) => !f.into).flatMap((out) => {
    const other = fades.find(
      (f) => f.into && f.id !== out.id && f.from < out.to + 100 && f.to > out.from - 100 && shared(f.box, out.box) > 0.5
    );
    return other ? [`${Math.round(out.from)} ms: ${names[out.id]} fades into ${names[other.id]}`] : [];
  });
  const waits = samples.slice(1).map((s2, i) => ({ t: samples[i].t, ms: s2.page === samples[i].page ? s2.t - samples[i].t : 0 }));
  const slow = waits.filter((w) => w.ms > 50);
  return {
    moments: pick(pictures, most),
    /** Every picture is the same. */
    still: pictures.every((p) => p.light.every((v, i) => Math.abs(v - pictures[0].light[i]) < 4)),
    jumps: outer(jumps),
    pops: outer(pops),
    swaps: [...new Set(swaps)].slice(0, 5),
    flash: flashes.count > 3 ? { count: flashes.count, t: Math.round(flashes.t) } : void 0,
    blink: blink(footage),
    /** How many frames took longer than 50 ms, and the longest of them. */
    slow: slow.length ? { count: slow.length, ...slow.reduce((a, b) => b.ms > a.ms ? b : a) } : void 0
  };
}

// server/film.ts
var MOST2 = 3e4;
var PICTURES = 12;
var SHEET = { area: 384 * 216, across: 1554 };
var SCREEN = 700;
var AFTER = 1200;
function watch() {
  const send = window.__filmed;
  if (top !== self || !send) return;
  const home = Math.random().toString(36).slice(2, 6);
  const ids = /* @__PURE__ */ new Map();
  let [batch, watched, looked, sent] = [[], [], -1e3, 0];
  const nameOf2 = (el) => {
    const words = (el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 24);
    const kind2 = [...el.classList].slice(0, 2).map((c) => `.${c}`);
    return `${el.localName}${el.id ? `#${el.id}` : kind2.join("")}${words ? ` "${words}"` : ""}`;
  };
  const choose = () => {
    const list = [];
    for (const el of document.querySelectorAll("body *")) {
      const { width, height } = el.getBoundingClientRect();
      if (width * height < 400) continue;
      if (!/^(img|video|canvas|svg|iframe|h1|h2|h3|button)$/.test(el.localName)) {
        const { backgroundColor, backgroundImage, borderTopWidth } = getComputedStyle(el);
        if (/^rgba\(.*, 0\)$/.test(backgroundColor) && backgroundImage === "none" && borderTopWidth === "0px") continue;
      }
      if (!el.parentElement?.closest("svg")) list.push([el, width * height]);
      if (list.length > 2e3) break;
    }
    watched = list.sort((a, b) => b[1] - a[1]).slice(0, 120).map(([el]) => el);
  };
  const look2 = (t) => {
    requestAnimationFrame(look2);
    if (!document.body) return;
    if (t - looked > 300) {
      choose();
      looked = t;
    }
    const animated = new Set(
      document.getAnimations().filter((a) => a.playState === "running").map((a) => a.effect?.target)
    );
    const seen = /* @__PURE__ */ new Map();
    const stateOf = (el) => {
      if (!el) return [1, false];
      const known = seen.get(el);
      if (known) return known;
      const [around, moving2] = stateOf(el.parentElement);
      const state = [Number(getComputedStyle(el).opacity) * around, moving2 || animated.has(el)];
      seen.set(el, state);
      return state;
    };
    const names = {};
    const things = watched.flatMap((el) => {
      if (!el.isConnected || !el.checkVisibility({ visibilityProperty: true })) return [];
      const { x, y, width, height } = el.getBoundingClientRect();
      if (y > innerHeight || y + height < 0 || x > innerWidth || x + width < 0) return [];
      let id = ids.get(el);
      if (!id) {
        id = `${home}${ids.size}`;
        ids.set(el, id);
        names[id] = nameOf2(el);
      }
      const [opacity, busy] = stateOf(el);
      return [[id, ...[x, y, width, height].map(Math.round), Math.round(100 * opacity) / 100, busy]];
    });
    batch.push({ page: home, t: performance.timeOrigin + t, scroll: Math.round(scrollY), things, names });
    if (t - sent < 250) return;
    sent = t;
    send(batch);
    batch = [];
  };
  requestAnimationFrame(look2);
}
var [FINE, ROUGH] = [320, 64];
async function measure(pictures, times2, viewport, [fine, rough], find2) {
  const read2 = (across) => {
    const down = Math.round(across * viewport.height / viewport.width);
    const ctx = new OffscreenCanvas(across, down).getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("No canvas.");
    ctx.imageSmoothingQuality = "high";
    return {
      grid: [across, down],
      light(img) {
        ctx.drawImage(img, 0, 0, across, down);
        const { data } = ctx.getImageData(0, 0, across, down);
        return Uint8Array.from({ length: across * down }, (_, i) => {
          const [r, g, b] = [linear[data[4 * i]], linear[data[4 * i + 1]], linear[data[4 * i + 2]]];
          return Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
        });
      }
    };
  };
  const linear = Array.from({ length: 256 }, (_, v) => 255 * (v / 255) ** 2.2);
  const [all, some4] = [read2(fine), read2(rough)];
  const [close, far] = [[], []];
  for (const base64 of pictures) {
    const img = new Image();
    img.src = `data:image/jpeg;base64,${base64}`;
    await img.decode();
    close.push(all.light(img));
    far.push([...some4.light(img)]);
  }
  return { grid: some4.grid, light: far, flashes: find2(close, times2, all.grid, viewport) };
}
var whatOf = (s2) => s2.click !== void 0 ? `click ${s2.click}` : s2.hover !== void 0 ? `hover ${s2.hover}` : s2.key !== void 0 ? `press ${s2.key}` : s2.scroll !== void 0 ? `scroll ${s2.scroll}` : s2.scrollTo !== void 0 ? `scroll to ${s2.scrollTo}` : "";
async function act(page, step) {
  const point = async (selector) => {
    const el = page.locator(selector).first();
    const box = await el.waitFor({ state: "visible", timeout: 4e3 }).then(() => el.scrollIntoViewIfNeeded({ timeout: 2e3 }).catch(() => {
    })).then(() => el.boundingBox()).catch(() => null);
    if (!box) throw new StudioError(`Nothing on the page is ${selector}, or it can't be seen.`);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 5 });
  };
  if (step.click !== void 0) {
    await point(step.click);
    await page.mouse.down();
    await page.mouse.up();
  } else if (step.hover !== void 0) await point(step.hover);
  else if (step.key !== void 0) await page.keyboard.press(step.key);
  else if (step.scroll !== void 0) {
    const { height } = page.viewportSize();
    const count = Math.max(1, Math.round(Math.abs(step.scroll) * SCREEN / 16));
    for (let i = 0; i < count; i++) {
      await page.mouse.wheel(0, step.scroll * height / count);
      await page.waitForTimeout(12);
    }
  } else if (step.scrollTo !== void 0) {
    const found = await page.evaluate((q) => {
      const el = document.querySelector(q);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      return !!el;
    }, step.scrollTo);
    if (!found) throw new StudioError(`Nothing on the page is ${step.scrollTo}.`);
  }
  if (step.wait !== void 0) await page.waitForTimeout(step.wait);
}
async function film(browser, url, { viewport, steps, calm }) {
  const long = steps.reduce((sum, s2) => sum + (s2.wait ?? 0) + Math.abs(s2.scroll ?? 0) * SCREEN, 0);
  if (long > MOST2) throw new StudioError(`That is ${Math.round(long / 1e3)} s. A film is at most ${MOST2 / 1e3} s.`);
  const context = await browser.newContext({ viewport, reducedMotion: calm ? "reduce" : "no-preference" });
  try {
    const page = await context.newPage();
    const samples = [];
    const names = {};
    const said = [];
    page.on("console", (m) => {
      const file = m.text().startsWith("Failed to load") ? `: ${m.location().url.split("#")[0]}` : "";
      if (/^(warning|error)$/.test(m.type())) said.push(`${m.text().split("\n")[0].slice(0, 200)}${file}`);
    });
    page.on("pageerror", (e) => said.push(e.message.split("\n")[0]));
    await context.exposeFunction("__filmed", (batch) => {
      for (const { names: more, ...sample } of batch) {
        Object.assign(names, more);
        samples.push(sample);
      }
    });
    await context.addInitScript(watch);
    const cdp = await context.newCDPSession(page);
    const shots = [];
    cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
      shots.push({ t: 1e3 * (metadata.timestamp ?? Date.now() / 1e3), jpeg: data });
      cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {
      });
    });
    const start2 = () => cdp.send("Page.startScreencast", { format: "jpeg", quality: 80, maxWidth: 640, maxHeight: 640 });
    const arrive = async () => {
      const res = await page.goto(url, { waitUntil: "load", timeout: 3e4 });
      if (res && !res.ok()) throw new StudioError(`The site answered ${res.status()}.`);
    };
    let began;
    const did = [];
    if (steps.length) {
      await arrive();
      await page.waitForLoadState("networkidle", { timeout: 5e3 }).catch(() => {
      });
      await page.waitForTimeout(1200);
      await start2();
      await page.waitForTimeout(150);
      began = Date.now();
      for (const step of steps) {
        const what = whatOf(step);
        if (what) did.push({ t: Date.now() - began, what });
        await act(page, step);
      }
      if (steps.at(-1)?.wait === void 0) await page.waitForTimeout(AFTER);
    } else {
      await start2();
      began = Date.now();
      await arrive();
      await page.waitForTimeout(2500);
    }
    const length = Date.now() - began;
    await page.waitForTimeout(300);
    await cdp.send("Page.stopScreencast");
    const frames = shots.map((s2) => ({ ...s2, t: s2.t - began })).filter((s2, i, all) => s2.t <= length && (s2.t >= 0 || !all[i + 1] || all[i + 1].t > 0)).map((s2) => ({ ...s2, t: Math.max(0, Math.round(s2.t)) }));
    if (!frames.length) throw new Error("The browser gave no pictures of the page.");
    const desk = await context.browser()?.newPage();
    if (!desk) throw new Error("The browser closed.");
    try {
      const given = [frames.map((v) => v.jpeg), frames.map((v) => v.t), viewport, [FINE, ROUGH]];
      const { grid, light, flashes } = await desk.evaluate(
        `(${measure})(...${JSON.stringify(given)}, ${flashesIn})`
      );
      const { moments, ...found } = find({
        pictures: frames.map((v, i) => ({ t: v.t, light: light[i] })),
        flashes,
        grid,
        viewport,
        names,
        samples: samples.map((s2) => ({ ...s2, t: s2.t - began })).filter((s2) => s2.t >= 0 && s2.t <= length),
        most: PICTURES
      });
      const { picture } = await sheet(
        desk,
        moments.map((i) => ({ about: `${frames[i].t} ms`, png: Buffer.from(frames[i].jpeg, "base64") })),
        SHEET
      );
      return { ...found, length, did, said: [...new Set(said)].slice(0, 5), picture };
    } finally {
      await desk.close();
    }
  } finally {
    await context.close();
  }
}
function told({
  length,
  did,
  still,
  jumps,
  pops,
  swaps,
  flash,
  blink: blink2,
  slow,
  said
}) {
  const found = [
    ...jumps.map((v) => `Jumps, ${v}.`),
    ...pops.map((v) => `There or gone at once, ${v}.`),
    ...swaps.map((v) => `Two things swap in one place, ${v}. One thing that changes reads better.`),
    ...flash ? [`Flashes ${flash.count} times within a second from ${flash.t} ms on. More than three can cause seizures.`] : [],
    ...blink2 ? [`One ${blink2.to} picture in between at ${blink2.t} ms.`] : [],
    ...slow ? [
      `Stutters: ${slow.count} ${slow.count > 1 ? "frames" : "frame"} took over 50 ms, the longest ${Math.round(slow.ms)} ms at ${Math.round(slow.t)} ms.`
    ] : []
  ];
  return [
    `${(length / 1e3).toFixed(1)} s. ${did.length ? did.map((d) => `${d.t} ms: ${d.what}`).join(", ") : "From when it starts to load"}.`,
    ...still ? ["Nothing on the page changed."] : found.length ? found : ["Nothing jumps, flashes, stutters or vanishes. Look at the pictures for the rest."],
    ...said.length ? [`The page says: ${said.join(" | ")}`] : []
  ].join("\n");
}

// server/guides.ts
import { existsSync } from "node:fs";
import { readdir as readdir2, readFile as readFile4 } from "node:fs/promises";
import { fileURLToPath as fileURLToPath3 } from "node:url";
var GUIDES = {
  keynetic: "one moment, or small motion, on any page",
  "keynetic-timeline": "a homepage that scrolls like a timeline, whose scenes turn into each other",
  "keynetic-explosion": "a part of a page burns, bursts into a black universe, and comes back",
  "keynetic-passage": "one page turns into the next, like a homepage into its app",
  "keynetic-loading": "something to see right away on a slow phone",
  "keynetic-review": "what to look for in motion, and how to report it"
};
var HOME = ["../skills/", "../../skills/"].map((path) => new URL(path, import.meta.url)).find((home) => existsSync(home));
var at = (path) => {
  if (!HOME) throw new Error("The skills are missing from this install.");
  return fileURLToPath3(new URL(path, HOME));
};
var readyFile = (skill, name) => at(`${skill}/assets/${name}`);
var withoutHead = (text2) => text2.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n+/, "");
var namesIn = (dir) => readdir2(dir).catch(() => []);
async function readGuide(guide, part) {
  const [parts, files2] = await Promise.all(["references", "assets"].map((d) => namesIn(at(`${guide}/${d}`))));
  const known = parts.map((p) => p.replace(/\.md$/, ""));
  if (part) {
    const name = part.replace(/^references\//, "").replace(/\.md$/, "");
    if (!known.includes(name))
      throw new StudioError(`${guide} has ${known.length ? `these parts: ${known.join(", ")}` : "no parts"}.`);
    return readFile4(at(`${guide}/references/${name}.md`), "utf8");
  }
  return [
    withoutHead(await readFile4(at(`${guide}/SKILL.md`), "utf8")).trimEnd(),
    ...known.length ? [`Its references, for read_guide's part: ${known.join(", ")}.`] : [],
    ...files2.length ? [`Its files are on this computer, to copy: ${files2.map((f) => readyFile(guide, f)).join(", ")}.`] : []
  ].join("\n\n");
}

// server/server.ts
import { McpServer, ResourceTemplate, z as z2 } from "./libraries.js";

// server/loading.ts
var PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
var LINE = { offline: false, latency: 150, downloadThroughput: 16e5 / 8, uploadThroughput: 75e4 / 8 };
var SLOWER = 4;
var KB_A_SECOND = 200;
var kb = (n) => `${n < 10 ? n.toFixed(1) : Math.round(n)} KB`;
var s = (ms2) => `${(ms2 / 1e3).toFixed(1)} s`;
var nameOf = (url) => {
  const { host: host2, pathname } = new URL(url);
  const last = pathname.split("/").pop() ?? "";
  return last.includes(".") ? last : `${host2}/${last}`;
};
var some3 = (files2, about = () => "") => files2.slice(0, 3).map((f) => `${nameOf(f.url)}${about(f)}`).join(", ") + (files2.length > 3 ? ` and ${files2.length - 3} more` : "");
var hashed = (url) => {
  const [, end = ""] = /[.-]([\w-]{8,})\.(?:js|css|woff2?|avif|webp|png|jpe?g|svg)$/.exec(new URL(url).pathname) ?? [];
  return [/(?:^|-)(?=[a-f]*\d)(?=\d*[a-f])[\da-f]{8,}$/i, /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])[\w-]{8}$/].some(
    (r) => r.test(end)
  );
};
function advice(m) {
  const list = [];
  const add = (gain, what) => list.push({ gain, what });
  const page = m.files.find((f) => f.kind === "document");
  const host2 = page && new URL(page.url).host;
  const [start2, sum] = [page?.to ?? 0, (files2) => files2.reduce((all, f) => all + f.kb, 0)];
  const others = m.files.filter((f) => f !== page);
  if (m.empty)
    add(
      m.main.t - start2,
      `Nothing can be seen until scripts ran. Put the first screen into the HTML itself (read_guide keynetic-loading, part first-screen).`
    );
  const blocking = others.filter((f) => f.blocks);
  const wait = Math.max(0, ...blocking.map((f) => f.to)) - start2;
  if (wait > 300) {
    const away = [...new Set(blocking.map((f) => new URL(f.url).host))].filter((h) => h !== host2);
    add(
      wait,
      `Nothing is drawn before ${some3(blocking)} ${blocking.length > 1 ? "are" : "is"} there: ${s(wait)}. Put the styles of the first screen into the page, and give scripts defer or type="module".${away.length ? ` What comes from ${away.join(" and ")} needs a line of its own first: keep it on your own server.` : ""}`
    );
  }
  const unused = others.filter((f) => (f.unused ?? 0) * f.kb > 20 && f.from < m.main.t).sort((a, b) => b.kb * (b.unused ?? 0) - a.kb * (a.unused ?? 0));
  if (unused.length) {
    const spare = unused.reduce((all, f) => all + f.kb * (f.unused ?? 0), 0);
    add(
      1e3 * spare / KB_A_SECOND,
      `${kb(spare)} of script never ran: ${some3(unused, (f) => ` (${Math.round(100 * (f.unused ?? 0))}% of ${kb(f.kb)})`)}. Load it with import() when it's needed.`
    );
  }
  const main = m.files.find((f) => f.url === m.main.url);
  if (m.main.lazy)
    add(
      1e3,
      `The largest picture, ${nameOf(m.main.url)}, waits because of loading="lazy". Take that away from what's in the first screen.`
    );
  else if (main && main.from - start2 > 400)
    add(
      main.from - start2,
      `The largest picture, ${nameOf(main.url)}, is only asked for after ${s(main.from)}. Name it in the HTML${m.main.hurry ? "" : ' with fetchpriority="high"'}, not in a stylesheet or a script.`
    );
  const large = m.pictures.map((p) => ({ ...p, kb: m.files.find((f) => f.url === p.url)?.kb ?? 0 })).filter((p) => p.kb > 30 && p.has > 2 * p.needs).map((p) => ({ ...p, spare: p.kb * (1 - p.needs / p.has) })).sort((a, b) => b.spare - a.spare);
  if (large.length)
    add(
      1e3 * large.reduce((all, p) => all + p.spare, 0) / KB_A_SECOND,
      `Larger than they're shown: ${some3(large, (p) => ` (${kb(p.kb)}, ${Math.round(p.has / p.needs)} times the pixels)`)}. Give srcset and sizes.`
    );
  const old = others.filter(
    (f) => f.kind === "image" && f.kb > 40 && /\.(png|jpe?g|gif)$/i.test(new URL(f.url).pathname)
  );
  if (old.length)
    add(
      500 * sum(old) / KB_A_SECOND,
      `${some3(old, (f) => ` (${kb(f.kb)})`)}: about half as large as webp or avif.`
    );
  const fonts = others.filter((f) => f.kind === "font");
  if (fonts.length > 3 || sum(fonts) > 120)
    add(
      500 * sum(fonts) / KB_A_SECOND,
      `${fonts.length} font files, ${kb(sum(fonts))}. Keep one or two as woff2, with only the letters the site uses.`
    );
  if (m.hiding.length)
    add(
      600,
      `The words in ${m.hiding.slice(0, 3).join(", ")} can't be seen until the font is there. Give it font-display: swap.`
    );
  const plain = m.local ? [] : others.concat(page ?? []).filter((f) => /document|stylesheet|script/.test(f.kind) && !f.zipped && f.kb > 5);
  if (plain.length)
    add(
      700 * sum(plain) / KB_A_SECOND,
      `Sent without being zipped: ${some3(plain, (f) => ` (${kb(f.kb)})`)}. Switch on brotli or gzip.`
    );
  const asked = m.local ? [] : others.filter((f) => hashed(f.url) && new URL(f.url).host === host2 && f.keeps < 26e5);
  if (asked.length)
    add(
      200,
      `Asked for again on every visit, though their names change with what's in them: ${some3(asked)}. Send Cache-Control: public, max-age=31536000, immutable.`
    );
  if (m.shift.sum > 0.1)
    add(
      500 + 1e3 * m.shift.sum,
      `Things move while it loads (${m.shift.sum.toFixed(2)}, good is under 0.1): ${m.shift.names.join(", ") || "unknown"}. Give pictures width and height, and keep room for what comes later.`
    );
  if (m.busy > 300)
    add(m.busy, `Scripts keep it from answering for ${s(m.busy)}. Do less at the start, or in smaller parts.`);
  return list.sort((a, b) => b.gain - a.gain).map((x) => x.what);
}
function watch2() {
  const seen = { main: { t: 0, name: "", url: "", lazy: false, hurry: false }, shift: 0, names: [], busy: 0 };
  const on = (type, see) => new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) see(entry);
  }).observe({ type, buffered: true });
  const name = (el) => el ? `${el.localName}${el.id ? `#${el.id}` : el.classList[0] ? `.${el.classList[0]}` : ""}` : "";
  on("largest-contentful-paint", (e) => {
    seen.main = {
      t: e.startTime,
      name: name(e.element),
      url: e.url,
      lazy: e.element?.getAttribute("loading") === "lazy",
      hurry: e.element?.getAttribute("fetchpriority") === "high"
    };
  });
  on("layout-shift", (e) => {
    if (e.hadRecentInput) return;
    seen.shift += e.value;
    for (const { node } of e.sources ?? []) {
      const who = name(node?.nodeType === 1 ? node : node?.parentElement);
      if (who && !seen.names.includes(who) && seen.names.length < 4) seen.names.push(who);
    }
  });
  on("longtask", (e) => {
    seen.busy += e.duration - 50;
  });
  Object.assign(window, { __loading: seen });
}
function look() {
  const seen = window.__loading;
  const paint = performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0;
  const blocks = performance.getEntriesByType("resource").filter((e) => e.renderBlockingStatus === "blocking").map((e) => e.name);
  const pictures = [...document.images].flatMap((img) => {
    const { width, height } = img.getBoundingClientRect();
    if (!img.currentSrc || !width || !height || /\.svg|^data:/.test(img.currentSrc)) return [];
    return [
      { url: img.currentSrc, has: img.naturalWidth * img.naturalHeight, needs: width * height * devicePixelRatio ** 2 }
    ];
  });
  const hiding = [...document.fonts].filter((f) => f.status === "loaded" && /^(auto|block)$/.test(f.display)).map((f) => f.family.replace(/["']/g, ""));
  return { ...seen, paint, blocks, pictures, hiding: [...new Set(hiding)] };
}
async function listen(cdp) {
  const files2 = /* @__PURE__ */ new Map();
  let start2 = 0;
  await cdp.send("Network.enable");
  cdp.on("Network.requestWillBeSent", ({ requestId, request, timestamp, type }) => {
    start2 ||= timestamp;
    if (!/^https?:/.test(request.url)) return;
    files2.set(requestId, {
      url: request.url,
      kind: (type ?? "other").toLowerCase(),
      kb: 0,
      from: 1e3 * (timestamp - start2),
      to: 0,
      blocks: false,
      zipped: false,
      keeps: 0
    });
  });
  cdp.on("Network.responseReceived", ({ requestId, response }) => {
    const file = files2.get(requestId);
    if (!file) return;
    const head = Object.fromEntries(Object.entries(response.headers).map(([k, v]) => [k.toLowerCase(), v]));
    file.zipped = !!head["content-encoding"];
    file.keeps = Number(/max-age=(\d+)/.exec(head["cache-control"] ?? "")?.[1] ?? 0);
  });
  cdp.on("Network.loadingFinished", ({ requestId, encodedDataLength, timestamp }) => {
    const file = files2.get(requestId);
    if (!file) return;
    file.kb = encodedDataLength / 1e3;
    file.to = 1e3 * (timestamp - start2);
  });
  return files2;
}
var settled = async (page, url) => {
  const res = await page.goto(url, { waitUntil: "load", timeout: 45e3 }).catch((e) => {
    if (e.name !== "TimeoutError") throw e;
  });
  if (res && !res.ok()) throw new StudioError(`The site answered ${res.status()}.`);
  await page.waitForLoadState("networkidle", { timeout: 4e3 }).catch(() => {
  });
};
async function without(browser, url) {
  const [first, second] = [
    await browser.newContext(PHONE),
    await browser.newContext({ ...PHONE, javaScriptEnabled: false })
  ];
  const unusedIn = async () => {
    const page = await first.newPage();
    await page.coverage.startJSCoverage();
    await settled(page, url);
    const unused = /* @__PURE__ */ new Map();
    for (const { url: at2, source, functions } of await page.coverage.stopJSCoverage()) {
      if (!source || at2 === page.url()) continue;
      const ran = new Uint8Array(source.length).fill(1);
      for (const { ranges } of functions)
        for (const { startOffset, endOffset, count } of ranges) ran.fill(count ? 1 : 0, startOffset, endOffset);
      unused.set(at2, 1 - ran.reduce((sum, v) => sum + v, 0) / source.length);
    }
    return unused;
  };
  const emptyIn = async () => {
    const page = await second.newPage();
    await settled(page, url);
    return page.evaluate(() => {
      for (const el of document.querySelectorAll("noscript")) el.remove();
      const words = (document.body?.innerText ?? "").trim().length;
      return words < 30 && ![...document.querySelectorAll("img, svg, video")].some((el) => el.clientWidth * el.clientHeight > 2e3);
    });
  };
  try {
    const [unused, empty] = await Promise.all([unusedIn(), emptyIn()]);
    return { unused, empty };
  } finally {
    await Promise.all([first.close(), second.close()]);
  }
}
var LOOKS = [500, 1e3, 2e3, 4e3];
async function loading(where) {
  return atAddress(where, async (url, local) => {
    const { unused, empty } = await withGraphics((browser) => without(browser, url));
    return withGraphics(async (browser) => {
      const context = await browser.newContext(PHONE);
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      const files2 = await listen(cdp);
      await cdp.send("Network.emulateNetworkConditions", LINE);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: SLOWER });
      await page.addInitScript(watch2);
      const shots = [];
      cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
        shots.push({ t: 1e3 * (metadata.timestamp ?? Date.now() / 1e3), jpeg: data });
        cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {
        });
      });
      await cdp.send("Page.startScreencast", { format: "jpeg", quality: 70, maxWidth: 390, maxHeight: 844 });
      await settled(page, url);
      await page.waitForFunction(() => performance.getEntriesByName("first-contentful-paint").length > 0, void 0, {
        timeout: 2e4
      }).catch(() => {
        throw new StudioError("Nothing was drawn on this page within 20 s after it had loaded.");
      });
      await page.waitForTimeout(500);
      const { main, shift, names, busy, paint, blocks, pictures, hiding } = await page.evaluate(look);
      const began = await page.evaluate(() => performance.timeOrigin);
      await cdp.send("Page.stopScreencast");
      const drawn = shots.map((v) => ({ ...v, t: v.t - began })).filter((v) => v.t > 0);
      const last = drawn.at(-1);
      const seen = [...LOOKS, Number.POSITIVE_INFINITY].flatMap((t) => {
        if (last && t !== Number.POSITIVE_INFINITY && t >= last.t) return [];
        const shot = drawn.findLast((v) => v.t <= t);
        const about = t === Number.POSITIVE_INFINITY ? "In the end" : s(t);
        return shot ? [{ about, png: Buffer.from(shot.jpeg, "base64") }] : [];
      });
      const measured = {
        local,
        first: paint,
        main,
        files: [...files2.values()].map((f) => ({ ...f, blocks: blocks.includes(f.url), unused: unused.get(f.url) })),
        empty,
        pictures,
        hiding,
        shift: { sum: shift, names },
        busy
      };
      return {
        ...measured,
        picture: seen.length ? (await sheet(page, seen, { area: 195 * 422, across: 1200 })).picture : null
      };
    });
  });
}
function report(m) {
  const kinds = [...new Set(m.files.map((f) => f.kind))].map((kind2) => ({ kind: kind2, kb: m.files.reduce((sum, f) => sum + (f.kind === kind2 ? f.kb : 0), 0) })).sort((a, b) => b.kb - a.kb);
  const all = kinds.reduce((sum, k) => sum + k.kb, 0);
  const todo = advice(m);
  return [
    `On a slow phone (1.6 Mbit/s, 150 ms away, a processor ${SLOWER} times slower than this one), on a first visit:`,
    `First seen after ${s(m.first)}${m.first > 1850 ? " (good is under 1.8 s)" : ""}. Main part there after ${s(m.main.t)}${m.main.name ? ` (${m.main.name})` : ""}${m.main.t > 2550 ? ", good is under 2.5 s" : ""}.`,
    `${kb(all)} in ${m.files.length} files: ${kinds.slice(0, 5).map((k) => `${k.kind} ${kb(k.kb)}`).join(", ")}.`,
    ...m.local ? ["It was read from this computer, so how the web host zips and keeps files is not checked."] : [],
    "",
    ...todo.length ? ["What to fix, the most time first:", ...todo.map((t, i) => `${i + 1}. ${t}`)] : ["Nothing stands out that would make it faster."]
  ].join("\n");
}

// server/motion.ts
var MOVES = {
  lift: parseKeys("from{translate:0 14px}to{translate:0 0}"),
  climb: parseKeys("from{translate:0 36px}to{translate:0 0}"),
  lean: parseKeys("from{translate:-18px 0}to{translate:0 0}"),
  swell: parseKeys("from{scale:.88}to{scale:1}"),
  boing: parseKeys("0%{scale:.92}45%{scale:1.05}72%{scale:.985}100%{scale:1}")
};
var RECIPES = {
  quiet: {
    fits: "Pages people come to read or to trust: software, finance, health, news, portfolios.",
    parts: {
      kicker: ["lift"],
      headline: ["lift"],
      intro: ["lift"],
      button: ["lift"],
      picture: ["fadeIn"],
      card: ["slideUp", "fadeIn"]
    },
    step: 60,
    springy: [],
    after: {}
  },
  lively: {
    fits: "Pages that sell or launch something: shops, products, apps, events.",
    parts: {
      kicker: ["lean"],
      headline: ["climb"],
      intro: ["climb"],
      button: ["swell", "lift"],
      picture: ["wipeIn", "slideUp", "fadeIn"],
      card: ["zoomIn", "slideUp", "fadeIn"]
    },
    step: 90,
    springy: ["headline", "button"],
    after: {}
  },
  playful: {
    fits: "Pages that are fun themselves: games, food, parties, brands for children or teens.",
    parts: {
      kicker: ["swell", "lift"],
      headline: ["boing", "climb"],
      intro: ["climb"],
      button: ["bounce"],
      picture: ["swingIn", "wipeIn", "fadeIn"],
      card: ["swingIn", "zoomIn", "fadeIn"]
    },
    step: 110,
    springy: ["kicker", "intro"],
    after: { button: "pulse", picture: "float" }
  }
};
var ORDER = {
  kicker: "It leads into the headline.",
  headline: "The one thing everybody reads, so it gets the clearest entrance.",
  intro: "It follows once the headline has been noticed.",
  picture: "It fills in while people read.",
  button: "It comes after the words that explain it, so the eye ends where people press.",
  card: "One after another, so they read as a set."
};
var endOf = ({ delay, duration, repeat: repeat2, times: times2 }) => delay + duration * (repeat2 === "count" ? times2 : 1);
var suits = (name, { taken }) => Object.keys(MOVES[name] ?? keysOf({ preset: name })).every((property) => !taken.includes(property));
var CARD_STEP = 70;
var REST = 400;
var LONGEST = 800;
function idea({ fits, parts: names, step, springy, after }, all) {
  const row = (p) => p.part === "card" ? all.filter((o) => o.part === "card" && Math.abs(o.box[1] - p.box[1]) < 8) : [p];
  const enter = (p) => {
    const preset = names[p.part]?.find((name) => row(p).every((o) => suits(name, o)));
    if (!preset) return [];
    const { duration = DEFAULT_SPEC.duration, easing: easing2 = EASINGS[springy.includes(p.part) ? 2 : 0].value } = PRESET_INFO[preset] ?? {};
    const spec = { ...DEFAULT_SPEC, preset, duration: Math.min(duration, LONGEST), easing: easing2 };
    if (MOVES[preset]) spec.keys = MOVES[preset];
    return [{ ...p, spec }];
  };
  const list = all.filter((p) => !p.lower).flatMap(enter);
  let start2 = 0;
  for (const [i, p] of list.entries()) {
    if (i) start2 += p.part === "card" && list[i - 1].part === "card" ? CARD_STEP : step;
    p.spec.delay = start2;
  }
  const lower = all.filter((p) => p.lower).flatMap(enter);
  for (const p of lower) {
    p.spec.when = "scroll";
    p.spec.delay = (p.nth ?? 0) * CARD_STEP;
  }
  const end = Math.max(0, ...list.map((p) => endOf(p.spec)));
  for (const p of list) {
    const preset = after[p.part];
    if (!preset || !suits(preset, p) || p.taken.includes("rotate")) continue;
    const { duration = DEFAULT_SPEC.duration, easing: easing2 = DEFAULT_SPEC.easing } = PRESET_INFO[preset];
    p.spec.and = [{ ...DEFAULT_SPEC, preset, duration, easing: easing2, delay: end + REST, repeat: "forever", fill: "none" }];
    break;
  }
  return { fits, end, overrides: Object.fromEntries([...list, ...lower].map(({ id, spec }) => [id, spec])) };
}
function moods(parts) {
  const names = Object.keys(ORDER);
  const still = parts.filter((p) => !p.moves && !p.also && names.includes(p.part)).sort((a, b) => names.indexOf(a.part) - names.indexOf(b.part));
  return Object.fromEntries(Object.entries(RECIPES).map(([mood, r]) => [mood, idea(r, still)]));
}

// server/studio.ts
import { randomBytes } from "node:crypto";
import { mkdir as mkdir3, readFile as readFile7, writeFile as writeFile4 } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname as dirname5, join as join6, resolve as resolve3 } from "node:path";
import { fileURLToPath as fileURLToPath5, pathToFileURL } from "node:url";
import { promisify as promisify2 } from "node:util";
import { gzip as gzip2 } from "node:zlib";

// server/escape.ts
var esc = (s2) => s2.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// server/artifact.ts
var MOST_FILES = 250;
var FEW_FILES = 40;
var MB = 1024 * 1024;
var LIMITS = { page: 16 * MB, all: 64 * MB };
var DATA = /data:([\w.+-]+\/[\w.+-]+)(?:;[\w-]+=[\w-]+)*;base64,([A-Za-z0-9+/]{400,}={0,2})/g;
var SCRIPTS = /(<script\b[\s\S]*?<\/script>)/i;
function kind(bytes, mime) {
  const start2 = bytes.toString("hex", 0, 12);
  const known = [
    [/^89504e47/, "png"],
    [/^ffd8ff/, "jpg"],
    [/^47494638/, "gif"],
    [/^52494646.{8}57454250/, "webp"],
    [/^.{8}66747970617669/, "avif"],
    [/^.{8}66747970/, "mp4"],
    [/^1a45dfa3/, "webm"],
    [/^774f4632/, "woff2"],
    [/^774f4646/, "woff"],
    [/^4f54544f/, "otf"],
    [/^(00010000|74727565)/, "ttf"],
    [/^00000100/, "ico"]
  ];
  return known.find(([is]) => is.test(start2))?.[1] ?? (/svg/.test(mime) ? "svg" : null);
}
function unpack(html) {
  const parts = html.split(SCRIPTS);
  const isScript = (_, i) => i % 2 === 1;
  const packed2 = /* @__PURE__ */ new Map();
  for (const part of parts.filter((p, i) => !isScript(p, i)))
    for (const [uri, mime, base64] of part.matchAll(DATA)) {
      if (packed2.has(uri)) continue;
      const bytes = Buffer.from(base64, "base64");
      const type = kind(bytes, mime);
      if (type) packed2.set(uri, { bytes, type });
    }
  const sorted = [...packed2].sort(([, a], [, b]) => b.bytes.length - a.bytes.length);
  const rest = sorted.slice(FEW_FILES).reduce((sum, [uri]) => sum + uri.length, 0);
  const files2 = new Map(
    sorted.slice(0, rest < 4 * MB ? FEW_FILES : MOST_FILES).map(([uri, { bytes, type }], i) => [uri, { as: `files/${i + 1}.${type}`, data: bytes }])
  );
  const index = parts.map((p, i) => isScript(p, i) ? p : p.replace(DATA, (uri) => files2.get(uri)?.as ?? uri)).join("");
  return [{ as: "index.html", data: index }, ...files2.values()];
}
var MADE_HERE = '<meta name="generator" content="Keynetic">';
var madeHere = (html) => html.includes(MADE_HERE);
var SEARCH = /<meta name="claude:search"[^>]*>/i;
function label(html, title, about) {
  const search = about ? `<meta name="claude:search" content="${esc(about)}">` : "";
  const head = `<meta charset="utf-8"><title>${esc(title)}</title>${search}${MADE_HERE}`;
  const rest = html.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, "").replace(SEARCH, "");
  return rest.replace(/<head[^>]*>/i, (open) => `${open}${head}`);
}

// server/checks.ts
var CLEAR = 3;
function covers([x, y, width, height], [left, top2, w, h]) {
  const across = Math.min(x + width, left + w) - Math.max(x, left);
  const down = Math.min(y + height, top2 + h) - Math.max(y, top2);
  return across > 0 && down > 0 && across * down > w * h / 2;
}
var LONG = 800;
var LATE2 = 1500;
var MANY = 12;
var FLASH = 1e3 / 3;
var BOUNCY = /* @__PURE__ */ new Set(["elastic", "bounceIn", "bounce", "swingIn", "rollIn", "jello", "wobble", "tada"]);
var LAYOUT = /^((min-|max-)?(width|height|inline-size|block-size)|top|right|bottom|left|inset|margin|padding|gap|font-size|line-height|letter-spacing|word-spacing|border-.*width|flex-basis|grid-template)/;
var FLASHES = /^(opacity|visibility|filter|color|background)/;
var overshoots = (easing2) => {
  const [, y1 = 0, , y2 = 0] = (/^cubic-bezier\(([^)]*)\)/.exec(easing2)?.[1] ?? "").split(",").map(Number);
  return Math.max(y1, y2) > 1.7 || Math.min(y1, y2) < -0.7;
};
var area = ({ box: [, , width, height] }) => width * height;
function check({ overrides, parts, screen, sideways, playful, ...at2 }) {
  const found = [];
  const say = (ids, what) => {
    if (!ids.length) return;
    const names = ids.slice(0, 5).map((id) => parts[id] ? `${id} ${parts[id]}` : id);
    found.push(`${names.join(", ")}${ids.length > 5 ? ` and ${ids.length - 5} more` : ""} ${what(ids.length > 1)}`);
  };
  const readable = (now, over) => {
    const [x, y] = [now.box[0] + now.box[2] / 2, now.box[1] + now.box[3] / 2];
    return now.opacity >= over.opacity * 0.5 && now.shown >= over.shown * 0.7 && now.blur < over.blur + 3 && area(now) >= area(over) * 0.5 && x > 0 && x < screen.width && y > 0 && y < screen.height;
  };
  const all = Object.entries(overrides).map(([id, spec]) => ({ id, spec, list: animationsOf(spec) }));
  const having = (test) => all.filter(({ list }) => list.some(test)).map(({ id }) => id);
  const endless = having((a) => a.repeat === "forever");
  const main = Object.keys(parts).filter(
    (id) => /^(headline|button)$/.test(parts[id]) && at2.over[id] && readable(at2.opens[id], at2.over[id])
  );
  const unread = main.filter((id) => !readable(at2.changedOpens[id], at2.over[id]));
  say(unread, () => "can't be read when the page opens. Move it into place without hiding it, or leave it still.");
  for (const id of main) {
    if (unread.includes(id) || at2.over[id].alone >= CLEAR) continue;
    const { box } = at2.over[id];
    const missing = all.find(({ id: under }) => {
      const [now, own] = [at2.changedOpens[under], at2.over[under]];
      return under !== id && own?.opacity > 0.5 && covers(own.box, box) && (now.opacity < 0.5 || now.shown < 0.5 || !covers(now.box, box));
    });
    if (missing)
      say([id], () => `can't be read when the page opens, because it stands on ${missing.id}, which isn't there yet.`);
  }
  say(
    having((a) => a.repeat !== "once" && a.duration < FLASH && Object.keys(keysOf(a)).some((p) => FLASHES.test(p))),
    (are) => `flash${are ? "" : "es"} more than three times a second, which can cause seizures.`
  );
  if (sideways) {
    const ids = Object.keys(overrides);
    const out = ids.filter(
      (id) => at2.changedOpens[id] && at2.changedOpens[id].box[0] + at2.changedOpens[id].box[2] > screen.width + 1
    );
    say(
      out.length ? out : ids,
      (are) => `make${are ? "" : "s"} the page wider than the screen on the way in, so it can be scrolled sideways. Come from the left or from below, or give what holds ${are ? "them" : "it"} overflow: clip.`
    );
  }
  const ended = all.map(({ id }) => id).filter((id) => !endless.includes(id) && at2.over[id] && at2.over[id].opacity > 0.05 && area(at2.over[id]) > 0);
  const gone = ended.filter((id) => {
    const now = at2.changedOver[id];
    return now.opacity < 0.05 || now.shown < 0.05 || area(now) < 1;
  });
  say(
    gone,
    (are) => `${are ? "are" : "is"} gone once everything is over. That's only right for something that leaves.`
  );
  const other = ended.filter((id) => {
    const [now, own] = [at2.changedOver[id], at2.over[id]];
    return !gone.includes(id) && (Math.abs(now.opacity - own.opacity) > 0.05 || Math.abs(now.shown - own.shown) > 0.05 || Math.abs(now.blur - own.blur) > 0.5 || now.box.some((v, i) => Math.abs(v - own.box[i]) > 2));
  });
  const both = (id) => animationsOf(overrides[id]).flatMap((a) => Object.keys(keysOf(a))).filter((p) => at2.over[id].own.includes(p === "transform-origin" ? "transform" : p));
  const placed = other.filter((id) => both(id).length);
  say(
    placed,
    (are) => `end${are ? "" : "s"} somewhere else, because the page itself sets ${[...new Set(placed.flatMap(both))].join(" and ")} there. Leave that out, or animate the layer around ${are ? "them" : "it"}.`
  );
  say(
    other.filter((id) => !placed.includes(id)),
    (are) => `${are ? "don't" : "doesn't"} end the way the page has ${are ? "them" : "it"}. A property left out of the last keyframe ends there.`
  );
  say(
    having((a) => Object.keys(keysOf(a)).some((p) => LAYOUT.test(p))),
    () => "changes its size or place in the layout, which pushes the page around. Use translate, scale or clip-path."
  );
  if (endless.length > 1) say(endless, () => "never stop. One thing at most, and not next to text.");
  const first = all.filter(({ spec }) => spec.when !== "scroll");
  const last = Math.max(0, ...first.flatMap(({ list }) => list.filter((a) => a.repeat !== "forever").map(endOf)));
  if (last > LATE2) found.push(`Everything is in only after ${last} ms. Aim for 1200 at most.`);
  say(
    having((a) => a.repeat === "once" && a.duration > LONG),
    (are) => `take${are ? "" : "s"} longer than ${LONG} ms. 500 to 800 is enough for the main thing, 150 to 300 for the rest.`
  );
  if (!playful)
    say(
      having((a) => BOUNCY.has(a.preset) || overshoots(a.easing)),
      (are) => `bounce${are ? "" : "s"}. That only suits a page that's playful itself.`
    );
  if (first.length > MANY) found.push(`${first.length} parts move when the page opens. Leave most of them still.`);
  return found;
}

// server/copy.ts
function holdDrawings() {
  const proto = HTMLCanvasElement.prototype;
  const get = proto.getContext;
  proto.getContext = function(kind2, options) {
    return get.call(this, kind2, /webgl/.test(kind2) ? { ...options, preserveDrawingBuffer: true } : options);
  };
}
async function settle() {
  const pause = (ms2) => new Promise((done) => setTimeout(done, ms2));
  const still = (el, width, height) => new Promise((done) => {
    setTimeout(done, 500, "");
    requestAnimationFrame(() => {
      const copy = document.createElement("canvas");
      copy.width = width;
      copy.height = height;
      try {
        copy.getContext("2d")?.drawImage(el, 0, 0, width, height);
        done(copy.toDataURL("image/webp", 0.9));
      } catch {
        done("");
      }
    });
  });
  const drawn = [...document.querySelectorAll("canvas")].filter((c) => c.clientWidth * c.clientHeight > 1e3);
  for (const canvas of drawn.slice(0, 12)) {
    canvas.scrollIntoView({ block: "center", behavior: "instant" });
    await pause(150);
    const picture = await still(canvas, canvas.clientWidth, canvas.clientHeight);
    if (!picture) continue;
    canvas.style.backgroundImage = `url("${picture}")`;
    canvas.style.backgroundSize = "100% 100%";
  }
  for (const img of document.images) if (/^https?:/.test(img.currentSrc)) img.setAttribute("src", img.currentSrc);
  for (const video of document.querySelectorAll("video")) {
    if (video.muted && (video.currentTime > 0 || !video.paused))
      for (const a of ["autoplay", "muted", "playsinline"]) video.setAttribute(a, "");
    if (/^https?:/.test(video.currentSrc)) {
      if (!video.querySelector("source[src]")) video.setAttribute("src", video.currentSrc);
    } else if (video.videoWidth) {
      const picture = await still(video, video.videoWidth, video.videoHeight);
      video.removeAttribute("src");
      if (picture) video.poster = picture;
    }
  }
  if (drawn.length) {
    scrollTo({ top: 0, behavior: "instant" });
    await pause(300);
  }
  for (const a of document.getAnimations()) {
    if (a instanceof CSSAnimation || a instanceof CSSTransition || a.timeline !== document.timeline) continue;
    try {
      a.finish();
      a.commitStyles();
    } catch {
    }
  }
}
function snapshot() {
  for (const el of document.querySelectorAll(
    'script, noscript, link[rel~="preload"], link[rel~="modulepreload"], meta[http-equiv="Content-Security-Policy" i], meta[http-equiv="refresh" i]'
  ))
    el.remove();
  const cssOf = (sheet2) => [...sheet2.cssRules].map((r) => r.cssText).join("\n");
  const shadowRoots = [];
  const visit2 = (root) => {
    for (const style of root.querySelectorAll("style")) {
      if (!style.sheet) continue;
      const written = new CSSStyleSheet();
      written.replaceSync(style.textContent);
      if (written.cssRules.length !== style.sheet.cssRules.length) style.textContent = cssOf(style.sheet);
    }
    for (const sheet2 of root.adoptedStyleSheets) {
      const style = document.createElement("style");
      style.textContent = cssOf(sheet2);
      (root instanceof Document ? root.head : root).append(style);
    }
    for (const el of root.querySelectorAll("*")) {
      if (!el.shadowRoot) continue;
      shadowRoots.push(el.shadowRoot);
      visit2(el.shadowRoot);
    }
  };
  visit2(document);
  const [open] = document.documentElement.cloneNode(false).outerHTML.split("</html>");
  return `<!doctype html>
${open}${document.documentElement.getHTML({ shadowRoots })}</html>`;
}
async function wake() {
  for (let i = 1; i <= 10 && scrollY + innerHeight < document.documentElement.scrollHeight; i++) {
    scrollTo({ top: i * innerHeight, behavior: "instant" });
    await new Promise((done) => setTimeout(done, 200));
  }
  scrollTo({ top: 0, behavior: "instant" });
}
async function take(page) {
  await page.evaluate(settle);
  return page.evaluate(snapshot);
}
async function visit(page, url) {
  const res = await page.goto(url, { waitUntil: "load", timeout: 3e4 });
  if (res && !res.ok()) throw new Error(`The site answered ${res.status()}.`);
  const sent = await res?.text().catch(() => null) ?? null;
  await page.evaluate(wake).catch(async () => {
    await page.waitForLoadState("load");
    await page.evaluate(wake);
  });
  await page.waitForLoadState("networkidle", { timeout: 8e3 }).catch(() => {
  });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
  return sent;
}

// server/explosion.ts
import { copyFile, mkdir, readdir as readdir3, rm, rmdir, stat as stat3, writeFile as writeFile2 } from "node:fs/promises";
import { basename as basename4, dirname as dirname4, join as join4 } from "node:path";

// server/website.ts
import { readFile as readFile5, stat as stat2, writeFile } from "node:fs/promises";
import { basename as basename3, dirname as dirname3, join as join3, relative as relative2, resolve as resolve2 } from "node:path";
import { fileURLToPath as fileURLToPath4 } from "node:url";
var MARKUP = /\.(html?|php|liquid|njk|hbs|ejs|erb|twig|jinja2?|j2)$/i;
var STYLES = /\.(css|scss|less|pcss)$/i;
var SHARED = [
  "src/app.html",
  "app/globals.css",
  "src/app/globals.css",
  "styles/globals.css",
  "src/styles/globals.css",
  "src/styles/global.css",
  "app/app.css"
];
var HELP = "Give file: the project's folder, its HTML file with the </head>, or a stylesheet that every page loads (.css), like app/globals.css.";
var kindOf = (path) => stat2(path).then(
  (s2) => s2.isDirectory() ? "folder" : "file",
  () => null
);
async function projectOf(page) {
  for (let at2 = dirname3(page); at2 !== dirname3(at2); at2 = dirname3(at2)) {
    if (!/^(dist|build|out|_site)$/i.test(basename3(at2))) continue;
    if (basename3(at2) === "_site" || await kindOf(join3(dirname3(at2), "package.json")))
      return { dir: dirname3(at2), page: relative2(at2, page).replaceAll("\\", "/") };
  }
}
async function headIn(dir, page) {
  for (const name of /\.[^/]+$/.test(page) ? [page] : [page, ""])
    for (const root of ["", "public/", "src/"]) {
      const found = await fileAt(onDisk(join3(dir, root)), "/", `/${name}`);
      if (found && MARKUP.test(found.file)) return join3(dir, root, found.file);
    }
  for (const name of SHARED) if (await kindOf(join3(dir, name)) === "file") return join3(dir, name);
}
async function fileFor(from, given) {
  const at2 = given && resolve2(given);
  const kind2 = at2 && await kindOf(at2);
  if (kind2 === null) throw new StudioError(`There is nothing at ${at2}. ${HELP}`);
  if (at2 && kind2 === "file") return at2;
  const own = /^file:/i.test(from) ? fileURLToPath4(from) : void 0;
  const built = own ? await projectOf(own) : void 0;
  if (own && !at2 && !built) return own;
  const dir = at2 || built?.dir;
  if (!dir) throw new StudioError(`This page was opened by its address, so I don't know its files. ${HELP}`);
  const inside = own ? relative2(dir, own).replaceAll("\\", "/") : decodeURIComponent(new URL(from).pathname).slice(1);
  const file = await headIn(dir, built ? built.page : inside);
  if (file) return file;
  throw new StudioError(
    `${built ? "This page was built, so what is added to it is gone after the next build. " : ""}I found no file with the page's <head> in ${dir}. ${HELP}`
  );
}
var hasBlock = (text2) => blocksIn(text2).length > 0;
async function read(file) {
  if (!MARKUP.test(file) && !STYLES.test(file)) throw new StudioError(`I can't add to ${basename3(file)}. ${HELP}`);
  const text2 = await readFile5(file, "latin1");
  if (text2.includes("\0")) throw new StudioError(`${file} isn't text that I can add to.`);
  return text2;
}
async function addBlock(file, page, { css, script }) {
  const before = await read(file);
  const styles = STYLES.test(file);
  const after = withBlock(before, page, { css, script }, styles);
  if (after !== before) await writeFile(file, after, "latin1");
  return styles && script ? script : void 0;
}
async function takeBlocks(file, page) {
  const before = await read(file);
  const blocks = blocksIn(before);
  const mine = blocks.filter((of) => of === page);
  const gone = mine.length ? mine : blocks;
  if (gone.length) await writeFile(file, withoutBlocks(before, gone), "latin1");
  return gone.length;
}
var MADE_UP = /\.(?:css-[a-z\d]{5,}|sc-[a-zA-Z]{5,}|svelte-[a-z\d]{5,}|jsx-\d{4,}|[\w-]+__(?=[\w-]*[\dA-Z])[\w-]{5}|_[\w-]+_[a-z\d]{5}_\d+|(?=[\w-]{0,5}\d)(?=[\w-]{0,5}[A-Z])[\w-]{6}_[a-z][\w-]*)(?![\w-])/g;
var madeUp = (selectors) => [...new Set(selectors.flatMap((s2) => s2.match(MADE_UP) ?? []))];

// server/explosion.ts
var FOLDER = "keynetic";
var NOTE2 = "An explosion made with Keynetic. Delete this block and its pictures to take it out.";
var BLOCK2 = /(?<![ \t])[ \t]*<!-- keynetic-explosion:start (\w+) [\s\S]*?keynetic-explosion:end -->(?:\r?\n)?/g;
var BY_HAND = "Put it in by hand then, as read_guide keynetic-explosion says.";
var isFolder = (path) => stat3(path).then(
  (s2) => s2.isDirectory(),
  () => false
);
var escaped = (text2) => text2.replace(
  /[&<>"']/g,
  (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
);
async function placeFor(file, base) {
  if (!MARKUP.test(file))
    throw new StudioError(`${basename4(file)} isn't an HTML page that this can be added to. ${BY_HAND}`);
  for (let at2 = dirname4(file), i = 0; i < 4 && at2 !== dirname4(at2); at2 = dirname4(at2), i++) {
    if (!await stat3(join4(at2, "package.json")).catch(() => null)) continue;
    for (const name of ["public", "static"]) {
      const folder = join4(at2, name);
      if (await isFolder(folder) && !file.startsWith(folder))
        return { folder: join4(folder, FOLDER), address: `${base}${FOLDER}/` };
    }
    if (/<script\b[^>]*\ssrc=["']?\/?src\//i.test(await read(file)))
      return { folder: join4(at2, "public", FOLDER), address: `${base}${FOLDER}/` };
    break;
  }
  if (!/\.html?$/i.test(file))
    throw new StudioError(`I don't know which folder of this website is served with ${basename4(file)}. ${BY_HAND}`);
  const [, to] = /<base\b[^>]*?\shref=["']?([^"'\s>]+)/i.exec(await read(file)) ?? [];
  if (to && !/^\.?\/?$/.test(to))
    throw new StudioError(
      `This page's <base> sends all its addresses to ${to}, so files next to it aren't found. ${BY_HAND}`
    );
  return { folder: join4(dirname4(file), FOLDER), address: `${FOLDER}/` };
}
function endOf2(html) {
  const start2 = headOf(html);
  const at2 = html.toLowerCase().lastIndexOf("</body");
  if (at2 < start2) return html.length;
  let end = at2;
  while (/[ \t]/.test(html[end - 1] ?? "")) end--;
  return end;
}
var SAFE = /^(?:https?:|mailto:|[/#?.]|[\w-]+(?:[/.#?]|$))/i;
function insideOf(id, { inside, title, text: text2, link }) {
  if (inside) return { selector: inside, html: [] };
  if (!title && !text2 && !link) return { html: [] };
  if (link && (!SAFE.test(link.href) || /^\w+script:/i.test(link.href)))
    throw new StudioError(`${link.href} isn't an address to link to.`);
  const light = 'style="color:inherit"';
  return {
    selector: `#keynetic-${id}`,
    html: [
      `<div id="keynetic-${id}" style="text-align:center" hidden>`,
      ...title ? [`  <h2 ${light}>${escaped(title)}</h2>`] : [],
      ...text2 ? [`  <p ${light}>${escaped(text2)}</p>`] : [],
      ...link ? [`  <p><a href="${escaped(link.href)}" ${light}>${escaped(link.text)}</a></p>`] : [],
      "</div>"
    ]
  };
}
async function dropPictures(folder, ids) {
  for (const id of ids)
    for (const name of [`${id}.webp`, `${id}-phone.webp`]) await rm(join4(folder, name), { force: true });
}
async function addExplosion(file, { id, part, base, pictures, ...options }) {
  const { folder, address } = await placeFor(file, base);
  const { selector, html } = insideOf(id, options);
  const attributes = {
    src: `${address}explosion.js`,
    "data-explode": part,
    "data-picture": `${address}${id}.webp`,
    "data-phone": pictures.phone && `${address}${id}-phone.webp`,
    "data-inside": selector,
    "data-trigger": options.trigger,
    "data-track": options.track,
    "data-night": options.night,
    "data-fire": options.fire
  };
  const list = Object.entries(attributes).flatMap(([name, v]) => v ? [`${name}="${escaped(v)}"`] : []);
  const before = await read(file);
  const old = [...before.matchAll(BLOCK2)].filter(([block2, of]) => of === id || block2.includes(`data-explode="${escaped(part)}"`)).map(([, of]) => of);
  const text2 = before.replace(BLOCK2, (block2, of) => old.includes(of) ? "" : block2);
  const at2 = endOf2(text2);
  const block = [
    ...at2 === text2.length && at2 > 0 && !text2.endsWith("\n") ? [""] : [],
    `<!-- keynetic-explosion:start ${id} ${NOTE2} -->`,
    ...html,
    `<script type="module" ${list.join(" ")}></script>`,
    "<!-- keynetic-explosion:end -->",
    ""
  ].join("\n").replaceAll("\n", before.includes("\r\n") ? "\r\n" : "\n");
  const files2 = [
    { name: "explosion.js" },
    { name: `${id}.webp`, data: pictures.wide },
    ...pictures.phone ? [{ name: `${id}-phone.webp`, data: pictures.phone }] : []
  ];
  await mkdir(folder, { recursive: true });
  for (const { name, data } of files2) {
    if (data) await writeFile2(join4(folder, name), data);
    else await copyFile(readyFile("keynetic-explosion", name), join4(folder, name));
  }
  await writeFile2(file, text2.slice(0, at2) + Buffer.from(block).toString("latin1") + text2.slice(at2), "latin1");
  await dropPictures(
    folder,
    old.filter((of) => of !== id)
  );
  return files2.map(({ name }) => join4(folder, name));
}
async function takeExplosion(file, id, base) {
  const before = await read(file);
  const blocks = [...before.matchAll(BLOCK2)].map(([, of]) => of);
  const gone = blocks.includes(id) ? [id] : blocks;
  if (!gone.length) throw new StudioError(`There is no explosion in ${file}.`);
  const { folder } = await placeFor(file, base);
  await writeFile2(
    file,
    before.replace(BLOCK2, (block, of) => gone.includes(of) ? "" : block),
    "latin1"
  );
  await dropPictures(folder, gone);
  const left = await readdir3(folder).catch(() => []);
  if (!left.some((name) => name.endsWith(".webp"))) await rm(join4(folder, "explosion.js"), { force: true });
  await rmdir(folder).catch(() => {
  });
}
async function picturesOf(browser, url, part, others) {
  const take2 = async (viewport) => {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 2, reducedMotion: "reduce" });
    try {
      const page = await context.newPage();
      await page.goto(url, { waitUntil: "load", timeout: 3e4 });
      await page.waitForLoadState("networkidle", { timeout: 5e3 }).catch(() => {
      });
      await page.evaluate(() => document.fonts.ready.then(() => {
      }));
      const missing = await page.evaluate((list) => list.filter((q) => !document.querySelector(q)), [part, ...others]);
      if (missing.length) throw new StudioError(`Nothing on the page is ${missing.join(" or ")}.`);
      const el = page.locator(part).first();
      if (!await el.isVisible()) return;
      const png = (await el.screenshot({ animations: "disabled", timeout: 1e4 })).toString("base64");
      const empty = await context.newPage();
      const webp = await empty.evaluate(async (data) => {
        const img = new Image();
        img.src = `data:image/png;base64,${data}`;
        await img.decode();
        const canvas = document.createElement("canvas");
        const k = Math.min(1, 4096 / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * k);
        canvas.height = Math.round(img.height * k);
        canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL("image/webp", 0.86).split(",")[1];
      }, png);
      return Buffer.from(webp, "base64");
    } finally {
      await context.close();
    }
  };
  const [wide, phone] = await Promise.all([take2({ width: 1280, height: 800 }), take2({ width: 390, height: 844 })]);
  if (!wide)
    throw new StudioError(`${part} can't be seen in a window of 1280 x 800, so there is nothing to take a picture of.`);
  return { wide, phone };
}

// server/frames.ts
var BLOCK3 = /^@(?:-webkit-)?keyframes\s+([\w-]+)\s*\{([\s\S]*)\}$/;
var STOP = /([^{}]+)\{[^{}]*\}/g;
var HOW = 'Write keyframes as in CSS, from 0% to 100%: "0% { opacity: 0; translate: 0 24px } 60% { opacity: 1 } 100% { translate: 0 0 }".';
function readFrames(css) {
  const text2 = css.replace(/\/\*[\s\S]*?\*\//g, "").trim();
  const [, name, inside] = BLOCK3.exec(text2) ?? ["", "custom", text2];
  const stops2 = [...inside.matchAll(STOP)].flatMap(([, list]) => list.split(",").map((s2) => s2.trim()));
  const keys = parseKeys(inside);
  if (inside.replace(STOP, "").trim() || !Object.keys(keys).length || !stops2.every((s2) => /^(from|to|(\d+|\d*\.\d+)%)$/.test(s2) && !(Number.parseFloat(s2) > 100)))
    throw new StudioError(HOW);
  for (const list of Object.values(keys)) {
    if (list[0].at > 0) list.unshift({ at: 0, value: "" });
    if (list[list.length - 1].at < 1) list.push({ at: 1, value: "" });
  }
  return { preset: name in PRESETS ? "custom" : name, keys };
}
var LEADS_OUT = /[\\<]|(?:url|src|image|image-set|cross-fade|element|paint)\(/i;
var NAME = /^[\w-]+$/;
function pairsOf(keys) {
  const pairs = Object.entries(keys).flatMap(
    ([property2, list]) => list.filter((k) => k.value).map((k) => [property2, k.value])
  );
  const [property, value] = pairs.find(([p, v]) => !NAME.test(p) || LEADS_OUT.test(v)) ?? [];
  if (property !== void 0)
    throw new StudioError(`Keyframes can't load files or have \\ or < in them: ${property}: ${value}.`);
  const own = pairs.find(([p]) => p.startsWith("animation"));
  if (own) throw new StudioError(`${own[0]} doesn't belong in keyframes. Set it next to them.`);
  return pairs;
}

// server/kept.ts
import { mkdir as mkdir2, readdir as readdir4, readFile as readFile6, rename, rm as rm2, writeFile as writeFile3 } from "node:fs/promises";
import { join as join5 } from "node:path";
var MOST3 = 20;
var worked = (k) => Object.keys(k.overrides).length + Object.keys(k.retimes).length > 0;
var files = (dir, id) => /^p[0-9a-f]{6}$/.test(id) ? { page: join5(dir, `${id}.html`), changes: join5(dir, `${id}.json`) } : null;
async function keptIn(dir) {
  const names = await readdir4(dir).catch(() => []);
  const rows = await Promise.all(
    names.filter((n) => n.endsWith(".json")).map(
      (n) => readFile6(join5(dir, n), "utf8").then((text2) => JSON.parse(text2)).catch(() => null)
    )
  );
  return rows.filter((r) => r !== null).sort((a, b) => b.changed.localeCompare(a.changed));
}
async function keep(dir, page, source) {
  const at2 = files(dir, page.id);
  if (!at2) return;
  await mkdir2(dir, { recursive: true });
  await writeFile3(at2.page, source, { flag: "wx" }).catch((e) => {
    if (e.code !== "EEXIST") throw e;
  });
  await writeFile3(`${at2.changes}.new`, JSON.stringify({ ...page, changed: (/* @__PURE__ */ new Date()).toISOString() }));
  await rename(`${at2.changes}.new`, at2.changes);
  const all = await keptIn(dir);
  for (const old of [...all.filter(worked), ...all.filter((k) => !worked(k))].slice(MOST3)) await forget(dir, old.id);
}
async function recall(dir, id) {
  const at2 = files(dir, id);
  if (!at2) return null;
  try {
    const [changes2, source] = await Promise.all([readFile6(at2.changes, "utf8"), readFile6(at2.page, "utf8")]);
    return { ...JSON.parse(changes2), source };
  } catch {
    return null;
  }
}
async function forget(dir, id) {
  for (const file of Object.values(files(dir, id) ?? {})) await rm2(file, { force: true });
}

// server/studio.ts
import { z } from "./libraries.js";

// server/live.ts
var liveScript = (address, css, script, selectors) => {
  const hold = selectors.length ? `${selectors.join(", ")} { animation-play-state: paused !important }` : "";
  return `(() => {
  // Only this page: on the site's other pages the selectors would find other things.
  if (top !== self || location.href.split(/[?#]/)[0] !== ${JSON.stringify(address.split(/[?#]/)[0])}) return;

  const sheet = (css) => {
    const s = new CSSStyleSheet();

    s.replaceSync(css);
    return s;
  };

  const hold = sheet(${JSON.stringify(hold)});

  let begun = false;

  // Held on the first frame while the site is still putting itself together.
  const begin = () => {
    if (begun) return;
    begun = true;
    ${script}
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== hold);
  };

  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet(${JSON.stringify(css)}), hold];
  addEventListener('load', () => setTimeout(begin, 300));
  addEventListener('DOMContentLoaded', () => setTimeout(begin, 5000));
})();`;
};

// server/proposal.ts
var MOST_FURTHER = 3;
var NAMES = {
  menu: ["Menu", "menus"],
  kicker: ["Line above the headline", "lines"],
  headline: ["Headline", "headlines"],
  intro: ["Intro", "intros"],
  button: ["Button", "buttons"],
  picture: ["Picture", "pictures"],
  card: ["Card", "cards"],
  heading: ["Heading", "headings"],
  drawing: ["Drawing", "drawings"],
  field: ["Field", "fields"],
  panel: ["Panel", "panels"]
};
function lookOf(preset) {
  if (!preset) return "Its own motion, retimed";
  if (preset === "custom") return "Made for this page";
  const name = preset.replace(/[-_]+/g, " ").trim();
  return PRESET_INFO[preset]?.label ?? `${name.charAt(0).toUpperCase()}${name.slice(1)}`;
}
function scene(list, from) {
  const sort = (m) => `${m.part ?? m.label} ${m.spec.preset}`;
  const rows = [...new Set(list.map(sort))].map((name) => {
    const same = list.filter((m2) => sort(m2) === name);
    const [m] = same;
    const [one, many] = m.part ? NAMES[m.part] : [m.label, m.label];
    const after = m.spec.and?.[0];
    return {
      what: same.length > 1 ? `${same.length} ${many}` : one,
      words: same.length > 1 ? void 0 : m.words,
      look: `${lookOf(m.spec.preset)}${after ? `, then ${lookOf(after.preset)} without end` : ""}`,
      start: Math.min(...same.map((x) => x.spec.delay)),
      end: Math.max(...same.map((x) => endOf(x.spec))),
      why: m.why
    };
  });
  return { from, rows: rows.sort((a, b) => a.start - b.start), end: Math.max(...rows.map((r) => r.end)) };
}
function plan(moving2, height) {
  const further = [];
  for (const m of moving2.filter((x) => x.spec.when === "scroll").sort((a, b) => a.top - b.top)) {
    const last = further.at(-1);
    if (last && m.top <= last[0].top + height * 0.75) last.push(m);
    else further.push([m]);
  }
  const first = moving2.filter((m) => m.spec.when !== "scroll");
  return {
    scenes: [
      ...first.length ? [scene(first, null)] : [],
      ...further.slice(0, MOST_FURTHER).map((list) => scene(list, list[0].id))
    ],
    /** How many more start further down than the screens show. */
    more: further.slice(MOST_FURTHER).flat().length
  };
}
var seconds = (ms2) => `${(ms2 / 1e3).toFixed(1)} s`;
var PLAY = `
for (const scene of document.querySelectorAll('.scene')) {
  const picture = scene.querySelector('img');
  const [end, count, step] = ['end', 'count', 'step'].map((k) => Number(scene.dataset[k]));
  let run = 0;

  const show = (ms) => {
    scene.style.setProperty('--i', Math.min(count - 1, Math.floor(ms / step)));
    scene.style.setProperty('--at', Math.min(1, ms / end));
  };

  const play = async () => {
    const mine = ++run;

    picture.loading = 'eager';
    await picture.decode().catch(() => {});
    const start = performance.now();
    const tick = () => {
      if (mine !== run) return;
      const ms = performance.now() - start;
      show(ms);
      if (ms < end + step) requestAnimationFrame(tick);
    };

    tick();
  };

  scene.querySelector('button').addEventListener('click', play);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) continue;
  const seen = new IntersectionObserver((all) => {
    if (!all.some((e) => e.isIntersecting)) return;
    seen.disconnect();
    play();
  }, { threshold: 0.5 });

  seen.observe(scene.querySelector('.frames'));
}

for (const button of document.querySelectorAll('[data-copy]'))
  button.addEventListener('click', async () => {
    const code = document.getElementById(button.dataset.copy);

    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = 'Copied';
    } catch {
      getSelection().selectAllChildren(code);
      button.textContent = 'Selected, now press Ctrl+C';
    }
  });
`;
var STYLE = `
:root{color-scheme:light dark;--ground:light-dark(#faf9f5,#1a1918);--field:light-dark(#f0eee6,#262624);--ink:light-dark(#141413,#faf9f5);--soft:light-dark(#65645e,#b0aea5);--line:light-dark(#dedcd1,#3d3d3a);--accent:light-dark(#c6613f,#d97757)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--ground);color:var(--ink);font:16px/1.55 'Bricolage Grotesque',system-ui,sans-serif;overflow-x:clip}
.wrap{max-width:1240px;margin:auto;padding:0 20px}
header{padding:40px 0 28px}
h1{margin:0 0 10px;font-size:clamp(30px,4.6vw,48px);line-height:1.06;font-weight:600;letter-spacing:-.02em;text-wrap:balance}
h2{margin:0;font-size:20px;line-height:1.25;font-weight:600}
p{margin:0;max-width:68ch}header p,.soft{color:var(--soft)}header .idea{margin-bottom:12px;font-size:20px;line-height:1.4;color:var(--ink)}
.scene{display:grid;grid-template-columns:minmax(0,1.9fr) minmax(0,1fr);gap:20px 32px;align-items:start;padding-bottom:56px}
.frames{position:relative;aspect-ratio:var(--ratio);overflow:hidden;border-radius:10px;background:var(--field);box-shadow:0 0 0 1px var(--line)}
.frames img{position:absolute;inset:0 0 auto;width:100%;height:auto;transform:translateY(calc(var(--i)*-100%/var(--n)))}
.top{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:8px}
button{flex:none;min-height:44px;padding:0 18px;border:0;border-radius:8px;background:var(--ink);color:var(--ground);font:inherit;font-weight:500;cursor:pointer}
button:hover{opacity:.86}button:focus-visible,pre:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
ol{list-style:none;margin:0;padding:0}
li{padding:12px 0;border-top:1px solid var(--line)}
li b{font-weight:600}
.words{overflow-wrap:anywhere}
.when{display:flex;justify-content:space-between;gap:12px;font-size:14px;color:var(--soft)}
.bar{position:relative;height:6px;margin:6px 0 8px;border-radius:3px;background:var(--field)}
.bar i{position:absolute;inset-block:0;border-radius:3px;background:var(--ink)}
.bar::after{content:'';position:absolute;inset-block:-3px;left:calc(var(--at,1)*100%);width:2px;margin-left:-1px;background:var(--accent)}
.why{font-size:14px;color:var(--soft)}
.code{background:var(--field);padding:40px 0 56px}
.code .top{margin-top:28px}
pre{margin:0;max-height:320px;overflow:auto;padding:16px;border-radius:10px;background:var(--ground);font:13px/1.6 'IBM Plex Mono',ui-monospace,monospace}
@media(max-width:860px){.scene{grid-template-columns:minmax(0,1fr)}header{padding-top:28px}}
`;
function proposalHtml({ name, idea: idea2, by, website, viewport, scenes, more, css, script }) {
  const date = (/* @__PURE__ */ new Date()).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const screens = scenes.map(({ from, rows, end, picture, count, step }, i) => {
    const title = from === null ? "When the page opens" : i > 1 ? "And further down" : "After scrolling down";
    const list = rows.map(
      (r) => `<li><div class="top" style="margin:0"><b>${esc(r.what)}</b><span class="soft">${esc(r.look)}</span></div>
${r.words ? `<div class="words">\u201C${esc(r.words)}\u201D</div>` : ""}
<div class="bar"><i style="left:${(r.start / end * 100).toFixed(1)}%;width:${((r.end - r.start) / end * 100).toFixed(1)}%"></i></div>
<div class="when"><span>starts at ${seconds(r.start)}</span><span>done at ${seconds(r.end)}</span></div>
${r.why ? `<div class="why">${esc(r.why)}</div>` : ""}</li>`
    );
    return `<section class="scene" data-end="${end}" data-count="${count}" data-step="${step}" style="--ratio:${viewport.width}/${viewport.height};--n:${count};--i:${count - 1}">
<div class="frames"><img src="${esc(picture)}"${i ? ' loading="lazy"' : ""} alt="${esc(`${name}, ${title.toLowerCase()}`)}"></div>
<div><div class="top"><h2>${title}</h2><button type="button">Play again</button></div><ol>${list.join("")}</ol></div>
</section>`;
  });
  const block = (id, title, code) => `<div class="top"><h2>${title}</h2><button type="button" data-copy="${id}">Copy</button></div><pre id="${id}" tabindex="0">${esc(code)}</pre>`;
  return `<!doctype html>
<html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..600&family=IBM+Plex+Mono&display=swap">
<style>${STYLE}</style></head><body>
<div class="wrap"><header><h1>Animation ideas for ${esc(name)}</h1>
${idea2 ? `<p class="idea">${esc(idea2)}</p>
` : ""}<p>A proposal${by ? ` by ${esc(by)}` : ""}, made with Keynetic on ${date}. ${website ? "These are pictures of the website with animations added to them. This page isn\u2019t the website or from the people behind it, and nothing on the website has changed." : "These are pictures of the page with the animations on it."}</p></header>
<main>${screens.join("\n")}${more ? `<p class="soft" style="padding-bottom:56px">${more} more ${more > 1 ? "parts start" : "part starts"} the same way further down. The CSS has all of them.</p>` : ""}</main></div>
<section class="code"><div class="wrap"><h2>To build it in</h2>
<p class="soft">Add the CSS to the website\u2019s stylesheet${script ? " and the script to the end of the page. It starts what waits for scrolling" : ""}. Visitors who asked for less motion see everything in place at once.</p>
${block("css", "CSS", css)}${script ? block("script", "Script", script) : ""}</div></section>
<script>{${PLAY}}</script></body></html>`;
}

// server/retime.ts
var declarations = (r) => [
  ["animation-duration", r.duration === void 0 ? void 0 : `${r.duration}ms`],
  ["animation-delay", r.delay === void 0 ? void 0 : `${r.delay}ms`],
  ["animation-timing-function", r.easing],
  ["animation-iteration-count", r.iterations === void 0 ? void 0 : String(r.iterations)],
  ["animation-direction", r.direction]
].filter((d) => d[1] !== void 0);
var unlessCalm = (css) => css && `@media (prefers-reduced-motion: no-preference) {
${css}
}`;
function retimeCss(retimes) {
  return Object.entries(retimes).map(([id, r]) => {
    const d = declarations(r);
    return d.length ? `[data-studio-id="${id}"]{${d.map(([p, v]) => `${p}:${v} !important`).join(";")}}` : "";
  }).filter(Boolean).join("\n");
}
function exportRetimeCss(retimes, selectorOf) {
  const rules = Object.entries(retimes).flatMap(([id, r]) => {
    const d = declarations(r);
    return d.length ? [`  ${selectorOf(id)} {
${d.map(([p, v]) => `    ${p}: ${v} !important;`).join("\n")}
  }`] : [];
  });
  return unlessCalm(rules.join("\n\n"));
}

// server/studio.ts
var parseViewport = (v) => {
  const m = /^(\d{2,5})\s*[x×]\s*(\d{2,5})$/i.exec(v.trim());
  if (!m) throw new StudioError(`Viewport "${v}" should look like 1280x720.`);
  return { width: Number(m[1]), height: Number(m[2]) };
};
function isPreset(name) {
  if (!Object.hasOwn(PRESETS, name))
    throw new StudioError(`No preset "${name}". Presets: ${Object.keys(PRESETS).join(", ")}.`);
}
var brief = ({ keys, times: times2, direction: direction2, and, ...spec }) => ({
  ...spec,
  ...spec.repeat === "count" && { times: times2 },
  ...direction2 !== "normal" && { direction: direction2 },
  ...keys && { animates: Object.keys(keys) },
  ...and && { and: and.map(brief) }
});
var MAX_FRAMES = 8;
var OVER = 6e4;
var WEBSITE = /^https?:/i;
var AROUND = 24;
var STEP = 80;
var MOST_STEPS = 24;
var USUAL = "1280x720";
var OTHER = {
  phone: { width: 390, height: 844 },
  desktop: { width: 1280, height: 720 }
};
var time = z.number().min(-6e5).max(6e5);
var DIRECTION = z.enum(["normal", "reverse", "alternate", "alternate-reverse"]);
var SPEC = z.object({
  preset: z.string().max(200),
  duration: time.min(0),
  delay: time,
  easing: z.string(),
  repeat: z.enum(["once", "count", "forever"]),
  times: z.number().min(0),
  direction: DIRECTION,
  keys: z.record(
    z.string(),
    z.array(z.object({ at: z.number().min(0).max(1), value: z.string(), easing: z.string().optional() })).min(1)
  ).optional(),
  fill: z.enum(["none", "forwards", "backwards", "both"]).optional(),
  when: z.enum(["load", "scroll"]).optional()
});
var STATE = z.object({
  overrides: z.record(z.string(), SPEC.extend({ and: z.array(SPEC).optional() })).default({}),
  retimes: z.record(
    z.string(),
    z.object({
      duration: time.min(0).optional(),
      delay: time.optional(),
      easing: z.string().optional(),
      iterations: z.union([z.number().min(0), z.literal("infinite")]).optional(),
      direction: DIRECTION.optional()
    })
  ).default({})
});
var PIECE = 1e5;
var MOST_PIECES = 100;
var MOST_LISTED = 20;
var LOADING = { waitUntil: "load", timeout: 3e4 };
var siteOf = (id, { dir, parts, place }) => ({
  origin: `http://${id}.localhost`,
  folder: onDisk(join6(dir, place.root), parts),
  base: place.base
});
async function put(page, url, source) {
  await page.route(
    "**/*",
    (r) => r.request().isNavigationRequest() && r.request().frame() === page.mainFrame() ? r.fulfill({ contentType: "text/html; charset=utf-8", body: source }) : r.fallback()
  );
  await (page.url() === "about:blank" ? page.goto(url, LOADING) : page.reload(LOADING));
  await page.evaluate(await agentScript());
}
var idsOf = (parts) => parts.map((p) => p.id);
var changedOf = ({ overrides, retimes }) => [
  ...Object.keys(overrides),
  ...Object.keys(retimes)
];
function stops(parts, height, most) {
  const list = [];
  for (const p of parts)
    if (p.lower && (!list.length || p.box[1] > list.at(-1).box[1] + height * 0.75)) list.push(p);
  return idsOf(list.slice(0, most));
}
async function load(page, id, input, sample, window2) {
  const agent2 = await agentScript();
  if (window2) {
    const url2 = window2.url();
    if (!/^https?:/i.test(url2)) throw new StudioError("There is no website in the window yet.");
    await window2.evaluate(wake);
    const source2 = withBase(await take(window2), url2);
    await page.context().addCookies(await window2.context().cookies());
    await put(page, url2, source2);
    return { source: source2, from: url2, notes: ["A copy of what the window shows now, without its scripts."] };
  }
  if (input.url === void 0 && input.path === void 0) {
    const source2 = sample?.html ?? input.html;
    await page.setContent(source2, LOADING);
    await page.evaluate(agent2);
    return { source: source2, from: sample ? `sample:${sample.id}` : "inline html", notes: [] };
  }
  const path = input.path ?? (/^file:/i.test(input.url) ? fileURLToPath5(input.url) : void 0);
  const found = path === void 0 ? void 0 : await findLocal(path, input.page);
  const missing = /* @__PURE__ */ new Set();
  let url = input.url;
  if (found?.local) {
    const site = siteOf(id, found.local);
    await serve(page.context(), site, missing);
    url = site.origin + found.local.place.address;
  } else if (found) {
    url = pathToFileURL(found.file).href;
    page.on("requestfailed", (r) => r.url().startsWith("file:") && missing.add(r.url()));
  }
  if (!/^(https?|file):/i.test(url)) throw new StudioError("url must be http(s) or file.");
  const got = await visit(page, url).catch((e) => {
    if (!/answered (401|403|429)/.test(e.message)) throw e;
    throw new StudioError(
      `${e.message} It may need a sign-in, or turn away browsers that nobody is sitting at. With sign_in the person can open it themselves in a window, and you read it from there. They can also save the page in their own browser and give you the file.`
    );
  });
  const loaded = {
    from: found ? pathToFileURL(found.file).href : url,
    local: found?.local,
    pages: found?.pages,
    missing
  };
  const notes = found?.notes ?? [];
  const sent = found ? await readFile7(found.file, "utf8") : got;
  const same = sent && withBase(sent, page.url());
  await page.evaluate(agent2);
  if (same && await page.evaluate(`window.__keynetic.asSent(${JSON.stringify(same)})`))
    return { ...loaded, source: same, notes };
  const source = withBase(await take(page), page.url());
  await put(page, page.url(), source);
  return {
    ...loaded,
    source,
    notes: [...notes, "Scripts built this page, so it is a picture of what they made, without them."]
  };
}
var Studio = class {
  browser;
  sessions = /* @__PURE__ */ new Map();
  /** Pages on their way back into the browser. */
  returning = /* @__PURE__ */ new Map();
  /** Where pages are kept, for when Claude was closed. */
  shelf;
  writing = Promise.resolve();
  /** The windows people see. They start signed out everywhere, and forget everything when they close. */
  front;
  hidden;
  /** `hidden` keeps the windows off the screen, for tests. */
  constructor(hidden = false, home = process.env.KEYNETIC_HOME || join6(homedir(), ".keynetic")) {
    this.hidden = hidden;
    this.shelf = join6(home, "pages");
  }
  /** Opens a browser for them the first time. */
  windows() {
    this.front ??= launchBrowser(this.hidden).then((b) => {
      b.on("disconnected", () => {
        this.front = void 0;
      });
      return b.newContext({ viewport: null, bypassCSP: true });
    }).catch((e) => {
      this.front = void 0;
      throw e;
    });
    return this.front;
  }
  launch() {
    this.browser ??= launchBrowser().then(
      (b) => b.on("disconnected", () => {
        this.browser = void 0;
      })
    ).catch((e) => {
      this.browser = void 0;
      throw e;
    });
    return this.browser;
  }
  /** An empty tab, signed out of everything. `strict` ones keep to a page's security policy, as visitors' browsers do. */
  async tab(viewport, strict = false) {
    const context = await (await this.launch()).newContext({ viewport, bypassCSP: !strict, serviceWorkers: "block" });
    await context.addInitScript(holdDrawings);
    const page = await context.newPage();
    page.on("close", () => void context.close().catch(() => {
    }));
    return page;
  }
  async close() {
    const [b, f] = [this.browser, this.front];
    this.browser = void 0;
    this.front = void 0;
    await this.writing.catch(() => {
    });
    this.sessions.clear();
    if (f)
      await (await f).browser()?.close().catch(() => {
      });
    if (b) await (await b).close().catch(() => {
    });
  }
  /** A page by its id. One from before Claude was closed comes back by itself. */
  async get(id) {
    const s2 = this.sessions.get(id);
    if (s2 && !s2.page.isClosed()) return s2;
    const back = this.returning.get(id) ?? this.bring(id, s2).finally(() => this.returning.delete(id));
    this.returning.set(id, back);
    return back;
  }
  /** Puts a page back in the browser, from `gone` when only its tab was closed. */
  async bring(id, gone) {
    const was = gone ?? await recall(this.shelf, id);
    if (!was) throw new StudioError(`No page "${id}". Open one with open_page, or find it with list_pages.`);
    const page = await this.tab(was.viewport);
    try {
      const s2 = { signedIn: false, ...was, page, layers: [] };
      if (s2.local) await serve(page.context(), siteOf(id, s2.local));
      if (/^about:/.test(s2.url)) {
        await page.setContent(s2.source, LOADING);
        await page.evaluate(await agentScript());
      } else await put(page, s2.url, s2.source);
      s2.layers = await this.call(s2, "scan");
      await this.tidy(s2);
      await this.call(s2, "apply", s2.overrides, retimeCss(s2.retimes));
      this.sessions.set(id, s2);
      return s2;
    } catch (e) {
      await page.close().catch(() => {
      });
      throw e;
    }
  }
  /** Keeps a page on this computer, except for what was read behind a sign-in. */
  save(s2) {
    const { id, title, from, url, local, file, viewport, overrides, retimes, parts, moment } = s2;
    this.writing = this.writing.catch(() => {
    }).then(
      () => s2.signedIn || !this.sessions.has(id) ? void 0 : keep(
        this.shelf,
        { id, title, from, url, local, file, viewport, overrides, retimes, parts, moment },
        s2.source
      )
    );
    return this.writing;
  }
  call(s2, fn, ...args) {
    return s2.page.evaluate(`window.__keynetic.${fn}(...${JSON.stringify(args)})`);
  }
  /** Clears a website of cookie notices and the like, which pictures would show in place of the page. */
  tidy = async (s2) => WEBSITE.test(s2.from) ? this.call(s2, "tidy") : [];
  /** An empty page next to a page, to draw or to pack something in. */
  async desk(s2, work) {
    const page = await s2.page.context().newPage();
    try {
      return await work(page);
    } finally {
      await page.close();
    }
  }
  async open(input) {
    const given = [input.url, input.path, input.html, input.sample, input.window || void 0].filter(
      (v) => v !== void 0
    );
    if (given.length !== 1) throw new StudioError("Give exactly one of url, path, html, sample or window.");
    if (input.page !== void 0 && input.path === void 0)
      throw new StudioError("page goes with a folder. Give the folder as path.");
    const window2 = input.window ? (await this.front)?.pages().at(-1) : void 0;
    if (input.window && !window2) throw new StudioError("No window is open. sign_in opens one.");
    const sample = input.sample !== void 0 ? SAMPLES.find((x) => x.id === input.sample || x.file === input.sample) : null;
    if (input.sample !== void 0 && !sample)
      throw new StudioError(`No sample "${input.sample}". Samples: ${SAMPLES.map((x) => x.id).join(", ")}.`);
    const viewport = parseViewport(input.viewport ?? sample?.viewport ?? USUAL);
    const id = `p${randomBytes(3).toString("hex")}`;
    const page = await this.tab(viewport);
    try {
      const { source, from, local, notes, pages = [], missing } = await load(page, id, input, sample, window2);
      const session = {
        id,
        page,
        url: page.url(),
        title: await page.title(),
        source,
        from,
        local,
        signedIn: !!window2,
        viewport,
        layers: [],
        overrides: {},
        retimes: {},
        parts: {}
      };
      session.layers = await this.call(session, "scan");
      const away = await this.tidy(session);
      if (away.length)
        notes.push(`Left out of the pictures, because it covers the page: ${[...new Set(away)].join(", ")}.`);
      if (hasBlock(source))
        notes.push("Animations that add_to_website put in are part of it. Its undo takes them out.");
      if (!window2 && /<input\b[^>]*\stype=["']?password/i.test(source))
        notes.push(
          "It asks for a password. If it stands in front of the page you want, open that one with sign_in instead."
        );
      this.sessions.set(id, session);
      await this.save(session).catch(
        (e) => notes.push(`It could not be kept on this computer (${e.message}), so it is gone once Claude closes.`)
      );
      const lost = [...missing ?? []].filter((f) => !f.endsWith("/favicon.ico"));
      if (lost.length && local?.parts !== false)
        notes.push(
          "Some files were not found. If this page is part of a website, open the folder of the whole website as path, with this page as page."
        );
      return {
        pageId: id,
        from,
        title: session.title,
        note: notes.join(" ") || void 0,
        missing: lost.length ? lost.slice(0, MOST_LISTED) : void 0,
        pages: pages.length ? pages.slice(0, MOST_LISTED) : void 0,
        viewport: `${viewport.width}x${viewport.height}`,
        layerCount: session.layers.length,
        animated: await this.layers(id, { animatedOnly: true })
      };
    } catch (e) {
      await page.close().catch(() => {
      });
      throw e;
    }
  }
  async layers(id, opts = {}) {
    const s2 = await this.get(id);
    const q = opts.query?.toLowerCase();
    return (await this.call(s2, "describe")).map((r) => ({ ...r, override: s2.overrides[r.id] && brief(s2.overrides[r.id]), retime: s2.retimes[r.id] })).filter((r) => !opts.animatedOnly || r.animation || r.override).filter((r) => !q || r.label.toLowerCase().includes(q) || r.selector.toLowerCase().includes(q));
  }
  /** What stands at a point of the screen, given as shares of its width and height, from the top layer outwards. */
  async at(id, [x, y], scrollTo2) {
    const s2 = await this.get(id);
    const from = scrollTo2 === void 0 ? null : (await this.targets(id, [scrollTo2]))[0];
    await this.call(s2, "seek", OVER);
    const found = await this.there(s2, from, () => this.call(s2, "at", x, y));
    await this.call(s2, "restart");
    return found.slice(0, MAX_FRAMES).map(({ id: layer, label: name, box }) => ({ id: layer, label: name, box }));
  }
  /** Layer ids, from ids as given or from CSS selectors resolved in the page. */
  async targets(id, targets2) {
    const s2 = await this.get(id);
    const known = new Set(s2.layers.map((l) => l.id));
    const ids = /* @__PURE__ */ new Set();
    for (const t of targets2) {
      if (known.has(t)) {
        ids.add(t);
        continue;
      }
      let found;
      try {
        found = await this.call(s2, "resolve", t);
      } catch {
        throw new StudioError(`"${t}" is neither a layer id nor a valid CSS selector.`);
      }
      if (found.length === 0) throw new StudioError(`"${t}" matches no layer on the page.`);
      for (const f of found) ids.add(f);
    }
    return [...ids];
  }
  /** Easing as a label from `EASINGS` ("Back out") or any CSS timing function the browser accepts. */
  async easing(id, value) {
    const named = EASINGS.find((e) => e.label.toLowerCase() === value.trim().toLowerCase());
    if (named) return named.value;
    if (!await this.call(await this.get(id), "supports", "animation-timing-function", value))
      throw new StudioError(
        `"${value}" is not a CSS easing. Use a cubic-bezier(), steps(), a keyword or one of: ${EASINGS.map((e) => e.label).join(", ")}.`
      );
    return value;
  }
  async apply(s2) {
    await this.call(s2, "apply", s2.overrides, retimeCss(s2.retimes));
    await this.save(s2).catch(() => {
    });
  }
  /** Keyframes that this page's browser takes, with easings it knows. They can come from anywhere. */
  async checked(id, keys) {
    const bad = await this.call(await this.get(id), "refused", pairsOf(keys));
    if (bad.length)
      throw new StudioError(
        `The browser doesn't take ${bad.map((pair) => pair.join(": ")).join("; ")}. Check names and units.`
      );
    const easings = /* @__PURE__ */ new Map();
    for (const { easing: easing2 } of Object.values(keys).flat())
      if (easing2 && !easings.has(easing2)) easings.set(easing2, await this.easing(id, easing2));
    return Object.fromEntries(
      Object.entries(keys).map(([property, list]) => [
        property,
        list.map((k) => k.easing ? { ...k, easing: easings.get(k.easing) } : k)
      ])
    );
  }
  /** An animation as it was asked for, once it's sure that the page can play it. */
  async read(id, { keyframes: keyframes2, ...patch }) {
    if (patch.preset !== void 0) isPreset(patch.preset);
    if (patch.preset !== void 0 && keyframes2 !== void 0)
      throw new StudioError("Give preset or keyframes, not both.");
    const spec = { ...patch };
    if (spec.easing !== void 0) spec.easing = await this.easing(id, spec.easing);
    if (keyframes2 !== void 0) {
      const { preset, keys } = readFrames(keyframes2);
      Object.assign(spec, { preset, keys: await this.checked(id, keys) });
    }
    return spec;
  }
  async setAnimation(id, targets2, patch) {
    const s2 = await this.get(id);
    const spec = await this.read(id, patch);
    const ids = await this.targets(id, targets2);
    for (const t of ids) {
      const { keys, and, ...before } = s2.overrides[t] ?? DEFAULT_SPEC;
      s2.overrides[t] = { ...before, ...!spec.preset && { ...keys && { keys }, ...and && { and } }, ...spec };
      delete s2.retimes[t];
    }
    await this.apply(s2);
    return Object.fromEntries(ids.map((t) => [t, brief(s2.overrides[t])]));
  }
  async retime(id, targets2, patch) {
    const s2 = await this.get(id);
    const r = { ...patch };
    if (r.easing !== void 0) r.easing = await this.easing(id, r.easing);
    const ids = await this.targets(id, targets2);
    for (const t of ids) {
      s2.retimes[t] = { ...s2.retimes[t], ...r };
      delete s2.overrides[t];
    }
    await this.apply(s2);
    return Object.fromEntries(ids.map((t) => [t, s2.retimes[t]]));
  }
  async clear(id, targets2) {
    const s2 = await this.get(id);
    const gone = targets2 === "all" ? changedOf(s2) : await this.targets(id, targets2);
    this.drop(s2, gone);
    await this.apply(s2);
    return { cleared: gone.length, left: changedOf(s2).length };
  }
  drop(s2, ids) {
    for (const t of ids) {
      delete s2.overrides[t];
      delete s2.retimes[t];
    }
    if (s2.moment) s2.moment = { ...s2.moment, ids: s2.moment.ids.filter((t) => !ids.includes(t)) };
    if (!s2.moment?.ids.length) s2.moment = void 0;
  }
  /** The page's main parts, measured at rest: before an entrance its element is see-through, moved or cut off. */
  async measure(s2) {
    await this.call(s2, "apply", {}, "");
    await this.call(s2, "seek", OVER);
    const parts = await this.call(s2, "outline");
    s2.parts = Object.fromEntries(parts.map((p) => [p.id, p.part]));
    return parts;
  }
  /** The page's main parts with a picture of them, and the sets that would move them. */
  async suggest(id) {
    const s2 = await this.get(id);
    const parts = await this.measure(s2);
    const shots = [];
    for (const from of [null, ...stops(parts, s2.viewport.height, 3)]) {
      const here = parts.filter((p) => !p.lower === (from === null));
      shots.push(
        await this.there(s2, from, async () => ({
          about: from === null ? "First screen" : `Scrolled to ${from}`,
          png: await this.shoot(s2),
          marks: (await this.call(s2, "onScreen", idsOf(here))).map((m) => ({
            ...m,
            also: here.find((p) => p.id === m.id)?.also
          }))
        }))
      );
    }
    await this.apply(s2);
    return { parts, sets: moods(parts), ...await this.sheet(s2, shots, SHEETS.page) };
  }
  /** Puts one of the sets on the page's main parts, in place of what they had. */
  async use(id, mood) {
    const s2 = await this.get(id);
    const parts = await this.measure(s2);
    const { overrides, end } = moods(parts)[mood];
    const changed = Object.keys(overrides);
    if (!changed.length) {
      await this.apply(s2);
      throw new StudioError(
        "Nothing on the page is free to animate: the page moves its main parts itself, or none were found. retime_animation, make_moment and set_animation still work on any layer."
      );
    }
    this.drop(s2, [...s2.moment?.ids ?? [], ...idsOf(parts)]);
    Object.assign(s2.overrides, overrides);
    s2.moment = { ids: changed, playful: mood === "playful" || void 0 };
    await this.apply(s2);
    const shots = end ? await this.frames(
      s2,
      [0, 0.3, 0.6, 1].map((x) => Math.round(end * x))
    ) : [];
    for (const from of stops(parts, s2.viewport.height, 4)) shots.push(...await this.frames(s2, [250], from));
    return {
      layers: changed,
      end,
      problems: await this.problems(id),
      ...await this.sheet(s2, shots)
    };
  }
  /** Puts one moment on the page, in place of the one before or of a set. Other changes stay. */
  async moment(id, idea2, steps) {
    const s2 = await this.get(id);
    const overrides = {};
    for (const { targets: targets2, stagger = 0, ...step } of steps) {
      const spec = { ...DEFAULT_SPEC, ...await this.read(id, step) };
      for (const [i, t] of (await this.targets(id, targets2)).entries()) {
        const one = { ...spec, delay: spec.delay + i * stagger };
        const before = overrides[t];
        overrides[t] = before ? { ...before, and: [...before.and ?? [], { ...one, fill: "forwards" }] } : one;
      }
    }
    const changed = Object.keys(overrides);
    this.drop(s2, [...s2.moment?.ids ?? [], ...changed]);
    Object.assign(s2.overrides, overrides);
    s2.moment = { ids: changed, idea: idea2 };
    await this.apply(s2);
    const { end, shots } = await this.story(s2, overrides, MAX_FRAMES);
    const problems = await this.problems(id);
    const { picture, same } = await this.sheet(s2, shots);
    if (same)
      problems.unshift(
        "Nothing can be seen moving. It may be covered, or have the same colour behind it. Try the layer around it: list_layers with at names it."
      );
    return { layers: changed, end, problems, picture };
  }
  /** Frames of some changes from start to end: of the first screen, or of the first one that waits for scrolling. */
  async story(s2, overrides, count) {
    const all = Object.entries(overrides);
    const first = all.filter(([, { when: when2 }]) => when2 !== "scroll");
    const end = Math.max(...(first.length ? first : all).flatMap(([, spec]) => [spec, ...spec.and ?? []]).map(endOf));
    const times2 = Array.from({ length: count }, (_, i) => Math.round(end * i / (count - 1)));
    return { end, shots: await this.frames(s2, times2, first.length ? null : all[0][0]) };
  }
  /** What a designer would send back about the changes on a page. */
  async problems(id) {
    const s2 = await this.get(id);
    if (!Object.keys(s2.overrides).length) return [];
    if (!Object.keys(s2.parts).length) await this.measure(s2);
    const watched = [
      .../* @__PURE__ */ new Set([
        ...Object.keys(s2.overrides),
        ...Object.keys(s2.parts).filter((p) => /^(headline|button)$/.test(s2.parts[p]))
      ])
    ];
    const seen = async (at2) => {
      await this.call(s2, "seek", at2);
      return this.call(s2, "look", watched);
    };
    await this.call(s2, "apply", {}, "");
    const opens = await seen(0);
    const wide = await this.call(s2, "sideways");
    const over = await seen(OVER);
    await this.call(s2, "apply", s2.overrides, retimeCss(s2.retimes));
    const changedOpens = await seen(0);
    const sideways = !wide && await this.call(s2, "sideways");
    const changedOver = await seen(OVER);
    await this.call(s2, "restart");
    return check({
      opens,
      over,
      changedOpens,
      changedOver,
      overrides: s2.overrides,
      parts: s2.parts,
      screen: s2.viewport,
      sideways,
      playful: s2.moment?.playful
    });
  }
  sheet = (s2, shots, size = SHEETS.frames) => this.desk(s2, (desk) => sheet(desk, shots, size));
  /** Scrolls to a layer, or stays at the top, for as long as `work` takes. */
  async there(s2, from, work) {
    await this.call(s2, "view", from, changedOf(s2));
    await s2.page.waitForFunction("window.__keynetic.ready()", null, { timeout: 3e3 }).catch(() => {
    });
    try {
      return await work();
    } finally {
      if (from !== null) await this.call(s2, "view", null);
    }
  }
  shoot = (s2, clip) => s2.page.screenshot({ type: "png", animations: "allow", clip });
  /** The screen at these times from the start, at the top of the page or scrolled to a layer, or only that layer. */
  async frames(s2, at2, from = null, crop = false) {
    const shots = await this.there(s2, from, async () => {
      const list = [];
      const clip = crop && from !== null ? await this.around(s2, from) : void 0;
      for (const ms2 of at2) {
        await this.call(s2, "seek", ms2);
        list.push({ about: `${ms2} ms`, png: await this.shoot(s2, clip) });
      }
      return list;
    });
    await this.call(s2, "restart");
    return shots;
  }
  /** Where a layer ends up on the screen, with some room around it. It can start somewhere else, or at no size at all. */
  async around(s2, layer) {
    await this.call(s2, "seek", OVER);
    const [found] = await this.call(s2, "onScreen", [layer]);
    const [left = 0, top2 = 0, width = 0, height = 0] = found?.box ?? [];
    if (!width || !height) throw new StudioError(`Layer ${layer} can't be seen on the page.`);
    const [x, y] = [Math.max(0, left - AROUND), Math.max(0, top2 - AROUND)];
    return {
      x,
      y,
      width: Math.min(s2.viewport.width, left + width + AROUND) - x,
      height: Math.min(s2.viewport.height, top2 + height + AROUND) - y
    };
  }
  async timeline(id) {
    const s2 = await this.get(id);
    await this.call(s2, "restart");
    return this.call(s2, "timeline");
  }
  /**
   * What shows at the given times from the start, on the screen (scrolled to a layer or not) or of one layer. Several
   * come as one small picture, unless they should be large.
   */
  async preview(id, at2, { layer, scrollTo: scrollTo2, large } = {}) {
    const s2 = await this.get(id);
    if (at2.length === 0 || at2.length > MAX_FRAMES) throw new StudioError(`Ask for 1 to ${MAX_FRAMES} frames.`);
    const target = layer ?? scrollTo2;
    const from = target === void 0 ? null : (await this.targets(id, [target]))[0];
    const shots = await this.frames(s2, at2, from, layer !== void 0);
    return large || shots.length === 1 ? shots.map((shot) => shot.png) : [(await this.sheet(s2, shots)).picture];
  }
  async state(id) {
    const s2 = await this.get(id);
    return {
      from: s2.from,
      viewport: `${s2.viewport.width}x${s2.viewport.height}`,
      overrides: s2.overrides,
      retimes: s2.retimes
    };
  }
  async applyState(id, given) {
    const s2 = await this.get(id);
    const { success, data: state, error } = STATE.safeParse(given);
    if (!success) {
      const [{ path, message }] = error.issues;
      throw new StudioError(`This isn't a state from export. ${path.join(".")}: ${message}`);
    }
    const known = new Set(s2.layers.map((l) => l.id));
    const unknown = [...Object.keys(state.overrides), ...Object.keys(state.retimes)].filter((k) => !known.has(k));
    if (unknown.length)
      throw new StudioError(`Layer ids not on this page: ${unknown.join(", ")}. Is it the same page?`);
    for (const spec of Object.values(state.overrides).flatMap((o) => [o, ...o.and ?? []])) {
      spec.easing = await this.easing(id, spec.easing);
      if (spec.keys) spec.keys = await this.checked(id, spec.keys);
      else if (spec.preset !== NONE) isPreset(spec.preset);
    }
    for (const r of Object.values(state.retimes)) if (r.easing) r.easing = await this.easing(id, r.easing);
    s2.overrides = state.overrides;
    s2.retimes = state.retimes;
    s2.moment = void 0;
    await this.apply(s2);
    return { changed: changedOf(s2).length };
  }
  /** The changes as CSS to paste, and the script that starts the ones that wait for scrolling. */
  async code(s2, prefix = "") {
    const { css, script, selectors } = await this.call(s2, "code", s2.overrides, Object.keys(s2.retimes), prefix);
    return {
      css: [css, exportRetimeCss(s2.retimes, (t) => selectors[t])].filter(Boolean).join("\n\n"),
      script,
      selectors
    };
  }
  /** A window on a website for the person to sign in themselves. */
  async signIn(url) {
    if (!/^https?:/i.test(url)) throw new StudioError("url must be http(s).");
    const page = await (await this.windows()).newPage();
    await page.goto(url, { waitUntil: "commit", timeout: 3e4 });
    await page.bringToFront();
  }
  /** A window with the real website, its own scripts running, and the changes playing on it. */
  async show(id) {
    const s2 = await this.get(id);
    const page = await (await this.windows()).newPage();
    if ((await this.state(id)).viewport !== USUAL) await page.setViewportSize(s2.viewport);
    const picture = async () => {
      const shot = { about: "The window", png: await page.screenshot({ type: "png", animations: "allow" }) };
      return (await this.sheet(s2, [shot], SHEETS.one)).picture;
    };
    if (!/^(https?|file):/i.test(s2.from)) {
      await page.setContent((await this.export(id, "standalone")).text, LOADING);
      return { picture: await picture(), missing: [] };
    }
    const { css, script, selectors } = await this.code(s2);
    const { url } = s2;
    if (s2.local) await serve(page.context(), siteOf(id, s2.local));
    await page.addInitScript(liveScript(url, css, script, Object.values(selectors)));
    await page.goto(url, LOADING).catch((e) => {
      if (e.name !== "TimeoutError") throw e;
    });
    await page.bringToFront();
    await page.waitForTimeout(2500);
    const found = await page.evaluate(
      (list) => list.map((q) => document.querySelectorAll(q).length === 1),
      Object.values(selectors)
    );
    return { picture: await picture(), missing: Object.values(selectors).filter((_, i) => !found[i]) };
  }
  /** Takes a page's changes out of the website's file again. */
  async takeOut(id, given) {
    const s2 = await this.get(id);
    const file = await fileFor(s2.from, given ?? s2.file);
    if (!await takeBlocks(file, id)) throw new StudioError(`Nothing that was made here is in ${file}.`);
    return file;
  }
  /** Puts the changes into the website's own file, and looks at them on the page as visitors get it. */
  async addTo(id, given) {
    const s2 = await this.get(id);
    if (!/^(https?|file):/i.test(s2.from))
      throw new StudioError(
        "This page isn't part of a website. Open the website itself, by its folder or its address."
      );
    if (!changedOf(s2).length)
      throw new StudioError("Nothing on this page was changed yet, so there is nothing to add.");
    const file = await fileFor(s2.from, given ?? s2.file);
    const { css, script, selectors } = await this.code(s2, `${id}-`);
    const left = await addBlock(file, id, { css, script });
    s2.file = file;
    await this.save(s2).catch(() => {
    });
    const own = s2.from === pathToFileURL(file).href;
    const size = s2.viewport.width > 600 ? "phone" : "desktop";
    const [here, before] = [s2.viewport, await this.problems(id)];
    try {
      const look2 = async () => s2.signedIn ? void 0 : this.real(s2, selectors, OTHER[size]);
      let real = await look2();
      if (!real?.picture && WEBSITE.test(s2.from)) real = await look2();
      s2.viewport = OTHER[size];
      await s2.page.setViewportSize(s2.viewport);
      const also = (await this.problems(id)).filter((p) => !before.includes(p));
      return {
        file,
        from: s2.from,
        own,
        script: left,
        size,
        real,
        problems: before,
        also,
        madeUp: madeUp(Object.values(selectors))
      };
    } finally {
      s2.viewport = here;
      await s2.page.setViewportSize(here);
    }
  }
  /** Lets one part of the website explode, in its own files, and films a click on it where the page can be opened. */
  async explode(id, target, options, given) {
    const { s: s2, file, base } = await this.forExplosion(id, given);
    if (s2.signedIn) throw new StudioError("A page from behind a sign-in has no address that this can be checked at.");
    const [part, more] = await this.targets(id, [target]);
    if (more) throw new StudioError(`"${target}" is more than one part of the page. Give the id of one layer.`);
    const { selectors } = await this.call(s2, "code", {}, [part], "");
    const where = s2.local ? { local: s2.local } : WEBSITE.test(s2.from) ? { url: s2.url } : { path: fileURLToPath5(s2.from) };
    const { inside, trigger, track } = options;
    return withGraphics(async (browser) => {
      const pictures = await atAddress(
        where,
        (url) => picturesOf(
          browser,
          url,
          selectors[part],
          [inside, trigger, track].filter((q) => q !== void 0)
        )
      );
      const files2 = await addExplosion(file, { ...options, id, part: selectors[part], base, pictures });
      s2.file = file;
      await this.save(s2).catch(() => {
      });
      const own = s2.from === pathToFileURL(file).href;
      if (!own && !/^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])[:/]/i.test(s2.url)) return { file, files: files2 };
      const steps = track ? [{ scrollTo: track }, { scroll: 4 }] : [{ click: trigger ?? selectors[part] }, { wait: 5600 }, { key: "Escape" }, { wait: 5e3 }];
      return {
        file,
        files: files2,
        seen: await atAddress(where, (url) => film(browser, url, { viewport: s2.viewport, steps }))
      };
    });
  }
  async unexplode(id, given) {
    const { file, base } = await this.forExplosion(id, given);
    await takeExplosion(file, id, base);
    return file;
  }
  async forExplosion(id, given) {
    const s2 = await this.get(id);
    if (!/^(https?|file):/i.test(s2.from))
      throw new StudioError(
        "This page isn't part of a website. Open the website itself, by its folder or its address."
      );
    return { s: s2, file: await fileFor(s2.from, given ?? s2.file), base: s2.local?.place.base ?? "/" };
  }
  /** What the changed layers do on the website itself, at the page's size and at another one. */
  async real(s2, selectors, other) {
    const page = await this.tab(s2.viewport, true);
    const real = { ...s2, page };
    try {
      if (s2.local) await serve(page.context(), siteOf(s2.id, s2.local));
      else await page.waitForTimeout(500);
      await visit(page, s2.url);
      await page.evaluate(await agentScript());
      await this.tidy(real);
      const differs = async () => {
        const found = await this.call(real, "adopt", selectors);
        const [now, should] = [
          await this.call(real, "plays", found),
          await this.call(s2, "plays", found)
        ];
        return { found, other: found.filter((id) => now[id] !== should[id]) };
      };
      const wide = await differs();
      const missing = Object.keys(selectors).filter((id) => !wide.found.includes(id));
      const named = (ids) => ids.map((id) => selectors[id]);
      if (wide.other.length === wide.found.length) return { missing: named(missing), other: named(wide.other) };
      real.viewport = other;
      for (const p of [page, s2.page]) await p.setViewportSize(other);
      await page.waitForTimeout(300);
      const narrow = await differs();
      const { shots } = Object.keys(s2.overrides).length ? await this.story(real, s2.overrides, 4) : { shots: await this.frames(real, [0, 300, 600, OVER]) };
      return {
        missing: named(missing),
        other: named([.../* @__PURE__ */ new Set([...wide.other, ...narrow.other])]),
        picture: (await this.sheet(real, shots)).picture
      };
    } catch (e) {
      return { why: e.message.split("\n")[0], missing: [], other: [] };
    } finally {
      await page.close();
    }
  }
  /** Everything that was changed, with where it is on the page. */
  async moving(s2) {
    const { tracks } = await this.timeline(s2.id);
    await this.call(s2, "apply", {}, "");
    await this.call(s2, "seek", OVER);
    const found = await this.call(s2, "where", changedOf(s2));
    await this.apply(s2);
    return found.flatMap(({ id, top: top2, words }) => {
      const part = s2.parts[id];
      const track = tracks.find((t) => t.id === id);
      const spec = s2.overrides[id] ?? (track && { ...DEFAULT_SPEC, ...track, preset: "" });
      if (!spec) return [];
      return [
        {
          id,
          part,
          label: s2.layers.find((l) => l.id === id)?.label ?? id,
          words: words || void 0,
          why: part && ORDER[part],
          top: top2,
          spec
        }
      ];
    });
  }
  /** A page of our own about the changes: the screens where something moves, frame by frame, and the CSS. */
  async proposal(s2, name, by) {
    const { scenes, more } = plan(await this.moving(s2), s2.viewport.height);
    if (!scenes.length) throw new StudioError("Nothing on this page was changed yet, so there is nothing to propose.");
    const pictures = [];
    const shown = [];
    for (const scene2 of scenes) {
      const step = Math.max(STEP, Math.ceil(scene2.end / MOST_STEPS));
      const frames = [];
      await this.there(s2, scene2.from, async () => {
        for (let at2 = 0; at2 < scene2.end + step; at2 += step) {
          await this.call(s2, "seek", at2);
          frames.push(await s2.page.screenshot({ type: "jpeg", quality: 90, animations: "allow" }));
        }
      });
      const as = `files/${pictures.length + 1}.jpg`;
      pictures.push({ as, data: await this.desk(s2, (desk) => strip(desk, frames)) });
      shown.push({ ...scene2, picture: as, count: frames.length, step });
    }
    await this.call(s2, "restart");
    const { css, script } = await this.code(s2);
    return {
      html: proposalHtml({
        name,
        idea: s2.moment?.idea,
        by,
        website: WEBSITE.test(s2.from),
        viewport: s2.viewport,
        scenes: shown,
        more,
        css,
        script: script || void 0
      }),
      pictures
    };
  }
  /** Writes a page as the files of a Claude artifact: the page itself, or a proposal about its animations. */
  async artifact(id, folder, { as, mine, about, by, ...input }) {
    const s2 = await this.get(id);
    const website = WEBSITE.test(s2.from);
    if (as === "page" && website && !mine)
      throw new StudioError(
        "This page comes from a website. Publishing all of it is for people's own websites: a copy of somebody else's could pass for the real one. Ask the person whose it is. If it's theirs, call again with mine: true. If not, use as: proposal."
      );
    const at2 = resolve3(folder);
    const before = await readFile7(join6(at2, "index.html"), "utf8").catch(() => null);
    if (before !== null && !madeHere(before))
      throw new StudioError(`${at2} already has an index.html that wasn't made here. Give another folder.`);
    const own = await s2.page.title() || "Untitled page";
    const name = website && as === "proposal" ? new URL(s2.from).hostname.replace(/^www\./, "") : own;
    const title = input.title ?? (as === "proposal" ? `Animation ideas for ${name}` : own);
    let files2;
    let outside = [];
    if (as === "proposal") {
      const { html, pictures } = await this.proposal(s2, name, by);
      files2 = [{ as: "index.html", data: label(html, title, about) }, ...pictures];
    } else {
      const packed2 = await this.export(id, "artifact");
      outside = packed2.outside ?? [];
      files2 = unpack(label(packed2.text, title, about));
    }
    const sizes = files2.map((f) => Buffer.byteLength(f.data));
    const bytes = sizes.reduce((a, b) => a + b, 0);
    if (sizes[0] > LIMITS.page || bytes > LIMITS.all)
      throw new StudioError(
        `This page is too big for an artifact: ${Math.ceil(sizes[0] / MB)} MB of page (16 at most) and ${Math.ceil(bytes / MB)} MB with its files (64 at most). A proposal of it would fit.`
      );
    for (const f of files2) await writeOut(join6(at2, f.as), f.data);
    return {
      title,
      folder: at2,
      bytes,
      files: files2.map((f) => ({ as: f.as, path: join6(at2, f.as) })),
      // Artifacts block these without a word.
      wontLoad: outside.length ? { count: outside.length, first: outside.slice(0, 8) } : void 0,
      private: s2.signedIn ? "This page was read behind a sign-in, so it can show private things. Go through it with the person, and publish only after they said yes." : void 0
    };
  }
  async export(id, format) {
    const s2 = await this.get(id);
    if (format === "state") return { text: JSON.stringify(await this.state(id), null, 2) };
    if (format === "css") {
      const { css, script } = await this.code(s2);
      return { text: css, script: script || void 0 };
    }
    return this.packed(s2, s2, format);
  }
  /** A page with everything it needs inside, and these changes on it. */
  async packed(s2, { overrides, retimes }, format) {
    const site = s2.local && siteOf(s2.id, s2.local);
    const none = { status: 404, type: "", base64: "" };
    const get = async (url) => {
      if (site && url.startsWith(`${site.origin}/`)) {
        const got = await answer(site, url);
        return got ? { status: 200, type: got.type, base64: got.bytes.toString("base64") } : none;
      }
      if (WEBSITE.test(url)) return fetchAsPage(s2.page.context(), url);
      return site || WEBSITE.test(s2.from) ? none : fetchAsset(url);
    };
    const out = (text2) => site && s2.local ? fromFolder(text2, site.origin, s2.local.place) : text2;
    return this.desk(s2, async (desk) => {
      await desk.exposeFunction("__keyneticFetch", get);
      await desk.evaluate(await agentScript());
      const there = { ...s2, page: desk };
      const packed2 = await this.call(
        there,
        "pack",
        s2.source,
        overrides,
        unlessCalm(retimeCss(retimes))
      );
      if (format === "panel") return { text: await this.call(there, "light", packed2.html) };
      if (format === "artifact") {
        const { html, outside } = await this.call(there, "fit", packed2.html);
        return { text: out(html), outside: outside.map(out) };
      }
      return { text: out(packed2.html), inlined: packed2.inlined, linked: packed2.linked };
    });
  }
  /** A page for the panel in a chat, piece by piece. The first one says what was changed on it. */
  async piece(id, n) {
    const s2 = await this.get(id);
    s2.pieces ??= this.packed(s2, { overrides: {}, retimes: {} }, "panel").then(async ({ text: text2 }) => {
      const data = (await promisify2(gzip2)(text2)).toString("base64");
      return Array.from({ length: Math.ceil(data.length / PIECE) }, (_, i) => data.slice(i * PIECE, (i + 1) * PIECE));
    });
    const pieces = await s2.pieces.catch((e) => {
      s2.pieces = void 0;
      throw e;
    });
    if (pieces.length > MOST_PIECES)
      throw new StudioError("This page is too big for the panel. show_page opens it in a window.");
    if (n >= pieces.length) throw new StudioError(`There are only ${pieces.length} pieces.`);
    const { title, viewport, overrides, retimes } = s2;
    const about = n ? void 0 : { title, viewport, overrides, retimes, website: WEBSITE.test(s2.from) };
    return { data: pieces[n], pieces: pieces.length, about };
  }
  async closePage(id) {
    const s2 = this.sessions.get(id);
    if (!s2 && !await recall(this.shelf, id))
      throw new StudioError(`No page "${id}". list_pages has the ones there are.`);
    this.sessions.delete(id);
    await s2?.page.close();
    await this.writing.catch(() => {
    });
    await forget(this.shelf, id);
  }
  /** Every page there is: open ones, then those kept from before, the last one worked on first. */
  async list() {
    const kept = (await keptIn(this.shelf)).filter((k) => !this.sessions.has(k.id));
    const about = (s2) => ({
      pageId: s2.id,
      title: s2.title,
      from: s2.from,
      viewport: `${s2.viewport.width}x${s2.viewport.height}`,
      changed: changedOf(s2).length
    });
    return [
      ...[...this.sessions.values()].map((s2) => ({ ...about(s2), open: true })),
      ...kept.map((k) => ({ ...about(k), open: false, last: k.changed }))
    ];
  }
};
async function writeOut(path, text2) {
  const full = resolve3(path);
  await mkdir3(dirname5(full), { recursive: true });
  await writeFile4(full, text2, "utf8");
  return full;
}

// server/server.ts
var INSTRUCTIONS = `Finds what should move on a website, shows it on the real page, and puts the CSS into the website's files. Targets are layer ids or CSS selectors. Times are milliseconds. Answers are short and pictures small to save tokens: ask for more only when you need it.
To recommend animations for a website: open_page -> suggest_animations (its parts, in a picture) -> make_moment, one thing made for this page, or a ready set with use -> look at the frames and what the checks found, and fix it once -> show_page, so the person can watch it on the real website, or show_panel, in the chat -> add_to_website, when they want it in the website's files on this computer, or export.
To change something: open_page (a url, a file or a website's folder on this computer, html or a sample) -> list_layers for ids -> set_animation (a preset, or keyframes you write) or retime_animation (the page's own keyframes, timed differently) -> preview -> export.
Pages stay on this computer with their changes: list_pages has the ones from earlier chats.
A website that needs a sign-in or turns away automated browsers: sign_in opens a window, the person signs in there themselves, then open_page with window. Never ask for a password or a code, and never type one.
To share a page with a link: make_artifact writes the files -> publish them with your tool that publishes files from disk -> give the person the link, which only they can open until they share it. as page is for what the person made or owns, as proposal for somebody else's website: ask whose it is.
For what a preset can't do: read_guide has the ways to build a homepage that scrolls like a timeline, a page that turns into the next one, the paper explosion and a fast first load. film shows any page moving, and check_loading says what makes it slow.`;
var READS = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };
var CHANGES = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };
var REPLACES = { readOnlyHint: false, destructiveHint: true, openWorldHint: false };
var ON_THE_WEB = { openWorldHint: true };
var text = (value) => ({
  type: "text",
  text: typeof value === "string" ? value : JSON.stringify(value)
});
var image = (picture) => ({
  type: "image",
  data: picture.toString("base64"),
  mimeType: picture[0] === 255 ? "image/jpeg" : "image/png"
});
async function show(fn) {
  try {
    return { content: await fn() };
  } catch (e) {
    return {
      content: [text(inWords(e))],
      isError: true
    };
  }
}
var run = (fn) => show(async () => [text(await fn())]);
var oneOf = (options) => z2.enum(Object.keys(options));
var colour = z2.string().regex(/^#[0-9a-f]{6}$/i, "Use #rrggbb.");
var pageId = z2.string();
var targets = z2.array(z2.string()).min(1).describe("Layer ids, or CSS selectors (each match is targeted).");
var ms = z2.number().min(0).max(6e5);
var easing = z2.string().describe(
  `CSS timing function (cubic-bezier(...), steps(n), ease, linear) or one of: ${EASINGS.map((e) => e.label).join(", ")}.`
);
var repeat = z2.enum(["once", "count", "forever"]).optional();
var times = z2.number().int().min(1).max(100).optional();
var direction = z2.enum(["normal", "reverse", "alternate"]).optional();
var when = z2.enum(["load", "scroll"]).optional();
var keyframes = z2.string().max(2e4).optional();
var PANEL = { uri: "ui://keynetic/panel.html", mimeType: "text/html;profile=mcp-app" };
var APPS = "io.modelcontextprotocol/ui";
var MOST_TEXT = 2e4;
function createServer2(studio2 = new Studio()) {
  const server2 = new McpServer(
    { name: "keynetic", title: "Keynetic", version: package_default.version },
    { instructions: INSTRUCTIONS, capabilities: { extensions: { [APPS]: {} } } }
  );
  server2.registerTool(
    "open_page",
    {
      title: "Open a page",
      annotations: { ...CHANGES, ...ON_THE_WEB },
      description: "Load an HTML page in a headless browser and number its elements as layers. Give exactly one of url, path, html, sample or window. Returns a pageId and what already animates; for a folder also its other pages, and files it asked for that are not there. The page and its changes stay on this computer, so the pageId still works after a restart, except for a page read from the window.",
      inputSchema: {
        url: z2.string().url().optional().describe("http(s) URL of a page."),
        path: z2.string().optional().describe(
          "On this computer: an .html file, or the folder of a website (absolute, or relative to the server), which opens like it would on the web. In a project, give its folder: the website it was built to is opened."
        ),
        page: z2.string().optional().describe('Which page of the folder, e.g. "about.html" or "/pricing". Defaults to index.html.'),
        html: z2.string().optional().describe("Full HTML markup."),
        sample: z2.enum(SAMPLES.map((s2) => s2.id)).optional().describe(`Built-in sample: ${SAMPLES.map((s2) => `${s2.id} (${s2.label})`).join(", ")}.`),
        window: z2.boolean().optional().describe("Read the page that is in the window sign_in opened, as the person sees it now."),
        viewport: z2.string().optional().describe(`Width x height, e.g. "1280x720". Defaults to the sample's, else 1280x720.`)
      }
    },
    (input) => run(async () => {
      const { animated, ...page } = await studio2.open(input);
      return { ...page, animated: moving(animated) };
    })
  );
  server2.registerTool(
    "list_pages",
    {
      title: "List pages",
      annotations: READS,
      description: "Pages that are open, and the ones kept from before with their changes, the last one worked on first. Use a pageId from here to go on with one: it opens by itself. The newest 20 are kept.",
      inputSchema: {}
    },
    () => run(() => studio2.list())
  );
  server2.registerTool(
    "sign_in",
    {
      title: "Open a window to sign in",
      annotations: { ...CHANGES, ...ON_THE_WEB },
      description: "Open a website in a window on the person's screen, for one that needs a sign-in or turns away automated browsers. Tell the person to sign in there themselves, go to the page they want animated, and say when it's ready. Then call open_page with window: true. Never ask for a password or a code. What that page shows, you'll see too. The window starts signed out, and forgets the sign-in when it closes.",
      inputSchema: { url: z2.string().url().describe("http(s) URL of the page, or of its sign-in page.") }
    },
    ({ url }) => run(async () => {
      await studio2.signIn(url);
      return { opened: url, next: "Wait until the person says the page is ready. Then open_page with window: true." };
    })
  );
  server2.registerTool(
    "show_page",
    {
      title: "Show it on the real website",
      annotations: { ...CHANGES, ...ON_THE_WEB },
      description: "Open the real website in a window on the person's screen with your changes playing on it. Its own scripts run, so menus, sliders, videos and drawings work, and what waits for scrolling starts when they scroll to it. Refreshing plays it again. Nothing changes on the website itself. Returns a picture of the window, and which changes didn't find their element there.",
      inputSchema: { pageId }
    },
    ({ pageId: id }) => show(async () => {
      const { picture, missing } = await studio2.show(id);
      return [
        text({
          opened: (await studio2.get(id)).from,
          missing,
          note: missing.length ? "The website is not built the same way on every visit, so these did not find their element this time." : void 0
        }),
        image(picture)
      ];
    })
  );
  server2.registerTool(
    "show_panel",
    {
      title: "Show it in the chat",
      annotations: READS,
      description: "Play the page in a panel in the chat, for apps that have those: a copy of it with your changes, a timeline to drag, and controls for how long, when and with which easing each part moves. What the person changes there is saved on the page, and export and add_to_website have it. Show it after a change they may want to adjust. For the real website with its scripts, use show_page.",
      inputSchema: { pageId },
      _meta: { ui: { resourceUri: PANEL.uri } }
    },
    ({ pageId: id }) => run(async () => {
      await studio2.get(id);
      return server2.server.getClientCapabilities()?.extensions?.[APPS] ? "The page plays in a panel in the chat. The person can change its timing there. Read it with list_layers before you change the same layers." : "This app may not show panels. If the person sees none, show_page opens the page in a window, and preview has pictures of it.";
    })
  );
  server2.registerTool(
    "panel_page",
    {
      title: "Load the panel",
      annotations: READS,
      description: "Only for the panel itself, which gets its page from here. Use show_panel.",
      inputSchema: { pageId, piece: z2.number().int().min(0) },
      _meta: { ui: { visibility: ["app"] } }
    },
    ({ pageId: id, piece }) => run(() => studio2.piece(id, piece))
  );
  server2.registerTool(
    "list_layers",
    {
      title: "List layers",
      annotations: READS,
      description: "Find layers by query, or with at what stands at a point of the screen: from the top layer to what holds it, with boxes (left, top, width, height). Gives their id, label (tag, id and classes), animation and what was changed on them.",
      inputSchema: {
        pageId,
        query: z2.string().optional().describe('Part of the label, e.g. "h2" or ".card".'),
        animatedOnly: z2.boolean().optional(),
        at: z2.array(z2.number().min(0).max(1)).length(2).optional().describe("Shares of the screen, e.g. [0.5, 0.3]: halfway across and 30% down."),
        scrollTo: z2.string().optional().describe("With at: the layer the picture was scrolled to."),
        limit: z2.number().int().min(1).max(300).optional().describe("Default 60.")
      }
    },
    ({ pageId: id, at: at2, scrollTo: scrollTo2, limit = 60, ...opts }) => run(async () => {
      if (at2) return { layers: await studio2.at(id, at2, scrollTo2) };
      const rows = await studio2.layers(id, opts);
      return {
        layers: rows.slice(0, limit).map(({ id: layer, label: label2, animation, override, retime }) => ({
          id: layer,
          label: label2,
          animation: animation ?? void 0,
          override,
          retime
        })),
        more: rows.length > limit ? rows.length - limit : void 0
      };
    })
  );
  server2.registerTool(
    "suggest_animations",
    {
      title: "Suggest animations",
      annotations: CHANGES,
      description: "What this page is made of: its main parts with their ids, sizes and places, a picture with them marked, and three ready sets of animations (quiet, lively, playful) in a line each. Start here, before make_moment. With use, puts a set on the page in place of an earlier set or moment, and returns frames of it and what the checks found. What the page animates itself is left alone. Rules find the parts, so trust the picture over them.",
      inputSchema: {
        pageId,
        use: oneOf(RECIPES).optional().describe("Put this set on the page.")
      }
    },
    ({ pageId: id, use }) => show(async () => {
      if (!use) {
        const { parts, sets, picture: picture2 } = await studio2.suggest(id);
        return [text(overview(parts, sets)), image(picture2)];
      }
      const { layers, end, problems, picture } = await studio2.use(id, use);
      return [
        text(
          `The ${use} set moves ${layers.length} parts, the first screen's all in by ${end} ms. ${checked(problems)}`
        ),
        image(picture)
      ];
    })
  );
  server2.registerTool(
    "make_moment",
    {
      title: "Make one moment",
      annotations: CHANGES,
      description: "Put one moment on the page: the single thing worth remembering, made for this page and no other. First decide what visitors come for. To be won over (a shop, a product, an event): up to a second in which the page's own pictures, shapes or words act out what it offers, like project tiles dealt out like cards, or an arrow that draws itself. To read or to get something done (docs, news, a public service): one small thing under 300 ms, or nothing. Leave the rest still, and keep the headline and main button readable from the start. Fading in every section is not a moment. It takes the place of an earlier moment or set; other changes stay. Returns frames of it and what the checks found.",
      inputSchema: {
        pageId,
        idea: z2.string().trim().min(1).max(300).describe("What happens and why it fits this page, in one sentence for the person."),
        steps: z2.array(
          z2.object({
            targets: targets.describe("In the order they go."),
            preset: z2.string().optional(),
            keyframes,
            duration: ms.optional(),
            delay: ms.optional(),
            stagger: ms.optional().describe("Between one target and the next."),
            easing: z2.string().optional(),
            repeat,
            times,
            direction,
            when
          })
        ).min(1).max(12).describe("Each as for set_animation, with keyframes of your own rather than a preset.")
      }
    },
    ({ pageId: id, idea: idea2, steps }) => show(async () => {
      const { layers, end, problems, picture } = await studio2.moment(id, idea2, steps);
      return [text(`${layers.length} layers move, all in by ${end} ms. ${checked(problems)}`), image(picture)];
    })
  );
  server2.registerTool(
    "set_animation",
    {
      title: "Set an animation",
      annotations: CHANGES,
      description: "Give the targets an animation in place of what they had: a preset, or keyframes you write yourself. Times are milliseconds. Fields you leave out keep their current value (or the default: fadeIn, 600 ms, Ease out, once). Clears any retime on those targets.",
      inputSchema: {
        pageId,
        targets,
        preset: z2.enum(Object.keys(PRESETS)).optional(),
        keyframes: keyframes.describe(
          `Your own, as in CSS: "0% { opacity: 0; translate: 0 24px } 60% { opacity: 1 } 100% { translate: 0 0 }", or a whole @keyframes block to give them a name. A property without a 0% or 100% starts or ends at the element's own value. easing goes between each two of them, unless one has its own animation-timing-function. Move with translate, rotate and scale: transform would replace the one the element has. No url().`
        ),
        duration: ms.optional(),
        delay: ms.optional(),
        easing: easing.optional(),
        repeat: repeat.describe('"count" plays `times` times.'),
        times,
        direction,
        when: when.describe(
          "load: with the page (the default). scroll: once the element scrolls into view, for anything below the first screen."
        )
      }
    },
    ({ pageId: id, targets: t, ...spec }) => run(async () => alike(await studio2.setAnimation(id, t, spec)))
  );
  server2.registerTool(
    "retime_animation",
    {
      title: "Retime existing animations",
      annotations: CHANGES,
      description: "Keep the targets' own keyframes and change only timing, in milliseconds. If an element has several animations, the value applies to all of them. Clears any other change on those targets.",
      inputSchema: {
        pageId,
        targets,
        duration: ms.optional(),
        delay: ms.optional(),
        easing: z2.string().optional().describe("As for set_animation."),
        iterations: z2.union([z2.number().min(0), z2.literal("infinite")]).optional(),
        direction: z2.enum(["normal", "reverse", "alternate", "alternate-reverse"]).optional()
      }
    },
    ({ pageId: id, targets: t, ...r }) => run(async () => alike(await studio2.retime(id, t, r)))
  );
  server2.registerTool(
    "clear_animation",
    {
      title: "Clear changes",
      annotations: REPLACES,
      description: "Remove overrides and retimes from the targets, or from every layer with all: true.",
      inputSchema: { pageId, targets: targets.optional(), all: z2.boolean().optional() }
    },
    ({ pageId: id, targets: t, all }) => run(async () => {
      if (!all && !t) throw new StudioError("Give targets, or all: true.");
      return studio2.clear(id, all ? "all" : t);
    })
  );
  server2.registerTool(
    "get_timeline",
    {
      title: "Read the timeline",
      annotations: READS,
      description: "Every running animation as a track (layer id, label, delay, duration, iterations; Infinity means forever) and when the first pass of everything ends. Restarts playback.",
      inputSchema: { pageId }
    },
    ({ pageId: id }) => run(async () => {
      const t = await studio2.timeline(id);
      return {
        ...t,
        tracks: t.tracks.map((x) => ({ ...x, iterations: Number.isFinite(x.iterations) ? x.iterations : "infinite" }))
      };
    })
  );
  server2.registerTool(
    "preview",
    {
      title: "Preview frames",
      annotations: READS,
      description: "What shows at these milliseconds from the start, e.g. at: [0, 300, 800, 2000], on the screen or around one layer. Several times come in one small picture, a single one in full size. For what starts on scroll, the time counts from when it came into view.",
      inputSchema: {
        pageId,
        at: z2.array(ms).min(1).max(8),
        layer: z2.string().optional().describe("Layer id or selector to crop to."),
        scrollTo: z2.string().optional().describe("Layer id or selector to scroll to first."),
        large: z2.boolean().optional().describe("Each time in full size, for small details. Costs many times more.")
      }
    },
    ({ pageId: id, at: at2, ...where }) => show(async () => (await studio2.preview(id, at2, where)).map(image))
  );
  server2.registerTool(
    "export",
    {
      title: "Export",
      annotations: { ...REPLACES, ...ON_THE_WEB },
      description: "css: keyframes and rules to paste into a stylesheet, each with a selector that finds only its element, and a script for the end of the page when something starts on scroll. standalone: the page with its assets and the changes packed into one HTML file. Both show everything at once to visitors who ask for less motion. state: JSON of the changes for apply_state. With path, writes the file; without, returns the text if it is short. Also says what the checks found.",
      inputSchema: {
        pageId,
        format: z2.enum(["css", "standalone", "state"]),
        path: z2.string().optional().describe("File to write (absolute, or relative to the server). Folders are created.")
      }
    },
    ({ pageId: id, format, path }) => run(async () => {
      const out = await studio2.export(id, format);
      const { text: text2, ...rest } = out;
      const long = text2.length + (out.script?.length ?? 0);
      if (!path && long > MOST_TEXT)
        throw new StudioError(`That is ${long} characters, too many for an answer. Give a path to write it to.`);
      if (!path && format === "state") return JSON.parse(text2);
      const problems = format === "state" ? [] : await studio2.problems(id);
      return {
        ...path ? { written: await writeOut(path, text2), bytes: Buffer.byteLength(text2), ...rest } : out,
        checks: problems.length ? problems : void 0
      };
    })
  );
  server2.registerTool(
    "add_to_website",
    {
      title: "Put it in the website",
      annotations: { ...REPLACES, ...ON_THE_WEB },
      description: "Write the changes into the website's own file on this computer, as one marked block, and check them there at desktop and phone size. Only when the person wants that. By default it's the HTML file the page was opened from, or for a built page the one in its project. After more changes call it again: it takes the place of this page's block. undo takes the block out, and the rest of the file stays as it is. Returns the file, what plays on the page itself, what the checks found, and frames at the other size.",
      inputSchema: {
        pageId,
        file: z2.string().optional().describe(
          "For a page opened by its address: the project's folder, its HTML file with the </head>, or a stylesheet that every page loads, like app/globals.css (absolute, or relative to the server). Remembered from then on."
        ),
        undo: z2.boolean().optional().describe("Take it out again. From another chat, open the page first.")
      }
    },
    ({ pageId: id, file, undo }) => show(async () => {
      if (undo) return [text(`Taken out of ${await studio2.takeOut(id, file)}. The rest of the file is as it was.`)];
      const done = await studio2.addTo(id, file);
      return [text(added(done)), ...done.real?.picture ? [image(done.real.picture)] : []];
    })
  );
  server2.registerTool(
    "read_guide",
    {
      title: "Read a guide",
      annotations: READS,
      description: `How to build what a preset can't do, with code that's ready to use. Read it before you write such code. ${Object.entries(
        GUIDES
      ).map(([name, about]) => `${name}: ${about}`).join(". ")}.`,
      inputSchema: { guide: oneOf(GUIDES), part: z2.string().optional().describe("A reference that the guide names.") }
    },
    ({ guide, part }) => run(() => readGuide(guide, part))
  );
  const website = {
    url: z2.string().url().optional(),
    path: z2.string().optional().describe("An .html file or the folder of a website on this computer, in place of url."),
    page: z2.string().optional().describe("With a folder: which page.")
  };
  server2.registerTool(
    "film",
    {
      title: "Film a page",
      annotations: { ...CHANGES, ...ON_THE_WEB },
      description: "Film a real page, scripts and WebGL too, while it loads or while the steps happen: one picture of the 12 moments in which most happens, and what jumps, flashes, stutters or vanishes. For motion that preview can't show: clicks, scrolling, page changes. Don't click what buys, sends or deletes.",
      inputSchema: {
        ...website,
        viewport: z2.string().optional().describe("Like 390x844 for a phone. 1280x720 by default."),
        steps: z2.array(
          z2.object({
            click: z2.string(),
            hover: z2.string(),
            key: z2.string().describe("Like Escape or Tab."),
            scroll: z2.number().min(-20).max(20).describe("How many screens."),
            scrollTo: z2.string(),
            wait: ms.describe("How long to film after it.")
          }).partial().strict()
        ).max(20).default([]).describe("In order, with CSS selectors. Without any, it films the page loading. 30 s at most."),
        calm: z2.boolean().optional().describe("As for people who ask for less motion.")
      }
    },
    ({ viewport, steps, calm, ...where }) => show(async () => {
      const got = await atAddress(
        where,
        (url) => withGraphics((browser) => film(browser, url, { viewport: parseViewport(viewport ?? USUAL), steps, calm }))
      );
      return [text(told(got)), image(got.picture)];
    })
  );
  server2.registerTool(
    "check_loading",
    {
      title: "Check how fast it loads",
      annotations: { ...READS, ...ON_THE_WEB },
      description: "Load a page like somebody with a slow phone: when something can be seen, when the main part is there, and what to fix first. Give it the built website, not a server for developing.",
      inputSchema: website
    },
    (where) => show(async () => {
      const got = await loading(where);
      return [text(report(got)), ...got.picture ? [image(got.picture)] : []];
    })
  );
  server2.registerTool(
    "add_explosion",
    {
      title: "Add the paper explosion",
      annotations: { ...REPLACES, ...ON_THE_WEB },
      description: "Let one part of the person's own website burn like paper, burst into a black universe with a few words in it, and come back. Only when they want it: it's the loudest moment a page can have. Writes one marked block, the script and pictures of the part into the website's files, and films it. Call it again after the part changed. undo takes all of it out.",
      inputSchema: {
        pageId,
        target: z2.string().optional().describe("The part, as a layer id or a CSS selector."),
        title: z2.string().max(80).optional().describe("In the universe, with text and link. Or give inside."),
        text: z2.string().max(200).optional(),
        link: z2.object({ text: z2.string().max(60), href: z2.string().max(500) }).optional(),
        inside: z2.string().optional().describe("An element of the page to put there, which can be hidden."),
        trigger: z2.string().optional().describe("What starts it when pressed. By default the part."),
        track: z2.string().optional().describe("Scrolling through this tall element runs it, in place of a press."),
        night: colour.optional(),
        fire: colour.optional(),
        file: z2.string().optional().describe("As in add_to_website."),
        undo: z2.boolean().optional()
      }
    },
    ({ pageId: id, target, file, undo, ...options }) => show(async () => {
      if (undo) return [text(`Taken out of ${await studio2.unexplode(id, file)}, with its files.`)];
      if (!target) throw new StudioError("Give target: the part that explodes.");
      const done = await studio2.explode(id, target, options, file);
      const about = `Added to ${done.file}, with ${done.files.map((f) => basename5(f)).join(", ")} in ${dirname6(done.files[0])}. It needs an address: it does nothing in a page that's opened as a file by a double click.`;
      if (!done.seen)
        return [
          text(
            `${about}
Not filmed, as this page was opened from somewhere else. Build or start the website, then film it.`
          )
        ];
      return [text(`${about}
${told(done.seen)}`), image(done.seen.picture)];
    })
  );
  server2.registerTool(
    "make_artifact",
    {
      title: "Get a page ready to share",
      annotations: { ...CHANGES, ...ON_THE_WEB },
      description: "Write a page with your changes as the files of a Claude artifact, to share with a link. as page: the whole page, for what the person made or owns (their website, a local file, a sample). as proposal: a page about the animations, for somebody else's website. It says that it's a proposal, plays what moves from pictures, says when and why, and has the CSS to copy. This only writes files. Then publish them as one artifact with your tool that publishes files from disk: every file under its as, with the title. It's private to the person, who shares it from its page on claude.ai. After more changes, write to the same folder and publish to the same artifact.",
      inputSchema: {
        pageId,
        as: z2.enum(["page", "proposal"]),
        folder: z2.string().describe("A new folder for the files, inside the working folder (absolute, or relative to the server)."),
        mine: z2.boolean().optional().describe(
          "For as page with a website: the person told you that it's theirs, or that they may publish it. Ask, don't assume."
        ),
        title: z2.string().trim().min(1).max(120).optional(),
        about: z2.string().trim().max(600).optional().describe("Two to four plain sentences on what the page is and how it looks, for finding it again."),
        by: z2.string().trim().min(1).max(60).optional().describe("Who the proposal is from, if they want that on it.")
      }
    },
    ({ pageId: id, folder, ...input }) => run(async () => {
      const made = await studio2.artifact(id, folder, input);
      const problems = await studio2.problems(id);
      return { ...made, checks: problems.length ? problems : void 0 };
    })
  );
  server2.registerTool(
    "apply_state",
    {
      title: "Apply saved changes",
      annotations: REPLACES,
      description: "Reapply a state exported earlier (overrides and retimes by layer id) to the same page opened again. It takes the place of the changes the page has now.",
      inputSchema: {
        pageId,
        state: z2.object({
          overrides: z2.record(z2.string(), z2.any()).optional(),
          retimes: z2.record(z2.string(), z2.any()).optional()
        })
      }
    },
    ({ pageId: id, state }) => run(() => studio2.applyState(id, state))
  );
  server2.registerTool(
    "close_page",
    {
      title: "Close a page",
      annotations: REPLACES,
      description: "Close a page and forget it and its changes, on this computer too.",
      inputSchema: { pageId }
    },
    ({ pageId: id }) => run(async () => {
      await studio2.closePage(id);
      return { closed: id, pages: await studio2.list() };
    })
  );
  server2.registerResource(
    "panel",
    PANEL.uri,
    { title: "Panel", description: "What show_panel shows in the chat.", mimeType: PANEL.mimeType },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: PANEL.mimeType,
          text: await panelPage(),
          // It loads nothing from anywhere.
          _meta: { ui: { csp: {}, prefersBorder: true } }
        }
      ]
    })
  );
  server2.registerResource(
    "presets",
    "keynetic://presets",
    {
      title: "Animation presets and easings",
      description: "Preset keyframes and named easings.",
      mimeType: "application/json"
    },
    (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify({ presets: PRESETS, easings: EASINGS }, null, 2)
        }
      ]
    })
  );
  server2.registerResource(
    "samples",
    "keynetic://samples",
    {
      title: "Sample pages",
      description: "The built-in sample pages open_page accepts.",
      mimeType: "application/json"
    },
    (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify(
            SAMPLES.map(({ id, label: label2, hint, viewport }) => ({ id, label: label2, hint, viewport })),
            null,
            2
          )
        }
      ]
    })
  );
  server2.registerResource(
    "page-state",
    new ResourceTemplate("keynetic://pages/{pageId}/state", {
      list: async () => ({
        resources: (await studio2.list()).map((p) => ({
          uri: `keynetic://pages/${p.pageId}/state`,
          name: `${p.pageId} (${p.from})`
        }))
      })
    }),
    { title: "Page changes", description: "Overrides and retimes on an open page.", mimeType: "application/json" },
    async (uri, { pageId: id }) => ({
      contents: [
        { uri: uri.href, mimeType: "application/json", text: JSON.stringify(await studio2.state(String(id)), null, 2) }
      ]
    })
  );
  return { server: server2, studio: studio2 };
}

// server/main.ts
if (Number.parseInt(process.versions.node, 10) < 20) {
  console.error(`Keynetic needs Node 20 or newer, and this is ${process.versions.node}: https://nodejs.org`);
  process.exit(1);
}
if (process.stdin.isTTY) {
  console.log(`Keynetic is for your coding agent, which starts it by itself. To add it:

  Claude Code     claude plugin marketplace add anywaylupin/keynetic
                  claude plugin install keynetic@keynetic
  Codex           codex mcp add keynetic -- npx -y keynetic
  Any other app   command npx, arguments -y keynetic

All the ways: https://github.com/anywaylupin/keynetic/blob/main/INSTALL.md`);
  process.exit(0);
}
var { server, studio } = createServer2();
var shutdown = async () => {
  await studio.close();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
process.stdin.on("close", shutdown);
await server.connect(new StdioServerTransport());
console.error("keynetic MCP server ready on stdio");
