"""Joins the clips into assets/radio.mp3 and writes src/radio-bank.js, which says where each line sits."""

import json
import os
import subprocess
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf

HERE = Path(__file__).parent
ROOT = HERE.parents[1]
RATE = 24000
GAP = np.zeros(int(RATE * 0.16), np.float32)
EDGE = 1200  # samples of quiet kept either side of a line

lines = json.loads((HERE / "lines.json").read_text(encoding="utf-8"))
pieces, bank, at = [], {}, 0
for i, text in enumerate(lines):
    sound, rate = sf.read(HERE / "clips" / f"{i:03}.flac", dtype="float32")
    assert rate == RATE, f"clip {i} is {rate} Hz, not {RATE}"
    pieces += [GAP, sound, GAP]
    bank[text] = [round((at + len(GAP) - EDGE) / RATE, 3), round((len(sound) + 2 * EDGE) / RATE, 3)]
    at += len(sound) + 2 * len(GAP)

(ROOT / "assets").mkdir(exist_ok=True)
with tempfile.NamedTemporaryFile(suffix=".wav") as tape:
    sf.write(tape.name, np.concatenate(pieces), RATE)
    subprocess.run([os.environ.get("FFMPEG", "ffmpeg"), "-v", "error", "-y", "-i", tape.name, "-b:a", "40k", "-ac", "1", str(ROOT / "assets" / "radio.mp3")], check=True)

rows = "".join(f"  {json.dumps(text, ensure_ascii=False)}: {json.dumps(where)},\n" for text, where in bank.items())
(ROOT / "src" / "radio-bank.js").write_text(
    "// Where each recorded line sits in assets/radio.mp3, as [start, length] in seconds.\n"
    "// Written by tools/voice/pack.py, so don't edit it by hand.\n\n"
    f"const BANK = {{\n{rows}}};\n\nexport {{ BANK }};\n",
    encoding="utf-8",
)
print(f"{len(bank)} lines, {at / RATE:.0f} seconds")
