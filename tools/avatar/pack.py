"""Every array is stored as differences to the previous row, byte planes apart: that halves the gzipped size.
Writes the meshes in one gzipped file: 4-byte header length, JSON header, then the quantised arrays."""
import json, gzip, struct, numpy as np
class Pack:
    def __init__(s): s.meshes, s.buf, s.n = {}, [], 0
    def _add(s, a):
        a = a.reshape(len(a), -1); u = a.view({1: np.uint8, 2: np.uint16, 4: np.uint32}[a.itemsize]); d = u.copy(); d[1:] = u[1:] - u[:-1]
        b = d.T.copy().reshape(-1).view(np.uint8).reshape(-1, a.itemsize).T.tobytes(); b += b"\0" * (-len(b) % 4); o = s.n; s.buf.append(b); s.n += len(b); return o
    def add(s, name, v, t, n, col, W, morphs=None, uv=None):
        """col: (N,4) 0..1 = light in the folds, second colour, third colour, extra"""
        lo, hi = v.min(0), v.max(0); sc = np.maximum(hi - lo, 1e-6)
        ids, first = np.unique(t.reshape(-1), return_index=True); order = ids[np.argsort(first)]; new = np.zeros(len(v), np.int64); new[order] = np.arange(len(order))   # vertices in drawing order
        v, n, col, W, t = v[order], n[order], col[order], W[order], new[t]; uv = uv[order] if uv is not None else None; morphs = {k: x[order] for k, x in morphs.items()} if morphs else None
        q = (np.round((v - lo) / sc * 4095) * 16).astype(np.uint16); 
        i4 = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, i4, 1); w4 = w4 / w4.sum(1, keepdims=True); wq = np.round(w4 * 255).astype(int); wq[:, 0] += 255 - wq.sum(1)
        m = dict(n=len(v), t=len(t) * 3, lo=lo.tolist(), sc=sc.tolist(), p=s._add(q), nm=s._add(np.round(n * 127).astype(np.int8)),
                 c=s._add(np.round(np.clip(col, 0, 1) * 255).astype(np.uint8)), si=s._add(i4.astype(np.uint8)), sw=s._add(wq.astype(np.uint8)),
                 i=s._add(t.reshape(-1, 1).astype(np.uint16)))
        if uv is not None: m["uv"] = s._add(np.round(np.clip(uv, 0, 1) * 65535).astype(np.uint16))
        if morphs:
            m["mo"] = {}
            for k, dv in morphs.items(): r = float(np.abs(dv).max()) or 1; m["mo"][k] = [r, s._add(np.round(dv / r * 32767).astype(np.int16))]
        s.meshes[name] = m
    def save(s, path, **extra):
        h = json.dumps(dict(meshes=s.meshes, **extra), separators=(",", ":")).encode(); h += b" " * (-len(h) % 4)
        with gzip.GzipFile(path, "wb", 9, mtime=0) as f: f.write(struct.pack("<I", len(h)) + h + b"".join(s.buf))
