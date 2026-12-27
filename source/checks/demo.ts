import { SAMPLES } from '../engine/index.ts';

/** The product page of the samples as it would be if nothing on it moved. The README shows it, and measures with it. */
export const STILL = SAMPLES[0].html
  .replace(
    /\.meter:nth-child\(2\).+/,
    '.meter:nth-child(1){height:58%}.meter:nth-child(2){height:84%}.meter:nth-child(3){height:34%}.meter:nth-child(4){height:70%}'
  )
  .replace(/;animation:[^;}]+/g, '')
  .replace(/@keyframes .+\n/g, '');

/** A moment for it, as an agent would write one. */
export const MOMENT = {
  idea: 'The recorder hears a whisper and then a slammed door: its lamp is pressed, and the four meters creep up, jump and settle.',
  steps: [
    {
      targets: ['.rec'],
      keyframes:
        '0% { scale: 1 } 35% { scale: .8; box-shadow: 0 0 0 6px #23262c, 0 0 0 7px #e8562a00 } 60% { scale: 1.06; box-shadow: 0 0 0 6px #23262c, 0 0 0 18px #e8562a55 } 100% { scale: 1; box-shadow: 0 0 0 6px #23262c, 0 0 0 26px #e8562a00 }',
      duration: 620,
      easing: 'ease-out'
    },
    {
      targets: ['.knob'],
      keyframes: 'from { rotate: -150deg }',
      duration: 520,
      delay: 160,
      easing: 'cubic-bezier(.34,1.4,.64,1)'
    },
    {
      targets: ['.meter'],
      keyframes:
        '0% { transform: scaleY(.05) } 22% { transform: scaleY(.16) } 38% { transform: scaleY(.09) } 58% { transform: scaleY(1.16) } 78% { transform: scaleY(.88) } 100% { transform: scaleY(1) }',
      duration: 780,
      delay: 180,
      stagger: 45,
      easing: 'ease-in-out'
    }
  ]
};
