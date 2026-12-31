"""Records any line in lines.json that has no clip yet, in Harbour Control's voice.

    python tools/voice/record.py      then      python tools/voice/pack.py

Needs ffmpeg, the packages in requirements.txt, and two model folders in tools/voice/models
(see tools/voice/README.md). To record a line again, delete its clip first.
"""

import json
import os
import re
import subprocess
import tempfile
from pathlib import Path

import numpy as np
import sherpa_onnx as so
import soundfile as sf

HERE = Path(__file__).parent
VOICE = HERE / "models" / "vits-vctk"
EARS = HERE / "models" / "sherpa-onnx-whisper-tiny.en"
# where ffmpeg is, if it is not on the path
FFMPEG = os.environ.get("FFMPEG", "ffmpeg")
SPEAKER = 61  # VCTK speaker p237, a man from Fife
TAKES = 9  # tries per line; the clearest one is kept

# How to say words the model doesn't know, or that he says his own way
SAY = {
    "thylacine": "θ ˈ a ɪ l ə s ˌ a ɪ n",
    "quoll": "k w ˈ ɔ l",
    "brolga": "b ɹ ˈ ɔ l ɡ ə",
    "bilby": "b ˈ ɪ l b i",
    "gecko": "ɡ ˈ ɛ k o ʊ",
    "gecko's": "ɡ ˈ ɛ k o ʊ z",
    "geckos": "ɡ ˈ ɛ k o ʊ z",
    "pelican's": "p ˈ ɛ l ɪ k ə n z",
    "possum": "p ˈ ɔ s ə m",
    "tasmanian": "t æ z m ˈ e ɪ n i ə n",
    "koala": "k o ʊ ˈ ɑ ː l ə",
    "koala's": "k o ʊ ˈ ɑ ː l ə z",
    "redback": "ɹ ˈ ɛ d b æ k",
    "redback's": "ɹ ˈ ɛ d b æ k s",
    "diprotodon": "d a ɪ p ɹ ˈ o ʊ t ə d ˌ ɔ n",
    "echidna": "ɪ k ˈ ɪ d n ə",
    "wombat": "w ˈ ɔ m b æ t",
    "pelican": "p ˈ ɛ l ɪ k ə n",
    "saltie": "s ˈ ɔ l t i",
    "heid": "h ˈ i ː d",
    "doon": "d ˈ u ː n",
    "yersel": "j ɚ s ˈ ɛ l",
    "yer": "j ɚ",
    "cannae": "k ˈ æ n e ɪ",
    "dinnae": "d ˈ ɪ n e ɪ",
    "wee": "w ˈ i ː",
    "pint's": "p ˈ a ɪ n t s",
    "ramp's": "ɹ ˈ æ m p s",
    "yin's": "j ˈ ɪ n z",
    "gunship": "ɡ ˈ ʌ n ʃ ɪ p",
    "aye": "ˈ a ɪ",
    "oot": "ˈ u ː t",
    "aboot": "ɐ b ˈ u ː t",
    "goanna": "ɡ o ʊ ˈ æ n ə",
    "palm": "p ˈ ɑ ː m",
    "cockatoo": "k ˈ ɔ k ə t ˌ u ː",
    "cockatosaurus": "k ˌ ɔ k ə t ə s ˈ ɔ ː ɹ ə s",
    "lorikeet": "l ˈ ɔ ɹ ɪ k ˌ i ː t",
    "goannas": "ɡ o ʊ ˈ æ n ə z",
    "goanna's": "ɡ o ʊ ˈ æ n ə z",
    "cassowary": "k ˈ æ s ə w ˌ ɛ ɹ i",
    "cassowary's": "k ˈ æ s ə w ˌ ɛ ɹ i z",
    "cassowaries": "k ˈ æ s ə w ˌ ɛ ɹ i z",
    "magpie's": "m ˈ æ ɡ p a ɪ z",
    "dingo": "d ˈ ɪ ŋ ɡ o ʊ",
    "dingo's": "d ˈ ɪ ŋ ɡ o ʊ z",
    "dingoes": "d ˈ ɪ ŋ ɡ o ʊ z",
    "kookaburra": "k ˈ ʊ k ə b ˌ ʌ ɹ ə",
    "kookaburra's": "k ˈ ʊ k ə b ˌ ʌ ɹ ə z",
}

# Everyday spellings, so the listener can be compared with the script
SAME = {"heid": "head", "yer": "your", "yersel": "yourself", "cannae": "cannot", "oot": "out", "aboot": "about", "metres": "meters", "harbour": "harbor", "quay": "key"}
NUMBERS = {"50": "fifty", "100": "one hundred", "150": "one hundred and fifty", "200": "two hundred", "250": "two hundred and fifty", "300": "three hundred", "1": "one", "2": "two", "3": "three", "4": "four", "5": "five"}
# Names and Scots words the listener never spells the same way twice
IGNORE = {"doon", "yins", "down", "goanna", "goannas", "cassowary", "cassowarys", "cassowaries", "magpie", "magpies", "dingo", "dingos", "dingoes", "kookaburra", "kookaburras", "koala", "koalas", "redback", "redbacks", "bilby", "gecko", "geckos", "pelicans", "possum", "diprotodon", "quoll", "brolga", "wombat", "echidna", "pelican", "saltie", "lad", "and", "a"}

RADIO = "highpass=f=210,tremolo=f=36:d=0.18,equalizer=f=1900:t=q:w=1:g=5,lowpass=f=3800,acompressor=threshold=-26dB:ratio=6:attack=3:release=90:makeup=5,volume=5dB,asoftclip=type=tanh:threshold=.62:oversample=4,lowpass=f=4300,loudnorm=I=-15:TP=-1.5"


def lexicon():
    path = Path(tempfile.gettempdir()) / "sumi-mech-lexicon.txt"
    with open(path, "w", encoding="utf-8") as out:
        for word, sounds in SAY.items():
            out.write(f"{word} {sounds}\n")
        with open(VOICE / "lexicon.txt", encoding="utf-8") as original:
            out.writelines(line for line in original if line.split(" ", 1)[0] not in SAY)
    return str(path)


def words(text):
    text = re.sub(r"(\d+)\s*m\b", r"\1 metres", text.lower()).replace("'", "")
    found = []
    for word in re.sub(r"[^a-z0-9 ]", " ", text).split():
        found += NUMBERS.get(word, SAME.get(word, word)).split()
    return [w for w in found if w not in IGNORE]


def mistakes(script, heard):
    a, b = words(script), words(heard)
    row = list(range(len(b) + 1))
    for i, w in enumerate(a, 1):
        last, row = row, [i] + [0] * len(b)
        for j, v in enumerate(b, 1):
            row[j] = min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (w != v))
    return row[-1] / max(1, len(a))


def hear(ears, sound, rate):
    quiet = np.zeros(rate // 2, np.float32)
    sound = np.concatenate([quiet, sound, quiet])
    n = int(len(sound) * 16000 / rate)
    sound = np.interp(np.arange(n) * rate / 16000, np.arange(len(sound)), sound).astype(np.float32)
    stream = ears.create_stream()
    stream.accept_waveform(16000, sound)
    ears.decode_stream(stream)
    return stream.result.text.strip()


def over_the_radio(sound, rate, out):
    deeper = 0.95
    trim = "silenceremove=start_periods=1:start_threshold=-42dB,areverse"
    chain = f"asetrate={int(rate * deeper)},aresample=24000,atempo={1.05 / deeper:.4f},{trim},{trim},{RADIO}"
    with tempfile.NamedTemporaryFile(suffix=".wav") as raw:
        sf.write(raw.name, sound, rate)
        subprocess.run([FFMPEG, "-v", "error", "-y", "-i", raw.name, "-af", chain, "-ar", "24000", "-ac", "1", "-sample_fmt", "s16", str(out)], check=True)


def main():
    lines = json.loads((HERE / "lines.json").read_text(encoding="utf-8"))
    todo = [(HERE / "clips" / f"{i:03}.flac", text) for i, text in enumerate(lines)]
    todo = [(clip, text) for clip, text in todo if not clip.exists()]
    if not todo:
        print("Every line already has a clip.")
        return
    vits = so.OfflineTtsVitsModelConfig(model=str(VOICE / "vits-vctk.onnx"), tokens=str(VOICE / "tokens.txt"), lexicon=lexicon(), noise_scale=0.667, noise_scale_w=0.8)
    voice = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(vits=vits, num_threads=2)))
    ears = so.OfflineRecognizer.from_whisper(encoder=str(EARS / "tiny.en-encoder.onnx"), decoder=str(EARS / "tiny.en-decoder.onnx"), tokens=str(EARS / "tiny.en-tokens.txt"), num_threads=2)
    for clip, text in todo:
        best = None
        take = clip.with_name("take.flac")
        for n in range(TAKES):
            said = voice.generate(text.replace("!", ".") if n % 3 == 2 else text, sid=SPEAKER, speed=[1.0, 0.92, 0.96][n % 3])
            over_the_radio(np.array(said.samples, np.float32), said.sample_rate, take)
            sound, rate = sf.read(take, dtype="float32")
            heard = hear(ears, sound, rate)
            wrong = mistakes(text, heard)
            if best is None or wrong < best[0]:
                best = (wrong, heard)
                take.replace(clip)
            if wrong == 0 or (n >= 3 and wrong <= 0.17):
                break
        take.unlink(missing_ok=True)
        print(f"{clip.name}  {text}\n          heard: {best[1]}", flush=True)
    print("Now run: python tools/voice/pack.py")


if __name__ == "__main__":
    main()
