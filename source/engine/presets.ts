/**
 * Every preset's keyframes. They move with `translate`, `scale` and `rotate` instead of `transform`, so an
 * element keeps a transform of its own. Each property says where it starts and where it ends.
 */
export const PRESETS: Record<string, string> = {
  fadeIn: 'from{opacity:0}to{opacity:1}',
  slideUp: 'from{opacity:0;translate:0 24px}to{opacity:1;translate:0 0}',
  slideDown: 'from{opacity:0;translate:0 -24px}to{opacity:1;translate:0 0}',
  slideLeft: 'from{opacity:0;translate:24px 0}to{opacity:1;translate:0 0}',
  slideRight: 'from{opacity:0;translate:-24px 0}to{opacity:1;translate:0 0}',
  zoomIn: 'from{opacity:0;scale:.6}to{opacity:1;scale:1}',
  pop: '0%{scale:0}70%{scale:1.08}100%{scale:1}',
  settle: 'from{opacity:0;scale:1.3}to{opacity:1;scale:1}',
  blurIn: 'from{opacity:0;filter:blur(16px)}to{opacity:1;filter:blur(0px)}',
  elastic: '0%{scale:0}40%{scale:1.22}60%{scale:.9}78%{scale:1.05}90%{scale:.98}100%{scale:1}',
  bounceIn:
    '0%{opacity:0;translate:0 -80px}30%{opacity:1}45%{translate:0 0}62%{translate:0 -20px}78%{translate:0 0}89%{translate:0 -5px}100%{opacity:1;translate:0 0}',
  swingIn:
    '0%{opacity:0;rotate:-28deg}30%{opacity:1}45%{rotate:14deg}70%{rotate:-7deg}87%{rotate:3deg}100%{opacity:1;rotate:0deg}',
  rollIn: 'from{opacity:0;translate:-120px 0;rotate:-180deg}to{opacity:1;translate:0 0;rotate:0deg}',
  flipIn: '0%{opacity:0;rotate:x 90deg}55%{opacity:1;rotate:x -14deg}100%{opacity:1;rotate:x 0deg}',
  unfold: 'from{scale:0 1}to{scale:1 1}',
  wipeIn: 'from{clip-path:inset(-20% 100% -20% -20%)}to{clip-path:inset(-20% -20% -20% -20%)}',

  fadeOut: 'from{opacity:1}to{opacity:0}',
  sink: 'from{opacity:1;translate:0 0}to{opacity:0;translate:0 24px}',
  flyUp: 'from{opacity:1;translate:0 0}to{opacity:0;translate:0 -24px}',
  exitLeft: 'from{opacity:1;translate:0 0}to{opacity:0;translate:-24px 0}',
  exitRight: 'from{opacity:1;translate:0 0}to{opacity:0;translate:24px 0}',
  shrink: 'from{opacity:1;scale:1}to{opacity:0;scale:.6}',
  popOut: '0%{scale:1}30%{scale:1.08}100%{scale:0}',
  blurOut: 'from{opacity:1;filter:blur(0px)}to{opacity:0;filter:blur(16px)}',
  flipOut: '0%{opacity:1;rotate:x 0deg}45%{opacity:1;rotate:x -14deg}100%{opacity:0;rotate:x 90deg}',
  wipeOut: 'from{clip-path:inset(-20% -20% -20% -20%)}to{clip-path:inset(-20% -20% -20% 100%)}',

  bounce:
    '0%{translate:0 0}20%{translate:0 0}40%{translate:0 -18px}53%{translate:0 0}70%{translate:0 -9px}80%{translate:0 0}90%{translate:0 -3px}100%{translate:0 0}',
  shake:
    '0%{translate:0 0}20%{translate:-6px 0}40%{translate:6px 0}60%{translate:-6px 0}80%{translate:6px 0}100%{translate:0 0}',
  wobble:
    '0%{translate:0 0;rotate:0deg}20%{translate:-14px 0;rotate:-5deg}40%{translate:10px 0;rotate:4deg}60%{translate:-6px 0;rotate:-3deg}80%{translate:3px 0;rotate:1deg}100%{translate:0 0;rotate:0deg}',
  jello:
    '0%{scale:1 1}25%{scale:1.18 .84}42%{scale:.86 1.14}58%{scale:1.1 .92}72%{scale:.96 1.04}86%{scale:1.02 .98}100%{scale:1 1}',
  tada: '0%{scale:1;rotate:0deg}15%{scale:.92;rotate:-4deg}35%{scale:1.1;rotate:4deg}50%{scale:1.1;rotate:-4deg}65%{scale:1.1;rotate:4deg}80%{scale:1.1;rotate:-4deg}100%{scale:1;rotate:0deg}',
  heartbeat: '0%{scale:1}14%{scale:1.12}28%{scale:1}42%{scale:1.12}70%{scale:1}100%{scale:1}',
  nod: '0%{rotate:x 0deg}30%{rotate:x 28deg}60%{rotate:x -10deg}100%{rotate:x 0deg}',
  flash: '0%{opacity:1}25%{opacity:.15}50%{opacity:1}75%{opacity:.15}100%{opacity:1}',

  pulse: '0%{scale:1}50%{scale:1.06}100%{scale:1}',
  float: '0%{translate:0 0}50%{translate:0 -8px}100%{translate:0 0}',
  spin: 'from{rotate:0deg}to{rotate:360deg}',
  sway: '0%{rotate:-4deg}50%{rotate:4deg}100%{rotate:-4deg}',
  breathe: '0%{opacity:.7;scale:.97}50%{opacity:1;scale:1.03}100%{opacity:.7;scale:.97}',
  glow: '0%{filter:drop-shadow(0 0 0px currentcolor)}50%{filter:drop-shadow(0 0 12px currentcolor)}100%{filter:drop-shadow(0 0 0px currentcolor)}',
  orbit:
    '0%{translate:0 -8px}12.5%{translate:5.7px -5.7px}25%{translate:8px 0}37.5%{translate:5.7px 5.7px}50%{translate:0 8px}62.5%{translate:-5.7px 5.7px}75%{translate:-8px 0}87.5%{translate:-5.7px -5.7px}100%{translate:0 -8px}',
  drift:
    '0%{translate:0 0;rotate:0deg}25%{translate:7px -6px;rotate:1.5deg}50%{translate:-3px -11px;rotate:-1deg}75%{translate:-8px -4px;rotate:-2deg}100%{translate:0 0;rotate:0deg}',
  blink: '0%{opacity:1}50%{opacity:0}100%{opacity:1}',
  rainbow: 'from{filter:hue-rotate(0deg)}to{filter:hue-rotate(360deg)}'
};

export const PRESET_NAMES = Object.keys(PRESETS);

const GENTLE = 'cubic-bezier(.65,0,.35,1)';

interface PresetInfo {
  label: string;
  kind: 'entrance' | 'exit' | 'attention' | 'loop';
  /** What it looks best at, where that isn't the usual length and feel. */
  duration?: number;
  easing?: string;
}

/** Plain names for the presets, and what they're for. */
export const PRESET_INFO: Record<string, PresetInfo> = {
  fadeIn: { label: 'Fade in', kind: 'entrance' },
  slideUp: { label: 'Rise', kind: 'entrance' },
  slideDown: { label: 'Drop', kind: 'entrance' },
  slideLeft: { label: 'From right', kind: 'entrance' },
  slideRight: { label: 'From left', kind: 'entrance' },
  zoomIn: { label: 'Grow', kind: 'entrance' },
  pop: { label: 'Pop', kind: 'entrance' },
  settle: { label: 'Settle', kind: 'entrance' },
  blurIn: { label: 'Blur in', kind: 'entrance', duration: 800 },
  elastic: { label: 'Elastic', kind: 'entrance', duration: 1000, easing: GENTLE },
  bounceIn: { label: 'Bounce in', kind: 'entrance', duration: 1000, easing: GENTLE },
  swingIn: { label: 'Swing in', kind: 'entrance', duration: 1000, easing: GENTLE },
  rollIn: { label: 'Roll in', kind: 'entrance', duration: 900 },
  flipIn: { label: 'Flip in', kind: 'entrance', duration: 700 },
  unfold: { label: 'Unfold', kind: 'entrance' },
  wipeIn: { label: 'Wipe in', kind: 'entrance', duration: 900 },

  fadeOut: { label: 'Fade out', kind: 'exit' },
  sink: { label: 'Sink', kind: 'exit' },
  flyUp: { label: 'Fly up', kind: 'exit' },
  exitLeft: { label: 'To left', kind: 'exit' },
  exitRight: { label: 'To right', kind: 'exit' },
  shrink: { label: 'Shrink', kind: 'exit' },
  popOut: { label: 'Pop out', kind: 'exit' },
  blurOut: { label: 'Blur out', kind: 'exit', duration: 800 },
  flipOut: { label: 'Flip out', kind: 'exit', duration: 700 },
  wipeOut: { label: 'Wipe out', kind: 'exit', duration: 900 },

  bounce: { label: 'Bounce', kind: 'attention', duration: 1000 },
  shake: { label: 'Shake', kind: 'attention' },
  wobble: { label: 'Wobble', kind: 'attention', duration: 900, easing: GENTLE },
  jello: { label: 'Jello', kind: 'attention', duration: 900, easing: GENTLE },
  tada: { label: 'Tada', kind: 'attention', duration: 900 },
  heartbeat: { label: 'Heartbeat', kind: 'attention', duration: 1200, easing: GENTLE },
  nod: { label: 'Nod', kind: 'attention', duration: 700, easing: GENTLE },
  flash: { label: 'Flash', kind: 'attention', duration: 900, easing: GENTLE },

  pulse: { label: 'Pulse', kind: 'loop', duration: 1600, easing: GENTLE },
  float: { label: 'Float', kind: 'loop', duration: 2600, easing: GENTLE },
  spin: { label: 'Spin', kind: 'loop', duration: 3000, easing: 'linear' },
  sway: { label: 'Sway', kind: 'loop', duration: 2600, easing: GENTLE },
  breathe: { label: 'Breathe', kind: 'loop', duration: 3000, easing: GENTLE },
  glow: { label: 'Glow', kind: 'loop', duration: 2200, easing: GENTLE },
  orbit: { label: 'Orbit', kind: 'loop', duration: 3000, easing: 'linear' },
  drift: { label: 'Drift', kind: 'loop', duration: 6000, easing: GENTLE },
  blink: { label: 'Blink', kind: 'loop', duration: 1200, easing: GENTLE },
  rainbow: { label: 'Rainbow', kind: 'loop', duration: 4000, easing: 'linear' }
};
