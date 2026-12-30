#!/usr/bin/env python3
"""Read the pages of a Swedish unit aloud with VoxCPM2 and write app/public/story/<unit>-<page>.mp3.
Usage: python3 tools/make-voice-lessons.py sv4a REF.wav [seed] [pages, e.g. 2,5]
  REF.wav  the narrator's reference clip (a designed voice, nobody's real voice); its text is REF_TEXT below.
Needs: pip install "torch==2.8.0" "torchaudio==2.8.0" voxcpm soundfile; ffmpeg; the model openbmb/VoxCPM2
(set VOXCPM to a local folder). On four processor cores one second of sound takes about eight seconds.
Then add the unit to app/src/svenska/story-voice.ts, and listen: a sentence can lose a word. Another seed gives another take."""
import glob, json, os, re, subprocess, sys
import numpy as np

REF_TEXT = "Hej och välkommen. I dag räknar vi med bråk och procent. Vi tar en sak i taget, och du får svara på en fråga på vägen."
# written one way, said another
SAY = [("4A", "fyra A"), ("5A", "fem A"), ("6A", "sex A")]


def pages(unit):
    for f in glob.glob("app/src/content/svenska/*.ts"):
        s = open(f, encoding="utf8").read()
        i = s.find(f'defineUnit({{id: "{unit}"')
        if i >= 0:
            story = s[i:s.index("wordsSay", i)]
            return [json.loads("[" + m + "]") for m in re.findall(r"\{text: \[(.*?)\], pic:", story, re.S)]
    sys.exit(f"unit {unit} not found")


def trim(y, sr):
    """cut the silence at both ends and shorten long pauses to 0.62 s"""
    n = sr // 100
    on = np.array([np.sqrt(np.mean(y[k:k + n] ** 2)) for k in range(0, len(y) - n, n)]) > 0.004
    idx = np.where(on)[0]
    y, on = y[idx[0] * n:(idx[-1] + 6) * n], on[idx[0]:idx[-1] + 6]
    out, quiet = [], 0
    for i, o in enumerate(on):
        quiet = 0 if o else quiet + 1
        if quiet <= 62:
            out.append(y[i * n:(i + 1) * n])
    return np.concatenate(out)


if __name__ == "__main__":
    import torch
    from voxcpm import VoxCPM
    unit, ref = sys.argv[1:3]
    seed = int(sys.argv[3]) if len(sys.argv) > 3 else 1
    only = [int(p) for p in sys.argv[4].split(",")] if len(sys.argv) > 4 else None
    model = VoxCPM.from_pretrained(os.environ.get("VOXCPM", "openbmb/VoxCPM2"), load_denoiser=False, optimize=False)
    sr = model.tts_model.sample_rate
    for i, paragraphs in enumerate(pages(unit), 1):
        if only and i not in only:
            continue
        parts = []
        for t in paragraphs:
            for a, b in SAY:
                t = t.replace(a, b)
            torch.manual_seed(seed)
            y = model.generate(text=t, reference_wav_path=ref, prompt_wav_path=ref, prompt_text=REF_TEXT,
                               cfg_value=2.0, inference_timesteps=10, retry_badcase=False)
            parts += [trim(np.asarray(y, np.float32), sr), np.zeros(int(sr * 0.6), np.float32)]
        out = f"app/public/story/{unit}-{i}.mp3"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-",
                        "-af", "loudnorm=I=-17:TP=-1.2", "-ar", "44100", "-b:a", "72k", out],
                       input=np.concatenate(parts).tobytes(), check=True)
        print(out, flush=True)
