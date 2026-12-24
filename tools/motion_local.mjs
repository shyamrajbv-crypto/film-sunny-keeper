// Local geometry check (no rendering): builds motion.json from story.js with the same ground() math as world.glsl,
// then run scripts/check_feet.py and scripts/check_camera.py on it.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const storyUrl = new URL('../film/story.js', import.meta.url);
const storyMod = await import(storyUrl.href + '?t=' + Date.now());
const words = JSON.parse(fs.readFileSync(new URL('../film/voice.words.json', import.meta.url)));
const smooth = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
export function ground(x, z) {
  let h = .50 + .045 * Math.sin(x * 1.7 + .4) * Math.cos(z * 1.3 - .2) + .022 * Math.sin(x * 3.3 + z * 2.6 + 1.);
  h = h + (.50 - h) * Math.exp(-((x - 1.50) ** 2 + (z - 1.32) ** 2) * 1.6);
  h = h + (.47 - h) * (.7 * Math.exp(-((x - 0.) ** 2 + (z - 2.6) ** 2) * .7));
  h = h + (-.9 - h) * smooth(2.95, 4.10, Math.hypot(x, z));
  return h;
}
const pose = storyMod.start(ground, words);
const n = Math.round(storyMod.length * storyMod.fps);
if (process.argv[2] === '--pose') {
  for (const ts of process.argv.slice(3)) {
    const t = parseFloat(ts), p = pose(t);
    console.log('t=' + t, JSON.stringify({ cam: p.cam.map(x => +x.toFixed(2)), look: p.look.map(x => +x.toFixed(2)), bodyPos: p.bodyPos.map(x => +x.toFixed(2)), headPos: p.headPos.map(x => +x.toFixed(2)), light: p.light.map(x => +x.toFixed(2)), face: p.face.map(x => +x.toFixed(2)), umbPos: p.umbPos.map(x => +x.toFixed(2)), lamp: +p.lamp.toFixed(2), glow: +p.glow.toFixed(2), rain: +p.rain.toFixed(2), storm: +p.storm.toFixed(2) }));
  }
} else {
  const frames = Array.from({ length: n }, (_, i) => { const p = pose(i / storyMod.fps); return { cam: p.cam, look: p.look, feet: p.feet }; });
  fs.writeFileSync(new URL('../renders/motion_local.json', import.meta.url), JSON.stringify({ fps: storyMod.fps, frames }));
  console.log('frames', n, 'length', storyMod.length, 's');
}
