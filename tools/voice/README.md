# Voices

Harbour Control and the people in the campaign are recorded in two separate ways.

## Harbour Control

The lines are recorded ahead of time. `lines.json` is the script, `clips` holds one file per line in the same order, and `pack.py` joins them into `assets/radio.mp3` and `src/radio-bank.js`.

### Add a line

1. Add it to the **end** of `lines.json`. Clips are matched by position, so don't reorder the list.
2. `pip install -r tools/voice/requirements.txt`, and have ffmpeg installed. If it isn't on the path, put where it is in `FFMPEG`.
3. Download these two archives from the [sherpa-onnx releases](https://github.com/k2-fsa/sherpa-onnx/releases) and unpack them into `tools/voice/models` (they are large and aren't kept in git):
   - `tts-models` release: `vits-vctk.tar.bz2`, giving `models/vits-vctk`
   - `asr-models` release: `sherpa-onnx-whisper-tiny.en.tar.bz2`, giving `models/sherpa-onnx-whisper-tiny.en`
4. `python tools/voice/record.py`, then `python tools/voice/pack.py`
5. Call it from the game with exactly the same text: `say('ctl', 'Your new line.')`

Text that isn't on the tape still works, but in a different voice.

If a word comes out wrong, add how it sounds to `SAY` in `record.py`, delete that line's clip and record again.

## The people in the campaign

`cast.mjs` lists everything they say in `src/paper.js` and `src/harbour.js`, and `cast.py` records it into `assets/cast.mp3` and `src/cast-bank.js`. After changing or adding a line in the story, with the models from step 3 in place:

```
python tools/voice/cast.py
```

The voice leaves out any word it doesn't know, such as "crate's". Look for `OOV` in what it prints, add the word to `record.SAY` in `cast.py`, and record its lines again with `cast.py "with:crate's"`.

It only records what is new, and names the lines its listener misheard, which are worth hearing yourself. `CAST` in `cast.py` says who speaks for whom. `npm test` fails if a line in the story has no recording. New speakers go in `CREDITS.md`.
