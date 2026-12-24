// story.js: WHAT MOVES, WHEN AND HOW MUCH. How it looks is in world.glsl.
// One Umbrella: Bolt, the little lighthouse keeper, has one flower, Sunny, and one red umbrella.
// A storm comes. He has to choose: shelter the flower, or climb up and relight the lamp. He does both,
// and pays for it with his own dry metal. Then Sunny turns her light on him.
// start() plans the film once. It returns pose(t): every number of the picture at second t, always the same.

export const fps = 24, length = 52.4;

export function start(ground, words) {
  const W = (name, d) => word(words, name, d);           // every action sits on its word (or a fallback if no voice)
  const Wn = (name, n, d) => { const a = words.filter(w => w.w.toLowerCase().replace(/[^\p{L}\p{N}']/gu, "") == name); return a[n - 1]?.s ?? d; };

  // ---- the words the actions sit on (words said more than once use their count) ----
  const tStorm = W("storm", 12.8);                       // "Then, one night, the storm came."
  const tFlick = W("flickered", 18.29), tDark = W("dark", 19.41);
  const tClimb = W("climb", 24.54);
  const tLookFlower = Wn("flower", 2, 28.0), tLookSea = Wn("dark", 2, 29.48);
  const tTuck = W("tucked", 31.57), tUnder = Wn("umbrella", 2, 32.48), tClimbed = W("climbed", 33.52), tRain = Wn("rain", 2, 34.2);
  const tWind = W("wind", 35.98), tMatch = W("match", 37.26), tShook = W("shook", 37.49), tCaught = W("caught", 39.04);
  const tBelow = W("below", 40.87), tSafe = W("safe", 42.13);
  const tSoaked = W("soaked", 45.27), tSunny2 = Wn("sunny", 5, 47.17), tGolden = W("golden", 48.01), tSmiled = W("smiled", 50.04);

  // ---- places on the rock ----
  const S0 = [0.02, 1.66], S1 = [1.06, 1.58], S2 = [0.84, 1.08], S3 = [1.34, 0.25], S4 = [0.25, -1.45];
  const S5 = [-0.95, -1.15], S5b = [-1.42, 0.35], S6 = [0.97, 1.72];
  const G = (x, z) => [x, ground(x, z) + .012, z];
  const off = (a, b, frac, side, w = .092) => {           // a point along the line a->b, shifted to his left (+) or right (-)
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
    const x = a[0] + dx * frac + uz * w * side, z = a[1] + dz * frac - ux * w * side;
    return [x, z];
  };
  const dirTurn = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);

  // ---- 2. FEET: every footstep first. Which foot, lift, land, where. Left = 0, right = 1. ----
  const sw0 = dirTurn(S0, S1), d1 = [[S0, S1, sw0], [S1, S2, dirTurn(S1, S2)], [S2, S1, dirTurn(S2, S1)], [S1, S3, dirTurn(S1, S3)], [S3, S4, dirTurn(S3, S4)],
                                    [S5, S5b, dirTurn(S5, S5b)], [S5b, S6, dirTurn(S5b, S6)]];
  const stepList = [
    // opening: door -> Sunny (4 steps, 1.05 .. 2.72)
    { k: 0, lift: 1.05, land: 1.55, to: off(S0, S1, .32, 1) },
    { k: 1, lift: 1.62, land: 2.12, to: off(S0, S1, .66, -1) },
    { k: 0, lift: 2.20, land: 2.74, to: off(S0, S1, 1.00, 1) },
    // to the umbrella (31.48 .. 32.16)
    { k: 1, lift: 31.48, land: 31.80, to: off(S1, S2, 1.00, -1) },
    { k: 0, lift: 31.82, land: 32.14, to: off(S1, S2, 1.00, 1) },
    // back to Sunny with the umbrella (32.42 .. 33.26)
    { k: 1, lift: 32.42, land: 32.68, to: off(S2, S1, .55, -1) },
    { k: 0, lift: 32.72, land: 33.00, to: off(S2, S1, 1.00, 1) },
    { k: 1, lift: 33.04, land: 33.28, to: off(S2, S1, 1.00, -1) },
    // around the lighthouse, into the rain (33.48 .. 36.05)
    { k: 0, lift: 33.48, land: 33.86, to: off(S1, S3, .40, 1) },
    { k: 1, lift: 33.94, land: 34.32, to: off(S1, S3, .80, -1) },
    { k: 0, lift: 34.40, land: 34.78, to: off(S1, S3, 1.00, 1) },
    { k: 1, lift: 34.86, land: 35.22, to: off(S3, S4, .45, -1) },
    { k: 0, lift: 35.30, land: 35.66, to: off(S3, S4, .85, 1) },
    { k: 1, lift: 35.74, land: 36.05, to: off(S3, S4, 1.00, -1) },
    // back down, soaked, around the tower to Sunny (44.34 .. 48.2)
    { k: 0, lift: 44.34, land: 44.78, to: off(S5, S5b, .30, 1) },
    { k: 1, lift: 44.90, land: 45.36, to: off(S5, S5b, .62, -1) },
    { k: 0, lift: 45.48, land: 45.96, to: off(S5, S5b, 1.00, 1) },
    { k: 1, lift: 46.08, land: 46.54, to: off(S5b, S6, .48, -1) },
    { k: 0, lift: 46.62, land: 47.10, to: off(S5b, S6, .82, 1) },
    { k: 1, lift: 47.18, land: 47.72, to: off(S5b, S6, 1.00, -1) },
    { k: 0, lift: 47.82, land: 48.20, to: off(S5b, S6, 1.00, 1) },
  ];
  const steps = stepList.map(s => ({ ...s, p: G(s.to[0], s.to[1]) }));

  // Feet work: planted = locked at one point. The heel lifts before a foot leaves; the swing ends flat.
  const init = [G(off(S0, S1, 0, 1)[0], off(S0, S1, 0, 1)[1]), G(off(S0, S1, 0, -1)[0], off(S0, S1, 0, -1)[1])];
  const own = [[], []]; steps.forEach(s => own[s.k].push(s));
  function foot(k, t) {
    let p = init[k], roll = 0;
    for (const s of own[k]) {
      if (t >= s.land) { p = s.p; continue; }
      roll = .7 * ease(t, s.lift - .12, s.lift);
      if (t <= s.lift) break;
      const x = (t - s.lift) / (s.land - s.lift), e = ease(x, 0, 1), up = Math.sin(Math.PI * x) * (.045 + .13 * Math.hypot(s.p[0] - p[0], s.p[2] - p[2]));
      return { down: false, roll: .7 * (1 - ease(x, 0, .6)) - .3 * ease(x, .4, .75) * (1 - ease(x, .85, 1)),
               p: [p[0] + (s.p[0] - p[0]) * e, p[1] + (s.p[1] - p[1]) * e + up, p[2] + (s.p[2] - p[2]) * e] };
    }
    return { down: true, roll, p };
  }
  const beat = (t, at) => steps.reduce((s, st, i) => s + at(st.lift, st.land, i), 0);
  const drop = t => beat(t, (lift, land) => bump((t - land - .09) / .085));        // hips lowest ~.09 s after a foot lands
  const sway = t => beat(t, (lift, land, i) => (i % 2 ? 1 : -1) * bump((t - (lift + land) / 2) / .15));
  const midRaw = t => { const a = foot(0, t), b = foot(1, t); return [(a.p[0] + b.p[0]) / 2, Math.min(a.p[1], b.p[1]), (a.p[2] + b.p[2]) / 2]; };
  const midLate = late(midRaw, 0, .26);

  // ---- a body that walks the steps, and is on top of the lighthouse for the climb ----
  const topOn = t => t > 35.55 && t < 44.25;              // out of sight behind the tower while this switches
  const nearSwitch = t => Math.abs(t - 35.55) < .055 || Math.abs(t - 44.25) < .055;   // one frame where the hidden pose changes
  const BG = [0.67, 4.272 + .26, 0.58];                   // on the gallery, hip height
  const bTurnBG = Math.atan2(-0.67, -0.58);
  const turnKey = [
    [0, sw0], [31.42, sw0], [31.62, dirTurn(S1, S2)], [32.24, dirTurn(S1, S2)], [32.44, dirTurn(S2, S1)], [33.30, dirTurn(S2, S1)],
    [33.52, dirTurn(S1, S3)], [34.70, dirTurn(S1, S3)], [34.90, dirTurn(S3, S4)], [36.0, dirTurn(S3, S4)],
    [44.20, dirTurn(S5, S5b)], [46.0, dirTurn(S5, S5b)], [46.15, dirTurn(S5b, S6)], [52.4, dirTurn(S5b, S6) - .12]];
  const turnWalk = t => mix(t, turnKey);
  const turnTop = t => bTurnBG + .10 * Math.sin((t - 36.) * 1.1);

  // ---- 3. THE LAMP, THE STORM, THE FLOWER ----
  const lampOff = t => t < tFlick ? 1 : (t < tDark ? (noise(t * 17) > .42 && noise(t * 5.3 + 2) > .32 ? .95 : .12) : 0);
  const lamp = t => {
    if (t < tFlick) return 1;
    if (t < tDark) return .06 + .9 * (noise(t * 19) > .42 && noise(t * 6.1 + 2) > .34 ? 1 : 0);
    if (t < tCaught) return 0;
    if (t < tCaught + .12) return 1.55;
    return 1 + .45 * Math.exp(-(t - tCaught - .12) * 2.2);
  };
  const storm = t => mix(t, [[0, 0], [tStorm - .7, 0], [tStorm + 1.5, 1], [tSafe, 1], [tSmiled, .72], [length, .6]]);
  const rain = t => mix(t, [[0, 0], [tStorm - .3, 0], [tStorm + 1.2, .55], [14.6, 1], [tSafe, 1], [tSmiled, .5], [length, .42]]);
  const flash = t => bump((t - 16.45) / .07) * .9 + bump((t - 16.72) / .09) * .55 + bump((t - 36.35) / .07) * .8 + bump((t - 36.62) / .1) * .45 + bump((t - 46.1) / .07) * .35;
  const umbrellaOpen = t => ease(t, tUnder - .04, tUnder + .44);
  // Sunny: open, glowing; the storm beats her down; the umbrella saves her; at the end she turns to Bolt
  const sunnyDroop = t => mix(t, [[0, 0], [13.4, 0], [16.2, .42], [tUnder + .25, .52], [tUnder + .75, .04], [length, 0]]);
  const sunnyGlow = t => mix(t, [[0, .95], [5.8, .95], [6.5, 1.05], [8.0, 1.0], [9.4, 1.12], [13.5, 1.0], [17.2, .52], [tUnder + .3, .46],
                                  [tUnder + .85, 1.0], [tSunny2, 1.05], [tGolden + .2, 1.65], [length, 1.55]]);
  const sunnyBloom = t => mix(t, [[0, .78], [8.0, .8], [9.45, 1.0], [13.6, .92], [16.5, .5], [tUnder + .25, .4], [tUnder + .9, 1.0], [length, 1.0]]);
  const FC = [1.52, .50 + .615, 1.30];                    // blossom centre when upright
  // blossom heads: beaten toward +x by the storm, then turns toward Bolt at the end
  const sunnyPos = t => {
    const d = sunnyDroop(t), lean = ease(t, tSunny2 + .05, tGolden + .55);
    return [FC[0] + .20 * d - .17 * lean, FC[1] - .16 * d - .07 * lean + .02 * Math.sin(t * 1.3) * d, FC[2] + .03 * d - .10 * lean];
  };

  // ---- the umbrella: idle by the door, then carried, opened, planted over Sunny ----
  const U0 = [0.90, ground(0.90, 0.86), 0.86];
  const U1 = [1.22, ground(1.22, 1.62), 1.62];
  const umbIdle = { p: U0, turn: .80, lean: -.34, roll: 0 };
  const umbPlant = { p: U1, turn: 2.39, lean: .338, roll: .05 };
  const umbCarry = { p: [0.98, ground(0.98, 1.46) + .16, 1.34], turn: 1.9, lean: .25, roll: -.15 };
  function umbState(t) {
    if (t < tUnder - .42) return umbIdle;
    if (t < tUnder + .58) {
      const k = ease(t, tUnder - .42, tUnder + .58), a = umbIdle, b = umbCarry, c = umbPlant;
      // arc: idle -> carry -> plant
      const p = [0, 1, 2].map(i => a.p[i] * (1 - k) * (1 - k) + 2 * b.p[i] * k * (1 - k) + c.p[i] * k * k + Math.sin(Math.PI * k) * (i == 1 ? .10 : 0));
      return { p, turn: a.turn + near(b.turn - a.turn) * k + near(c.turn - b.turn) * k * k, lean: a.lean + (b.lean - a.lean) * Math.sin(Math.PI * k) * .8 + (c.lean - a.lean) * k * k, roll: b.roll * Math.sin(Math.PI * k) + c.roll * k * k };
    }
    return umbPlant;
  }

  // ---- 4. BOLT'S ACTING: where he looks, how he leans, his face, his hands ----
  const LAMP = [0, 4.86, 0], UMB = [0.9, ground(0.9, 0.86) + .85, 0.86], SEA = [-1.4, .5, -11];
  const Fl = [1.52, 1.12, 1.30];
  const lookAt = t => mix(t, [
    [0, [1.0, .9, 1.3]], [3.0, Fl], [5.6, Fl], [6.25, LAMP], [7.35, LAMP], [7.9, Fl], [9.8, Fl],
    [12.6, [0.3, 3.0, -1.5]], [14.6, Fl], [17.6, LAMP], [20.6, LAMP],
    [21.9, UMB], [22.6, [0.95, .9, 1.0]], [23.1, Fl], [24.3, Fl], [24.8, LAMP], [26.4, LAMP], [27.2, Fl],
    [tLookFlower, Fl], [29.0, Fl], [tLookSea + .15, [-1.6, .55, -11]], [30.5, [-1.6, .55, -11]], [31.2, Fl],
    [tTuck + .1, Fl], [31.9, [0.86, .95, .95]], [32.5, [0.86, .95, .95]], [33.0, [1.35, 1.0, 1.35]], [33.5, [1.35, 1.0, 1.35]],
    [36.0, LAMP], [39.4, LAMP], [40.6, [0.4, 4.2, 0.4]],
    [43.4, Fl], [45.8, [0.2, 1.2, 1.6]], [47.13, Fl], [48.7, Fl], [49.4, [2.4, 1.2, 4.0]], [length, [2.4, 1.2, 4.0]]]);

  // body lean (forward +) and the crouch/hunch when soaked; on the gallery he leans into the wind
  const lean = t => topOn(t)
    ? mix(t, [[35.6, .30], [tWind, .34], [tWind + .25, .18], [tMatch, .30], [tShook, .36], [tCaught, .26], [tCaught + .25, .12], [44.25, .16]])
    : mix(t, [[0, .07], [3.0, .05], [7.8, .14], [9.6, .05], [12, .08], [tStorm + .8, .2], [tFlick - .3, .16], [tDark + .3, .02],
              [24.8, 0], [27.2, .06], [30.5, .1], [31.4, .16], [32.2, .3], [33.3, .1], [44.96, .24], [tSoaked, .2], [tSunny2 - .1, .2],
              [tGolden, .02], [tSmiled + .3, -.03], [length, -.03]]);
  // little shakes: cold, wind and the match
  const shiver = t => (t > 14.8 && t < 20.6 ? .016 * Math.sin(t * 23.) * (1 - .5 * bump((t - 17) / 2)) : 0)
                    + (topOn(t) ? .035 * Math.sin(t * 17.) * bump((t - tShook - .1) / .5) : 0)
                    + (t > tSoaked - .3 ? .012 * Math.sin(t * 19.) * (1 - ease(t, tGolden, tGolden + .8)) : 0);
  const nod = t => mix(t, [[0, 0], [11.0, 0], [13.6, -.14], [20.8, -.06], [24.8, .22], [26.4, .20], [27.2, 0], [tLookSea, .05], [31.3, 0],
                           [31.7, .16], [32.3, .1], [33.3, 0], [35.7, 0], [tWind, .05], [tShook, .12], [tCaught + .15, -.05], [44.3, .02],
                           [tSoaked, .26], [tSunny2 - .2, .24], [tGolden + .3, -.04], [tSmiled + .2, -.10], [length, -.08]])
                  + (topOn(t) ? .02 * Math.sin(t * 2.1) : 0);
  const face = t => mix(t, [
    [0, [.86, .05, .15, .62]], [5.8, [.88, .02, .28, .70]], [6.35, [.95, 0, .45, .8]], [7.4, [.9, 0, .35, .72]], [8.3, [.86, 0, .4, .66]], [9.45, [.95, 0, .72, .85]],
    [11.4, [.9, .05, .35, .7]], [tStorm + .6, [.98, .22, 0, .5]], [14.7, [1.0, .38, 0, .42]], [16.2, [.82, .62, 0, .35]], [17.8, [.95, .35, 0, .45]], [tDark + .15, [1.05, .18, 0, .55]],
    [tDark + .5, [1.0, .32, 0, .48]], [21.2, [.95, .42, 0, .42]], [22.6, [.96, .32, 0, .5]], [24.8, [1.0, .25, 0, .55]], [26.5, [.94, .42, 0, .42]],
    [tLookFlower, [.94, .45, 0, .4]], [tLookSea, [1.0, .38, 0, .45]], [30.4, [.9, .5, 0, .38]], [31.4, [.85, .32, 0, .5]], [tUnder + .5, [.8, .2, .2, .6]],
    [33.35, [.92, .12, .35, .68]], [34.4, [1.0, .3, 0, .5]], [35.8, [.86, .35, 0, .5]], [tWind + .2, [.72, .5, 0, .42]], [tMatch, [.8, .35, 0, .55]],
    [tShook, [.68, .48, 0, .5]], [tCaught - .1, [.8, .3, 0, .6]], [tCaught + .15, [1.1, 0, .55, 1.0]], [tCaught + .8, [1.02, 0, .72, .95]], [40.4, [1.0, 0, .82, .9]],
    [43.6, [.9, 0, .6, .85]], [tSoaked, [.5, .8, 0, .22]], [tSunny2, [.52, .78, 0, .22]], [tGolden, [.78, .35, .15, .55]], [tGolden + .8, [.86, .05, .55, .85]],
    [tSmiled, [.95, 0, .92, 1.0]], [length, [.95, 0, .95, 1.0]]]);
  const blink = t => [1.35, 4.2, 8.9, 12.2, 20.3, 23.4, 27.9, 33.5, 37.9, 41.9, 45.5, 49.1, 51.5].reduce((o, b) => o * (1 - bump((t - b) / .055)), 1);
  const heart = t => mix(t, [[0, .85], [9.4, 1.0], [13.8, .8], [17.5, .55], [tDark, .45], [tCaught + .1, .9], [40, 1.0], [tSoaked, .22], [tSoaked + .7, .12],
                              [tSunny2 + .35, .3], [tGolden, .9], [tSmiled, 1.15], [length, 1.1]]);

  // hands in body space (left hand; the right hand is its mirror unless given separately): x = his left, y = up, z = front
  const holdCan = t => ease(t, 7.55, 7.9) * (1 - ease(t, 9.55, 9.9));        // pouring the watering can
  const handL = late(t => {
    if (topOn(t)) {                                              // on the gallery: holding the match box / cupping the flame
      const shake = bump((t - tShook - .15) / .5);
      return mix(t, [[35.6, [.20, .10, .12]], [36.0, [.22, .14, .06]], [tMatch, [.20, .17, .10]], [tShook, [.16 + .02 * Math.sin(t * 31.), .18, .14]], [tCaught - .12, [.10, .22, .19]], [tCaught + .2, [.16, .26, .12]], [40.3, [.18, .22, .10]], [44.25, [.2, .05, .05]]]);
    }
    const fetch = bump((t - 32.26) / .14);
    const carry = ease(t, tUnder - .1, tUnder + .15) * (1 - ease(t, tUnder + .42, tUnder + .62));
    const wave = bump((t - 6.7) / .22);                          // waving up at the lamp he just lit
    const shield = bump((t - 14.9) / .35) + .8 * bump((t - 16.6) / .3);   // arm over the face in the rain
    const wet = ease(t, 44.3, 44.9) * (1 - ease(t, tGolden, tGolden + .9));
    const relax = mix(t, [[0, [.21, .06, .05]], [3.2, [.21, .06, .05]], [7.55, [.24, .15, .12]], [7.95, [.30, .30, .16]],
                         [9.4, [.32, .32, .17]], [9.7, [.21, .08, .06]], [12.5, [.21, .06, .05]]]);
    let h = relax;
    h = mixArr(h, [.25 + .02 * Math.sin(t * 11), .38 + .02 * Math.sin(t * 9), .10], wave);
    h = mixArr(h, [.10, .34, .17], shield);
    h = mixArr(h, [.27, .20, .34], fetch);
    h = mixArr(h, [.25, .16, .26], carry);
    const can = holdCan(t);
    h = mixArr(h, [.32 * (1 - .5 * can), .12 + .16 * can, .22 + .06 * can], can);   // reaching to the watering can
    h = mixArr(h, [.19, -.02, .07], wet);
    return h;
  }, .07, .11);
  const handR = late(t => {
    if (topOn(t)) {
      return mix(t, [[35.6, [-.20, .10, .12]], [36.0, [-.20, .17, .08]], [tMatch, [-.17, .20, .13]], [tShook, [-.13 - .02 * Math.sin(t * 29.), .21, .16]], [tCaught - .12, [-.08, .23, .20]], [tCaught + .2, [-.17, .22, .12]], [40.3, [-.24, .18, .06]], [44.25, [-.2, .05, .05]]]);
    }
    const fetch = bump((t - 32.26) / .14);
    const carry = ease(t, tUnder - .1, tUnder + .15) * (1 - ease(t, tUnder + .42, tUnder + .62));
    const wet = ease(t, 44.3, 44.9) * (1 - ease(t, tGolden, tGolden + .9));
    const relax = mix(t, [[0, [-.21, .06, .05]], [3.2, [-.21, .06, .05]], [12.5, [-.21, .06, .05]]]);
    let h = relax;
    if (t > 31.35 && t < 32.9) h = mixArr(h, [-.24, .26, .32], Math.max(fetch, carry * ease(t, tUnder - .1, tUnder + .15)));
    // hands together in front when sad or cold at the end
    h = mixArr(h, [-.13, .04, .16], wet);
    return h;
  }, .07, .11);

  // ---- 5. CAMERA: one move, no cuts. [time, angle around the lighthouse, distance, height, look x,y,z, lens] ----
  const table = path([
    [0.0, -16.00, 9.60, 2.35, 0.28, 2.26, 0.10, 2.45],
    [2.4, -8.00, 8.80, 2.20, 0.34, 2.18, 0.28, 2.50],
    [4.0, 3.00, 7.90, 2.05, 0.40, 2.55, 0.38, 2.48],
    [5.3, 13.20, 7.00, 1.95, 0.30, 2.80, 0.34, 2.42],
    [6.5, 22.56, 6.40, 1.90, 0.20, 2.86, 0.28, 2.38],
    [7.3, 28.00, 5.90, 1.84, 0.42, 2.30, 0.53, 2.48],
    [8.0, 33.56, 5.00, 1.72, 0.80, 1.80, 0.95, 2.68],
    [8.7, 38.00, 4.50, 1.65, 0.95, 1.48, 1.05, 2.80],
    [9.2, 40.00, 4.25, 1.62, 0.98, 1.42, 1.10, 2.85],
    [9.9, 41.50, 4.10, 1.58, 1.08, 1.34, 1.20, 2.92],
    [11.0, 41.50, 4.25, 1.65, 1.02, 1.42, 1.16, 2.86],
    [13.0, 36.00, 5.60, 2.05, 0.65, 1.95, 0.65, 2.65],
    [14.4, 38.00, 5.40, 2.00, 0.70, 1.92, 0.72, 2.70],
    [15.5, 42.72, 4.70, 1.84, 1.00, 1.50, 1.05, 2.80],
    [16.5, 41.92, 4.80, 1.88, 0.95, 1.58, 1.00, 2.80],
    [17.5, 40.00, 5.70, 2.05, 0.62, 2.25, 0.66, 2.65],
    [18.6, 35.80, 6.80, 1.90, 0.00, 2.62, 0.35, 2.50],
    [19.9, 36.80, 6.80, 1.94, -0.02, 2.54, 0.37, 2.50],
    [21.7, 44.72, 4.63, 1.70, 0.92, 1.38, 1.02, 2.80],
    [23.4, 45.00, 4.30, 1.70, 0.95, 1.36, 1.08, 2.90],
    [24.8, 39.00, 4.10, 1.66, 0.98, 1.42, 1.15, 2.96],
    [26.4, 31.00, 4.00, 1.62, 1.00, 1.46, 1.20, 3.00],
    [28.5, 27.00, 3.85, 1.58, 1.06, 1.32, 1.24, 3.00],
    [30.3, 26.00, 4.10, 1.54, 1.02, 1.28, 1.18, 2.95],
    [31.5, 26.00, 4.05, 1.54, 1.00, 1.26, 1.20, 2.98],
    [32.6, 30.00, 4.05, 1.48, 1.02, 1.24, 1.26, 2.98],
    [33.3, 32.00, 4.30, 1.58, 0.96, 1.30, 1.05, 2.90],
    [34.3, 28.00, 4.90, 1.85, 0.78, 1.42, 0.70, 2.75],
    [35.5, 26.00, 4.60, 2.75, 0.65, 2.75, 0.55, 2.65],
    [37.4, 20.00, 3.55, 4.78, 0.42, 4.80, 0.42, 2.95],
    [38.7, 17.92, 3.30, 4.87, 0.36, 4.86, 0.34, 3.02],
    [39.5, 21.00, 3.13, 4.88, 0.30, 4.95, 0.28, 3.10],
    [40.0, 24.00, 3.25, 4.55, 0.42, 4.62, 0.38, 3.05],
    [41.5, 30.00, 3.65, 2.95, 1.00, 2.70, 1.02, 3.00],
    [42.7, 33.56, 3.93, 1.85, 1.24, 1.38, 1.22, 2.95],
    [44.0, 33.00, 4.00, 1.52, 0.92, 1.24, 1.22, 2.85],
    [45.4, 32.00, 4.05, 1.46, 0.72, 1.18, 1.22, 2.80],
    [46.9, 35.00, 3.75, 1.38, 0.98, 1.18, 1.34, 2.95],
    [48.4, 38.00, 3.45, 1.32, 1.05, 1.16, 1.42, 3.00],
    [50.4, 40.00, 3.40, 1.30, 1.08, 1.20, 1.46, 2.92],
    [52.4, 40.50, 3.40, 1.30, 1.08, 1.20, 1.46, 2.92]]);
  const handCam = (t, k) => .006 * (noise(t * .7 + k) - .5);
  const camera = t => {
    const [a, d, h] = table(t), s = table(t + .15), r = a * Math.PI / 180;
    return { cam: [d * Math.sin(r) + handCam(t, 1), h + handCam(t, 20), d * Math.cos(r)], look: [s[3] + handCam(t, 40), s[4] + handCam(t, 60), s[5]], lens: s[6] };
  };

  return function pose(t) {
    // --- body placement: walking on the rock, or standing on the gallery ---
    let bodyPos, bodyM, footL, footR, footLT, footRT;
    const top = topOn(t), turnNow = top ? turnTop(t) : turnWalk(t);
    if (top) {
      bodyPos = [BG[0], BG[1] + .012 * shiver(t), BG[2]];
      bodyM = turned(turnNow, lean(t), .05 * Math.sin(t * 3.1));
      const ft = turned(turnNow, 0, 0);
      const fl = plus(bodyPos, times(ft, [.105, -.258, .03])), fr = plus(bodyPos, times(ft, [-.105, -.258, -.03]));
      footL = [fl[0], 4.272 + .012, fl[2]]; footR = [fr[0], 4.272 + .012, fr[2]];
      footLT = ft; footRT = ft;
    } else {
      const m = midLate(t), sw = sway(t);
      bodyPos = [midRaw(t)[0] * .25 + m[0] * .75 + .018 * sw, (midRaw(t)[1] * .3 + m[1] * .7) + .262 - .032 * drop(t), midRaw(t)[2] * .25 + m[2] * .75 - .012 * sw];
      bodyM = turned(turnNow, lean(t) + .02 * Math.sin(turnNow), -.10 * sway(t - .08) + .25 * shiver(t));
      const fb = foot(0, t), fr = foot(1, t);
      footL = fb.p; footR = fr.p; footLT = turned(turnNow, fb.roll, 0); footRT = turned(turnNow, fr.roll, 0);
    }
    // head: aim at the point of interest, late; the neck does not twist like an owl
    const headPos = plus(bodyPos, times(bodyM, [0, .50, 0]));
    const aim = late(lookAt, .10, .14)(t);
    const hd = [aim[0] - headPos[0], aim[1] - headPos[1] - .02, aim[2] - headPos[2]];
    const rel = clamp(near(Math.atan2(hd[0], hd[2]) - turnNow), -1.2, 1.2);
    const headPitch = clamp(.64 * Math.atan2(-hd[1], Math.hypot(hd[0], hd[2])), -.52, .52);
    const headRoll = top ? .05 * Math.sin(t * 2.3) : .08 * sway(t - .10);
    const headM = turned(turnNow + .86 * rel, headPitch + nod(t) + .55 * shiver(t), headRoll);

    // --- gaze: where the eyes look, in head space (angles) ---
    const eyeW = plus(headPos, times(headM, [0, .016, .140])), aimT = lookAt(t);
    const see = back(headM, [aimT[0] - eyeW[0], aimT[1] - eyeW[1], aimT[2] - eyeW[2]]);
    const gaze = [clamp(Math.atan2(see[0], see[2]), -.55, .55), clamp(Math.atan2(see[1], Math.hypot(see[0], see[2])), -.36, .36)];

    // --- hands ---
    const holdL = handL(t), holdR = handR(t);
    const shL = plus(bodyPos, times(bodyM, [.205, .305, 0])), shR = plus(bodyPos, times(bodyM, [-.205, .305, 0]));
    const handLw = plus(bodyPos, times(bodyM, holdL)), handRw = plus(bodyPos, times(bodyM, holdR));

    const st = umbState(t), f = face(t), fd = foot(0, t), fr2 = foot(1, t);
    const stepOut = top ? [footL, footR] : [fd.p, fr2.p];
    const c = camera(t);
    const sun = sunnyPos(t);
    const focusPt = eyeW;
    // the match: a small flame between his cupped hands on the gallery, until the lamp catches
    const flame = top ? ease(t, tMatch, tMatch + .16) * (1 - ease(t, tCaught + .10, tCaught + .55)) * (1 - .38 * bump((t - tShook - .12) / .34)) : 0;
    const flamePos = plus(times(bodyM, [.02, .24, .18]), times(bodyM, [0, .05, .06]));   // midpoint of the cupped hands, a little up and forward
    return {
      ...c, blur: .028, focus: Math.hypot(focusPt[0] - c.cam[0], focusPt[1] - c.cam[1], focusPt[2] - c.cam[2]) - .06, time: t,
      glow: sunnyGlow(t), expose: mix(t, [[0, 1.12], [11, 1.12], [tStorm + 1.2, 1.5], [tFlick, 1.55], [tDark + .3, 1.75], [tCaught - .2, 1.7], [tCaught + .2, 1.15], [tBelow, 1.18], [tGolden, 1.06], [length, 1.04]]),
      storm: storm(t), rain: rain(t), flash: flash(t), bloom: sunnyBloom(t), droop: sunnyDroop(t),
      umbOpen: umbrellaOpen(t), umbPos: st.p, umbM: turned(st.turn, st.lean, st.roll),
      heart: heart(t), soak: mix(t, [[0, 0], [tRain, 0], [tRain + 1.4, .35], [44.2, .6], [45.4, 1], [tGolden + .9, .55], [length, .45]]), water: holdCan(t) * (topOn(t) ? 0 : 1),
      light: sun, lamp: lamp(t), flame: Math.max(0, flame), flamePos: plus(bodyPos, flamePos),
      bodyPos, body: bodyM, headPos, head: headM, handL: handLw, handR: handRw,
      footL: stepOut[0], footR: stepOut[1], footLTurn: footLT, footRTurn: footRT,
      face: [f[0] * blink(t), f[1], f[2], f[3]], gaze,
      feet: [{ down: top ? !nearSwitch(t) : fd.down, p: stepOut[0] }, { down: top ? !nearSwitch(t) : fr2.down, p: stepOut[1] }],
    };
  };
}

// ---------- tools you can keep ----------
const clamp = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b);
const near = a => Math.atan2(Math.sin(a), Math.cos(a));                            // an angle as the short way around
const bump = x => Math.exp(-x * x);
const noise = x => { const i = Math.floor(x), h = k => { const s = Math.sin(k * 127.1) * 43758.5453; return s - Math.floor(s); }, f = x - i; return h(i) + (h(i + 1) - h(i)) * f * f * (3 - 2 * f); };
const plus = (a, b) => a.map((x, i) => x + b[i]);
const mixArr = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);

// 0 before a, 1 after b, soft at both ends. With b before a it goes from 1 to 0.
function ease(t, a, b) { const x = clamp((t - a) / (b - a)); return x * x * x * (x * (6 * x - 15) + 10); }

// A value from a list of [time, value]. It rests on every value. The value can be a number or a list of numbers.
function mix(t, list) {
  const one = get => list.slice(1).reduce((v, k, i) => v + (get(k[1]) - get(list[i][1])) * ease(t, list[i][0], k[0]), get(list[0][1]));
  return Array.isArray(list[0][1]) ? list[0][1].map((_, i) => one(v => v[i])) : one(v => v);
}

// The time when a word starts, from voice.words.json. Write the word in small letters. Without a voice you get the other number.
function word(words, name, otherwise) {
  if (!words.length) return otherwise;
  const found = words.find(w => w.w.toLowerCase().replace(/[^\p{L}\p{N}']/gu, "") == name);
  if (!found) throw Error(`The voice never says "${name}"`);
  return found.s;
}

// Follow-through: the same movement, some time later, and softer. Give the head .1, the body .3.
function late(move, delay, soft) {
  return t => {
    const all = [-.75, -.45, -.15, .15, .45, .75].map(k => [move(t - delay + k * soft), 1 - Math.abs(k)]), sum = all.reduce((s, a) => s + a[1], 0);
    return Array.isArray(all[0][0]) ? all[0][0].map((_, i) => all.reduce((s, [v, w]) => s + v[i] * w, 0) / sum) : all.reduce((s, [v, w]) => s + v * w, 0) / sum;
  };
}

// Something that hangs: it follows with its own weight, goes too far, and comes back. speed = swings per second, brake = 0 (never stops) to 1.
function swing(move, speed, brake, seconds) {
  const step = 1 / 240, w = speed * 2 * Math.PI, saved = []; let x = move(0), v = 0;
  for (let i = 0; i <= (seconds + 1) / step; i++) { saved.push(x); v += (w * w * (move(i * step) - x) - 2 * brake * w * v) * step; x += v * step; }
  return t => { const i = clamp(t / step, 0, saved.length - 2), k = Math.floor(i); return saved[k] + (saved[k + 1] - saved[k]) * (i - k); };
}

// One smooth line through every row of a table [time, a, b, c...]. It starts and stops slowly.
function path(rows) {
  const speed = (i, c) => i == 0 || i == rows.length - 1 ? 0 : (rows[i + 1][c] - rows[i - 1][c]) / (rows[i + 1][0] - rows[i - 1][0]);
  return t => {
    t = clamp(t, rows[0][0], rows.at(-1)[0]); const i = Math.max(rows.findIndex(r => r[0] >= t), 1) - 1, a = rows[i], b = rows[i + 1], d = b[0] - a[0], k = (t - a[0]) / d;
    return a.slice(1).map((_, c) => { c++; return a[c] * (1 + 2 * k) * (1 - k) ** 2 + speed(i, c) * d * k * (1 - k) ** 2 + b[c] * k * k * (3 - 2 * k) - speed(i + 1, c) * d * k * k * (1 - k); });
  };
}

// Footsteps on a straight line. steps: [lift, land, how far along the line], left and right take turns.
// The planted foot is locked: its ball never moves, only the heel lifts. The hips follow the feet, never the other way.
function walk({ from, to, width, ground, steps }) {
  const dx = to[0] - from[0], dz = to[1] - from[1], L = Math.hypot(dx, dz), turn = Math.atan2(dx, dz), all = [[], []];
  const spot = (along, k) => { const s = k ? -.5 : .5, x = from[0] + dx / L * along + dz / L * width * s, z = from[1] + dz / L * along - dx / L * width * s; return [x, ground(x, z) + .012, z]; };
  steps.forEach(([lift, land, along], i) => all[i % 2].push({ lift, land, p: spot(along, i % 2) }));
  const foot = (k, t) => {
    let p = spot(0, k), roll = 0;
    for (const s of all[k]) {
      if (t >= s.land) { p = s.p; continue; }
      roll = .75 * ease(t, s.lift - .12, s.lift);
      if (t <= s.lift) break;
      const x = (t - s.lift) / (s.land - s.lift), k = ease(x, 0, 1), up = Math.sin(Math.PI * x) * (.05 + .16 * Math.hypot(s.p[0] - p[0], s.p[2] - p[2]));
      return { down: false, roll: .75 * (1 - ease(x, 0, .6)) - .35 * ease(x, .4, .75) * (1 - ease(x, .85, 1)), p: [p[0] + (s.p[0] - p[0]) * k, p[1] + (s.p[1] - p[1]) * k + up, p[2] + (s.p[2] - p[2]) * k] };
    }
    return { down: true, roll, p };
  };
  const beat = (t, at) => steps.reduce((s, [lift, land], i) => s + at(lift, land, i), 0);
  const drop = t => beat(t, (lift, land) => bump((t - land - .1) / .09));
  const sway = t => beat(t, (lift, land, i) => (i % 2 ? 1 : -1) * bump((t - (lift + land) / 2) / .15));
  const both = late(t => { const a = foot(0, t), b = foot(1, t); return [0, 1, 2].map(i => i == 1 ? Math.min(a.p[1], b.p[1]) : (a.p[i] + b.p[i]) / 2); }, 0, .3);
  return { foot, turn, sway, drop, middle: t => { const m = both(t), s = .035 * sway(t); return [m[0] + dz / L * s, m[1] - .03 * drop(t), m[2] - dx / L * s]; } };
}

// Turn, lean forward, roll to the side -> three directions (his left, up, front). times: from his space to the world. back: from the world to his space.
function turned(turn, lean, roll) {
  const [a, b, c, d, e, f] = [Math.sin(turn), Math.cos(turn), Math.sin(lean), Math.cos(lean), Math.sin(roll), Math.cos(roll)];
  return [b * f + a * c * e, d * e, -a * f + b * c * e, -b * e + a * c * f, d * f, a * e + b * c * f, a * d, -c, b * d];
}
const times = (M, v) => [0, 1, 2].map(i => M[i] * v[0] + M[i + 3] * v[1] + M[i + 6] * v[2]);
const back = (M, v) => [0, 3, 6].map(i => M[i] * v[0] + M[i + 1] * v[1] + M[i + 2] * v[2]);
