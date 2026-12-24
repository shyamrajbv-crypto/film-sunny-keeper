"""build_bed.py - builds film/bed.wav (52.4 s): sea, storm, footsteps, watering, match, lamp, umbrella, thunder and a small score.
Sources: film/sfx/sea1.mp3, sea2.mp3, rain1.mp3, rain2.mp3 (CC BY / CC0, see sfx/CREDITS.txt) + numpy synthesis.
Everything is placed on the word/action times from film/story.js and film/voice.words.json."""
import os, subprocess, json
import numpy as np

SR = 48000
LEN = 52.45
N = int(LEN * SR)
T = np.arange(N) / SR
SFX = "film/sfx"
rng = np.random.default_rng(7)

def db(x): return 10 ** (x / 20)

def decode(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype="<f4").reshape(-1, 2).astype(np.float64)

def source(name, offset=0.0, gain=1.0, norm=True):
    a = decode(os.path.join(SFX, name)); a = a[int(offset * SR):]
    if norm:
        r = np.sqrt(np.mean(a ** 2)); a = a / (r + 1e-9)
    reps = int(np.ceil(N / len(a))) + 1
    a = np.tile(a, (reps, 1))[:N]
    # tiny fades at the wrap so the loop does not click
    k = int(.8 * SR); env = np.ones(N); env[:k] = np.linspace(0, 1, k); env[-k:] = np.linspace(1, 0, k)
    return a * gain * env[:, None]

def curve(pairs):
    x = np.array([p[0] for p in pairs]); y = np.array([p[1] for p in pairs])
    out = np.interp(T, x, y)
    # smooth the corners over 0.35 s
    w = int(.35 * SR); ker = np.hanning(w); ker /= ker.sum()
    return np.convolve(out, ker, mode="same")

def pan(mono, p):
    p = np.clip(p, -1, 1); a = (p + 1) * np.pi / 4
    return np.column_stack([mono * np.cos(a), mono * np.sin(a)]) * np.sqrt(2)

def add(buf, sig, t0, gain=1.0):
    i = int(round(t0 * SR))
    if i >= N: return
    if i < 0: sig = sig[-i:]; i = 0
    n = min(len(sig), N - i)
    if sig.ndim == 1: buf[i:i + n] += sig[:n, None] * gain
    else: buf[i:i + n] += sig[:n] * gain

def fft_band(x, lo, hi, slope=.25):
    """soft band-pass of a mono array using an FFT (octave units)"""
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); f[0] = 1e-3
    lf = np.log2(f / lo) / slope; hf = np.log2(f / hi) / slope
    g = 1 / (1 + np.exp(-lf * 4)) / (1 + np.exp(hf * 4))
    return np.fft.irfft(X * g, len(x))

def env_exp(n, attack, tau):
    x = np.arange(n) / SR
    return np.minimum(x / max(attack, 1e-4), 1) * np.exp(-x / tau)

def smoothstep(a, b, x):
    k = np.clip((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k)

# ------------------------------------------------------------------ weather bed
bed = np.zeros((N, 2))
# sea: calm opening, rising with the storm, falling back for the golden end
sea = source("sea1.mp3", offset=6.0)
sea_g = curve([(0, .048), (10.5, .052), (12.8, .060), (14.6, .095), (40.5, .090), (43.0, .075), (48.3, .066), (52.45, .058)])
bed += sea * sea_g[:, None]
sea2 = source("sea2.mp3", offset=0.8, gain=1.0)
sea2 = np.column_stack([np.roll(sea2[:, 0], 3000), np.roll(sea2[:, 1], -1800)])
sea2_g = curve([(0, .022), (12.5, .026), (14.6, .046), (40.5, .046), (47.5, .034), (52.45, .030)])
bed += sea2 * sea2_g[:, None]

# rain: fades in with the storm, heavy until the flower is safe, then a steady drizzle
rain = source("rain1.mp3", offset=36.0)
rain_g = curve([(0, 0), (12.2, 0), (13.4, .020), (14.6, .072), (41.8, .070), (43.0, .060), (49.8, .044), (52.45, .040)])
# soften the single loudest claps in the rain source with a gentle level ride
rain = np.tanh(rain * .9) / .9
bed += rain * rain_g[:, None]
rain2 = source("rain2.mp3", offset=41.0)
rain2 = np.column_stack([np.roll(rain2[:, 0], 7000), np.roll(rain2[:, 1], 2500)])
rain2_g = curve([(0, 0), (12.8, 0), (14.8, .028), (42.0, .028), (50.0, .018), (52.45, .015)])
bed += rain2 * rain2_g[:, None]

# wind: three noisy bands with gusts, louder in the storm and at "wind" (35.98)
wn = rng.standard_normal(N)
wlo = fft_band(wn, 140, 320, .3)
wmid = fft_band(rng.standard_normal(N), 300, 700, .3)
whi = fft_band(rng.standard_normal(N), 650, 1500, .3)
gust = .6 + .4 * np.sin(2 * np.pi * .11 * T + .3) * np.sin(2 * np.pi * .047 * T) + .35 * np.exp(-((T - 16.3) / .7) ** 2) + .5 * np.exp(-((T - 35.9) / .6) ** 2)
w_env = curve([(0, .030), (11.5, .028), (13.2, .070), (14.8, .105), (34.8, .105), (36.1, .150), (38.0, .105), (42.0, .100), (48.0, .065), (52.45, .050)])
wind = (wlo * .9 + wmid * gust + whi * .28 * gust ** 2) * w_env
windR = (fft_band(rng.standard_normal(N), 140, 320, .3) * .9 + fft_band(rng.standard_normal(N), 300, 700, .3) * gust + fft_band(rng.standard_normal(N), 650, 1500, .3) * .28 * gust ** 2) * w_env
bed += pan(wind, -.35) * .6 + pan(windR, .35) * .6

# ------------------------------------------------------------------ small helpers for events
def bell(freq, dur=.8, amp=.1, tau=.45, bright=.35, pan_=0.0):
    n = int(dur * SR); x = np.arange(n) / SR
    y = np.sin(2 * np.pi * freq * x) * np.exp(-x / tau)
    y += .35 * np.sin(2 * np.pi * freq * 2.01 * x + .4) * np.exp(-x / (tau * .55))
    y += bright * .22 * np.sin(2 * np.pi * freq * 3.02 * x + 1.1) * np.exp(-x / (tau * .32))
    y += .12 * np.sin(2 * np.pi * freq * 4.07 * x + 2.0) * np.exp(-x / (tau * .18))
    y *= np.minimum(x / .005, 1)
    return pan(y * amp, pan_)

def noise_burst(dur, lo, hi, tau, amp, attack=.002, slope=.3, pan_=0.0):
    n = int(dur * SR); x = np.arange(n) / SR
    y = fft_band(rng.standard_normal(n + 4096), lo, hi, slope)[2048:2048 + n]
    y = y / (np.sqrt(np.mean(y ** 2)) + 1e-9) * np.sqrt(2) * env_exp(n, attack, tau) * amp
    return pan(y, pan_)

# ------------------------------------------------------------------ footsteps (landing times from story.js)
landings = [1.55, 2.12, 2.74, 31.80, 32.14, 32.68, 33.00, 33.28, 33.86, 34.32, 34.78, 35.22, 35.66, 36.05,
            44.78, 45.36, 45.96, 46.54, 47.10, 47.72, 48.20]
wet_steps = {44.78, 45.36, 45.96, 46.54, 47.10, 47.72, 48.20}
steps = np.zeros((N, 2))
for k, tl in enumerate(landings):
    on_gallery = tl == 36.05
    wet = tl in wet_steps
    # metal foot on wet rock: short clink, small thump, a breath of splash when he is soaked
    amp = .58 if not on_gallery else .42
    cl = np.zeros(int(.5 * SR)); x = np.arange(len(cl)) / SR
    for f, a, tau in [(430 + 25 * (k % 3), .55, .045), (980 + 60 * (k % 2), .35, .032), (1610, .22, .022), (2380, .12, .014)]:
        cl += a * np.sin(2 * np.pi * f * (1 + .003 * np.sin(2 * np.pi * 5 * x)) * x + k) * np.exp(-x / tau)
    cl += .5 * np.sin(2 * np.pi * (88 + 6 * (k % 2)) * x) * np.exp(-x / .055)
    cl += .10 * fft_band(rng.standard_normal(len(cl) + 2048), 1400, 5200, .3)[1024:1024 + len(cl)] * np.exp(-x / .035) * (1.5 if wet else .5)
    if wet:
        sl = fft_band(rng.standard_normal(int(.32 * SR) + 2048), 260, 1300, .35)[1024:1024 + int(.32 * SR)] * env_exp(int(.32 * SR), .03, .09)
        add(steps, pan(sl * .42, -.2 + .1 * (k % 3)), tl + .01, amp)
    add(steps, pan(cl, -.12 + .08 * (k % 3)), tl, amp)
bed += steps

# ------------------------------------------------------------------ watering the flower (7.55 .. 9.9)
n = int(2.6 * SR); x = np.arange(n) / SR
stream = fft_band(rng.standard_normal(n + 4096), 1100, 4200, .3)[2048:2048 + n]
am = .55 + .25 * np.sin(2 * np.pi * 11.5 * x) + .2 * np.sin(2 * np.pi * 6.3 * x + 1.) * np.sin(2 * np.pi * 17 * x)
pour_env = smoothstep(0, .35, x) * (1 - smoothstep(1.95, 2.55, x)) * (.75 + .25 * np.sin(np.pi * x / 2.55))
add(bed, pan(stream * am * pour_env * .050, .15), 7.55)
for k in range(16):
    td = 7.95 + .135 * k + rng.uniform(-.02, .02)
    nb = int(.07 * SR); xb = np.arange(nb) / SR
    f0 = rng.uniform(950, 1500); chirp = np.sin(2 * np.pi * (f0 * xb - 1800 * xb * xb)) * np.exp(-xb / .018) * np.minimum(xb / .003, 1)
    add(bed, pan(chirp * .022, rng.uniform(-.3, .35)), td)
# can clinks (lifting and putting down the watering can)
for tc, pn, a in [(7.56, .25, .035), (9.72, .22, .028)]:
    cl = np.zeros(int(.35 * SR)); xc = np.arange(len(cl)) / SR
    for f, aa, tau in [(1240, .5, .06), (2130, .3, .04), (3180, .2, .025)]: cl += aa * np.sin(2 * np.pi * f * xc) * np.exp(-xc / tau)
    add(bed, pan(cl, pn), tc, a)

# ------------------------------------------------------------------ lamp flicker & going dark (18.29 .. 19.41)
for k in range(26):
    tf = 18.29 + rng.uniform(0, 1.1)
    if tf > 19.40: continue
    b = noise_burst(.05, 1800, 5200, .012, rng.uniform(.018, .040), .001, pan_=rng.uniform(-.2, .1))
    bed[int(tf * SR):int(tf * SR) + len(b)] += b[:max(0, N - int(tf * SR))]
# a little 50 Hz buzz under the flicker
n = int(1.15 * SR); x = np.arange(n) / SR
buzz = (np.sign(np.sin(2 * np.pi * 50 * x)) * .3 + np.sin(2 * np.pi * 100 * x) * .7) * np.minimum(x / .05, 1) * (1 - smoothstep(.95, 1.15, x))
buzz *= (.5 + .5 * (np.sin(2 * np.pi * 17 * x) > -.2))
add(bed, pan(buzz * .018, 0), 18.29)
# power down at 19.41: falling hum + soft thud
n = int(.9 * SR); x = np.arange(n) / SR; ph = 2 * np.pi * np.cumsum(150 * np.exp(-x * 1.5) + 38) / SR
pd = (np.sin(ph) * .8 + np.sin(ph * 2.01) * .2) * np.exp(-x / .28) * np.minimum(x / .01, 1)
add(bed, pan(pd * .065, 0), 19.41)
add(bed, noise_burst(.5, 50, 180, .16, .030, .02, pan_=-.1), 19.41)

# ------------------------------------------------------------------ thunder with the lightning flashes
def thunder(t0, amp, dur, crack, seed, pan_=0.0):
    r = np.random.default_rng(seed); n = int(dur * SR); x = np.arange(n) / SR
    def rum(seed2):
        w = np.random.default_rng(seed2).standard_normal(n + 4096)
        y = fft_band(w, 28, 130, .45)[2048:2048 + n]
        y2 = fft_band(np.random.default_rng(seed2 + 1).standard_normal(n + 4096), 90, 420, .4)[2048:2048 + n]
        e = (1 - np.exp(-x / .10)) * (np.exp(-x / (dur * .26)) + .45 * np.exp(-((x - dur * .38) / (dur * .22)) ** 2))
        e *= .8 + .2 * np.sin(2 * np.pi * 1.7 * x + seed)
        return (y / (np.sqrt(np.mean(y ** 2)) + 1e-9) + .55 * y2 / (np.sqrt(np.mean(y2 ** 2)) + 1e-9)) * e
    L, R = rum(seed), rum(seed + 50)
    y = np.column_stack([L * (.6 - .25 * pan_), R * (.6 + .25 * pan_)]) * amp / 1.6
    if crack > 0:
        cr = fft_band(r.standard_normal(n + 4096), 180, 1500, .35)[2048:2048 + n]
        ce = np.minimum(x / .008, 1) * (np.exp(-x / .16) + .5 * np.exp(-((x - .22) / .07) ** 2))
        y += pan(cr / (np.sqrt(np.mean(cr ** 2)) + 1e-9) * ce * crack, pan_)
    return y

add(bed, thunder(16.82, .24, 3.2, .21, 11, -.2), 0)
add(bed, thunder(36.78, .21, 2.7, .17, 21, .15), 0)
add(bed, thunder(46.48, .12, 3.0, .0, 31, -.1), 0)
add(bed, thunder(19.65, .10, 3.4, .0, 41, .1), 0)

# ------------------------------------------------------------------ the umbrella: picked up, opened, planted (32.06 .. 32.95)
add(bed, noise_burst(.75, 220, 1300, .22, .050, .10, .4, pan_=-.1), 32.06)           # cloth pulled from the rock
# pop + whoosh as the canopy opens
add(bed, noise_burst(.65, 250, 1500, .16, .095, .025, .35, pan_=.15), 32.46)
add(bed, pan(np.sin(2 * np.pi * 128 * np.arange(int(.35 * SR)) / SR) * np.exp(-np.arange(int(.35 * SR)) / SR / .07) * .15, .15), 32.50)
add(bed, noise_burst(.25, 1800, 5200, .05, .035, .004, .3, pan_=.2), 32.55)            # click of the runner
# the umbrella flapping softly in the storm once it is planted (33.0 .. 42.0)
for k in range(9):
    tf = 33.3 + k * 1.0 + rng.uniform(-.15, .15)
    add(bed, noise_burst(.32, 140, 520, .09, rng.uniform(.020, .040), .03, .45, pan_=rng.uniform(-.1, .2)), tf)

# ------------------------------------------------------------------ the match (37.26), shake (37.49), flame until 39.2
add(bed, noise_burst(.20, 2400, 6500, .055, .090, .006, .3, pan_=.05), 37.24)
add(bed, noise_burst(.55, 260, 1200, .19, .065, .05, .4, pan_=.05), 37.33)
add(bed, noise_burst(.16, 2000, 5200, .04, .030, .006, .3, pan_=.02), 37.49)           # the shake
for k in range(22):                                                                    # tiny flame crackles
    tc = 37.45 + rng.uniform(0, 1.75)
    add(bed, noise_burst(.03, 2600, 7500, .008, rng.uniform(.012, .030), .001, .25, pan_=rng.uniform(-.1, .15)), tc)
add(bed, noise_burst(.45, 1400, 5000, .12, .030, .02, .3, pan_=.05), 39.20)            # flame snuffed

# ------------------------------------------------------------------ the lamp catches (39.04)
n = int(1.0 * SR); x = np.arange(n) / SR
f_gl = 92 * np.exp(-x * 1.8) + 42; ph = 2 * np.pi * np.cumsum(f_gl) / SR
whoomp = np.sin(ph) * np.minimum(x / .03, 1) * np.exp(-x / .24)
add(bed, pan(whoomp * .14, 0), 39.04)
add(bed, noise_burst(.9, 120, 900, .26, .090, .04, .4, pan_=0), 39.04)
add(bed, noise_burst(.25, 900, 3500, .06, .040, .01, .3, pan_=0), 39.05)
for i, (f, a) in enumerate([(587.33, .038), (739.99, .030), (880.0, .032), (1174.66, .028), (1479.98, .020), (1760.0, .015)]):
    add(bed, bell(f, 3.8, a, 1.15, .5, pan_=(-1) ** i * .25), 39.07 + .035 * i)

# ------------------------------------------------------------------ the score: pads, bass, bells, sparkles
music = np.zeros((N, 2))

def pad(t0, dur, freqs, amp=.022, attack=1.4, release=1.8, bright=.25, pan_spread=.5):
    n = int(dur * SR); x = np.arange(n) / SR
    env = smoothstep(0, attack, x) * (1 - smoothstep(dur - release, dur, x))
    for i, f in enumerate(freqs):
        for j, det in enumerate([-0.0018, 0.0, 0.0021]):
            ph = rng.uniform(0, 2 * np.pi)
            y = np.sin(2 * np.pi * f * (1 + det) * x + ph)
            y += bright * np.sin(2 * np.pi * 2 * f * (1 + det) * x * 1.0 + ph * 1.7) * np.exp(-x / (dur * .9))
            y += bright * .4 * np.sin(2 * np.pi * 3 * f * (1 + det) * x + ph * .3) * np.exp(-x / (dur * .5))
            y *= .85 + .15 * np.sin(2 * np.pi * (.09 + .023 * i) * x + ph)
            p = pan_spread * np.sin(i * 1.7 + j * 1.1)
            add(music, pan(y * amp * env / 3, p), t0)
    return

# chord progression (roots + open voicings)
pad(0.2, 5.6, [73.42, 146.83, 220.0, 329.63, 369.99], .020, 1.8, 2.2, .22)          # Dadd9 - calm night
pad(4.9, 7.6, [98.0, 146.83, 246.94, 369.99, 440.0], .019, 1.8, 2.0, .22)             # Gmaj9 - Sunny
pad(11.9, 7.8, [61.74, 123.47, 185.0, 246.94, 329.63], .022, 1.4, 2.2, .20)           # Bm(add9) - storm comes
pad(18.9, 6.6, [49.0, 98.0, 146.83, 246.94, 369.99], .020, 1.6, 2.2, .16)             # Gmaj - dark
pad(24.3, 8.4, [92.5, 185.0, 293.66, 329.63, 440.0], .021, 1.6, 2.2, .22)             # Dadd9/F# - he climbs
pad(31.8, 7.2, [110.0, 164.81, 220.0, 277.18, 329.63, 440.0], .022, 1.2, 2.0, .24)   # Aadd9 - under the umbrella
pad(37.2, 5.0, [82.41, 123.47, 196.0, 246.94, 329.63], .022, 1.2, 1.6, .20)           # Em7 - the match
pad(39.15, 4.8, [73.42, 110.0, 146.83, 185.0, 293.66, 369.99, 440.0], .026, .5, 2.4, .28)  # D - lamp catches
pad(41.4, 6.4, [61.74, 123.47, 185.0, 220.0, 293.66, 440.0], .020, 1.6, 1.8, .18)    # Bm7 - soaked
pad(46.7, 5.75, [73.42, 110.0, 146.83, 185.0, 220.0, 293.66, 369.99, 440.0], .030, 1.6, 2.5, .30)  # D - golden bloom

# bass drones
for t0, dur, f, a in [(0.2, 5.4, 73.42, .045), (4.9, 7.4, 49.0, .045), (11.9, 7.6, 61.74, .048), (18.9, 6.6, 49.0, .038),
                      (24.3, 8.2, 46.25, .042), (31.8, 7.0, 55.0, .042), (37.2, 5.0, 41.2, .040), (39.15, 4.6, 73.42, .050),
                      (41.4, 6.2, 61.74, .045), (46.7, 5.7, 73.42, .055)]:
    n = int(dur * SR); x = np.arange(n) / SR
    env = smoothstep(0, 1.2, x) * (1 - smoothstep(dur - 1.6, dur, x))
    y = np.sin(2 * np.pi * f * x) + .3 * np.sin(2 * np.pi * 2 * f * x) * np.exp(-x / (dur * .7))
    add(music, pan(y * env * a, 0), t0)

# bell notes on the story beats
for tb, f, a, p in [(0.65, 293.66, .050, -.2), (1.35, 440.0, .038, .2), (2.05, 369.99, .040, -.1), (3.0, 587.33, .026, .25),
                    (4.85, 392.0, .040, .15), (5.55, 493.88, .034, -.2), (6.25, 587.33, .030, .2),
                    (9.45, 739.99, .040, .2), (9.72, 880.0, .030, -.2), (10.05, 1174.66, .022, .1), (11.2, 659.25, .028, -.1),
                    (13.2, 246.94, .036, -.15), (15.2, 369.99, .028, .1), (17.0, 293.66, .026, -.2),
                    (19.55, 196.0, .032, .0), (21.6, 246.94, .024, .15),
                    (24.6, 440.0, .034, .1), (25.25, 587.33, .030, -.15), (26.5, 369.99, .026, .2),
                    (28.0, 493.88, .028, -.1), (29.6, 329.63, .026, .15),
                    (31.8, 440.0, .032, .15), (32.55, 554.37, .034, -.1), (33.2, 369.99, .028, .2),
                    (35.9, 329.63, .026, -.15), (37.3, 329.63, .032, .1), (37.9, 392.0, .028, -.1),
                    (39.15, 587.33, .052, 0), (39.36, 739.99, .046, -.2), (39.58, 880.0, .042, .2), (39.82, 1174.66, .034, -.15),
                    (40.2, 739.99, .030, .2), (41.0, 587.33, .026, 0),
                    (42.5, 440.0, .030, .15), (43.15, 369.99, .028, -.15),
                    (45.3, 246.94, .034, -.1), (45.9, 293.66, .030, .1), (46.55, 329.63, .026, .15),
                    (47.25, 440.0, .040, -.1), (47.58, 587.33, .038, .15), (47.92, 739.99, .034, -.15), (48.28, 880.0, .034, .1),
                    (48.38, 1174.66, .036, 0), (48.8, 1479.98, .028, .2), (49.3, 880.0, .028, -.2),
                    (50.06, 1174.66, .036, .15), (50.12, 1479.98, .026, -.2), (50.7, 1760.0, .018, .15), (51.35, 1174.66, .022, -.1)]:
    add(music, bell(f, 1.5, a, .55, .4, p), tb)

# Sunny's sparkle (warm little glints when she glows: 8.6 .. 11.6 and 47.2 .. 52)
for k in range(26):
    if k < 9: ts = rng.uniform(8.6, 11.6); a = rng.uniform(.010, .020)
    else: ts = rng.uniform(47.2, 52.0); a = rng.uniform(.010, .022)
    f = rng.choice([1174.66, 1479.98, 1760.0, 2349.32, 2959.96])
    n = int(.35 * SR); x = np.arange(n) / SR
    y = np.sin(2 * np.pi * f * x) * np.exp(-x / .09) * np.minimum(x / .004, 1) * (.6 + .4 * np.sin(2 * np.pi * 9 * x))
    add(music, pan(y * a, rng.uniform(-.5, .5)), ts)

# ------------------------------------------------------------------ final mix of the bed (pre-duck)
bed = (bed * .96 + music * 1.0) * .82
# gentle high-pass at 24 Hz to keep sub rumble from eating headroom, then soft-knee limiter
for c in range(2):
    bed[:, c] = np.fft.irfft(np.fft.rfft(bed[:, c]) * (1 / (1 + (24 / np.maximum(np.fft.rfftfreq(N, 1 / SR), 1e-3)) ** 4)), N)
peak = np.abs(bed).max()
bed = np.tanh(bed * 1.12) / 1.12
# fade in 0.25 s, fade out 0.35 s
fi = int(.25 * SR); fo = int(.35 * SR)
bed[:fi] *= np.linspace(0, 1, fi)[:, None] ** 2; bed[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 2
print(f"raw peak {peak:.3f}; limited peak {np.abs(bed).max():.3f}; rms {np.sqrt(np.mean(bed ** 2)):.3f}")
for a, b in [(0, 6), (6, 12), (12, 19), (19, 25), (25, 32), (32, 37), (37, 42), (42, 47), (47, 52.4)]:
    seg = bed[int(a * SR):int(b * SR)]; print(f"  {a:>4.0f}-{b:<4.0f}s rms {np.sqrt(np.mean(seg ** 2)):.3f} peak {np.abs(seg).max():.2f}")

out = np.clip(bed, -.98, .98)
pcm = (out * 32767).astype("<i2")
import wave
with wave.open("film/bed.wav", "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print("wrote film/bed.wav", len(pcm) / SR, "s")
