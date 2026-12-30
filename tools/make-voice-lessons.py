#!/usr/bin/env python3
"""Read the pages of a Swedish unit aloud: a narrator, and a voice of their own for every character who speaks.
Writes app/public/story/<unit>-<page>.mp3 and <unit>-<page>-slow.mp3. Four steps, WORK is any folder:

  python3 tools/make-voice-lessons.py say   sv4a WORK REFS [seed] [names, e.g. karin,5b]   VoxCPM2 speaks, WORK/raw
  python3 tools/make-voice-lessons.py clean sv4a WORK    sets the tempo, then Sidon restores the sound to studio quality
  python3 tools/make-voice-lessons.py times sv4a WORK    KB-Whisper finds the time of every word, and prints what it hears
  python3 tools/make-voice-lessons.py join  sv4a WORK    puts the voices together and sets every pause

tools/voice-cast.json holds the text of each voice's reference clip (REFS/<name>.wav: designed voices, nobody's real one),
who says each quote of a unit, in order, and which take (seed) is used. Names of takes: a character, or page + paragraph (5b).

Needs: pip install "torch==2.8.0" "torchaudio==2.8.0" voxcpm transformers faster-whisper pedalboard soundfile; ffmpeg.
Models (set the folder to use a local copy): VOXCPM openbmb/VoxCPM2, SIDON sarulab-speech/sidon-v0.1 (feature_extractor_cpu.pt,
decoder_cpu.pt), W2V facebook/w2v-bert-2.0 (preprocessor_config.json), WHISPER KBLab/kb-whisper-large (CTranslate2).
On four processor cores one second of speech takes about eight seconds; run `say` with nothing else beside it.
The tempo is set BEFORE the restoration: a stretch afterwards roughens the sound again.
Then add the unit to app/src/svenska/story-voice.ts, and listen: a sentence can lose a word. Another seed gives another take."""
import difflib, glob, json, os, re, subprocess, sys
import numpy as np

PLAN = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "voice-cast.json"), encoding="utf8"))
SAY = [("4A", "fyra A"), ("5A", "fem A"), ("6A", "sex A")]  # written one way, said another
SR = 48000
# file ending, tempo, how much longer the pauses are
SPEEDS = [("", .9, 1.0), ("-slow", .72, 1.35)]
PAUSE = {".": .75, "!": .7, "?": .75, ":": .5, ",": .4, ";": .5}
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


def take(unit, name):
    return f"{name}-{PLAN['units'][unit]['takes'].get(name, 1)}"


def load(f, sr=SR):
    r = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", f, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()


def say(unit, work, refs, seed=1, names=None):
    import soundfile, torch
    from voxcpm import VoxCPM
    paras, lines = script(unit)
    jobs = [(n, "narrator", " ".join(t for _, t in s)) for n, s in paras.items()] + [(w, w, " ".join(t)) for w, t in lines.items()]
    model = VoxCPM.from_pretrained(os.environ.get("VOXCPM", "openbmb/VoxCPM2"), load_denoiser=False, optimize=False)
    os.makedirs(f"{work}/raw", exist_ok=True)
    for name, who, text in jobs:
        if names and name not in names.split(","):
            continue
        for a, b in SAY:
            text = text.replace(a, b)
        torch.manual_seed(int(seed))
        ref = f"{refs}/{who}.wav"
        y = model.generate(text=text, reference_wav_path=ref, prompt_wav_path=ref, prompt_text=PLAN["cast"][who],
                           cfg_value=2.0, inference_timesteps=10, retry_badcase=False)
        soundfile.write(f"{work}/raw/{name}-{seed}.wav", y, model.tts_model.sample_rate)
        print(name, seed, round(len(y) / model.tts_model.sample_rate, 1), "s", flush=True)


def used(unit):
    paras, lines = script(unit)
    return [take(unit, n) for n in [*paras, *lines]]


def clean(unit, work):
    import pedalboard, scipy.signal, soundfile, torch, transformers
    d = os.environ.get("SIDON", "sidon")
    prep = transformers.SeamlessM4TFeatureExtractor.from_pretrained(os.environ.get("W2V", "facebook/w2v-bert-2.0"))
    feat, dec = (torch.jit.load(f"{d}/{n}_cpu.pt", map_location="cpu").eval() for n in ("feature_extractor", "decoder"))
    for name in used(unit):
        for end, tempo, _ in SPEEDS:
            out, raw = f"{work}/{name}{end}.wav", f"{work}/raw/{name}.wav"
            if os.path.exists(out) and os.path.getmtime(out) > os.path.getmtime(raw):
                continue
            y = np.pad(load(raw), 4800)
            y = pedalboard.time_stretch(y, SR, stretch_factor=tempo, high_quality=True, transient_mode="smooth",
                                        transient_detector="soft", retain_phase_continuity=True, preserve_formants=True)[0]
            y = scipy.signal.resample_poly(y[int(4800 / tempo):len(y) - int(4800 / tempo)], 1, 3)
            n = len(y) * 3
            y = scipy.signal.sosfilt(scipy.signal.butter(2, 50, "hp", fs=16000, output="sos"), .9 * y / abs(y).max())
            with torch.inference_mode():
                h = feat(prep(np.pad(y.astype(np.float32), (160, 24160)), sampling_rate=16000, return_tensors="pt")["input_features"])["last_hidden_state"]
                soundfile.write(out, dec(h.transpose(1, 2)).view(-1).numpy()[:n], SR)
            print(out, flush=True)


def times(unit, work):
    from faster_whisper import WhisperModel
    m, f = WhisperModel(os.environ.get("WHISPER", "KBLab/kb-whisper-large"), device="cpu", compute_type="int8", cpu_threads=4), f"{work}/words.json"
    all_ = json.load(open(f)) if os.path.exists(f) else {}
    for name in used(unit):
        wav = f"{work}/{name}.wav"
        if all_.get(name, {}).get("made") == os.path.getmtime(wav):
            continue
        seg, _ = m.transcribe(load(wav, 16000), language="sv", beam_size=5, condition_on_previous_text=False, word_timestamps=True)
        all_[name] = {"made": os.path.getmtime(wav), "words": [[w.word.strip(), w.start, w.end] for s in seg for w in s.words]}
        print(name, " ".join(w[0] for w in all_[name]["words"]), flush=True)
    json.dump(all_, open(f, "w"), ensure_ascii=False)


def loud(y, n=SR // 100):
    return np.array([np.sqrt(np.mean(y[k:k + n] ** 2)) for k in range(0, len(y) - n + 1, n)])


class Take:
    """a cleaned take, its text and the time of each word in it"""

    def __init__(self, unit, work, name, text, end, tempo):
        name = take(unit, name)
        self.y, self.name = load(f"{work}/{name}{end}.wav"), name
        self.e = loud(self.y)
        k = SPEEDS[0][1] / tempo
        self.w = [(w, a * k, b * k) for w, a, b in json.load(open(f"{work}/words.json"))[name]["words"]]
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

    def part(self, i0, i1, longer):
        """the words i0..i1 as sound, trimmed, with every pause set after its punctuation mark"""
        n, start = SR // 100, self.edge(i0)
        y = self.y[start:self.edge(i1)]
        e = loud(y)
        on = e > max(.012 * np.percentile(e, 98), .0012)
        idx = np.where(on)[0]
        mids = [(a + b) / 2 for _, a, b in self.w]
        marks = {self.heard(i): self.text[i - 1][-1] for i in range(i0 + 1, i1)}
        end, out, r = min(len(e), idx[-1] + 16), [], max(0, idx[0] - 6)
        for a, b in zip(idx, idx[1:]):
            gap = (b - a - 1) / 100
            if gap < .1:
                continue
            mark = marks.get(sum(t < start / SR + (a + b) / 200 for t in mids), "")
            want = PAUSE[mark] * longer if mark in PAUSE else .18 if gap > .3 else gap
            if mark not in PAUSE and gap <= .3:
                continue
            tail, lead = min(8, (b - a) // 2), min(6, (b - a) // 2)
            out += [fade(y[r * n:(a + tail) * n]), np.zeros(max(0, int((want - (tail + lead) / 100) * SR)))]
            r = b - lead
        return np.concatenate(out + [fade(y[r * n:end * n])])


def fade(x):
    x, a, b = x.copy(), min(480, len(x) // 4), min(2400, len(x) // 3)
    x[:a] *= np.linspace(0, 1, a)
    x[-b:] *= np.linspace(1, 0, b)
    return x


def even(x, db):
    """the same strength for every voice"""
    e = loud(x)
    return x * (.075 * 10 ** (db / 20) / np.sqrt(np.mean(e[e > .25 * np.percentile(e, 95)] ** 2)))


def save(y, out):
    """one steady gain (never one that moves with the voice), a soft lift of the clear tones and a limiter for the peaks"""
    eq = "highpass=f=70,equalizer=f=3800:t=q:w=0.8:g=1.5,treble=g=2:f=7000"
    pcm = ["-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-"]
    r = subprocess.run(["ffmpeg", *pcm, "-af", eq + ",loudnorm=print_format=json", "-f", "null", "-"], input=y.astype(np.float32).tobytes(), capture_output=True, check=True)
    now = float(re.search(r'"input_i" : "(.*?)"', r.stderr.decode())[1])
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *pcm, "-af", f"{eq},volume={-18 - now}dB,alimiter=limit=0.8:attack=2:release=60:level=disabled",
                    "-ar", "44100", "-b:a", "72k", out], input=y.astype(np.float32).tobytes(), check=True)


def join(unit, work, folder="app/public/story"):
    paras, lines = script(unit)
    count = lambda t: len(t.split())
    for end, tempo, longer in SPEEDS:
        voice = {w: Take(unit, work, w, " ".join(t), end, tempo) for w, t in lines.items()}
        said, page = {w: 0 for w in lines}, {}
        for name, segs in paras.items():
            tell, at, out = Take(unit, work, name, " ".join(t for _, t in segs), end, tempo), 0, page.setdefault(name[:-1], [np.zeros(int(.12 * SR))])
            for k, (who, text) in enumerate(segs):
                n, after = count(text), segs[k + 1][1] if k + 1 < len(segs) else ""
                if who == "narrator":
                    x = even(tell.part(at, at + n, longer), 0)
                else:
                    x = even(voice[who].part(said[who], said[who] + n, longer), -3 if after.startswith("viskar") else 0)
                    said[who] += n
                at += n
                wait = BETWEEN if not after else .32 if after[0].islower() else PAUSE.get(text[-1], .5)
                out += [x, np.zeros(int(wait * longer * SR))]
        for p, parts in page.items():
            f = f"{folder}/{unit}-{p}{end}.mp3"
            save(np.concatenate(parts[:-1] + [np.zeros(int(.2 * SR))]), f)
            print(f, round(sum(map(len, parts)) / SR, 1), "s", os.path.getsize(f) // 1000, "KB", flush=True)


if __name__ == "__main__":
    if len(sys.argv) < 4 or sys.argv[1] not in ("say", "clean", "times", "join"):
        sys.exit(__doc__)
    globals()[sys.argv[1]](*sys.argv[2:])
