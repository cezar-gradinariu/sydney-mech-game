"""Records the people in the campaign, and writes assets/cast.mp3 and src/cast-bank.js.

    python tools/voice/cast.py            only the lines that are new
    python tools/voice/cast.py sunny      everything Sunny says, again

Reads the lines from src/paper.js, so change them there. Lines already recorded are taken from the old file. Needs the
same things as record.py, and Node.js. It uses several cores: `--jobs 2` for fewer.
"""

import json
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import sherpa_onnx as so
import soundfile as sf

import record

HERE = Path(__file__).parent
ROOT = HERE.parents[1]
TAPE = ROOT / "assets" / "cast.mp3"
BANK = ROOT / "src" / "cast-bank.js"
TAKES = 6

# who speaks for whom: the model's number for a VCTK speaker (their own number is beside it), how much deeper or higher
# to make them, and how quickly they talk
CAST = {
    "fergus": (61, 0.95, 0.98),  # p237, Fife. The voice of Harbour Control
    "dot": (0, 1.0, 1.04),  # p267, Yorkshire
    "nan": (95, 0.88, 0.93),  # p283, Cork
    "wren": (51, 0.98, 0.95),  # p314, Cape Town
    "sunny": (4, 1.0, 1.08),  # p311, America
    "priya": (99, 1.0, 0.98),  # p248, India
    "voss": (105, 0.94, 0.9),  # p257, southern England
    "halloran": (26, 0.93, 0.9),  # p258, southern England
    "minh": (11, 1.0, 1.0),  # p374, Australia
    "mai": (49, 1.05, 1.06),  # p335, New Zealand
    "sparrow": (67, 1.05, 1.04),  # p229, southern England
    "mayor": (28, 0.9, 0.95),  # p326, Sydney
    "pham": (87, 0.97, 0.98),  # p268, southern England
    "auditor": (7, 0.96, 0.9),  # p259, Nottingham
    "nine": (96, 0.88, 0.88),  # p232, southern England
    "oldhand": (95, 0.88, 0.93),  # p283, Cork. It is Nan
    "guard": (28, 1.03, 1.02),  # p326, Sydney
    "kaye": (49, 0.96, 0.92),  # p335, New Zealand
    "tyson": (11, 1.05, 1.05),  # p374, Australia
    "nora": (84, 0.94, 0.95),  # p233, Staffordshire
    "bess": (89, 0.95, 0.96),  # p277, Stockton
    "len": (59, 0.92, 0.9),  # p245, Dublin
    "joss": (41, 1.0, 0.97),  # p254, Surrey
    "iris": (101, 0.96, 0.92),  # p225, southern England
    "gus": (30, 0.92, 0.96),  # p302, Montreal
    "celia": (98, 0.96, 0.96),  # p336, Johannesburg
    "kit": (88, 1.0, 0.97),  # p364, Donegal
    "hallam": (106, 0.92, 0.88),  # p276, Oxford
    # the pilots of the factions
    "portAce": (11, 0.9, 0.92),  # p374, Australia
    "rustAce": (92, 1.03, 1.06),  # p295, Dublin
    "mineAce": (60, 0.92, 0.93),  # p360, New Jersey
    "raidAce": (34, 1.0, 1.03),  # p323, Pretoria
    "rootAce": (49, 0.92, 0.86),  # p335, New Zealand. Mai too, but lower and far slower
}

record.SAY.update({
    "joss's": "d ʒ ˈ ɔ s ɪ z",
    "tallwood's": "t ˈ ɔ ː l w ʊ d z",
    "shan't": "ʃ ˈ ɑ ː n t",
    "coober": "k ˈ u ː b ə",
    "pedy": "p ˈ i ː d i",
    "menindee": "m ə n ˈ ɪ n d i",
    "menindee's": "m ə n ˈ ɪ n d i z",
    "44": "f ˌ ɔ ː ɹ t i f ˈ ɔ ː ɹ",
    "them's": "ð ˈ ɛ m z",
    "kettle's": "k ˈ ɛ t ə l z",
    "column's": "k ˈ ɔ l ə m z",
    "slip's": "s l ˈ ɪ p s",
    "dot's": "d ˈ ɔ t s",
    "bore's": "b ˈ ɔ ː ɹ z",
    "rest's": "ɹ ˈ ɛ s t s",
    "206": "t ˈ u ː h ˈ ʌ n d ɹ ɪ d æ n d s ˈ ɪ k s",
    "roof's": "ɹ ˈ u ː f s",
    "pipe's": "p ˈ a ɪ p s",
    "crate's": "k ɹ ˈ e ɪ t s",
    "tap's": "t ˈ æ p s",
    "somebody'll": "s ˈ ʌ m b ɑ ː d i ə l",
    "kellehers": "k ˈ ɛ l ɛ h ɚ z",
})


def spoken(text):
    """The words without the marks that only make sense on paper."""
    text = text.replace("’", "'").replace("“", "").replace("”", "")
    # somebody who is cut off in the middle of a word
    text = re.sub(r"\s\w{1,5}—$", ".", text)
    text = text.replace(" … ", ", ").replace("…", ",").replace("—", ".")
    return re.sub(r"\bDr\b", "Doctor", text).strip()


def take(line):
    who, text = line
    voice, ears = tools()
    sid, pitch, speed = CAST[who]
    say = spoken(text)
    best = None
    with tempfile.TemporaryDirectory() as box:
        raw, out = Path(box) / "raw.wav", Path(box) / "out.mp3"
        for n in range(TAKES):
            said = voice.generate(say.replace("!", ".") if n % 3 == 2 else say, sid=sid, speed=speed * [1, 0.95, 0.98][n % 3])
            sound, rate = np.array(said.samples, np.float32), said.sample_rate
            heard = record.hear(ears, sound, rate)
            wrong = record.mistakes(say, heard)
            if best is None or wrong < best[0]:
                best = (wrong, heard, sound, rate)
            if wrong == 0 or (n >= 2 and wrong <= 0.1):
                break
        wrong, heard, sound, rate = best
        sf.write(raw, sound, rate)
        trim = "silenceremove=start_periods=1:start_threshold=-45dB,areverse"
        chain = f"asetrate={int(rate * pitch)},aresample=24000,atempo={1 / pitch:.4f},{trim},{trim},adelay=40,apad=pad_dur=0.08,loudnorm=I=-17:TP=-1.5"
        # no tags and no index: one of these after another is still a proper file, and so is each alone
        subprocess.run([record.FFMPEG, "-v", "error", "-y", "-i", raw, "-af", chain, "-ar", "24000", "-ac", "1", "-b:a", "32k", "-write_xing", "0", "-id3v2_version", "0", out], check=True)
        data = out.read_bytes()
    return who, text, data, wrong, heard


TOOLS = None


def tools():
    global TOOLS
    if TOOLS is None:
        V, E = record.VOICE, record.EARS
        vits = so.OfflineTtsVitsModelConfig(model=str(V / "vits-vctk.onnx"), tokens=str(V / "tokens.txt"), lexicon=str(Path(tempfile.gettempdir()) / "sumi-mech-lexicon.txt"), noise_scale=0.6, noise_scale_w=0.8)
        TOOLS = (
            so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(vits=vits, num_threads=1))),
            so.OfflineRecognizer.from_whisper(encoder=str(E / "tiny.en-encoder.onnx"), decoder=str(E / "tiny.en-decoder.onnx"), tokens=str(E / "tiny.en-tokens.txt"), num_threads=1),
        )
    return TOOLS


def old():
    """What is on the tape already."""
    if not TAPE.exists() or not BANK.exists():
        return {}
    tape = TAPE.read_bytes()
    # asked of Node.js, since the formatter may have wrapped its lines
    ask = "import(process.argv[1]).then(m => console.log(JSON.stringify(m.CAST)))"
    rows = json.loads(subprocess.run(["node", "-e", ask, BANK.as_uri()], check=True, capture_output=True, text=True).stdout)
    return {k: tape[at : at + size] for k, (at, size, _) in rows.items()}


def main():
    args = sys.argv[1:]
    jobs = 4
    if "--jobs" in args:
        i = args.index("--jobs")
        jobs = int(args[i + 1])
        del args[i : i + 2]
    lines = json.loads(subprocess.run(["node", str(HERE / "cast.mjs")], check=True, capture_output=True, text=True).stdout)
    # a name records all that person's lines again, and with:word every line with that word in it
    words = [a[5:] for a in args if a.startswith("with:")]
    have = {
        k: v
        for k, v in old().items()
        if k.split("|", 1)[0] not in args and not any(re.search(rf"\b{re.escape(w)}\b", spoken(k).lower()) for w in words)
    }
    todo = [q for q in lines if "|".join(q) not in have]
    record.lexicon()
    unsure = []
    with ProcessPoolExecutor(jobs) as pool:
        for who, text, data, wrong, heard in pool.map(take, todo):
            have[f"{who}|{text}"] = data
            if wrong > 0.2:
                unsure.append(f"{wrong:.0%}  {who}: {text}\n      heard: {heard}")
    tape, rows, secs = b"", "", 0
    for who, text in lines:
        key = f"{who}|{text}"
        data = have[key]
        long = round(len(data) * 8 / 32000, 2)
        rows += f"  {json.dumps(key, ensure_ascii=False)}: [{len(tape)}, {len(data)}, {long}],\n"
        tape += data
        secs += long
    TAPE.write_bytes(tape)
    BANK.write_text(
        "// Where each line of the people in the campaign sits in assets/cast.mp3: first byte, bytes, seconds.\n"
        "// Written by tools/voice/cast.py, so don't edit it by hand.\n\n"
        f"const CAST = {{\n{rows}}};\n\nexport {{ CAST }};\n",
        encoding="utf-8",
    )
    print(f"{len(todo)} recorded, {len(lines)} in all, {secs / 60:.1f} minutes, {len(tape) / 1e6:.1f} MB")
    if unsure:
        print("Worth a listen, because the listener misheard them:\n" + "\n".join(unsure))


if __name__ == "__main__":
    main()
