#!/usr/bin/env python3
"""Read the pages of a Swedish unit aloud: a narrator, and a voice of their own for every character who speaks.
Writes app/public/story/<unit>-<page>.mp3 (and -slow.mp3). Four steps, WORK is any folder:

  python3 tools/make-voice-lessons.py say   sv4a WORK REFS [seed] [names, e.g. karin,5b]   VoxCPM2 speaks, WORK/raw
  python3 tools/make-voice-lessons.py clean sv4a WORK    Sidon restores the sound to studio quality; mend_voice.py takes
                                                         the raw voice back where Sidon bent or shook it
  python3 tools/make-voice-lessons.py times sv4a WORK    KB-Whisper finds the time of every word, and prints what it hears
  python3 tools/make-voice-lessons.py join  sv4a WORK [pages, e.g. 2,5] [folder]   puts the voices together: every pause, one level

tools/voice-cast.json holds the text of each voice's reference clip (REFS/<name>.wav: designed voices, nobody's real one),
who says each quote of a unit, in order, and which take (seed) is used. Names of takes: a character, page + paragraph (5b),
or the same with s (5bs) for the slow reading.

Needs: pip install "torch==2.8.0" "torchaudio==2.8.0" voxcpm transformers faster-whisper praat-parselmouth soundfile; ffmpeg.
Models (set the folder to use a local copy): VOXCPM openbmb/VoxCPM2, SIDON sarulab-speech/sidon-v0.1 (feature_extractor_cpu.pt,
decoder_cpu.pt), W2V facebook/w2v-bert-2.0 (preprocessor_config.json), WHISPER KBLab/kb-whisper-large (CTranslate2).
On four processor cores one second of speech takes about eight seconds; run `say` with nothing else beside it.
No recording is ever stretched: a slowed voice trembles, and one hears it. A slow version is read again,
phrase by phrase ("slow": true in the plan; <unit>-<page>-slow.mp3). Keep WORK/raw: a changed sentence only needs its own takes.
Then add the unit to app/src/svenska/story-voice.ts, and listen: a sentence can lose a word. Another seed gives another take."""
import difflib, glob, json, os, re, subprocess, sys
import numpy as np

PLAN = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "voice-cast.json"), encoding="utf8"))
SAY = [("4A", "fyra A"), ("5A", "fem A"), ("6A", "sex A")]  # written one way, said another
SR = 48000
# file ending, the narrator's takes, how much longer the pauses are; the slow reading only for a unit with "slow": true
SLOWER = 1.17  # a slow page lasts about this much longer than the normal one (0,85×): what the reading lacks, the pauses give
SPEEDS = [("", "", 1.0), ("-slow", "s", 1.05)]
PAUSE = {".": .75, "!": .7, "?": .75, ":": .5, ",": .32, ";": .5, "…": .2}
BREAKS = "och som med vid på bredvid till i av från för men".split()
BETWEEN = 1.05  # between two paragraphs


def pages(unit):
    for f in glob.glob("app/src/content/svenska/*.ts"):
        s = open(f, encoding="utf8").read()
        i = s.find(f'defineUnit({{id: "{unit}"')
        if i >= 0:
            story = s[i:s.index("wordsSay", i)]
            return [json.loads("[" + m + "]") for m in re.findall(r"\{text: \[(.*?)\], pic:", story, re.S)]
    sys.exit(f"unit {unit} not found")


def script(unit):
    """name of the narrator's take -> [(speaker, text)], and speaker -> everything they say"""
    who, paras, lines = list(PLAN["units"][unit]["speakers"]), {}, {}
    for i, ps in enumerate(pages(unit), 1):
        for j, t in enumerate(ps):
            segs = []
            for k, part in enumerate(re.split("[”“]", t)):
                if part.strip():
                    w = who.pop(0) if k % 2 else "narrator"
                    segs.append((w, part.strip()))
                    if k % 2:
                        lines.setdefault(w, []).append(part.strip())
            paras[f"{i}{'abcdef'[j]}"] = segs
    if who:
        sys.exit(f"{len(who)} speakers too many for {unit}")
    return paras, lines


def speeds(unit):
    return SPEEDS if PLAN["units"][unit].get("slow") else SPEEDS[:1]


def calm(text):
    """the slow reading: a short stop (…) before the small words that begin a new phrase"""
    out, since, words = [], 0, text.split()
    for i, w in enumerate(words):
        if w in BREAKS and since >= 2 and len(re.split(r"[.!?:]", " ".join(words[i:]))[0].split()) >= 2:
            out[-1] += "…"
            since = 0
        out.append(w)
        since = 0 if w[-1] in ".!?:" else since + 1
    return " ".join(out)


def take(unit, name):
    return f"{name}-{PLAN['units'][unit]['takes'].get(name, 1)}"


def load(f, sr=SR):
    r = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", f, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()


def say(unit, work, refs, seed=1, names=None):
    import soundfile, torch
    from voxcpm import VoxCPM
    paras, lines = script(unit)
    jobs = [(n + e, "narrator", (calm if e else str)(" ".join(t for _, t in s))) for n, s in paras.items() for _, e, _ in speeds(unit)] + [(w, w, " ".join(t)) for w, t in lines.items()]
    model = VoxCPM.from_pretrained(os.environ.get("VOXCPM", "openbmb/VoxCPM2"), load_denoiser=False, optimize=False)
    os.makedirs(f"{work}/raw", exist_ok=True)
    for name, who, text in jobs:
        if names and name not in names.split(","):
            continue
        for a, b in SAY + [("…", " ...")]:
            text = text.replace(a, b)
        torch.manual_seed(int(seed))
        ref = f"{refs}/{who}.wav"
        y = model.generate(text=text, reference_wav_path=ref, prompt_wav_path=ref, prompt_text=PLAN["cast"][who],
                           cfg_value=2.0, inference_timesteps=10, retry_badcase=False,
                           max_len=20 + len(text))  # now and then a take never stops by itself
        soundfile.write(f"{work}/raw/{name}-{seed}.wav", y, model.tts_model.sample_rate)
        print(name, seed, round(len(y) / model.tts_model.sample_rate, 1), "s", flush=True)


def used(unit):
    paras, lines = script(unit)
    return [take(unit, n) for n in [*(p + e for _, e, _ in speeds(unit) for p in paras), *lines]]


def clean(unit, work):
    import scipy.signal, soundfile, torch, transformers
    from mend_voice import mend
    d = os.environ.get("SIDON", "sidon")
    prep = transformers.SeamlessM4TFeatureExtractor.from_pretrained(os.environ.get("W2V", "facebook/w2v-bert-2.0"))
    feat, dec = (torch.jit.load(f"{d}/{n}_cpu.pt", map_location="cpu").eval() for n in ("feature_extractor", "decoder"))
    for name in used(unit):
        out, raw = f"{work}/{name}.wav", f"{work}/raw/{name}.wav"
        if not os.path.exists(raw) or os.path.exists(out) and os.path.getmtime(out) > os.path.getmtime(raw):
            continue
        y = load(raw, 16000)
        n = len(y) * 3
        y = scipy.signal.sosfilt(scipy.signal.butter(2, 50, "hp", fs=16000, output="sos"), .9 * y / abs(y).max())
        with torch.inference_mode():
            h = feat(prep(np.pad(y.astype(np.float32), (160, 24160)), sampling_rate=16000, return_tensors="pt")["input_features"])["last_hidden_state"]
            z = dec(h.transpose(1, 2)).view(-1).numpy()[:n]
        z, places = mend(load(raw), z, SR)
        soundfile.write(out, z, SR)
        print(out, "mended at", " ".join(f"{t}s" for t, _ in places) or "no place", flush=True)


def times(unit, work):
    from faster_whisper import WhisperModel
    m, f = WhisperModel(os.environ.get("WHISPER", "KBLab/kb-whisper-large"), device="cpu", compute_type="int8", cpu_threads=4), f"{work}/words.json"
    all_ = json.load(open(f)) if os.path.exists(f) else {}
    for name in used(unit):
        wav = f"{work}/{name}.wav"
        if not os.path.exists(wav) or all_.get(name, {}).get("made") == os.path.getmtime(wav):
            continue
        seg, _ = m.transcribe(load(wav, 16000), language="sv", beam_size=5, condition_on_previous_text=False, word_timestamps=True)
        all_[name] = {"made": os.path.getmtime(wav), "words": [[w.word.strip(), w.start, w.end] for s in seg for w in s.words]}
        print(name, " ".join(w[0] for w in all_[name]["words"]), flush=True)
    json.dump(all_, open(f, "w"), ensure_ascii=False)


def loud(y, n=SR // 100):
    return np.array([np.sqrt(np.mean(y[k:k + n] ** 2)) for k in range(0, len(y) - n + 1, n)])


class Take:
    """a cleaned take, its text and the time of each word in it"""

    def __init__(self, unit, work, name, text):
        name = take(unit, name)
        self.y, self.name = load(f"{work}/{name}.wav"), name
        self.e = loud(self.y)
        self.w = [(w, a, b) for w, a, b in json.load(open(f"{work}/words.json"))[name]["words"]]
        self.text = text.split()
        low = lambda ws: ["".join(c for c in w.lower() if c.isalnum()) for w in ws]
        a, b = low(self.text), low([w[0] for w in self.w])
        self.la, self.lb = np.cumsum([0] + [len(x) for x in a]), np.cumsum([0] + [len(x) for x in b])
        # what is written and what was heard, letter by letter
        self.m = [(x.a, x.b, x.size) for x in difflib.SequenceMatcher(None, "".join(a), "".join(b), autojunk=False).get_matching_blocks()]

    def heard(self, i):
        """word i of the text -> its number among the heard words"""
        if i in (0, len(self.text)):
            return 0 if i == 0 else len(self.w)
        c = self.la[i]
        p = min((x for x in self.m if x[2]), key=lambda x: max(x[0] - c, c - x[0] - x[2], 0))
        c = p[1] + min(max(c - p[0], 0), p[2])
        j = int(np.argmin(abs(self.lb - c)))
        if abs(self.lb[j] - c) > 2:
            sys.exit(f"{self.name}: can't find “{self.text[i]}” among the words heard. Try another take.")
        return j

    def edge(self, i):
        """where word i begins: in the silence between it and the word before"""
        j = self.heard(i)
        if j in (0, len(self.w)):
            return 0 if j == 0 else len(self.y)
        (_, a0, b0), (_, a1, b1) = self.w[j - 1], self.w[j]
        lo = max(int((b0 - .18) * 100), int(a0 * 100) + 8)
        hi = max(int(max(a1 + .22, (a1 + b1) / 2) * 100), lo + 3)
        # the longest silence there (a k or t has a short one inside it), or the quietest place if the words run together
        quiet, best, i = self.e < .02 * np.percentile(self.e, 95), (0, 0), lo
        while i < min(hi, len(quiet)):
            k = i
            while k < len(quiet) and quiet[k]:
                k += 1
            best, i = max(best, (k - i, i)), k + 1
        if best[0] >= 5:
            return (best[1] + best[0] // 2) * (SR // 100)
        s = np.convolve(self.e, np.ones(5) / 5, "same")[lo:hi]
        return (lo + int(np.argmin(s))) * (SR // 100)

    def part(self, i0, i1):
        """the words i0..i1 as phrases [(sound, the mark after it)], one for every punctuation mark"""
        cuts = [i0] + [i for i in range(i0 + 1, i1) if self.text[i - 1][-1] in PAUSE] + [i1]
        return [(level(trim(self.y[self.edge(a):self.edge(b)], self.text[a], self.text[b - 1])), self.text[b - 1][-1]) for a, b in zip(cuts, cuts[1:])]


def trim(y, first, last):
    """from the first sound to the end of the last one, without the breaths around them (a breath, a hole and then the word
    is heard as a stop). The end keeps up to .24 s, so that no word is clipped."""
    n, e = SR // 100, loud(y)
    db = 20 * np.log10(e / np.percentile(e, 95) + 1e-6)
    on, isles, i = db > -44, [], 0
    while i < len(on):
        k = i
        while k < len(on) and on[k]:
            k += 1
        if k - i >= 2:
            isles.append((i, k, db[i:k].max()))
        i = max(k, i + 1)
    # an s before k, t or p stands alone too, just before the word: that one stays
    near = 12 if re.match(r"\W*s[ktp]", first.lower()) else 0
    while len(isles) > 1 and isles[0][2] < -20 and isles[1][0] - isles[0][1] > near:
        isles.pop(0)
    # a k, t or p at the end lets go after a short silence of its own
    let_go = 16 if re.sub(r"\W", "", last)[-1:] in "kptg" else 0
    strong = max(k for k, x in enumerate(isles) if x[2] >= -20)
    end = isles[strong + 1:strong + 2]
    if end and end[0][0] - isles[strong][1] <= let_go:
        end = [(end[0][0], min(end[0][1], end[0][0] + 14), end[0][2])]
        on = on[:end[0][1] + 6]
    else:
        on, end = on[:end[0][0]] if end else on, []
    isles = isles[:strong + 1] + end
    a, b = max(0, isles[0][0] - 5), min(len(on), isles[-1][1] + 24)
    # a stop in the middle of a phrase, where nothing is written, becomes a short one
    keep = np.ones(b - a, bool)
    for (_, k, _), (i, _, _) in zip(isles, isles[1:]):
        if i - k > 28:
            keep[k + 10 - a:i - 8 - a] = False
    x = y[a * n:b * n][np.repeat(keep, n)].copy()
    # a last sound that stops dead (the voice does that at the end of a take) gets a short, natural fall
    d = 20 * np.log10(loud(x) / np.percentile(e, 95) + 1e-6)
    live, strong = np.where(d > -40)[0][-1], np.where(d > -12)[0][-1]
    if live - strong < 6:
        z, w = (live + 1) * n, 9 * n
        x[max(0, z - w):z] *= np.cos(np.linspace(0, np.pi / 2, w))[-min(w, z):] ** .7
    p, q = min(n * 3, len(x)), min(n * 8, len(x))
    x[:p] *= np.linspace(0, 1, p)
    x[-q:] *= np.linspace(1, 0, q)
    return x


def level(x, target=.075):
    """one strength for every phrase, and a slow, gentle lift of the soft beginnings and ends inside it"""
    n, e = SR // 100, loud(x)
    x = x * (target / np.sqrt(np.mean(e[e > .25 * np.percentile(e, 95)] ** 2)))
    p = loud(x) ** 2
    speech = (p > (.12 * target) ** 2).astype(float)
    win = np.hanning(61)
    near = np.convolve(p * speech, win, "same")[:len(p)] / np.maximum(np.convolve(speech, win, "same")[:len(p)], 1e-3)
    g = np.clip(-.6 * 10 * np.log10(np.maximum(near, 1e-9) / target ** 2), -4, 5)
    t = np.where(speech > 0)[0]
    g = np.interp(np.arange(len(p)), t, g[t])
    return x * 10 ** (np.interp(np.arange(len(x)) / n, np.arange(len(g)) + .5, g) / 20)


def save(y, out):
    """one steady gain (never one that moves with the voice), a soft lift of the clear tones and a limiter for the peaks"""
    eq = "highpass=f=70,equalizer=f=3800:t=q:w=0.8:g=1.5,treble=g=2:f=7000"
    pcm = ["-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-"]
    r = subprocess.run(["ffmpeg", *pcm, "-af", eq + ",loudnorm=print_format=json", "-f", "null", "-"], input=y.astype(np.float32).tobytes(), capture_output=True, check=True)
    now = float(re.search(r'"input_i" : "(.*?)"', r.stderr.decode())[1])
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *pcm, "-af", f"{eq},volume={-18 - now}dB,alimiter=limit=0.8:attack=2:release=60:level=disabled",
                    "-ar", "44100", "-b:a", "72k", out], input=y.astype(np.float32).tobytes(), check=True)


def join(unit, work, only="", folder="app/public/story"):
    paras, lines = script(unit)
    voice, said = {w: Take(unit, work, w, " ".join(t)) for w, t in lines.items()}, {}
    # where in a character's take each of their lines begins
    for name, segs in paras.items():
        for k, (who, text) in enumerate(segs):
            if who != "narrator":
                i = sum(len(paras[p][j][1].split()) for p, j in said if paras[p][j][0] == who)
                said[name, k] = i
    quiet = lambda s: np.zeros(int(max(0, s) * SR))
    normal = {}
    for end, slow, longer in speeds(unit):
        page = {}
        for name, segs in paras.items():
            if only and name[:-1] not in only.split(","):
                continue
            text = " ".join(t for _, t in segs)
            tell, at, out = Take(unit, work, name + slow, calm(text) if slow else text), 0, page.setdefault(name[:-1], [])
            for k, (who, text) in enumerate(segs):
                n, after = len(text.split()), segs[k + 1][1] if k + 1 < len(segs) else ""
                parts = tell.part(at, at + n) if who == "narrator" else voice[who].part(said[name, k], said[name, k] + n)
                at += n
                for j, (x, mark) in enumerate(parts):
                    wait = PAUSE[mark] if j + 1 < len(parts) else BETWEEN if not after else .35 if after[0].islower() else PAUSE.get(mark, .5)
                    # the sound already ends with its own quiet tail
                    out += [x, quiet(wait * longer - .24)]
        for p, parts in page.items():
            parts = [quiet(.1), *parts[:-1], quiet(.2)]
            if slow:  # parts: a sound, a wait, a sound, ...
                waits = range(2, len(parts) - 1, 2)
                extra = min(.25, max(0, SLOWER * normal[p] - sum(map(len, parts))) / SR / len(waits))
                parts = [np.concatenate([x, quiet(extra)]) if i in waits else x for i, x in enumerate(parts)]
            y, f = np.concatenate(parts), f"{folder}/{unit}-{p}{end}.mp3"
            normal.setdefault(p, len(y))
            save(y, f)
            print(f, round(len(y) / SR, 1), "s", os.path.getsize(f) // 1000, "KB", flush=True)


if __name__ == "__main__":
    if len(sys.argv) < 4 or sys.argv[1] not in ("say", "clean", "times", "join"):
        sys.exit(__doc__)
    globals()[sys.argv[1]](*sys.argv[2:])
