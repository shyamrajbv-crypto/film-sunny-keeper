// audition.js: Step 3 (character audition) - Bolt alone in the studio, twelve checked poses on one page.
// Each frame number is one pose (fps = 1). It drives the same world.glsl (uStudio) as the film.
export const fps = 1, length = 12;

const D2R = Math.PI / 180;
const neutral = { handL: [.21, .06, .05], handR: [-.21, .06, .05], face: [.92, .04, .32, .72], gaze: [0, 0] };

// camera: az around Bolt (0 = front), d distance, h height, look target, lens
const beats = [
  { name: "front",      az: 0,    d: 3.15, h: 1.34, look: [0, 1.24, 0], lens: 3.0 },
  { name: "side",       az: 88,   d: 3.15, h: 1.34, look: [0, 1.24, 0], lens: 3.0 },
  { name: "back",       az: 180,  d: 3.15, h: 1.34, look: [0, 1.24, 0], lens: 3.0 },
  { name: "threeq",     az: -30,  d: 3.05, h: 1.34, look: [0, 1.24, 0], lens: 3.0, face: [.93, .02, .58, .82], handL: [.24, .12, .10] },
  { name: "look up",    az: -18,  d: 3.05, h: 1.32, look: [0, 1.26, 0], lens: 3.0, headPitch: -.46, gaze: [0, .30], face: [.95, 0, .42, .82], handL: [.22, .10, .08] },
  { name: "look down",  az: -18,  d: 3.05, h: 1.34, look: [0, 1.24, 0], lens: 3.0, headPitch: .44, gaze: [.04, -.30], face: [.84, .20, .10, .60], handL: [.20, .04, .08], handR: [-.20, .04, .08] },
  { name: "sad",        az: -16,  d: 3.05, h: 1.32, look: [0, 1.22, 0], lens: 3.05, headPitch: .34, gaze: [0, -.16], face: [.54, .78, 0, .26], handL: [.15, .02, .10], handR: [-.15, .02, .10], lean: .08, roll: -.04, heart: .42 },
  { name: "happy",      az: -16,  d: 3.05, h: 1.36, look: [0, 1.27, 0], lens: 3.0, headPitch: -.07, headRoll: .06, face: [.96, 0, .95, 1.0], handL: [.28, .35, .12], handR: [-.25, .17, .10], heart: 1.15 },
  { name: "turning",    az: -8,   d: 3.15, h: 1.34, look: [0, 1.24, 0], lens: 3.0, turn: 2.30, headYaw: -.72, headPitch: .02, face: [.9, .08, .34, .72], handL: [.23, .10, .06], handR: [-.23, .10, .06] },
  { name: "umbrella 1", az: -28,  d: 3.35, h: 1.42, look: [0, 1.32, 0], lens: 3.0, face: [.93, 0, .52, .82], handL: [.21, .07, .06], handR: [-.25, .16, .17], umb: 1, headPitch: -.04 },
  { name: "umbrella 2", az: 62,   d: 3.35, h: 1.42, look: [0, 1.32, 0], lens: 3.0, face: [.93, 0, .52, .82], handL: [.21, .07, .06], handR: [-.25, .16, .17], umb: 1, headPitch: -.04 },
  { name: "grip close", az: -52,  d: 1.05, h: 1.02, look: [-.19, .99, .13], lens: 3.1, face: [.92, .02, .45, .78], handL: [.21, .06, .05], handR: [-.25, .16, .17], umb: 1, close: true },
];

function turned(turn, lean, roll) {
  const [a, b, c, d, e, f] = [Math.sin(turn), Math.cos(turn), Math.sin(lean), Math.cos(lean), Math.sin(roll), Math.cos(roll)];
  return [b * f + a * c * e, d * e, -a * f + b * c * e, -b * e + a * c * f, d * f, a * e + b * c * f, a * d, -c, b * d];
}
const times = (M, v) => [0, 1, 2].map(i => M[i] * v[0] + M[i + 3] * v[1] + M[i + 6] * v[2]);
const plus = (a, b) => a.map((x, i) => x + b[i]);

export function start(ground, words) {
  return function pose(t) {
    const b = beats[Math.max(0, Math.min(beats.length - 1, Math.round(t)))];
    const P = { ...neutral, ...b };
    const turn = P.turn || 0, lean = P.lean ?? .025, roll = P.roll ?? 0;
    const bodyPos = [0, .762, 0];
    const body = turned(turn, lean, roll);
    const headPos = plus(bodyPos, times(body, [0, .50, 0]));
    const head = turned(turn + (P.headYaw || 0), P.headPitch || .03, P.headRoll || 0);
    const handL = plus(bodyPos, times(body, P.handL)), handR = plus(bodyPos, times(body, P.handR));
    const ft = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    const footL = plus(bodyPos, [.105, -.250, .03]), footR = plus(bodyPos, [-.105, -.250, -.03]);

    // studio camera around Bolt, key light three-quarter from camera-left and above
    const a = P.az * D2R;
    const cam = P.close ? plus([-0.19, 0.99, 0.13], [P.d * Math.sin(a), P.h - 0.99, P.d * Math.cos(a)]) : [P.d * Math.sin(a), P.h, P.d * Math.cos(a)];
    const look = P.look;
    const ka = (P.az - 38) * D2R;
    const key = [2.75 * Math.sin(ka), 2.45, 2.75 * Math.cos(ka)];

    // the umbrella, closed, held upright in his right hand
    const umbPos = P.umb ? plus(handR, times(body, [0, -.015, 0])) : [0, -50, 0];
    const umbM = turned(turn + .14, .10, -.10);
    const focus = Math.hypot(headPos[0] - cam[0], headPos[1] - cam[1], headPos[2] - cam[2]) - (P.close ? .1 : .05);

    return {
      studio: 1, time: 0, cam, look, lens: P.lens, blur: .018, focus: P.close ? 1.05 : focus, expose: 1.38,
      glow: 1.45, lamp: 0, storm: 0, rain: 0, flash: 0, bloom: 1, droop: 0, umbOpen: 0, heart: P.heart ?? .85, soak: 0, water: 0, flame: 0,
      flamePos: key, light: key,
      umbPos, umbM,
      bodyPos, body, headPos, head, handL, handR, footL, footR, footLTurn: ft, footRTurn: ft,
      face: P.face, gaze: P.gaze,
    };
  };
}
