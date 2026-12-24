"""cam_eval.py [motion.json] - check camera turn/push rates from the table in film/story.js,
or from a motion.json when given. Mirrors scripts/check_camera.py limits (10 deg/s, 30 inside --circle)."""
import json, re, sys
import numpy as np

def path_eval(rows, t):
    t = min(max(t, rows[0][0]), rows[-1][0])
    i = max(next(k for k, r in enumerate(rows) if r[0] >= t), 1) - 1
    a, b = rows[i], rows[i + 1]; d = b[0] - a[0]; k = (t - a[0]) / d
    out = []
    for c in range(1, len(a)):
        def speed(j):
            if j == 0 or j == len(rows) - 1: return 0.0
            return (rows[j + 1][c] - rows[j - 1][c]) / (rows[j + 1][0] - rows[j - 1][0])
        out.append(a[c] * (1 + 2 * k) * (1 - k) ** 2 + speed(i) * d * k * (1 - k) ** 2 + b[c] * k * k * (3 - 2 * k) - speed(i + 1) * d * k * k * (1 - k))
    return out

def cam_at(rows, t):
    a, d, h = path_eval(rows, t)[:3]; s = path_eval(rows, t + .15); r = a * np.pi / 180
    return np.array([d * np.sin(r), h, d * np.cos(r)]), np.array([s[3], s[4], s[5]]), s[6]

def limit(rows, fps=24, n=1258, circle=(1, 0)):
    p, l = [], []
    for i in range(n):
        c, k, _ = cam_at(rows, i / fps); p.append(c); l.append(k)
    p, l = np.array(p), np.array(l)
    d = l - p; dist = np.linalg.norm(d, axis=1); f = d / dist[:, None]; T = np.arange(1, n) / fps
    ang = np.degrees(np.arctan2(np.linalg.norm(np.cross(f[:-1], f[1:]), axis=1), (f[:-1] * f[1:]).sum(1)))
    turn = ang * fps; v = np.diff(p, axis=0) * fps
    tj = np.r_[0, np.linalg.norm(np.diff(np.diff(f, axis=0), axis=0), axis=1)] * 57.3 * fps
    pj = np.r_[0, np.linalg.norm(np.diff(v, axis=0), axis=1)] / dist[1:]
    lim = np.where((T >= circle[0]) & (T <= circle[1]), 30., 10.)
    res = []
    for name, x, li, u in [("turn", turn, lim, "deg/s"), ("jolt", tj, lim * 0 + 2, "deg/s"), ("push", pj, lim * 0 + .05, "dist/s")]:
        bad = x > li
        idx = np.where(bad)[0]
        ranges = []
        if len(idx):
            st = pr = idx[0]
            for j in idx[1:]:
                if j > pr + 2: ranges.append((st, pr)); st = j
                pr = j
            ranges.append((st, pr))
        worst = int(np.argmax(x / li))
        res.append((name, int(bad.sum()), float((x / li).max()), float(T[worst]), [(round(float(T[a]), 2), round(float(T[min(b, len(T) - 1)]), 2), round(float(x[a:b + 1].max()), 2)) for a, b in ranges]))
    return res

def table_from_story(path="film/story.js"):
    s = open(path).read(); block = re.search(r"const table = path\(\[(.*?)\]\);", s, re.S).group(1)
    return [[float(x) for x in m.split(",")] for m in re.findall(r"\[([^\[\]]+)\]", block)]

if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1].endswith(".json"):
        m = json.load(open(sys.argv[1])); rows = None
        p = np.array([f["cam"] for f in m["frames"]], float); l = np.array([f["look"] for f in m["frames"]], float); fps = m["fps"]
        d = l - p; dist = np.linalg.norm(d, axis=1); f = d / dist[:, None]; T = np.arange(1, len(p)) / fps
        ang = np.degrees(np.arctan2(np.linalg.norm(np.cross(f[:-1], f[1:]), axis=1), (f[:-1] * f[1:]).sum(1))); turn = ang * fps
        v = np.diff(p, axis=0) * fps; tj = np.r_[0, np.linalg.norm(np.diff(np.diff(f, axis=0), axis=0), axis=1)] * 57.3 * fps
        pj = np.r_[0, np.linalg.norm(np.diff(v, axis=0), axis=1)] / dist[1:]
        for name, x, li in [("turn", turn, 10.), ("jolt", tj, 2.), ("push", pj, .05)]:
            idx = np.where(x > li)[0]
            print(f"{name}: {len(idx)} over, max {x.max():.2f} at {T[int(np.argmax(x))]:.2f}s" + (f", first {T[idx[0]]:.2f}s last {T[idx[-1]]:.2f}s" if len(idx) else ""))
    else:
        rows = table_from_story()
        for name, bad, mx, at, ranges in limit(rows):
            print(f"{name}: {bad} over, peak {mx:.2f}x limit at {at:.2f}s {ranges[:10]}")
