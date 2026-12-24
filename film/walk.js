// walk.js: Step 5 (walk check) - the real film pose, with a low, close tracking camera on Bolt's feet for the first steps.
import * as story from "./story.js";
export const fps = story.fps, length = story.length;
export function start(ground, words) {
  const base = story.start(ground, words);
  return t => {
    const p = base(t);
    const mid = [0, 1, 2].map(k => (p.footL[k] + p.footR[k]) / 2);
    p.cam = [mid[0] + .10, mid[1] + .27, mid[2] + 1.50];
    p.look = [mid[0] + .06, mid[1] + .18, mid[2]];
    p.lens = 3.2; p.blur = .022;
    p.focus = Math.hypot(p.cam[0] - mid[0], p.cam[1] - mid[1], p.cam[2] - mid[2]) - .05;
    return p;
  };
}
