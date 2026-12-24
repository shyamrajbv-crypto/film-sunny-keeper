// light.js: Step 4 (light on / off) - the same three film stills twice: warm light on (even frames) and off (odd frames).
import * as story from "./story.js";
export const fps = 1, length = 6;
const moments = [8.8, 39.55, 48.95];          // watering Sunny / the lamp just caught / the golden bloom
export function start(ground, words) {
  const base = story.start(ground, words);
  return t => {
    const i = Math.max(0, Math.min(5, Math.round(t))), on = i % 2 === 0, tm = moments[i >> 1];
    const p = base(tm);
    if (!on) { p.glow = .035; p.lamp = 0; p.bloom = .6; p.time = tm; }
    p.time = tm;
    return p;
  };
}
