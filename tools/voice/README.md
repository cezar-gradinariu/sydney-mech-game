# Harbour Control's voice

The lines are recorded ahead of time. `lines.json` is the script, `clips` holds one file per line in the same order, and `pack.py` joins them into `assets/radio.mp3` and `src/radio-bank.js`.

## Add a line

1. Add it to the **end** of `lines.json`. Clips are matched by position, so don't reorder the list.
2. `pip install -r tools/voice/requirements.txt`, and have ffmpeg installed.
3. Download these two archives from the [sherpa-onnx releases](https://github.com/k2-fsa/sherpa-onnx/releases) and unpack them into `tools/voice/models` (they are large and aren't kept in git):
   - `tts-models` release: `vits-vctk.tar.bz2`, giving `models/vits-vctk`
   - `asr-models` release: `sherpa-onnx-whisper-tiny.en.tar.bz2`, giving `models/sherpa-onnx-whisper-tiny.en`
4. `python tools/voice/record.py`, then `python tools/voice/pack.py`
5. Call it from the game with exactly the same text: `say('ctl', 'Your new line.')`

Text that isn't on the tape still works, but in a different voice.

If a word comes out wrong, add how it sounds to `SAY` in `record.py`, delete that line's clip and record again.
