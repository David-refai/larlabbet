"""Writes the meshes, gzipped. Every array is stored as differences to the row before, with the byte planes apart, which more than halves the size. Blender's axes become three.js axes here (x, z, -y).
save("x.bin")   one file with everything, to look at with view.mjs: 4-byte header length, JSON header, then the arrays
save("folder")  what the app loads: index.bin (header length and header) and one file for each piece with its arrays, so that a page only fetches what is worn or shown. A place in the header counts from the start
                of all arrays laid one after the other (`size` long); `files` says for each file its mark (changes when its content does) and where its arrays belong: place, length, place, length ..."""
import json, gzip, hashlib, os, struct, zlib, numpy as np
class At(int): pass                                                    # a place among the arrays, as it stands in the header
def places(q): return [q] if isinstance(q, At) else [p for r in (q.values() if isinstance(q, dict) else q) for p in places(r)] if isinstance(q, (dict, list, tuple)) else []
TOGETHER = {"cap": "hair", "tie": "hair", "lens": "glass", "hatlogo": "hat"}                   # these lie in the file of the piece they are worn with, as does what every figure has (lash, teeth) in the skin's
def fileof(name): k, _, rest = name.partition("-"); return "skin" if name in ("lash", "teeth") else TOGETHER.get(k, k) + "-" + rest if rest else name
EVERY = {"flat", "shut0", "mouth1", "fistL", "fistR", "thumbL", "thumbR", "sideL", "sideR", "upL", "upR"}                                  # the moves of the skin that every figure needs: flat ears, the start eye shut, and the laugh (mimic.ts finds the line between the lips with it)
def owners(name, info):
    """which file each array of a piece lies in. The moves of the skin that only some faces have lie in files of their own, skin-nose3 ..., and an eye's with the same eye shut: they are four fifths of the skin, and a figure needs a handful of them"""
    for k, v in info.items():
        for m, q in v.items() if k == "mo" and fileof(name) == "skin" else [(None, v)]:
            for p in places(q): yield int(p), fileof(name) if m is None or m in EVERY else "skin-" + m.replace("shut", "eye")
def zipped(path, *parts):
    with open(path, "wb") as o, gzip.GzipFile("", "wb", 9, o, mtime=0) as f:
        for p in parts: f.write(p)
def ax(a): return np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
def walked(t):
    """the same triangles in the order of a walk from neighbour to neighbour: what lies side by side on the piece then does so in the file as well, which often makes it smaller"""
    n = int(t.max()) + 1; at = (np.argsort(t.reshape(-1), kind="stable") // 3).tolist(); todo = np.bincount(t.reshape(-1), minlength=n); first = np.r_[0, np.cumsum(todo)].tolist(); todo = todo.tolist(); T = t.tolist()
    used, seen, clock, out, path, i = [False] * len(T), [-99] * n, 0, [], [], 0
    while len(out) < len(T):
        while path and not todo[path[-1]]: path.pop()                                       # back along the path to a point with triangles left, or on to a loose piece
        if not path:
            while used[i]: i += 1
            path.append(T[i][0])
        c = path[-1]
        while c is not None:
            near = []
            for q in at[first[c]:first[c + 1]]:
                if used[q]: continue
                used[q] = True; out.append(q); near += T[q]
                for p in T[q]:
                    todo[p] -= 1
                    if clock - seen[p] > 16: seen[p] = clock; clock += 1
            path += near; age = {p: clock - seen[p] for p in near if todo[p]}               # next, the oldest neighbour that is still among the last 16 points when its own triangles are done
            c = max(age, key=lambda p: age[p] if age[p] + 2 * todo[p] <= 16 else 0, default=None)
    return t[out]
def weight(v, t):
    """about how many bytes these triangles take in the file"""
    ids, first = np.unique(t.reshape(-1), return_index=True); order = ids[np.argsort(first)]; new = np.zeros(len(v), int); new[order] = np.arange(len(order))
    return sum(len(zlib.compress(np.diff(q, axis=0).astype(np.int16).T.tobytes(), 6)) for q in (new[t].reshape(-1, 1), np.round(v[order] * 5e4)))
def left(v, t, parts):
    """the triangles of the left shoe of a pair, part by part, once it is certain that the right one is its mirror image"""
    L, R = [], []
    for _, a, k in parts or [("", 0, len(t) * 3)]: q = t[a // 3:(a + k) // 3]; assert len(q) % 2 == 0; L.append(q[:len(q) // 2]); R.append(q[len(q) // 2:][:, ::-1])
    assert np.allclose(v[np.concatenate(L)] * [-1, 1, 1], v[np.concatenate(R)], atol=1e-6), "this pair is not mirrored"; return np.concatenate([min(q, walked(q), key=lambda q: weight(v, q)) for q in L])
class Pack:
    def __init__(s): s.meshes, s.buf, s.n, s.extra, s.side, s.order = {}, [], 0, {}, {}, {}     # extra: more fields for the header (the skull for hats). side: which half of the figure each point of a piece is on. order: the points of a piece in the order they are stored
    def _add(s, a):
        a = a.reshape(len(a), -1); u = a.view({1: np.uint8, 2: np.uint16}[a.itemsize]); d = u.copy(); d[1:] = u[1:] - u[:-1]
        b = d.T.copy().reshape(-1).view(np.uint8).reshape(-1, a.itemsize).T.tobytes(); b += b"\0" * (-len(b) % 4); o = s.n; s.buf.append(b); s.n += len(b); return At(o)
    def add(s, name, v, t, col, W=None, uv=None, nm=None, al=None, morphs=None, bits=14, keep=False, wide=False, flat=None, twin=False, **info):
        """col: (N,4) 0..1. W: weights per bone (left out = the mesh follows info['bone'] stiffly). nm: own normals (else they are worked out when loaded). flat: where each point of a cloth lay before it fell into folds.
        twin: a pair of shoes whose right one is the left one mirrored, in every part first the left and then the right (`mirrored` in clothes.py). Only the left one is stored, which halves the file; the app makes the other (app/src/avatar/twin.ts)"""
        if twin: t = left(v, t, info.get("parts"))
        assert len(v) < 65536, name
        ids, first = np.unique(t.reshape(-1), return_index=True); order = ids if keep else ids[np.argsort(first)]; new = np.zeros(len(v), np.int64); new[order] = np.arange(len(order)); t = new[t]   # points in drawing order
        v = ax(v[order]); s.side[name] = np.sign(v[:, 0]); lo, hi = v.min(0), v.max(0); sc = np.maximum(hi - lo, 1e-6); q = (np.round((v - lo) / sc * (2 ** bits - 1)) * 2 ** (16 - bits)).astype(np.uint16)
        m = dict(n=len(v), t=len(t) * 3, lo=[round(float(x), 6) for x in lo], sc=[round(float(x) * (65536 / 65535 if bits == 16 else (2 ** 16) / (2 ** 16 - 2 ** (16 - bits))), 6) for x in sc], p=s._add(q), c=s._add(np.round(np.clip(col[order], 0, 1) * 255).astype(np.uint8)), i=s._add(t.reshape(-1, 1).astype(np.uint16)), **info, **({"twin": 1} if twin else {}))
        if W is not None:
            W = W[order]; i4 = np.argsort(-W, 1)[:, :5]; w4 = np.take_along_axis(W, i4, 1); w4 = w4[:, :4] - w4[:, 4:]; i4 = i4[:, :4]; w4 = w4 / w4.sum(1, keepdims=True)      # at most four bones move a point. The fifth one's weight is taken off the others too, so that a bone fades out where another one takes its place, and the cloth has no step there
            wq = np.round(w4 * 255).astype(int); wq[:, 0] += 255 - wq.sum(1); i4 = np.where(wq > 0, i4, 0)
            m.update(si=s._add(i4.astype(np.uint8)), sw=s._add(wq.astype(np.uint8)))
        if nm is not None: m["nm"] = s._add(np.round(ax(nm[order]) * 127).astype(np.int8))
        if al is not None: m["al"] = s._add(np.round(ax(al[order]) * 127).astype(np.int8))
        if flat is not None: F = ax(flat[order]); lo, sc = F.min(0), np.maximum(np.ptp(F, 0), 1e-6); m["fl"] = [round(float(x), 6) for x in (*lo, *(sc * 65536 / 65528))]; m["f"] = s._add((np.round((F - lo) / sc * 8191) * 8).astype(np.uint16))
        if wide: a, b = uv.min(0), np.ptp(uv, 0); m["us"] = [round(float(x), 5) for x in (a[0], b[0], a[1], b[1])]; uv = (uv - a) / b      # coordinates in metres instead of 0..1
        if uv is not None: m["uv"] = s._add(np.round(np.clip(uv[order], 0, 1) * 65535).astype(np.uint16))
        s.meshes[name], s.order[name] = m, order
        for k, dv in (morphs or {}).items(): s.move(name, k, dv)
        return order
    def move(s, name, key, dv):
        """a move for a piece that is in the file: how far each of its points goes (metres, in the order they had when the piece was added)"""
        dv = ax(dv[s.order[name]]); hit = np.where(np.abs(dv).max(1) > 2e-5)[0]
        if len(hit): a, b = int(hit[0]), int(hit[-1]) + 1; r = float(np.abs(dv).max()); s.meshes[name].setdefault("mo", {})[key] = [round(r, 6), s._add(np.round(dv[a:b] / r * 2047).astype(np.int16)), a, b - a]
    def inwards(s, name, key, d):
        """one more move for a piece that is in the file already: both its halves go d metres in towards the middle of the figure"""
        q = np.zeros((len(s.side[name]), 3), np.int16); q[:, 0] = -2047 * s.side[name]; s.meshes[name].setdefault("mo", {})[key] = [round(d, 6), s._add(q), 0, len(q)]
    def locks(s, name, groups, **info):
        """hair: only the paths of the locks; the app lays the rounded locks along them (hair.py explains the numbers). in = an inner layer, f = hangs free, so that no hat presses it, turn = a round loc whose hairs wind round it, braid = a thin plait: the three strands are drawn on it by the shader"""
        out = []
        for g in groups:
            if g.get("sheet"):
                m, n = g["P"].shape[:2]; P = ax(g["P"].reshape(-1, 3)); lo, sc = P.min(0), np.maximum(np.ptp(P, 0), 1e-6); out.append(dict(m=m, n=n, k=0, c=g["c"], flip=g["flip"], tip=list(g["tip"]), lo=[round(float(x), 6) for x in lo], sc=[round(float(x) * 65536 / 65528, 6) for x in sc],
                    **({"in": 1} if g.get("inner") else {}), **({"f": 1} if g.get("free") else {}), p=s._add((np.round((P - lo) / sc * 8191) * 8).astype(np.uint16)), x=s._add(np.round(g["ao"].reshape(-1, 1) * 255).astype(np.uint8)), q=s._add(np.round(np.clip(np.c_[g["tone"], g["seed"], g["hw"] / .06], 0, 1) * 255).astype(np.uint8)))); continue
            m, n = g["P"].shape[:2]; P = ax(g["P"].reshape(-1, 3)); lo, sc = P.min(0), np.maximum(np.ptp(P, 0), 1e-6); w, h = float(g["W"].max()), float(g["H"].max())
            out.append(dict(m=m, n=n, k=g["K"], tip=list(g["tip"]), w=round(w, 6), h=round(h, 6), lo=[round(float(x), 6) for x in lo], sc=[round(float(x) * 65536 / 65528, 6) for x in sc], **({"in": 1} if g.get("inner") else {}), **({"f": 1} if g.get("free") else {}), **({"s": g["soft"]} if g.get("soft") else {}), **({"turn": g["turn"]} if g.get("turn") else {}), **({"braid": 1} if g.get("braid") else {}), p=s._add((np.round((P - lo) / sc * 8191) * 8).astype(np.uint16)), nm=s._add(np.round(ax(g["N"].reshape(-1, 3)) * 127).astype(np.int8)),
                x=s._add(np.round(np.c_[g["W"].reshape(-1) / w, g["H"].reshape(-1) / h, g["ao"].reshape(-1)] * 255).astype(np.uint8)), q=s._add(np.c_[np.round(np.c_[g["tone"], g["seed"]] * 255), np.clip(np.round(g["far"] * 1000), 0, 255)].astype(np.uint8))))
        s.meshes[name] = dict(locks=out, bone="head", **info)
    def balls(s, name, sets, **info):
        """small round curls: only where each lies, which way it faces, its size, its turn, its strands and how much light reaches it; the app builds them (curls.ts)"""
        out = []
        for g in sets:
            P = ax(g["at"]); lo, sc = P.min(0), np.maximum(np.ptp(P, 0), 1e-6); r = float(g["R"].max()); out.append(dict(m=len(P), rings=g["rings"], segs=g["segs"], turns=g["turns"], r=round(r, 6), lo=[round(float(x), 6) for x in lo], sc=[round(float(x) * 65536 / 65528, 6) for x in sc], p=s._add((np.round((P - lo) / sc * 8191) * 8).astype(np.uint16)),
                q=s._add(np.c_[np.round(ax(g["out"]) * 127).astype(np.int8).view(np.uint8), np.round(g["R"] / r * 255).astype(np.uint8), (np.round(g["spin"] / (2 * np.pi) * 127).astype(int) + 128 * (g["way"] < 0)).astype(np.uint8), np.round(np.clip(np.c_[g["tone"], g["seed"], g["light"]], 0, 1) * 255).astype(np.uint8)])))
        s.meshes[name] = dict(curls=out, bone="head", **info)
    def save(s, path, **extra):
        head = dict(meshes=s.meshes, **s.extra, **extra); raw = b"".join(s.buf)
        def packed(h): h = json.dumps(h, separators=(",", ":")).encode(); h += b" " * (-len(h) % 4); return struct.pack("<I", len(h)) + h
        if path.endswith(".bin"): zipped(path, packed(head), raw); return
        at = {o: len(b) for o, b in zip(np.cumsum([0] + [len(b) for b in s.buf]).tolist(), s.buf)}; use = {}
        for q in (s.meshes, extra["items"]):
            for name, info in q.items():
                for p, f in owners(name, info): use.setdefault(p, set()).add(f)
        lost = [o for o in at if len(use.get(o, ())) != 1]; assert not lost, f"{len(lost)} arrays belong to no piece, or to two files: {[(o, use.get(o)) for o in lost[:4]]}"
        os.makedirs(path, exist_ok=True); files = {}
        for f in sorted({f for q in use.values() for f in q}):
            mine = [o for o in sorted(at) if f in use[o]]; r = []
            for o in mine:
                if r and r[-2] + r[-1] == o: r[-1] += at[o]
                else: r += [o, at[o]]
            data = b"".join(raw[a:a + n] for a, n in zip(r[::2], r[1::2])); files[f] = [hashlib.sha1(data).hexdigest()[:8], r]; zipped(os.path.join(path, f + ".bin"), data)
        zipped(os.path.join(path, "index.bin"), packed(dict(head, files=files, size=len(raw), **{"in": {n: fileof(n) for n in s.meshes if fileof(n) != n}})))
        for f in os.listdir(path):
            if f.endswith(".bin") and f != "index.bin" and f[:-4] not in files: os.remove(os.path.join(path, f))          # a piece that is gone
