/**
 * Sample pages. Realistic briefs a motion designer gets, drawn entirely in HTML/CSS, with their
 * own entrance and loop animations to retime. Brands are fictional. Only their fonts come from outside (Google Fonts),
 * and without a connection the computer's own stand in.
 */
export interface Sample {
  id: string;
  label: string;
  hint: string;
  /** The viewport the page is designed for, which it opens in. */
  viewport: string;
  file: string;
  html: string;
}

const LAUNCH = `<!doctype html>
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

const AD = `<!doctype html>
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
<div class="ad"><div class="sun"></div><span class="logo">AERIS</span><h1 class="offer">Lisbon to Kyoto,<br>direct.</h1><div class="route"></div><span class="plane"></span><span class="city from">LIS</span><span class="city to">KIX</span><p class="price">From<b>€689 return</b></p><button class="cta">Book now</button></div>
</body></html>`;

const ONBOARD = `<!doctype html>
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
<div class="art"><div class="card c1"><b>Groceries, shared</b><span>€ 412.60</span></div><div class="card c2"><b>Personal</b><span>€ 1 280.00</span></div><span class="chip">Split with Ana</span></div>
<section class="copy"><h1>Split a bill without the maths.</h1><p>Add who was there and Fold works out who owes what, down to the cent.</p></section>
<button class="next">Continue</button>
</body></html>`;

export const SAMPLES: Sample[] = [
  {
    id: 'launch',
    label: 'Product launch page',
    hint: 'Hero with staggered copy and a looping device',
    viewport: '1280x720',
    file: 'marlow-m1.html',
    html: LAUNCH
  },
  {
    id: 'ad',
    label: 'Display ad, 300×250',
    hint: 'A timed banner with a route that draws on',
    viewport: '300x250',
    file: 'aeris-300x250.html',
    html: AD
  },
  {
    id: 'onboarding',
    label: 'App onboarding screen',
    hint: 'Mobile step with cards dealt onto the screen',
    viewport: '375x667',
    file: 'fold-onboarding.html',
    html: ONBOARD
  }
];
