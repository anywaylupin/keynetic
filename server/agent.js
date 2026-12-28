// What runs in the page. Built from ../source. Change it there, then run `npm run build`.
"use strict";
(() => {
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

  // engine/keys.ts
  var EDGE = { from: 0, to: 1 };
  function parseKeys(css2) {
    const keys = {};
    for (const [, stops, body] of css2.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const { "animation-timing-function": easing, ...rules } = Object.fromEntries(
        body.split(";").map((rule) => rule.split(/:(.*)/s).map((x) => x.trim()))
      );
      for (const stop of stops.split(",")) {
        const at2 = EDGE[stop.trim()] ?? Number.parseFloat(stop) / 100;
        for (const [property, value] of Object.entries(rules))
          if (value) keys[property] = [...keys[property] ?? [], { at: at2, value, ...easing && { easing } }];
      }
    }
    for (const list of Object.values(keys)) list.sort((a, b) => a.at - b.at);
    return keys;
  }
  var PRESET_KEYS = Object.fromEntries(Object.entries(PRESETS).map(([name, css2]) => [name, parseKeys(css2)]));
  var keysOf = (spec) => spec.keys ?? PRESET_KEYS[spec.preset] ?? {};
  var agree = (a, b) => a === b || a === null || b === null;
  function framesCss(keys, name) {
    const sets = [];
    for (const [property, list] of Object.entries(keys)) {
      const [first, last] = [list[0], list.at(-1)];
      if (!first || !last) continue;
      const stops = list.map((k) => [
        k.at,
        { easing: k === last ? null : k.easing, rules: k.value ? [`${property}: ${k.value};`] : [] }
      ]);
      if (first.at > 0) stops.unshift([0, { easing: null, rules: [`${property}: ${first.value};`] }]);
      if (last.at < 1) stops.push([1, { easing: null, rules: [`${property}: ${last.value};`] }]);
      let set = sets.find((s) => stops.every(([at2, stop]) => !s.has(at2) || agree(s.get(at2)?.easing, stop.easing)));
      if (!set) {
        set = /* @__PURE__ */ new Map();
        sets.push(set);
      }
      for (const [at2, stop] of stops) {
        const there = set.get(at2);
        set.set(
          at2,
          there ? { easing: there.easing === null ? stop.easing : there.easing, rules: [...there.rules, ...stop.rules] } : stop
        );
      }
    }
    const names = sets.map((_, i) => i ? `${name}-${i + 1}` : name);
    const css2 = sets.map((set, i) => {
      const stops = [...set].filter(([, { easing, rules }]) => easing || rules.length).sort(([a], [b]) => a - b).map(([at2, { easing, rules }]) => {
        const all = easing ? [...rules, `animation-timing-function: ${easing};`] : rules;
        return `  ${Number((at2 * 100).toFixed(3))}% { ${all.join(" ")} }`;
      });
      return `@keyframes ${names[i]} {
${stops.join("\n")}
}`;
    });
    return { names, css: css2.join("\n\n") };
  }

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
  var ATTR = "data-studio-id";
  var STYLE_ID = "studio-animations";
  var SCROLL_ID = "keynetic-scroll";
  var scrollIn = (doc) => doc.getElementById(SCROLL_ID);
  var SKIP = /* @__PURE__ */ new Set(["SCRIPT", "STYLE", "LINK", "META", "NOSCRIPT", "BR", "TEMPLATE", "TITLE"]);
  var MAX_LAYERS = 1e4;
  var iterationCount = (s) => s.repeat === "forever" ? "infinite" : s.repeat === "once" ? "1" : String(s.times);
  var timing = (s) => `${s.duration}ms ${s.easing} ${s.delay}ms ${iterationCount(s)} ${s.direction} ${s.fill ?? "both"}`;
  var keyframes = (prefix, names) => [...new Set(names)].map((n) => `@keyframes ${prefix}${n}{${PRESETS[n]}}`).join("\n");
  var animationsOf = (s) => [s, ...s.and ?? []].filter((a) => a.preset !== NONE);
  function animationCss(overrides, prefix, selector, strong = () => true) {
    const frames = /* @__PURE__ */ new Map();
    const rules = Object.entries(overrides).map(([id, spec]) => {
      const list = animationsOf(spec).flatMap((s, i) => {
        const own = !!s.keys || !(s.preset in PRESETS);
        const key = own ? `${s.preset} ${JSON.stringify(s.keys)}` : s.preset;
        const made = frames.get(key) ?? (own ? (
          // The page's own names can hold anything a CSS escape can.
          framesCss(keysOf(s), `${prefix}${s.preset.replace(/[^\w-]/g, "_")}-${id}${i ? `-${i}` : ""}`)
        ) : { names: [`${prefix}${s.preset}`], css: keyframes(prefix, [s.preset]) });
        frames.set(key, made);
        return made.names.map((n) => `${n} ${timing(s)}`);
      });
      return `${selector(id)} {
  animation: ${list.join(", ") || NONE}${strong(id) ? " !important" : ""};
}`;
    });
    return [...[...frames.values()].map((f) => f.css), ...rules].join("\n\n");
  }
  function label(el) {
    const cls = [...el.classList].slice(0, 2).map((c) => `.${c}`).join("");
    return `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}${cls}`;
  }
  var selectorOf = (el) => el.id ? `#${el.id}` : label(el);
  function tagElements(doc) {
    const layers2 = [];
    const walk = (parent, depth) => {
      for (const el of parent.children) {
        if (SKIP.has(el.tagName) || layers2.length >= MAX_LAYERS) continue;
        const id = String(layers2.length);
        el.setAttribute(ATTR, id);
        layers2.push({ id, label: label(el), selector: selectorOf(el), depth });
        walk(el, depth + 1);
      }
    };
    if (doc.body) walk(doc.body, 0);
    return layers2;
  }
  function selectorFor(el) {
    const alone2 = (selector) => el.ownerDocument.querySelectorAll(selector).length === 1;
    const id = el.id && `#${CSS.escape(el.id)}`;
    if (id && alone2(id)) return id;
    const own = [el.localName, ...[...el.classList].slice(0, 2).map((c) => CSS.escape(c))].join(".");
    if (alone2(own)) return own;
    const parent = el.parentElement;
    if (!parent) return el.localName;
    const same = [...parent.children].filter((k) => k.localName === el.localName);
    return `${selectorFor(parent)} > ${el.localName}${same.length > 1 ? `:nth-of-type(${same.indexOf(el) + 1})` : ""}`;
  }
  var elementOf = (doc, id) => doc.querySelector(`[${ATTR}="${id}"]`);
  var idOf = (target) => target && typeof target.closest === "function" ? target.closest(`[${ATTR}]`)?.getAttribute(ATTR) ?? null : null;
  function injectStyles(doc, overrides) {
    let style = doc.getElementById(STYLE_ID);
    if (!style) {
      style = doc.createElement("style");
      style.id = STYLE_ID;
      doc.head.append(style);
    }
    style.textContent = [
      animationCss(overrides, "studio-", (id) => `[${ATTR}="${id}"]`),
      "*{cursor:default !important}"
    ].join("\n");
  }
  var waitingIn = (doc) => [...(scrollIn(doc)?.textContent ?? "").matchAll(/data-studio-id=\\"(\d+)/g)].map(([, id]) => id);
  function pageAnimation(doc, id) {
    const el = elementOf(doc, id);
    if (!el || !doc.defaultView) return null;
    const cs = doc.defaultView.getComputedStyle(el);
    return !cs.animationName || cs.animationName === NONE ? null : `${cs.animationName} ${cs.animationDuration} ${cs.animationTimingFunction} ${cs.animationDelay} ${cs.animationIterationCount}`;
  }
  function tracks(doc, layers2) {
    const byId = new Map(layers2.map((l) => [l.id, l.label]));
    return doc.getAnimations().flatMap((a) => {
      const id = idOf(a.effect?.target ?? null);
      const timing2 = a.effect?.getComputedTiming();
      if (!id || !timing2 || a.timeline !== doc.timeline) return [];
      return [
        {
          id,
          label: byId.get(id) ?? id,
          delay: Number(timing2.delay ?? 0),
          duration: Number(timing2.duration ?? 0),
          iterations: Number(timing2.iterations ?? 1)
        }
      ];
    });
  }
  var trackEnd = (t) => t.delay + t.duration * (Number.isFinite(t.iterations) ? t.iterations : 1);
  var selectorIn = (doc) => (id) => {
    const el = elementOf(doc, id);
    return el ? selectorFor(el) : `[${ATTR}="${id}"]`;
  };
  function calmCss(overrides, selector) {
    const moving2 = Object.keys(overrides).filter((id) => animationsOf(overrides[id]).length > 0);
    if (!moving2.length) return "";
    return `@media (prefers-reduced-motion: reduce) {
  ${moving2.map(selector).join(",\n  ")} {
    animation-duration: 0.01ms !important;
    animation-delay: 0s !important;
    animation-iteration-count: 1 !important;
  }
}`;
  }
  var exportCss = (overrides, selectorOf2, moves, prefix = "") => [animationCss(overrides, prefix, selectorOf2, moves), calmCss(overrides, selectorOf2)].filter(Boolean).join("\n\n");
  var onScroll = (overrides) => Object.keys(overrides).filter((id) => overrides[id].when === "scroll" && overrides[id].preset !== NONE);
  function scrollScript(selectors) {
    if (selectors.length === 0) return "";
    return `// Holds each animation until its element scrolls into view.
{
  const held = new Set();

  const hold = (el) => {
    const moves = el.getAnimations().filter((a) => a instanceof CSSAnimation);

    for (const a of moves) {
      a.pause();
      a.currentTime = 0;
    }

    // Unseen until then, but whole: what a clip-path cuts off never counts as in view.
    const wait = el.animate({ opacity: 0, clipPath: 'none' }, { duration: 0, fill: 'forwards' });

    // Once a fifth of it has come up from below, or a tenth of the screen when it's tall.
    const up = Math.round(Math.min(el.getBoundingClientRect().height * 0.2, innerHeight * 0.1));

    new IntersectionObserver(
      ([seen], watch) => {
        if (!seen.isIntersecting) return;
        watch.disconnect();
        wait.cancel();
        for (const a of moves) a.play();
      },
      { rootMargin: \`0px 0px -\${up}px\` }
    ).observe(el);
  };

  const look = () => {
    for (const el of document.querySelectorAll(${JSON.stringify(selectors.join(", "))})) {
      if (held.has(el)) continue;
      held.add(el);
      hold(el);
    }
    if (held.size >= ${selectors.length}) later.disconnect();
  };

  // Where scripts put the page together, its elements come later.
  const later = new MutationObserver(look);

  // Nothing waits for visitors who ask for less motion.
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    later.observe(document.documentElement, { childList: true, subtree: true });
    look();
  }
}`;
  }

  // engine/standalone.ts
  var MAX_INLINE_BYTES = 5 * 1024 * 1024;
  var CSS_URL = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g;
  function overrideCss(overrides) {
    const selector = (id) => `[data-studio-id="${id}"]`;
    return [animationCss(overrides, "keynetic-", selector), calmCss(overrides, selector)].filter(Boolean).join("\n\n");
  }
  var inBlock = (css2) => css2.replace(/<\/(?=style)/gi, "<\\/");
  function resolveUrl(raw, base) {
    const url = raw.trim();
    if (!url || url.startsWith("#") || /^(data|blob|javascript|about):/i.test(url)) return null;
    try {
      return new URL(url, base ?? void 0).href;
    } catch {
      return null;
    }
  }
  async function standaloneHtml(source, overrides, fetcher = (url) => fetch(url)) {
    const doc = new DOMParser().parseFromString(source, "text/html");
    const base = doc.querySelector("base[href]")?.getAttribute("href") ?? null;
    let inlined = 0;
    let linked = 0;
    const cache = /* @__PURE__ */ new Map();
    const get = (url) => {
      let hit = cache.get(url);
      if (!hit) {
        hit = fetcher(url).then((res) => res.ok ? res.blob() : null).then((blob) => blob && blob.size <= MAX_INLINE_BYTES ? blob : null).catch(() => null);
        cache.set(url, hit);
      }
      return hit;
    };
    const dataUri = async (url) => {
      const blob = await get(url);
      if (!blob) return null;
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let bin = "";
      for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode(...bytes.subarray(i, i + 32768));
      return `data:${blob.type || "application/octet-stream"};base64,${btoa(bin)}`;
    };
    const inlineCssUrls = async (css3, from) => {
      const found = [...css3.matchAll(CSS_URL)];
      const replacements = await Promise.all(
        found.map(async ([, , raw]) => {
          const url = resolveUrl(raw, from);
          if (!url) return null;
          const data = await dataUri(url);
          data ? inlined++ : linked++;
          return data ?? url;
        })
      );
      let i = 0;
      return css3.replace(CSS_URL, (whole) => {
        const next = replacements[i++];
        return next ? `url("${next}")` : whole;
      });
    };
    const text = async (url) => {
      const blob = await get(url);
      return blob ? blob.text() : null;
    };
    for (const link of doc.querySelectorAll('link[rel~="stylesheet"][href]')) {
      const url = resolveUrl(link.getAttribute("href") ?? "", base);
      const css3 = url ? await text(url) : null;
      if (css3 === null) {
        if (url) link.setAttribute("href", url);
        linked++;
        continue;
      }
      const style = doc.createElement("style");
      for (const attr of ["media", "id"]) {
        const v = link.getAttribute(attr);
        if (v) style.setAttribute(attr, v);
      }
      style.textContent = inBlock(await inlineCssUrls(css3, url));
      link.replaceWith(style);
      inlined++;
    }
    for (const style of doc.querySelectorAll("style"))
      style.textContent = await inlineCssUrls(style.textContent ?? "", base);
    for (const el of doc.querySelectorAll('[style*="url("]')) {
      el.setAttribute("style", await inlineCssUrls(el.getAttribute("style") ?? "", base));
    }
    const deferred = [];
    for (const script of doc.querySelectorAll("script[src]")) {
      const url = resolveUrl(script.getAttribute("src") ?? "", base);
      const js = url ? await text(url) : null;
      if (js === null) {
        if (url) script.setAttribute("src", url);
        linked++;
        continue;
      }
      script.removeAttribute("src");
      script.removeAttribute("integrity");
      script.textContent = js.replaceAll("<\/script", "<\\/script");
      if (script.hasAttribute("defer") || script.hasAttribute("async")) {
        script.removeAttribute("defer");
        script.removeAttribute("async");
        deferred.push(script);
      }
      inlined++;
    }
    for (const script of deferred) (doc.body ?? doc.documentElement).append(script);
    const media = [
      ["img[src]", "src"],
      ["source[src]", "src"],
      ["video[src]", "src"],
      ["video[poster]", "poster"],
      ['input[type="image"][src]', "src"],
      ['link[rel~="icon"][href]', "href"]
    ];
    for (const img of doc.querySelectorAll("img[srcset]:not([src])"))
      img.setAttribute("src", img.getAttribute("srcset")?.trim().split(/\s/)[0] ?? "");
    for (const [selector, attr] of media) {
      for (const el of doc.querySelectorAll(selector)) {
        const url = resolveUrl(el.getAttribute(attr) ?? "", base);
        if (!url) continue;
        const data = await dataUri(url);
        if (data) {
          el.setAttribute(attr, data);
          el.removeAttribute("srcset");
          if (el.matches("picture > img"))
            for (const s of el.parentElement?.querySelectorAll("source") ?? []) s.removeAttribute("srcset");
          inlined++;
        } else {
          el.setAttribute(attr, url);
          linked++;
        }
      }
    }
    for (const old of doc.querySelectorAll('meta[charset], meta[http-equiv="content-type" i]')) old.remove();
    const charset = doc.createElement("meta");
    charset.setAttribute("charset", "utf-8");
    doc.head?.prepend(charset);
    tagElements(doc);
    const css2 = overrideCss(overrides);
    if (css2) {
      const style = doc.createElement("style");
      style.id = "keynetic-overrides";
      style.textContent = inBlock(css2);
      (doc.head ?? doc.documentElement).append(style);
    }
    const before = waitingIn(doc).filter((id) => !(id in overrides));
    scrollIn(doc)?.remove();
    const wait = scrollScript([...before, ...onScroll(overrides)].map((id) => `[data-studio-id="${id}"]`));
    if (wait) {
      const script = doc.createElement("script");
      script.id = SCROLL_ID;
      script.textContent = wait;
      (doc.body ?? doc.documentElement).append(script);
    }
    if (linked === 0) doc.querySelector("base")?.remove();
    return { html: `<!doctype html>
${doc.documentElement.outerHTML}`, inlined, linked };
  }

  // server/copy.ts
  var AWAY = "data-studio-away";
  function putAway() {
    const AWAY2 = "data-studio-away";
    const DIALOG2 = 'dialog,[role="dialog"],[role="alertdialog"],[aria-modal="true"]';
    const NOTICE = /cookie|consent|gdpr|onetrust/i;
    const ANSWER = /\b(accept|agree|allow|reject|decline|necessary|essential)\b/i;
    const [W, H] = [innerWidth, innerHeight];
    const words2 = (el) => (el.innerText ?? "").replace(/\s+/g, " ").trim();
    const holdsPage2 = (el) => el.querySelectorAll("*").length > document.body.querySelectorAll("*").length / 2;
    const hides = (el) => {
      const dialog = el.matches(DIALOG2);
      const named = NOTICE.test(`${el.id} ${el.getAttribute("class")} ${el.getAttribute("aria-label")}`);
      const { position, zIndex } = getComputedStyle(el);
      if (!dialog && !named && position !== "fixed") return false;
      const r = el.getBoundingClientRect();
      if (r.width < 40 || r.height < 20 || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || holdsPage2(el))
        return false;
      if (named && [...el.querySelectorAll('button,[role="button"],input')].some((b) => ANSWER.test(words2(b))))
        return true;
      if (!dialog && position !== "fixed" || el.querySelector("nav,main")) return false;
      const large = r.width * r.height > W * H * 0.9;
      if (large && Number(zIndex) > 0 && !el.childElementCount && !words2(el)) return true;
      const top = document.elementFromPoint(
        Math.min(W - 1, Math.max(0, r.left + r.width / 2)),
        Math.min(H - 1, Math.max(0, r.top + r.height / 2))
      );
      return el.contains(top) && (dialog || named || large);
    };
    const walk = (parent) => [...parent.children].flatMap((el) => hides(el) ? [el] : el.matches("svg") ? [] : walk(el));
    const style = document.createElement("style");
    style.textContent = `[${AWAY2}]{display:none !important}`;
    document.head.append(style);
    for (let i = 0; i < 3; i++) for (const el of walk(document.body)) el.setAttribute(AWAY2, "");
    return [...document.querySelectorAll(`[${AWAY2}]`)].map(
      (el) => `${el.localName}${el.id ? `#${el.id}` : el.classList[0] ? `.${el.classList[0]}` : ""}`
    );
  }

  // server/page/fit.ts
  var OPEN = /^https:\/\/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net\/npm|unpkg\.com|cdn\.tailwindcss\.com|code\.jquery\.com|cdn\.plot\.ly|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;
  var AVIF = /data:image\/avif;base64,[A-Za-z0-9+/=]+/g;
  async function toWebp(uri, quality = 0.9) {
    try {
      const picture = await createImageBitmap(await (await fetch(uri)).blob());
      const canvas = document.createElement("canvas");
      canvas.width = picture.width;
      canvas.height = picture.height;
      canvas.getContext("2d")?.drawImage(picture, 0, 0);
      return canvas.toDataURL("image/webp", quality);
    } catch {
      return uri;
    }
  }
  async function fit(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const base = doc.querySelector("base[href]")?.getAttribute("href") ?? null;
    for (const a of doc.querySelectorAll("a[href], area[href]")) {
      const url = resolveUrl(a.getAttribute("href") ?? "", base);
      if (url) a.setAttribute("href", url);
    }
    for (const el of doc.querySelectorAll(
      'base, meta[http-equiv="Content-Security-Policy" i], meta[http-equiv="refresh" i], link[rel~="manifest"], link[rel~="preload"], link[rel~="modulepreload"]'
    ))
      el.remove();
    for (const input of doc.querySelectorAll('input[type="password"], input[autocomplete^="cc-"]'))
      input.setAttribute("disabled", "");
    if (doc.querySelector("form")) {
      const script = doc.createElement("script");
      script.textContent = "addEventListener('submit', (e) => e.preventDefault(), true);";
      doc.head.prepend(script);
    }
    const outside = /* @__PURE__ */ new Set();
    for (const el of doc.querySelectorAll('[src], [poster], [srcset], link[rel~="stylesheet"][href], iframe[srcdoc]')) {
      if (el.matches("iframe[srcdoc]")) outside.add("a page inside the page");
      for (const attr of ["src", "poster", "srcset", "href"]) {
        const url = el.getAttribute(attr)?.trim().split(/\s/)[0] ?? "";
        if (/^(https?:)?\/\//i.test(url) && !(el.matches("script, link") && OPEN.test(url))) outside.add(url);
      }
    }
    for (const style of doc.querySelectorAll('style, [style*="url("]'))
      for (const [, url] of (style.getAttribute("style") ?? style.textContent ?? "").matchAll(
        /url\(\s*["']?(https?:[^"')]+)/gi
      ))
        if (!OPEN.test(url)) outside.add(url);
    let text = `<!doctype html>
${doc.documentElement.outerHTML}`;
    for (const uri of new Set(text.match(AVIF))) text = text.replaceAll(uri, await toWebp(uri));
    return { html: text, outside: [...outside] };
  }
  var BIG = /data:image\/(?:png|jpeg|webp|avif);base64,[A-Za-z0-9+/=]{60000,}/g;
  async function light(packed) {
    const doc = new DOMParser().parseFromString((await fit(packed)).html, "text/html");
    for (const el of doc.querySelectorAll('script, noscript, link[rel~="icon"]')) el.remove();
    for (const frame of doc.querySelectorAll("iframe, object, embed"))
      for (const attr of ["src", "srcdoc", "data"]) frame.removeAttribute(attr);
    for (const video of doc.querySelectorAll("video, audio, video source, audio source")) video.removeAttribute("src");
    let text = `<!doctype html>
${doc.documentElement.outerHTML}`;
    for (const uri of new Set(text.match(BIG))) {
      const small = await toWebp(uri, 0.75);
      if (small.length < uri.length) text = text.replaceAll(uri, small);
    }
    return text;
  }

  // server/page/look.ts
  function left(clip, width, height) {
    const sides = /^inset\(([^)]*?)(?: round [^)]*)?\)/.exec(clip)?.[1].trim().split(/\s+/);
    if (!sides) return /^(circle|ellipse)\(0/.test(clip) ? 0 : 1;
    const [t, r = t, b = t, l = r] = sides;
    const share = (side, whole) => Math.max(0, Number.parseFloat(side) / (side.endsWith("%") ? 100 : whole) || 0);
    return Math.max(0, 1 - share(t, height) - share(b, height)) * Math.max(0, 1 - share(l, width) - share(r, width));
  }
  var pen;
  function rgba(colour) {
    pen ??= new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
    if (!pen) return [0, 0, 0, 0];
    pen.clearRect(0, 0, 1, 1);
    pen.fillStyle = colour;
    pen.fillRect(0, 0, 1, 1);
    return [...pen.getImageData(0, 0, 1, 1).data];
  }
  var luminance = (colour) => {
    const [r, g, b] = rgba(colour).map((v) => v <= 10 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  function alone(el) {
    let behind = "#fff";
    for (let e = el; e; e = e.parentElement) {
      const { backgroundColor, backgroundImage } = getComputedStyle(e);
      if (backgroundImage !== "none") return 21;
      if (rgba(backgroundColor)[3] < 128) continue;
      behind = backgroundColor;
      break;
    }
    const [a, b] = [luminance(getComputedStyle(el).color), luminance(behind)];
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  }
  var PLACES = ["translate", "scale", "rotate", "transform", "filter", "clip-path"];
  var look = (ids) => Object.fromEntries(
    ids.flatMap((id) => {
      const el = elementOf(document, id);
      if (!el) return [];
      const seen = { opacity: 1, blur: 0, shown: 1 };
      for (let e = el; e; e = e.parentElement) {
        const { opacity, filter, clipPath } = getComputedStyle(e);
        const { width, height } = e.getBoundingClientRect();
        seen.opacity *= Number(opacity);
        seen.blur = Math.max(seen.blur, Number(/blur\(([\d.]+)px\)/.exec(filter)?.[1] ?? 0));
        seen.shown = Math.min(seen.shown, left(clipPath, width, height));
      }
      const r = el.getBoundingClientRect();
      const own = PLACES.filter((p) => getComputedStyle(el).getPropertyValue(p) !== "none");
      return [[id, { ...seen, box: [r.left, r.top, r.width, r.height], alone: alone(el), own }]];
    })
  );

  // server/checks.ts
  var CLEAR = 3;
  function covers([x, y, width, height], [left2, top, w, h]) {
    const across = Math.min(x + width, left2 + w) - Math.max(x, left2);
    const down = Math.min(y + height, top + h) - Math.max(y, top);
    return across > 0 && down > 0 && across * down > w * h / 2;
  }
  var FLASH = 1e3 / 3;

  // server/page/outline.ts
  var HEADING = 'h1,h2,h3,[role="heading"]';
  var words = (el) => (el.innerText ?? "").replace(/\s+/g, " ").trim();
  var css = (el) => getComputedStyle(el);
  var up = (el) => el.parentElement ? [el, ...up(el.parentElement)] : [el];
  var contains = (a, b) => a !== b && a.contains(b);
  var DIALOG = 'dialog,[role="dialog"],[role="alertdialog"],[aria-modal="true"]';
  var holdsPage = (el) => el.querySelectorAll("*").length > document.body.querySelectorAll("*").length / 2;
  function lyingOver(el) {
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      if (e.matches(DIALOG)) return true;
      if (css(e).position !== "fixed") continue;
      const r = e.getBoundingClientRect();
      if ((r.top > 60 || r.height > 200) && !holdsPage(e)) return true;
    }
    return false;
  }
  var MOST_BELOW = 60;
  var MOST_ALSO = 16;
  function outline() {
    const W = innerWidth;
    const H = innerHeight;
    const box = (el) => el.getBoundingClientRect();
    const shown = (el) => {
      const r = box(el);
      return r.width > 12 && r.height > 8 && r.right > 8 && r.left < W - 8 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    };
    const cut = (el) => up(el).slice(1, -2).some((frame) => {
      const [a, b] = [box(el), box(frame)];
      const s = css(frame);
      return /hidden|clip/.test(s.overflowX) && (a.left >= b.right - 8 || a.right <= b.left + 8) || /hidden|clip/.test(s.overflowY) && (a.top >= b.bottom - 8 || a.bottom <= b.top + 8);
    });
    const first = (el) => box(el).top < H * 0.92 && box(el).bottom > 0 && shown(el);
    const every = (selector) => [...document.body.querySelectorAll(selector)];
    const all = (selector) => every(selector).filter(first);
    const size = (el) => Number.parseFloat(css(el).fontSize);
    const xywh = (el) => [box(el).left, box(el).top, box(el).width, box(el).height];
    const across = (a, b) => box(a).left < box(b).right && box(b).left < box(a).right;
    const menu = all('header,nav,[role="banner"],[role="navigation"]').find((el) => {
      const r = box(el);
      return r.top < 160 && r.height < 200 && r.width > W / 2;
    });
    const inMenu = (el) => !!el.closest('nav,[role="navigation"]') || !!menu && menu.contains(el);
    const free = (el) => !inMenu(el) && !lyingOver(el);
    const low = (el) => box(el).top >= H * 0.92 && shown(el) && !el.closest('footer,[role="contentinfo"]') && free(el);
    const textsOf = (list) => [
      ...new Set(
        list.flatMap((el) => {
          if (![...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim())) return [];
          let block = el;
          while (block && css(block).display === "inline") block = block.parentElement;
          return block && block !== document.body ? [block] : [];
        })
      )
    ].filter((el) => free(el) && !el.closest('[aria-hidden="true"]'));
    const texts = textsOf(all("*"));
    const biggest = (list) => list.filter((el) => words(el).length > 2).sort((a, b) => size(b) - size(a))[0];
    const whole = (el) => box(el).bottom <= H;
    const headline = biggest(all(HEADING).filter((el) => free(el) && whole(el))) ?? biggest(texts.filter((el) => size(el) >= 28 && whole(el)));
    const buttons = every('a,button,[role="button"],input[type="submit"]').filter((el) => shown(el) && box(el).bottom > 0 && box(el).top < H - 28).filter((el) => {
      const r = box(el);
      const s = css(el);
      const filled = [s, ...["::before", "::after"].map((part) => getComputedStyle(el, part))].some(
        (x) => x.content !== "none" && (x.backgroundImage !== "none" || !/^(transparent|rgba\(.*, 0\))$/.test(x.backgroundColor))
      );
      const says = words(el) || el.value || "";
      return (filled || Number.parseFloat(s.borderTopWidth) > 0) && r.height >= 28 && r.height <= 96 && r.width >= 56 && r.width <= 440 && says.length > 1 && says.length < 40 && free(el) && (!headline || Math.abs(r.top - box(headline).bottom) < 500 && r.top > box(headline).top);
    }).slice(0, 2);
    const pressed = (el) => buttons.some((b) => b.contains(el) || el.contains(b));
    const beside = headline ? texts.filter((el) => el !== headline && !headline.contains(el) && !pressed(el)) : [];
    const near = (low2, high, gap) => box(low2).top >= box(high).bottom - 6 && box(low2).top - box(high).bottom < gap;
    const kicker = headline ? beside.filter((el) => across(el, headline) && near(headline, el, 80) && size(el) < size(headline)).at(-1) : void 0;
    const under = (heading, list) => biggest(list.filter((el) => across(el, heading) && near(el, heading, 260) && words(el).length > 24));
    const intro = headline && under(headline, beside);
    const message = [headline, intro, kicker, ...buttons].filter((el) => el !== void 0);
    const abreast = (a, b) => Math.abs(box(a).top - box(b).top) < 8;
    const rows = (there) => every("*").flatMap((el) => {
      const kids = [...el.children].filter((k) => box(k).width >= 120 && box(k).height >= 80 && there(k) && !cut(k));
      const same = kids.filter(
        (k) => k.tagName === kids[0].tagName && Math.abs(box(k).width - box(kids[0]).width) < box(k).width * 0.06
      );
      const apart2 = new Set(same.filter((k) => abreast(k, same[0])).map((k) => Math.round(box(k).left / 20)));
      return apart2.size > 2 && free(el) ? [same.slice(0, 8)] : [];
    });
    const cards = rows(first).find((row) => !row.some((k) => message.some((m) => k.contains(m)))) ?? [];
    const seen = (el) => {
      const r = box(el);
      return Math.max(0, Math.min(r.right, W) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, H) - r.top);
    };
    const PICTURE = 'img,video,svg:not(svg svg),canvas,[style*="background-image"]';
    const framed = (el, others2) => {
      const frame = el.parentElement;
      if (!frame || frame === document.body || others2.some((o) => frame.contains(o))) return el;
      const [a, b] = [box(el), box(frame)];
      return Math.abs(a.width - b.width) < 6 && Math.abs(a.height - b.height) < 6 ? framed(frame, others2) : el;
    };
    const biggestPicture = all(PICTURE).filter((el) => free(el) && seen(el) > W * H * 0.08 && !message.some((m) => el.contains(m))).filter((el) => !cards.some((c) => c.contains(el) || el.contains(c))).sort((a, b) => seen(b) - seen(a))[0];
    const picture = biggestPicture && framed(biggestPicture, message);
    const known = [...message, ...cards, menu, picture].filter((el) => el !== void 0);
    const panel = (el) => {
      const s = css(el);
      const share = seen(el) / (W * H);
      return share > 0.03 && share < 0.5 && box(el).height < H * 1.2 && (s.borderTopLeftRadius !== "0px" || s.boxShadow !== "none");
    };
    const twin = ({ part, el }) => part === "picture" && !!picture && Math.abs(box(el).width - box(picture).width) < box(el).width * 0.06;
    const others = [
      ...all("input,textarea").flatMap((el) => box(el).width >= 120 ? [{ part: "field", el }] : []),
      ...all(PICTURE).map((el) => ({
        part: seen(el) > W * H * 0.02 ? "picture" : "drawing",
        el: framed(el, known)
      })),
      ...all("*").flatMap((el) => panel(el) ? [{ part: "panel", el }] : [])
    ].filter(({ el }) => seen(el) >= 1200 && free(el) && !known.some((k) => k.contains(el) || el.contains(k))).sort((a, b) => seen(b.el) - seen(a.el));
    const carries = (el) => [...message, ...headings].some((w) => !el.contains(w) && covers(xywh(el), xywh(w)) && alone(w) < CLEAR);
    const taken = (el) => {
      if (carries(el)) return ["translate", "scale", "rotate", "opacity", "filter", "clip-path"];
      const s = css(el);
      const r = box(el);
      const tight = r.left < r.width * 0.12 || W - r.right < r.width * 0.12;
      const own = {
        translate: s.translate !== "none",
        scale: tight || s.scale !== "none",
        rotate: tight || s.rotate !== "none",
        opacity: s.opacity !== "1",
        filter: s.filter !== "none",
        "clip-path": s.clipPath !== "none"
      };
      const list = Object.entries(own).flatMap(([property, used]) => used ? [property] : []);
      if (s.display === "inline") return [.../* @__PURE__ */ new Set([...list, "translate", "scale", "rotate", "clip-path"])];
      return [...el.querySelectorAll("*")].some((k) => css(k).position === "fixed") ? [.../* @__PURE__ */ new Set([...list, "translate", "scale", "rotate", "filter", "clip-path"])] : list;
    };
    const found = [
      ["headline", [headline]],
      ["button", buttons],
      ["intro", [intro]],
      ["kicker", [kicker]],
      ["menu", [menu && !lyingOver(menu) ? menu : void 0]],
      ["card", cards],
      ["picture", [picture]]
    ].flatMap(([part, els]) => els.flatMap((el) => el ? [{ part, el }] : []));
    const lowRows = rows(low);
    const headings = every(HEADING).filter((el) => size(el) >= 20 && words(el).length > 2 && low(el) && !el.closest('[aria-hidden="true"]')).slice(0, 12);
    const lowPictures = every(PICTURE).filter((el) => box(el).width * box(el).height > W * H * 0.08 && low(el) && !cut(el)).filter((el) => !headings.some((h) => el.contains(h))).map((el) => framed(el, [...headings, ...lowRows.flat()]));
    const below = [
      ...lowRows.flatMap(
        (row) => row.map((el) => ({
          part: "card",
          el,
          nth: row.filter((k) => abreast(k, el) && box(k).left < box(el).left).length
        }))
      ),
      ...headings.map((el) => ({ part: "heading", el })),
      ...lowPictures.map((el) => ({ part: "picture", el }))
    ].map((p) => ({ ...p, lower: true }));
    const apart = (list) => list.filter(({ el }, i) => !list.slice(0, i).some(({ el: e }) => e === el || contains(e, el) || contains(el, e)));
    const onTop = [
      ...apart(found),
      ...apart(others).slice(0, MOST_ALSO).map((p) => ({ ...p, also: twin(p) ? void 0 : true }))
    ];
    const kept = [
      ...onTop,
      ...apart(below).filter(({ el }) => !onTop.some(({ el: e }) => contains(e, el) || contains(el, e))).sort((a, b) => box(a.el).top - box(b.el).top).slice(0, MOST_BELOW)
    ];
    const animated = (el) => css(el).animationName !== "none";
    const area = (el) => box(el).width * box(el).height;
    const inside = (el) => [...el.querySelectorAll("*")].filter(animated).reduce((sum, k) => sum + area(k), 0) > area(el) * 0.2;
    const small = (el, lower = false) => (lower ? Math.min(box(el).width, W) * Math.min(box(el).height, H) : seen(el)) < W * H * 0.6;
    return kept.flatMap(({ part, el, nth, lower, also }) => {
      const id = el.getAttribute("data-studio-id");
      const r = box(el);
      if (!id) return [];
      return [
        {
          id,
          part,
          words: words(el).slice(0, 80) || el.getAttribute("alt") || void 0,
          box: [r.left, r.top, r.width, r.height].map(Math.round),
          taken: taken(el),
          moves: inside(el) || up(el).some((e) => small(e, lower) && animated(e)),
          nth,
          lower,
          also
        }
      ];
    });
  }

  // server/page/agent.ts
  var RETIME_ID = "studio-retimes";
  var layers = [];
  function scan() {
    layers = tagElements(document);
    return layers;
  }
  function asSent(source) {
    const sent = tagElements(new DOMParser().parseFromString(source, "text/html"));
    const now = scan();
    return sent.length === now.length && sent.every((l, i) => l.label === now[i].label && l.depth === now[i].depth);
  }
  function describe() {
    return layers.map((l) => ({
      ...l,
      animation: elementOf(document, l.id)?.checkVisibility() ? pageAnimation(document, l.id) : null
    }));
  }
  function apply(overrides, retimeCss) {
    injectStyles(document, overrides);
    let style = document.getElementById(RETIME_ID);
    if (!style) {
      style = document.createElement("style");
      style.id = RETIME_ID;
      document.head.append(style);
    }
    style.textContent = retimeCss;
    restart();
  }
  var timed = () => document.getAnimations().filter((a) => a.timeline === document.timeline);
  var videos = () => [...document.querySelectorAll("video")].filter((v) => v.autoplay);
  function restart() {
    for (const a of timed()) {
      a.cancel();
      a.play();
    }
    for (const v of videos()) v.play().catch(() => {
    });
  }
  function timeline() {
    const list = tracks(document, layers);
    return { tracks: list, end: list.reduce((m, t) => Math.max(m, trackEnd(t)), 0) };
  }
  function seek(ms) {
    for (const a of timed()) {
      a.pause();
      a.currentTime = ms;
    }
    for (const v of videos()) v.pause();
  }
  function tidy() {
    seek(6e4);
    const away = putAway();
    restart();
    return away;
  }
  var undo = [];
  function view(id, changed = []) {
    for (const back of undo.splice(0)) back();
    for (const c of changed) elementOf(document, c)?.closest(`[${AWAY}]`)?.removeAttribute(AWAY);
    const el = id === null ? null : elementOf(document, id);
    for (let e = el?.parentElement; e; e = e.parentElement) {
      const { scrollTop: top, scrollLeft: left2 } = e;
      const box = e;
      undo.push(() => box.scrollTo({ top, left: left2, behavior: "instant" }));
    }
    if (!el) return;
    el.scrollIntoView({ block: "start", behavior: "instant" });
    scrollBy({ top: -90, behavior: "instant" });
  }
  var ready = () => [...document.images].every((img) => {
    const r = img.getBoundingClientRect();
    return img.complete || !r.width || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth;
  });
  var onScreen = (ids) => ids.flatMap((id) => {
    const r = elementOf(document, id)?.getBoundingClientRect();
    return r && r.bottom > 0 && r.top < innerHeight ? [{ id, box: [r.left, r.top, r.width, r.height] }] : [];
  });
  function at(x, y) {
    const list = [];
    for (let el = document.elementFromPoint(x * innerWidth, y * innerHeight); el; el = el.parentElement) {
      const layer = layers.find((l) => l.id === el?.getAttribute("data-studio-id"));
      const { left: left2, top, width, height } = el.getBoundingClientRect();
      if (layer) list.push({ ...layer, box: [left2, top, width, height].map(Math.round) });
    }
    return list;
  }
  var where = (ids) => ids.flatMap((id) => {
    const el = elementOf(document, id);
    const words2 = (el?.innerText ?? "").replace(/\s+/g, " ").trim();
    return el ? [
      {
        id,
        top: el.getBoundingClientRect().top,
        words: words2.length > 60 ? `${words2.slice(0, 60).replace(/\s+\S*$/, "")}\u2026` : words2
      }
    ] : [];
  });
  function moving(ids) {
    const ours = [STYLE_ID, RETIME_ID].flatMap((id) => document.getElementById(id) ?? []);
    for (const style of ours) style.disabled = true;
    const list = ids.filter((id) => pageAnimation(document, id));
    for (const style of ours) style.disabled = false;
    return list;
  }
  function code(overrides, retimed, prefix) {
    const selectorOf2 = selectorIn(document);
    const selectors = Object.fromEntries([...Object.keys(overrides), ...retimed].map((id) => [id, selectorOf2(id)]));
    const own = moving(Object.keys(overrides));
    return {
      css: exportCss(overrides, selectorOf2, (id) => own.includes(id), prefix),
      script: scrollScript(onScroll(overrides).map(selectorOf2)),
      selectors
    };
  }
  function adopt(selectors) {
    return Object.entries(selectors).flatMap(([id, selector]) => {
      const found = document.querySelectorAll(selector);
      if (found.length !== 1) return [];
      found[0].setAttribute("data-studio-id", id);
      return [id];
    });
  }
  var plays = (ids) => Object.fromEntries(
    ids.map((id) => [id, (pageAnimation(document, id) ?? NONE).replace(/\b(studio|p[\da-f]{6})-/g, "")])
  );
  function sideways() {
    const { documentElement: html, body } = document;
    const { scrollWidth, clientWidth } = html;
    return scrollWidth > clientWidth + 1 && ![html, body].some((e) => /hidden|clip/.test(getComputedStyle(e).overflowX));
  }
  function resolve(selector) {
    const ids = /* @__PURE__ */ new Set();
    for (const el of document.querySelectorAll(selector)) {
      const id = idOf(el);
      if (id) ids.add(id);
    }
    return [...ids];
  }
  var supports = (prop, value) => CSS.supports(prop, value);
  var refused = (pairs) => pairs.filter(([prop, value]) => !CSS.supports(prop, value));
  async function pack(source, overrides, retimeCss) {
    const style = `<style id="keynetic-retime">${retimeCss}</style>`;
    const html = !retimeCss ? source : /<\/head>/i.test(source) ? source.replace(/<\/head>/i, () => `${style}</head>`) : style + source;
    return standaloneHtml(html, overrides, async (url) => {
      const r = await __keyneticFetch(url);
      const bytes = Uint8Array.from(atob(r.base64), (c) => c.charCodeAt(0));
      return new Response(r.status === 200 ? bytes : null, {
        status: r.status,
        headers: { "content-type": r.type }
      });
    });
  }
  globalThis.__keynetic = {
    scan,
    asSent,
    outline,
    describe,
    apply,
    restart,
    timeline,
    seek,
    tidy,
    view,
    ready,
    onScreen,
    at,
    look,
    where,
    code,
    adopt,
    plays,
    sideways,
    resolve,
    supports,
    refused,
    pack,
    fit,
    light
  };
})();
