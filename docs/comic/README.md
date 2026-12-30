# The comic

The campaign is told as a comic. The game puts the pages together from the lines in `src/paper.js` (see `src/comic.js`), so there are only two kinds of picture to make: places and faces. Set `CHROME_PATH` first. Everything runs from the top of the project, and needs Python with Pillow.

## Places

```
node docs/comic/missions.mjs            all of them, or give names: missions.mjs timber bed
python3 docs/comic/missions.py
```

The first poses the missions in the game and takes the pictures. `missions.json` says what is in each: `before`, `won` and `lost` for a mission, and `town` for the scenes and endings. The second brightens them and saves them in `assets/comic`. Tallwood's come from `tallwood/scenes.mjs`, and the picture of the harbour at night from `intro/scenes.mjs`, so run those first if `tests/shots/comic` is empty.

The line on each picture is in `CAPTIONS` in `src/paper.js`.

## Faces

```
node docs/comic/faces.mjs               all of them, or give names: faces.mjs kaye gus
python3 docs/comic/faces.py
```

They are drawn from the heads in `tools/models/faces`, in four moods: plain, glad, low and sharp. `faces.json` has the moods, and the eight people who are put together from parts of the others. A new person also needs a place in `HEADS` in `src/comic.js`.

## The rest

`intro` is the page a new campaign opens with. `tallwood` holds the trial pages, which decided how the comic looks and how people talk. `page.html`, `backgrounds.py` and `sample.webp` are the first sample.
