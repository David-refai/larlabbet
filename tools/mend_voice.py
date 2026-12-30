"""mend(raw, cleaned, sr): where the restoration bent the pitch, made it tremble, or lost or added a sound, the raw take goes back in,
coloured like the restored sound so that nobody hears a seam. Returns the sound and the mended places (s)."""
import numpy as np, scipy.signal as ss, scipy.ndimage as nd, parselmouth as pm
def mend(a, b, sr=48000):
    L = min(len(a), len(b)); a, b = a[:L].astype(float), b[:L].astype(float)
    H = sr // 200; n = L // H
    env = lambda z: np.sqrt(np.convolve(z ** 2, np.ones(H * 4) / (H * 4), "same"))
    ea, eb = env(a), env(b); k = np.arange(-sr // 40, sr // 40, 48); c = sr // 20
    lag = int(k[np.argmax([np.dot(ea[c:-c:48], eb[c + q:L - c + q:48]) for q in k])]); a = np.roll(a, lag)
    a *= np.sqrt(np.mean(b ** 2) / np.mean(a ** 2))
    def f0(z):
        p = pm.Sound(z / abs(z).max() * .8, sr).to_pitch_ac(time_step=.005, pitch_floor=100, pitch_ceiling=450)
        v = p.selected_array["frequency"]; t = (np.arange(n) + .5) * .005; i = np.clip(np.round((t - p.xs()[0]) / .005).astype(int), 0, len(v) - 1); return v[i]
    p, q = f0(a), f0(b); both = (p > 0) & (q > 0); ct = lambda z: 1200 * np.log2(np.where(z > 0, z, 1))
    db = lambda z: 20 * np.log10(env(z)[H // 2::H][:n] + 1e-6); la, lb = db(a), db(b); top = np.percentile(la, 95)
    runs = lambda m, w: nd.binary_opening(m, np.ones(w))
    bend = lambda z: np.where(nd.binary_erosion(z > 0, np.ones(3)), np.abs(np.convolve(ct(z), [1, -2, 1], "same")), 0)
    mean = lambda x: np.convolve(x, np.ones(16) / 16, "same"); wa, wb = mean(bend(p)), mean(bend(q))
    bad = runs(both & (abs(ct(q) - ct(p)) > 60), 6) | (runs((wb > 2 * wa) & (wb - wa > 12), 5) & (lb > top - 25)) | runs((la > top - 26) & (lb < la - 9), 6) | runs((lb > top - 26) & (lb > la + 9), 6) | runs((p > 0) & (q == 0) & (la > top - 22), 8)
    bad = nd.binary_closing(np.pad(nd.binary_dilation(bad, np.ones(11)), 20), np.ones(17))[20:-20]
    kw = dict(fs=sr, nperseg=2048, noverlap=2048 - 512); _, _, A = ss.stft(a, **kw); _, _, B = ss.stft(b, **kw)
    sm = lambda M: nd.gaussian_filter(np.log(abs(M) ** 2 + 1e-10), (12, 40)); g = np.exp(np.clip(sm(B) - sm(A), -4, 4) / 2)   # slow in time: the colour, not the wobble
    _, col = ss.istft(A * g, **kw); col = col[:L]; w = nd.gaussian_filter1d(nd.binary_dilation(bad, np.ones(5)).astype(float), 2.5); w = np.interp(np.arange(L) / H, np.arange(n) + .5, w)
    lab, m = nd.label(bad); return (b * (1 - w) + col * w).astype(np.float32), [(round(s.start * .005, 2), round((s.stop - s.start) * .005, 2)) for s, in nd.find_objects(lab)]
