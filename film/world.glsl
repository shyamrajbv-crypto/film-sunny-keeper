// world.glsl: HOW THINGS LOOK. Nothing in here decides when something moves: story.js does.
// The camera in index.html calls six things from this file. Keep their names:
//   ground(xz)       height of the ground. story.js reads it too, so feet always stand on it
//   map(p)           distance to the nearest thing, and which thing it is
//   material(p,n,id) colour, wetness and light of that thing
//   sky(d)           the cold light from far away, and the colour of the fog
//   lampColor()      the one warm light. Its place is uLight (Sunny, the flower)
//   sparks(o,d,t)    small lights in the air: rain, lamp beam, boat lantern, drops, dust
// One Umbrella: a tiny robot lighthouse keeper, his glowing flower Sunny, a storm, and one red umbrella.

uniform float uTime, uGlow, uLamp, uStorm, uRain, uFlash, uBloom, uDroop, uUmbOpen, uHeart, uSoak, uWater, uFlame, uStudio;
uniform vec3 uLight, uBodyPos, uHeadPos, uFootL, uFootR, uHandL, uHandR, uUmbPos, uFlamePos;
uniform mat3 uBody, uHead, uFootLTurn, uFootRTurn, uUmbM;
uniform vec4 uFace;      // open, sad, happy, bright
uniform vec2 uGaze;      // where he looks

const float FOG = .085;
bool gShadow;
const vec3 WARM = vec3(1., .50, .16), COLD = vec3(.16, .30, .46);

// ids
const float ROCK = 1., WATER = 2., IRON = 3., TOWER = 4., WOOD = 5., WINDOW = 6., PETAL = 7., SEED = 8., STEM = 9.,
            CAN = 10., SOIL = 11., LEAF = 12., SKIN = 13., PLATE = 14., HEART = 15., EYE = 16., ANT = 17., LIMB = 18.,
            HAND = 19., FOOT = 20., CANOPY = 21., STICK = 22., LAMP = 23., ROOF = 24., BOAT = 25., BOATLAMP = 26.,
            FAR = 27., BOULDER = 28., WCAN = 29., STUDIO = 30.;

// ---------- small tools ----------
float hash(ivec3 q) { uint n = uint(q.x) * 1597334677u ^ uint(q.y) * 3812015801u ^ uint(q.z) * 2798796415u; n = (n ^ (n >> 15)) * 2246822519u; n ^= n >> 13; return float(n >> 8) / 16777216.; }
float hash(vec2 c) { return hash(ivec3(c, 7)); }
float noise(vec2 p) {
  ivec3 i = ivec3(floor(p), 3); vec2 f = fract(p); f *= f * (3. - 2. * f); ivec2 e = ivec2(1, 0);
  return mix(mix(hash(i), hash(i + e.xyy), f.x), mix(hash(i + e.yxy), hash(i + e.xxy), f.x), f.y);
}
float noise(vec3 p) {
  ivec3 i = ivec3(floor(p)); vec3 f = fract(p); f *= f * (3. - 2. * f); ivec2 e = ivec2(1, 0);
  return mix(mix(mix(hash(i), hash(i + e.xyy), f.x), mix(hash(i + e.yxy), hash(i + e.xxy), f.x), f.y),
             mix(mix(hash(i + e.yyx), hash(i + e.xyx), f.x), mix(hash(i + e.yxx), hash(i + e.xxx), f.x), f.y), f.z);
}
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
float ball(vec3 p, vec3 r) { vec3 k = p / r; return length(k) * (length(k) - 1.) / max(length(p / (r * r)), 1e-4); }
float stick(vec3 p, vec3 a, vec3 b, float ra, float rb) { vec3 q = p - a, d = b - a; float s = clamp(dot(q, d) / max(dot(d, d), 1e-6), 0., 1.); return length(q - d * s) - mix(ra, rb, s); }
float sdRBox(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float sdCylY(vec3 q, float r, float h) { vec2 d = vec2(length(q.xz) - r, abs(q.y) - h); return min(max(d.x, d.y), 0.) + length(max(d, 0.)); }
float sdTorusY(vec3 q, float R, float r) { return length(vec2(length(q.xz) - R, q.y)) - r; }
void add(inout vec2 r, float d, float id) { if (d < r.x) r = vec2(d, id); }

// ---------- the place: a bare rock in a cold gray sea ----------
const float LEVEL = 0.;
float ground(vec2 p) {
  float h = .50 + .045 * sin(p.x * 1.7 + .4) * cos(p.y * 1.3 - .2) + .022 * sin(p.x * 3.3 + p.y * 2.6 + 1.);
  vec2 fq = p - vec2(1.50, 1.32); h = mix(h, .50, exp(-dot(fq, fq) * 1.6));        // the flower shelf
  vec2 dq = p - vec2(0., 2.6); h = mix(h, .47, .7 * exp(-dot(dq, dq) * .7));         // the path to the door
  return mix(h, -.9, smoothstep(2.95, 4.10, length(p)));
}
float waveH(vec2 p) {
  float a = mix(.040, .125, uStorm);
  return a * (sin(p.x * .9 + uTime * 1.25) * .62 + sin(p.y * 1.25 - uTime * 1.05 + p.x * .45) * .42 + .34 * sin((p.x + p.y) * 2.1 + uTime * 2.1));
}
vec3 boatPos() { return vec3(3.6, waveH(vec2(3.6, -11.5)) + .10 * sin(uTime * 1.25 + .7), -11.5); }

const vec4 BOULDERS[5] = vec4[](vec4(-1.85, .36, 1.85, .42), vec4(2.62, .26, -.95, .38), vec4(-2.55, .26, -1.05, .34), vec4(.55, .24, 2.72, .30), vec4(-.35, .26, 2.55, .28));
vec2 place(vec3 p) {
  float g = ground(p.xz), h = p.y - g;
  vec2 r = vec2(h * .72, ROCK);
  // rough pebbles, small
  if (h < .25) r.x += .012 * (noise(p.xz * 9.) - .5) * smoothstep(.25, .05, h);
  // the sea
  add(r, (p.y - waveH(p.xz)) * .78, WATER);
  // boulders on the rock
  for (int i = 0; i < 5; i++) {
    vec4 s = BOULDERS[i]; vec3 q = p - vec3(s.x, ground(s.xy) + s.w * .45, s.z); float d = length(q) - s.w * 1.45;
    if (d < .25) { d = ball(q, s.w * vec3(1.15, .78, 1.)); d += s.w * (.22 * noise(q * 2.5 / s.w + s.x) - .16); }
    add(r, d * .8, BOULDER);
  }
  // two far sea stacks in the mist
  if (p.z < -5.) {
    vec3 c = p - vec3(8.2, 0., -10.8); float k = clamp(c.y / 2.7, 0., 1.);
    float d = length(c.xz) - 1.95 * (1. - k) * (1. + .18 * sin(atan(c.z, c.x) * 3. + 1.)); d = max(d * .8, max(-c.y - .5, c.y - 2.7));
    add(r, d * .8, FAR);
    c = p - vec3(-9.6, 0., -8.6); k = clamp(c.y / 1.8, 0., 1.);
    d = length(c.xz) - 1.45 * (1. - k) * (1. + .2 * sin(atan(c.z, c.x) * 4.)); d = max(d * .8, max(-c.y - .5, c.y - 1.8));
    add(r, d * .8, FAR);
  }
  return r;
}

// ---------- Sunny: one yellow flower in a tin can ----------
const vec3 CANB = vec3(1.52, .605, 1.30), SOILB = vec3(1.52, .712, 1.30);
vec3 sunnyUp(vec3 p) { return uLight; }   // blossom centre comes straight from story.js (uLight)
float sunnyBend(vec3 q, vec3 top, inout vec2 r) {
  vec3 mid = mix(SOILB, top, .5) + vec3(.030, 0., .018);
  add(r, stick(q, SOILB, mid, .021, .017) * .8, STEM);
  add(r, stick(q, mid, top - normalize(top - mid) * .05, .017, .013) * .8, STEM);
  // two leaves on the stem
  vec3 l1 = q - (mid + vec3(.075, .01, .035)); l1.xz = mat2(.84, -.54, .54, .84) * l1.xz;
  add(r, ball(l1, vec3(.105, .018, .048)), LEAF);
  vec3 l2 = q - (mix(SOILB, top, .36) + vec3(-.065, .01, -.04)); l2.xz = mat2(.8, .6, -.6, .8) * l2.xz;
  add(r, ball(l2, vec3(.085, .016, .040)), LEAF);
  return r.x;
}
void flowerSDF(vec3 p, inout vec2 r) {
  vec3 top = uLight;
  float bd = length(p - vec3(1.52, 1.00, 1.30)) - .78;
  if (bd > .22) { add(r, bd * .8, CAN); return; }
  // the tin can, its rim and the soil
  vec3 c = p - CANB;
  add(r, sdCylY(c, .118, .105) * .9, CAN);
  add(r, max(abs(length(c.xz) - .118) - .008, abs(c.y - .103) - .010) * .9, CAN);
  if (c.y > -.02) {
    add(r, max(length(c.xz) - .102, abs(c.y - .098) - .012) * .9, SOIL);
    // the watering can sitting beside it
    vec3 w = p - vec3(1.26, .575, 1.64);
    float wc = sdCylY(w, .064, .075) * .9;
    wc = min(wc, stick(p, vec3(1.26, .63, 1.64), vec3(1.13, .715, 1.48), .022, .012) * .85);
    wc = min(wc, length(vec2(length((p - vec3(1.20, .63, 1.70)).xy) - .055, (p.z - 1.70))) - .011);
    add(r, wc, WCAN);
  }
  if (gShadow) return;
  sunnyBend(p, top, r);
  // blossom
  vec3 bn = normalize(vec3(.20, .82, .53));
  vec3 t1 = normalize(cross(vec3(0., 0., 1.), bn)), t2 = cross(bn, t1);
  vec3 bq = p - top; float hh = dot(bq, bn);
  vec3 lq = vec3(dot(bq, t1), dot(bq, t2), hh);
  add(r, ball(lq, vec3(.072, .072, .050)), SEED);
  for (int i = 0; i < 11; i++) {
    float ang = float(i) * .5712 + .25 + .08 * sin(float(i) * 7.3);
    vec3 rd = cos(ang) * t1 + sin(ang) * t2, sd = cross(bn, rd);
    float rad = dot(bq, rd), side = dot(bq, sd);
    float tipR = mix(.072, .205, uBloom), tipH = mix(.110, -.018, uBloom) * (.78 + .22 * hash(vec2(float(i), 3.)));
    vec3 pl = vec3(rad, hh, side * 2.3);
    float d = stick(pl, vec3(.052, 0., 0.), vec3(tipR, tipH, 0.), .036, .028) * .48;
    add(r, d, PETAL);
  }
}

// ---------- Bolt: a small rust-orange robot. No mouth, no fingers ----------
const vec3 EYEP = vec3(.076, .016, .140); const float EYES = .056;
vec3 eyeSpace(vec3 q) { return vec3(abs(q.x), q.y, q.z) - EYEP; }
float eyelid(vec3 e) {
  float top = mix(-.047, .068, uFace.x) - (uFace.y + .22 - .14 * uFace.z) * (.42 * e.x + .006);
  float low = -.064 + uFace.z * (.066 - 9. * e.x * e.x);
  return max(e.y - top, low - e.y);
}
void bolt(vec3 p, inout vec2 r) {
  float bd = length(p - uBodyPos - vec3(0., .30, 0.)) - .72;
  if (bd > .18) { add(r, bd * .8, SKIN); return; }
  vec3 q = (p - uBodyPos) * uBody;
  add(r, sdRBox(q - vec3(0., .17, 0.), vec3(.165, .19, .115), .055) * .9, SKIN);                   // torso
  add(r, ball(q - vec3(0., .145, .100), vec3(.078, .062, .030)), PLATE);                            // belly plate
  add(r, length(q - vec3(0., .20, .124)) - .036, HEART);                                            // heart lamp
  add(r, stick(q, vec3(0., .35, 0.), vec3(0., .45, 0.), .046, .046) * .9, LIMB);                    // neck
  // head
  vec3 h = (p - uHeadPos) * uHead;
  float head = sdRBox(h, vec3(.185, .150, .150), .055);
  vec3 e = eyeSpace(h);
  float lid = smax(length(e) - EYES - .012, -eyelid(e), .015);
  head = smin(head, lid, .018);
  add(r, min(head, sdRBox(h - vec3(0., .004, .139), vec3(.158, .104, .022), .030)) * .9, SKIN);
  add(r, length(e) - EYES, EYE);
  vec3 ear = vec3(abs(h.x), h.y, h.z) - vec3(.196, .005, 0.);
  add(r, ball(ear, vec3(.026, .044, .044)), LIMB);
  // antenna, it droops when he is soaked
  vec3 at = vec3(0., .150, -.012), am = vec3(.012, .255 - .045 * uSoak, -.032), ae = vec3(.030, .335 - .115 * uSoak, -.072);
  add(r, stick(h, at, am, .014, .011) * .9, LIMB);
  add(r, stick(h, am, ae, .011, .009) * .9, LIMB);
  add(r, length(h - ae) - .028, ANT);
  // arms
  vec3 shL = uBodyPos + uBody * vec3(.205, .305, 0.), shR = uBodyPos + uBody * vec3(-.205, .305, 0.);
  add(r, min(stick(p, shL, uHandL, .033, .029), stick(p, shR, uHandR, .033, .029)) * .85, LIMB);
  add(r, min(length(p - uHandL) - .052, length(p - uHandR) - .052), HAND);
  // legs and feet
  vec3 hipL = uBodyPos + uBody * vec3(.085, -.02, 0.), hipR = uBodyPos + uBody * vec3(-.085, -.02, 0.);
  vec3 ankL = uFootL + uFootLTurn * vec3(0., .075, -.055), ankR = uFootR + uFootRTurn * vec3(0., .075, -.055);
  add(r, min(stick(p, hipL, ankL, .046, .040), stick(p, hipR, ankR, .046, .040)) * .85, LIMB);
  vec3 f = (p - uFootL) * uFootLTurn, k = (p - uFootR) * uFootRTurn, fo = vec3(0., .045, -.035);
  add(r, min(sdRBox(f - fo, vec3(.060, .040, .095), .032), sdRBox(k - fo, vec3(.060, .040, .095), .032)) * .9, FOOT);
}

// ---------- the one umbrella: red, patched, opened over Sunny ----------
float umbR(float y) { float k = clamp((1.30 - y) / .44, 0., 1.); return .640 * pow(k, .82); }
void umbrellaSDF(vec3 p, inout vec2 r) {
  float bd = length(p - (uUmbPos + uUmbM * vec3(0., .62, 0.))) - .90;
  if (bd > .22) { add(r, bd * .8, CANOPY); return; }
  vec3 q = (p - uUmbPos) * uUmbM;
  float sh = stick(q, vec3(0., 0., 0.), vec3(0., 1.30, 0.), .017, .014);
  sh = min(sh, length(vec2(length(q.xy - vec2(.045, .052)) - .052, q.z)) - .016);        // crooked handle
  add(r, sh * .9, STICK);
  add(r, length(q - vec3(0., 1.325, 0.)) - .022, STICK);
  if (gShadow) return;                                                                   // thin cloth lets the light through
  float rad = length(q.xz), ang = atan(q.z, q.x);
  // closed: a long bundle around the shaft
  float kc = clamp((q.y - .48) / .82, 0., 1.);
  float rc = .050 * pow(sin(3.1416 * kc), .55) + .012;
  float dClosed = max(abs(rad - rc) * .8 - .008, max(q.y - 1.30, .48 - q.y));
  // open: a scalloped cone
  float ro = umbR(q.y) * (1. - .05 * abs(sin(ang * 4.)));
  float dOpen = max(abs(rad - ro) * .72 - .009, max(q.y - 1.30, .86 - q.y));
  add(r, mix(dClosed, dOpen, uUmbOpen) * .85, CANOPY);
}

// ---------- the lighthouse ----------
const vec3 PL = vec3(0., 4.86, 0.);
float towerR(float y) { return mix(1.04, .68, clamp((y - .45) / 3.75, 0., 1.)); }
void lightSDF(vec3 p, inout vec2 r) {
  // tower
  float R = towerR(p.y);
  float d = max(length(p.xz) - R, max(p.y - 4.18, .20 - p.y)) * .86;
  add(r, d, TOWER);
  // door (on +z) and its frame
  vec2 dp = vec2(p.x, p.y);
  float dRect = sdRBox(vec3(p.x, p.y - .86, 0.), vec3(.26, .42, 0.), .02);
  float arch = max(length(dp - vec2(0., 1.24)) - .26, 0.);
  float door2 = min(dRect, arch);                  // 2D shape, extruded below
  float door = max(door2, abs(p.z - .975) - .155) * .85;
  add(r, door, WOOD);
  add(r, (length(vec2(length(vec2(p.x, p.y - 1.0)) - .055, p.z - 1.135)) - .012) * .9, IRON);
  // round window above the door
  float wz = towerR(p.y) * .97;
  float win = max(length(dp - vec2(0., 2.05)) - .125, abs(p.z - wz) - .030) * .85;
  add(r, win, WINDOW);
  add(r, max(abs(length(dp - vec2(0., 2.05)) - .145) - .028, abs(p.z - wz) - .045) * .85, IRON);
  // gallery floor
  add(r, sdCylY(p - vec3(0., 4.215, 0.), 1.02, .055) * .9, IRON);
  // railing: 8 posts and two rings
  add(r, sdTorusY(p - vec3(0., 4.505, 0.), .975, .020), IRON);
  add(r, sdTorusY(p - vec3(0., 4.36, 0.), .975, .013), IRON);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * .7854 + .2; vec2 c = vec2(sin(a), cos(a)) * .975;
    add(r, stick(p, vec3(c.x, 4.26, c.y), vec3(c.x, 4.51, c.y), .018, .016) * .9, IRON);
  }
  // lantern pedestal and lamp
  add(r, sdCylY(p - vec3(0., 4.45, 0.), .125, .19) * .9, IRON);
  add(r, length(p - PL) - .245, LAMP);
  // lantern frame: 6 posts, top and bottom rings
  for (int i = 0; i < 6; i++) {
    float a = float(i) * 1.0472; vec2 c = vec2(sin(a), cos(a)) * .56;
    add(r, stick(p, vec3(c.x, 4.26, c.y), vec3(c.x, 5.42, c.y), .028, .024) * .9, IRON);
  }
  add(r, sdTorusY(p - vec3(0., 5.42, 0.), .58, .035), IRON);
  add(r, sdTorusY(p - vec3(0., 4.27, 0.), .57, .028), IRON);
  // roof
  vec3 rp = p - vec3(0., 5.42, 0.); float k = clamp(rp.y / .62, 0., 1.);
  float roof = max((length(rp.xz) - .74 * (1. - k)) * .75, max(-rp.y - .02, rp.y - .62)) * .85;
  add(r, roof, ROOF);
  add(r, max((length(rp.xz) - .76) * .8, abs(rp.y) - .03) * .85, IRON);
  add(r, length(p - vec3(0., 6.10, 0.)) - .055, IRON);
  add(r, stick(p, vec3(0., 6.10, 0.), vec3(0., 6.34, 0.), .022, .008) * .9, IRON);
}

// ---------- the boat far out on the dark sea ----------
void boatSDF(vec3 p, inout vec2 r) {
  vec3 q = p - boatPos();
  float hull = max(ball(q - vec3(0., .07, 0.), vec3(.72, .23, .27)), q.y - .18) * .85;
  add(r, hull, BOAT);
  add(r, sdRBox(q - vec3(-.14, .26, 0.), vec3(.17, .10, .13), .03) * .85, BOAT);
  add(r, stick(q, vec3(.08, .15, 0.), vec3(.08, 1.12, 0.), .034, .022) * .85, BOAT);
  add(r, stick(q, vec3(.08, .72, 0.), vec3(.52, .72, 0.), .045, .030) * .85, BOAT);
  add(r, stick(q, vec3(.08, 1.06, 0.), vec3(.08, 1.04, .13), .016, .014) * .85, BOAT);
  add(r, length(q - vec3(.08, .97, .14)) - .055, BOATLAMP);
}

vec2 map(vec3 p) {
  // studio: Bolt alone on a neutral floor, for the character audition
  if (uStudio > .5) {
    vec2 r = vec2(p.y - .5, STUDIO);
    float bb = length(p - uBodyPos - vec3(0., .30, 0.)) - .72;
    if (bb > .18) add(r, bb * .8, SKIN); else bolt(p, r);
    return r;
  }
  vec2 r = place(p);
  // lighthouse
  float tb = length(p - vec3(0., 3.05, 0.)) - 3.95;
  if (tb > .3) add(r, tb * .8, TOWER); else lightSDF(p, r);
  // Bolt
  float bb = length(p - uBodyPos - vec3(0., .30, 0.)) - .72;
  if (bb > .18) add(r, bb * .8, SKIN); else bolt(p, r);
  flowerSDF(p, r);
  umbrellaSDF(p, r);
  // boat
  vec3 bp = boatPos(); float bt = length(p - bp - vec3(0., .45, 0.)) - 1.55;
  if (bt > .3) add(r, bt * .8, BOAT); else boatSDF(p, r);
  return r;
}

// ---------- surfaces ----------
struct Mat { vec3 color; float rough, wet, thin; vec3 emit; vec3 n; };
vec3 bump(vec3 n, vec3 p, float size, float amount) {
  p /= size; float k = noise(p); vec3 g = vec3(noise(p + vec3(.1, 0, 0)), noise(p + vec3(0, .1, 0)), noise(p + vec3(0, 0, .1))) - k;
  return normalize(n - amount * 10. * (g - n * dot(g, n)));
}
vec3 lampColor() { if (uStudio > .5) return vec3(1., .87, .73) * uGlow * 6.2; return WARM * uGlow * 5.5; }

Mat material(vec3 p, vec3 n, float id) {
  Mat m = Mat(vec3(.2), .6, .05, 0., vec3(0), n);
  float k = noise(p * 3.), f = noise(p * 37.);
  if (id == STUDIO) {
    float rr = length(p.xz);
    m.color = mix(vec3(.20, .225, .26), vec3(.085, .10, .125), smoothstep(.5, 4.5, rr)) * (.92 + .08 * noise(p * 5.));
    m.rough = .84; m.wet = .0;
    return m;
  }
  if (id == ROCK) {
    float h = p.y - ground(p.xz);
    vec3 base = mix(vec3(.032, .035, .042), vec3(.080, .078, .070), k) * (.62 + .52 * f);
    float moss = smoothstep(.55, .92, n.y) * smoothstep(.12, .40, h) * smoothstep(.30, .68, noise(p.xz * 1.4 + 4.));
    base = mix(base, vec3(.042, .082, .028) * (.6 + f), moss * (1. - .45 * uStorm));
    m.color = base; m.rough = mix(.56, .22, clamp(.12 + .8 * uStorm, 0., 1.)); m.wet = .035 + .05 * uStorm;
    m.n = bump(n, p, .09, .16);
  } else if (id == BOULDER) {
    m.color = mix(vec3(.030, .034, .040), vec3(.070, .070, .066), noise(p * 8.)) * (.65 + .5 * f);
    float moss = smoothstep(.45, .85, n.y + .4 * noise(p * 3.)); m.color = mix(m.color, vec3(.040, .075, .028), moss * (1. - .4 * uStorm));
    m.rough = mix(.5, .24, clamp(.15 + .8 * uStorm, 0., 1.)); m.wet = .035 + .05 * uStorm; m.n = bump(n, p, .07, .2);
  } else if (id == FAR) {
    m.color = vec3(.020, .027, .036); m.rough = .8; m.wet = .05;
  } else if (id == WATER) {
    float e = .06, h0 = waveH(p.xz), hx = waveH(p.xz + vec2(e, 0.)), hz = waveH(p.xz + vec2(0., e));
    vec3 wn = normalize(vec3(-(hx - h0) / e, 1., -(hz - h0) / e));
    vec2 rp = p.xz * 5. + vec2(uTime * .7, -uTime * .5);
    wn = normalize(wn + vec3(noise(rp) - .5, 0., noise(rp + 7.) - .5) * .30 * uRain);
    m.n = wn;
    float rr = length(p.xz);
    float shore = smoothstep(4.9, 3.2, rr);
    float fn = noise(p.xz * 3.4 + vec2(uTime * .5, uTime * .3));
    float foam = clamp(shore * smoothstep(.42, .82, fn + .32 * uStorm) + smoothstep(.36, .72, fn) * .35 * uStorm * smoothstep(0., .10, h0), 0., 1.);
    m.color = mix(vec3(.010, .025, .038), vec3(.26, .33, .37), foam);
    m.rough = mix(.035, .55, foam); m.wet = .09;
  } else if (id == TOWER) {
    float y = p.y, streak = noise(vec3(atan(p.z, p.x) * 5., y * .65, 2.3));
    float w1 = 1. - smoothstep(.25, .31, abs(y - 1.62) + .045 * (noise(p * vec3(4., 8., 4.)) - .5));
    float w2 = 1. - smoothstep(.25, .31, abs(y - 3.20) + .045 * (noise(p * vec3(4., 8., 4.)) - .5));
    vec3 col = mix(vec3(.50, .47, .40), vec3(.34, .088, .055), clamp(w1 + w2, 0., 1.));
    col *= .70 + .42 * streak;
    col = mix(col, vec3(.048, .072, .042), smoothstep(.95, .32, y) * .55 * (.5 + .5 * noise(p * 5.)));
    m.color = col; m.rough = mix(.62, .27, .7 * uStorm); m.wet = .04 + .05 * uStorm; m.n = bump(n, p, .07, .09);
    vec3 dl = PL - p; float d2 = dot(dl, dl), lam = max(dot(n, dl * inversesqrt(d2 + 1e-4)), 0.);
    m.emit += vec3(1., .52, .20) * uLamp * (lam * 5.0 / (d2 + .65) + .04 / (d2 + .4));
  } else if (id == IRON) {
    m.color = mix(vec3(.032, .042, .052), vec3(.075, .055, .040), smoothstep(.55, .8, noise(p * 14.)));
    m.rough = mix(.42, .26, uStorm); m.wet = .05 + .05 * uStorm;
    vec3 dl = PL - p; float d2 = dot(dl, dl), lam = max(dot(n, dl * inversesqrt(d2 + 1e-4)), 0.);
    m.emit += vec3(1., .52, .20) * uLamp * (lam * 6.5 / (d2 + .40) + .05 / (d2 + .3));
  } else if (id == ROOF) {
    vec3 col = mix(vec3(.028, .095, .085), vec3(.05, .13, .11), noise(p * vec3(9., 3., 9.))) * (.6 + .5 * f);
    m.color = mix(col, vec3(.10, .045, .03), smoothstep(.6, .85, noise(p * 6. + 2.)) * .5);
    m.rough = mix(.5, .24, .8 * uStorm); m.wet = .05 + .05 * uStorm; m.n = bump(n, p, .05, .12);
    vec3 dl = PL - p; float d2 = dot(dl, dl), lam = max(dot(n, dl * inversesqrt(d2 + 1e-4)), 0.);
    m.emit += vec3(1., .52, .20) * uLamp * (lam * 4.5 / (d2 + .5) + .06 / (d2 + .35));
  } else if (id == LAMP) {
    vec3 q = p - PL; float g = smoothstep(.0, .25, length(q));
    m.color = vec3(.19, .20, .19); m.rough = .08; m.wet = .08;
    m.emit = mix(vec3(1., .88, .66), vec3(1., .55, .20), g) * (uLamp * 15. + .03) * (.80 + .20 * sin(atan(q.z, q.x) * 6.));
  } else if (id == WOOD) {
    float plank = smoothstep(.012, .004, abs(fract(p.x * 7. + .5) - .5) - .012);
    vec3 col = mix(vec3(.030, .085, .092), vec3(.085, .17, .17), noise(p * 9.)) * (.65 + .4 * f);
    col = mix(col, vec3(.02, .03, .035), plank * .7);
    col = mix(col, vec3(.20, .09, .04), smoothstep(.62, .85, noise(p * 11. + 3.)) * .6);
    m.color = col; m.rough = .4; m.wet = .05 + .05 * uStorm; m.n = bump(n, p, .04, .12);
  } else if (id == WINDOW) {
    m.color = vec3(.03); m.rough = .2;
    float fl = .86 + .14 * sin(uTime * 9. + sin(uTime * 2.3) * 2.);
    m.emit = vec3(1., .58, .24) * (uLamp * 2.4 * fl + .02);
  } else if (id == PETAL) {
    vec3 q = p - uLight; float up = clamp(length(q) / .22, 0., 1.);
    float vein = .72 + .28 * sin(atan(dot(q, cross(vec3(0, 1, 0), vec3(.2, .82, .53))), dot(q, vec3(.2, .82, .53))) * 44.) * up;
    m.color = vec3(.42, .26, .08); m.rough = .38; m.thin = .55;
    m.emit = mix(vec3(1., .64, .20), vec3(1., .34, .06), up) * vein * (.28 + 1.80 * uGlow) * (.92 + .12 * uBloom);
  } else if (id == SEED) {
    m.color = vec3(.4, .25, .1); m.emit = vec3(1., .62, .22) * (.35 + 3.9 * uGlow);
  } else if (id == STEM) {
    m.color = vec3(.085, .15, .045); m.rough = .4; m.thin = .55;
  } else if (id == LEAF) {
    m.color = mix(vec3(.07, .16, .03), vec3(.19, .27, .07), noise(p * 30.)); m.rough = .3; m.thin = .75;
  } else if (id == CAN) {
    vec3 rust = mix(vec3(.30, .32, .34), vec3(.21, .095, .04), smoothstep(.52, .80, noise(p * 9.5 + 2.)));
    float band = smoothstep(.055, .035, abs(p.y - .60));
    m.color = mix(rust, vec3(.50, .44, .30) * (.7 + .3 * noise(p * 20.)), band * .75);
    m.rough = .32; m.wet = .06 + .04 * uStorm; m.n = bump(n, p, .03, .07);
  } else if (id == SOIL) {
    m.color = vec3(.040, .028, .018) * (.6 + .6 * f); m.rough = .92; m.wet = .05 + .05 * uStorm;
  } else if (id == WCAN) {
    m.color = mix(vec3(.045, .15, .16), vec3(.20, .09, .04), smoothstep(.58, .82, noise(p * 22.))); m.rough = .36; m.wet = .06;
  } else if (id == STICK) {
    m.color = vec3(.10, .065, .045) * (.7 + .5 * f); m.rough = .42; m.wet = .06;
  } else if (id == CANOPY) {
    vec3 q = (p - uUmbPos) * uUmbM; float ang = atan(q.z, q.x);
    vec2 cell = floor(vec2(q.y * 8.5, ang * 1.7 + 4.)); float pc = hash(vec2(cell.x + 11., cell.y + 3.));
    float pch = step(.80, pc) * smoothstep(.88, .92, q.y) * smoothstep(1.24, 1.20, q.y);
    vec3 col = mix(vec3(.44, .050, .035), vec3(.62, .54, .37) * (.85 + .2 * f), pch);
    float rib = smoothstep(.42, .50, abs(fract(ang * 1.2732 + .12) - .5));
    col *= 1. - .22 * rib * uUmbOpen;
    col *= .86 + .22 * noise(p * 24.);
    m.color = col; m.rough = mix(.30, .20, uStorm); m.wet = .06; m.thin = .22; m.n = bump(n, p, .04, .06);
  } else if (id == SKIN) {
    vec3 qh = (p - uHeadPos) * uHead;
    vec3 col = mix(vec3(.44, .155, .050), vec3(.11, .08, .055), smoothstep(.60, .72, noise(p * 23.)));
    float faceZone = smoothstep(.134, .148, qh.z) * smoothstep(.128, .094, abs(qh.y)) * smoothstep(.180, .152, abs(qh.x));
    col = mix(col, vec3(.58, .525, .415) * (.86 + .22 * k), faceZone);
    vec2 ck = vec2(abs(qh.x) - .120, qh.y + .050);
    col = mix(col, vec3(.62, .17, .10), faceZone * uFace.z * smoothstep(.038, .010, length(ck)) * .65);
    vec3 e = eyeSpace(qh);
    col *= 1. - .55 * smoothstep(.016, .002, eyelid(e)) * smoothstep(.032, .008, length(e) - EYES);
    m.color = col; m.rough = mix(.44, .22, uSoak); m.wet = .035 + .06 * uSoak; m.thin = .22; m.n = bump(n, p, .035, .04);
  } else if (id == PLATE) {
    m.color = vec3(.55, .50, .39) * (.80 + .30 * noise(p * 36.)); m.rough = .40; m.wet = .04 + .05 * uSoak;
  } else if (id == HEART) {
    m.color = vec3(.45, .28, .12); m.rough = .15;
    m.emit = vec3(1., .55, .20) * (.10 + 4.2 * uHeart);
  } else if (id == ANT) {
    m.color = vec3(.5, .3, .1); m.emit = vec3(1., .58, .22) * (.18 + 2.5 * uHeart);
  } else if (id == LIMB) {
    m.color = vec3(.050, .062, .078) * (.75 + .45 * f); m.rough = mix(.36, .22, uSoak); m.wet = .04 + .06 * uSoak;
  } else if (id == HAND) {
    m.color = vec3(.42, .375, .285) * (.82 + .25 * k); m.rough = .42; m.wet = .04 + .05 * uSoak;
  } else if (id == FOOT) {
    m.color = vec3(.038, .045, .055); m.rough = .55; m.wet = .04 + .05 * uSoak;
  } else if (id == EYE) {
    vec3 q = (p - uHeadPos) * uHead; vec3 e = eyeSpace(q);
    vec3 g = vec3(sin(uGaze.x) * cos(uGaze.y), sin(uGaze.y), cos(uGaze.x) * cos(uGaze.y));
    vec3 ec = vec3(sign(q.x) * EYEP.x, EYEP.y, EYEP.z), v = normalize(q - ec);
    float a = acos(clamp(dot(v, g), -1., 1.)), pupil = .40 + .08 * uFace.w;
    float ring = noise(vec2(atan(v.y - g.y, v.x - g.x) * 7., 2.));
    vec3 iris = mix(vec3(.12, .045, .012), vec3(.85, .42, .09), smoothstep(.2, -.35, v.y - g.y) * .8 + .25 * ring);
    m.color = mix(vec3(.74, .70, .62), iris * smoothstep(.86, .72, a), smoothstep(.86, .80, a));
    m.color *= smoothstep(pupil, pupil + .05, a) + .01;
    m.emit = iris * .25 * uFace.w * smoothstep(.84, .70, a) * smoothstep(pupil, pupil + .06, a);
    m.emit += vec3(1., .93, .82) * (.25 + 1.6 * uFace.w) * smoothstep(.985, .992, dot(v, normalize(g + vec3(-.32, .42, 0.))));
    m.rough = .03; m.wet = .045;
  } else if (id == BOAT) {
    m.color = mix(vec3(.085, .032, .026), vec3(.07, .05, .03), smoothstep(.45, .65, noise(p * 6.))); m.rough = .4; m.wet = .08;
  } else if (id == BOATLAMP) {
    float fl = .85 + .15 * sin(uTime * 9. + sin(uTime * 3.));
    m.color = vec3(.5, .3, .1); m.emit = vec3(1., .56, .20) * (4.2 * fl);
  }
  if (uFlame > .001) {
    vec3 dv = p - uFlamePos; float d2 = dot(dv, dv);
    float lam = max(dot(n, -dv * inversesqrt(d2 + 1e-4)), 0.);
    m.emit += vec3(1., .54, .19) * uFlame * (lam * .9 / (d2 + .045) + .05 / (d2 + .07));
  }
  return m;
}

// ---------- sky, fog colour and lightning ----------
vec3 sky(vec3 d) {
  if (uStudio > .5) { float h = smoothstep(-.15, .6, d.y); return mix(vec3(.060, .072, .094), vec3(.155, .185, .225), h) + vec3(.04, .05, .065) * smoothstep(.1, .7, d.y); }
  float y = max(d.y, 0.);
  vec2 hd = d.xz / (abs(d.y) + .38);
  float cl = noise(hd * 1.25 + vec2(uTime * .018, 0.));
  cl = smoothstep(.34, .74, cl);
  float cl2 = noise(hd * 3.1 - vec2(uTime * .030, 1.7));
  vec3 dusk = mix(vec3(.040, .070, .110), vec3(.095, .165, .265), smoothstep(0., .5, y));
  float glow = max(dot(normalize(d.xz + 1e-4), normalize(vec2(-.55, -.83))), 0.);
  dusk += vec3(.60, .30, .14) * .30 * pow(glow, 3.) * exp(-y * 7.);
  dusk = mix(dusk, vec3(.15, .20, .27), cl * .55);
  vec3 storm = mix(vec3(.011, .018, .030), vec3(.032, .050, .078), smoothstep(0., .6, y));
  storm += vec3(.030, .045, .065) * cl * .9 + vec3(.05, .062, .078) * cl2 * .4;
  vec3 c = mix(dusk, storm, uStorm);
  c += vec3(.55, .65, .85) * uFlash * (.25 + .75 * cl) * (1. - .45 * smoothstep(.3, .9, y));
  return c;
}

// ---------- sparks: rain, the lamp beam, the boat lantern, water drops, dust ----------
vec3 sparks(vec3 o, vec3 d, float t) {
  vec3 s = vec3(0);
  if (uStudio > .5) return s;
  // watering stream: droplets falling from the spout to the soil
  if (uWater > .01) {
    vec3 a = vec3(1.13, .72, 1.48), b = vec3(1.50, .74, 1.31);
    for (int i = 0; i < 7; i++) {
      float ph = fract(uTime * 1.9 + float(i) / 7.);
      float on = smoothstep(0., .15, uWater) * smoothstep(1., .8, ph);
      vec3 c = mix(a, b, ph) + vec3(0., .17 * sin(3.1416 * ph), 0.);
      vec3 v = c - o; float k = dot(v, d), q = length(v - d * k);
      if (k < t) s += vec3(.55, .70, .85) * 1.25 * on * exp(-pow(q / (.011 + .0025 * k), 2.));
    }
  }
  // rain streaks in the air (blocked by the umbrella and roof, because they only count before the hit)
  if (uRain > .01) {
    vec3 wind = vec3(.28 + .34 * uStorm, 0., .09);
    for (int i = 0; i < 24; i++) {
      float h1 = hash(vec2(float(i), 7.)), h2 = hash(vec2(float(i), 13.)), h3 = hash(vec2(float(i), 29.));
      float on = smoothstep(0., .18, uRain - .12 * h3);
      if (on > 0.) {
        float sp = 8.5 + 3.5 * h1;
        float y = 7.4 - mod(uTime * sp + h2 * 17., 7.4);
        vec2 xz = vec2(h1 - .5, h2 - .5) * vec2(13., 12.) + vec2(.2, -.6);
        float len = .38 + .30 * h3;
        vec3 a = vec3(xz.x + wind.x * (y + len), y + len, xz.y + wind.z * (y + len));
        vec3 b = vec3(xz.x + wind.x * y, y, xz.y + wind.z * y);
        vec3 ba = b - a, oa = o - a;
        float baba = dot(ba, ba), u = dot(d, ba), rdoa = dot(d, oa), baoa = dot(ba, oa);
        float sn = clamp((baoa - rdoa * u) / max(baba - u * u, 1e-4), 0., 1.);
        float tn = sn * u - rdoa; tn = clamp(tn, 0., t);
        sn = clamp((baoa + tn * u) / baba, 0., 1.);
        vec3 pc = o + d * tn - (a + ba * sn); float q2 = dot(pc, pc);
        float rad = .010 + .0026 * tn;
        vec3 mid = a + ba * (sn * .5);
        float warm = 1. + uLamp * 9. * exp(-dot(mid - PL, mid - PL) * .55);
        s += vec3(.42, .58, .78) * 1.05 * on * warm * exp(-q2 / (rad * rad)) * exp(-tn * FOG) * (.55 + .45 * h3);
      }
    }
  }
  // the lighthouse lamp: halo and rotating beam
  if (uLamp > .003) {
    vec3 v = PL - o; float k = dot(v, d), q = length(v - d * k);
    if (k > 0. && k < t) s += WARM * uLamp * exp(-k * FOG) * (smoothstep(.42, .26, q) * 5. + .05 / (q * q + .025));
    float ba = uTime * .95 + 1.3;
    vec3 bd = normalize(vec3(sin(ba), -.065, cos(ba)));
    vec3 w0 = o - PL;
    float b = dot(d, bd), dd = dot(d, w0), db = dot(bd, w0), den = max(1. - b * b, 1e-3);
    float sc = clamp((db - b * dd) / den, .35, 24.), tc = (b * db - dd) / den;
    if (tc > 0. && tc < t) {
      vec3 qq = o + d * tc - PL - bd * sc; float rad = .085 + .088 * sc;
      s += WARM * uLamp * .62 * exp(-dot(qq, qq) / (rad * rad)) * exp(-sc * .105) * smoothstep(.35, 1.1, sc) * exp(-tc * FOG);
    }
  }
  // the little lantern on the boat far out
  {
    vec3 bl = boatPos() + vec3(.08, .97, .14);
    vec3 v = bl - o; float k = dot(v, d), q = length(v - d * k);
    if (k > 0. && k < t) {
      float fl = .85 + .15 * sin(uTime * 9. + sin(uTime * 3.));
      s += vec3(1., .58, .24) * (4.0 * fl) * exp(-k * FOG) * (smoothstep(.17, .055, q) + .013 / (q * q + .016));
    }
  }
  // the match flame in Bolt's hands at the lantern
  if (uFlame > .001) {
    vec3 v = uFlamePos - o; float k = dot(v, d), q = length(v - d * k);
    if (k > 0. && k < t) {
      float fl = .82 + .18 * sin(uTime * 31. + sin(uTime * 5.3) * 2.) * sin(uTime * 13.);
      s += vec3(1., .60, .22) * uFlame * fl * exp(-k * FOG) * (smoothstep(.105, .032, q) * 2.4 + .008 / (q * q + .002) * 2.0 + smoothstep(.022, .007, q) * 7. * vec3(.5, .25, .05));
    }
  }
  // warm dust motes around Sunny
  for (int i = 0; i < 8; i++) {
    vec3 h = vec3(hash(vec2(float(i), 41.)), hash(vec2(float(i), 43.)), hash(vec2(float(i), 47.)));
    vec3 c = uLight + (h - .5) * vec3(1.0, .72, 1.0) + .045 * sin(uTime * .8 + h * 30.);
    vec3 v = c - o; float k = dot(v, d), q = length(v - d * k);
    if (k < t) s += vec3(1., .60, .25) * uGlow * .30 * exp(-pow(q / (.008 + .003 * h.x), 2.)) * exp(-k * FOG);
  }
  return s;
}
