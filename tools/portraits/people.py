# Writes docs/people: for everybody with a portrait a folder with the face, cut from its sheet, and a prompt.md for whoever draws
# more of them. Who they are is in people.txt, what goes for all of them is here. Needs Pillow:
#   python3 tools/portraits/people.py
# In people.txt: = folder | name, then `pilot` for a seat in a mech and `blue` or `grey` for another background, and then
# W who, K what stays the same, B the clothes below, M four moods, O one look of their own, P four poses.
import os
import re
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '../../docs/people')
# the grids are those of cut.py
SHEETS = re.findall(r"'(\w+\.webp)': \((\d+), (\d+), '''(.*?)'''\)", open(os.path.join(HERE, 'cut.py')).read(), re.S)

BLUE, GREEN, GREY = 'blue, #1F6B94', 'green, #3FA55B', 'grey, #C4C4C4'


def faces():
    for sheet, cols, rows, names in SHEETS:
        im = Image.open(os.path.join(HERE, sheet)).convert('RGB')
        w, h = im.width / int(cols), im.height / int(rows)
        for i, name in enumerate(names.split()):
            if name != '-':
                r, c = divmod(i, int(cols))
                t = im.crop((round(c * w) + 1, round(r * h) + 1, round((c + 1) * w) - 1, round((r + 1) * h) - 1))
                n = 768 / t.width
                yield name, t.resize((768, round(t.height * n)), Image.LANCZOS)


def people():
    for block in open(os.path.join(HERE, 'people.txt')).read().split('\n= '):
        head, *rest = block.removeprefix('= ').strip().split('\n')
        folder, name = head.split(' | ')
        p = {'folder': folder, 'name': name, 'tags': ''}
        for line in rest:
            if line[1:3] == ': ':
                p[line[0]] = line[3:].split(' | ') if line[0] in 'MP' else line[3:]
            else:
                p['tags'] = line
        assert len(p['M']) == 4 and len(p['P']) == 4 and all(k in p for k in 'WKBO'), folder
        yield p


def prompt(p):
    tags = p['tags'].split(', ')
    flat = GREY if 'grey' in tags else GREEN if 'blue' in tags else BLUE
    masked = p['folder'] in ('you', 'unit-nine')
    mouth = (
        'There is no face to read, so the head, neck and shoulders do the acting.'
        if masked
        else 'In all four the person is talking, so the mouth is open in the middle of a word.'
    )
    seat = (
        'Strapped into the seat of a walking machine, from the waist up, both hands on the control levers. Only the seat, the straps and the levers.'
        if 'pilot' in tags
        else 'Sitting at a plain wooden table, leaning forward on the forearms, in the middle of a talk. Only the table and the chair.'
    )
    plain, glad, low, sharp = p['M']
    poses = '\n'.join(f'{i}. {t}' for i, t in enumerate(p['P'], 1))
    return f"""# {p['name']}

Draw four sheets of this person for a comic. The person is in `face.jpg`, next to this file. Make one sheet at a time, in this order, and attach `face.jpg` every time. From the second sheet on, attach sheet 1 as well.

## Who it is

{p['W']}

- **Always the same:** {p['K']}
- **Below the picture:** {p['B']}

The picture decides what the face, hair, age, skin and clothes look like. If a word here disagrees with it, follow the picture. It is small and cut off at the edges, so finish what is missing and don't copy the blur.

## The style, for every sheet

- The same hand as the picture: an inked graphic novel, with dark outlines that get thicker round the silhouette and fine lines for folds, wrinkles and hair.
- Two or three flat steps of shadow with hard edges, and light from the upper left. Natural, slightly muted colours.
- Realistic proportions. It has to be the same person in every cell: same skull, nose, jaw, hairline and clothes.
- The setting is Australia some decades from now. Clothes are practical, worn and mended.
- The background is one flat {flat}, the same in every cell, with no gradient, shadow on the ground, frame or lines between the cells. Leave a clear gap round everybody, and keep this colour out of the clothes.
- No titles, labels, names, numbers, letters, logos or speech bubbles. The game adds the words, and it mirrors the pictures.
- No photograph, 3D render, anime, big eyes, airbrushing or glow{', except the pink slit' if p['folder'] == 'unit-nine' else ''}. {'Pink only where it is described above or is in the picture.' if re.search('pink|raspberry', p['K'] + p['B']) else 'No pink on this person: in the game it marks the enemy.'}

## Sheet 1: the four moods the comic needs

Save as `moods.png`. Portrait format, 2160 × 2640 pixels or as near as you can get, two across and two down.

Head and shoulders down to the middle of the chest, turned three quarters to the **left of the picture**, looking at somebody just outside it. The head is the same size and at the same height in every cell. The whole of the hair or hat is inside the cell, and the body is cut off straight at the bottom. No hands. {mouth}

1. **Plain**, top left: {plain}
2. **Glad**, top right: {glad}
3. **Low**, bottom left: {low}
4. **Sharp**, bottom right: {sharp}

Where a mood reads like something the person says, act it and don't write it. The moods must be easy to tell apart at 200 pixels wide, and still suit this person.

## Sheet 2: six more

Save as `more.png`. Landscape, 3240 × 2640 pixels or as near as you can get, three across and two down. Everything else as on sheet 1, {'again with the head and shoulders doing the acting' if masked else 'but with the mouth shut unless it says otherwise'}.

1. **Listening**, top left: attentive, while somebody else talks.
2. **Surprised**, top middle: {'head pulled back' if masked else 'eyebrows up, mouth a little open'}.
3. **Afraid**, top right: {'head drawn in between the shoulders, turned half away' if masked else 'as this person would show it, or try not to'}.
4. **Hurt**, bottom left: {'fresh dents and scratches, head hanging to one side' if p['folder'] == 'unit-nine' else 'a small cut, dust and a bruise, teeth clenched. No gore'}.
5. **Their own look**, bottom middle: {p['O']}
6. **From behind**, bottom right: over the shoulder, the back of the head and one shoulder, facing away to the left. For the near side of a panel with two people in it.

## Sheet 3: the whole body

Save as `body.png`. Landscape, 3600 × 2000 pixels or as near as you can get, four figures in a row.

The same relaxed standing pose four times, from head to shoes, all the same height and with the feet on one line: from the front, three quarters to the left, from the side facing left, and from behind. Arms a little away from the body, hands empty and visible. Plain mood.

## Sheet 4: poses for panels

Save as `poses.png`. Landscape, 3240 × 2640 pixels or as near as you can get, three across and two down. The whole figure unless it says otherwise, facing left or three quarters left unless the pose needs another side. The same build and clothes as on sheet 3. Draw only the props, and the bit of ground, wall or furniture, that the pose names. No other scenery, and no other person unless the pose names one. Hands have five fingers{' unless described otherwise above' if p['folder'] == 'unit-nine' else ''}. Each pose has to be readable from its outline alone.

{poses}
5. Walking to the left{', looking ahead' if masked else ' and talking over it'}.
6. {seat}

## Before you hand over a sheet

Compare every cell with `face.jpg` and draw it again if it looks like somebody else. Check that the number of cells is right, no head or foot is cut off by accident, the background is one flat colour and there is no writing anywhere.
"""


# who has a panel in the comic already, in the order they matter
TALK = """adelaide-voss fergus-baird dot-mazur nan-kelleher sunny-marchetti dr-anh-pham wren dr-priya-raman joss-aldous
the-auditor halloran mai-tran minh-tran sparrow the-mayor-of-tallwood bess-tully kaye tyson nora len-kelleher iris-blackwood
gus-petrakis celia-thorne kit-moran dr-maud-hallam""".split()


def index(all_):
    def table(l):
        cells = [
            f'<a href="{p["folder"]}/prompt.md"><img src="{p["folder"]}/face.jpg" width="120" alt=""><br>{p["name"]}</a>' for p in l
        ]
        rows = [cells[i : i + 6] for i in range(0, len(cells), 6)]
        return '<table>\n' + '\n'.join('<tr>' + ''.join(f'<td align="center">{c}</td>' for c in q) + '</tr>' for q in rows) + '\n</table>'

    by = {p['folder']: p for p in all_}
    return f"""# The people, to be drawn again

A folder for each of the {len(all_)} people with a portrait. In it are `face.jpg`, the face cut from its sheet, and `prompt.md`, which asks for four sheets: the four moods the comic uses, six more looks, the whole body, and poses for panels.

1. Open a folder and give the drawing agent both files.
2. Ask for sheet 1. If it is the right person, go on with the others.
3. Save what comes back in the same folder, as `moods.png`, `more.png`, `body.png` and `poses.png`.

Sheet 1 is the one the game needs first. A good set of moods looks like [the one of Voss](../../tools/portraits/voss-moods.webp), without its titles.

## Why

- In the comic Fergus, Kaye and others don't look like their portraits. Those heads were built in 3D before anybody was painted. New moods drawn from the portrait make them one person everywhere.
- A portrait has one expression and the comic needs four, so the portraits can't simply take the place of the old heads.
- With bodies and poses a panel can show somebody doing something. Until now everybody is a head in front of a colour.
- Pilots, the aces and a few others have never had a face in the comic. With a folder each, they can be drawn when the story needs them.
- Every prompt carries the same style, size and background, so that sheets drawn weeks apart still fit together and can be cut by a script.

This is the first step of two entries in [the ideas](../ideas.md): "Faces that show what people feel" asks for the expressions and bodies, and "The painted faces in the comic" puts them in the game once sheet 1 is drawn. The idea wanted nine expressions for the four who matter most and four for the rest. Here everybody gets the same ten, and only the first four are needed.

## They talk in the comic

Start here. Their faces in the comic come from 3D heads, and several don't look like their portraits. The portrait is the one to follow.

{table([by[k] for k in TALK])}

## Pilots and others

{table([p for p in all_ if p['folder'] not in TALK])}

Everything here is written by `python3 tools/portraits/people.py`. Change `people.txt` or `people.py` beside it and run it again, or a change made by hand gets lost.
"""


if __name__ == '__main__':
    pics, all_ = dict(faces()), list(people())
    assert set(pics) == {p['folder'] for p in all_}, set(pics) ^ {p['folder'] for p in all_}
    for p in all_:
        d = os.path.join(OUT, p['folder'])
        os.makedirs(d, exist_ok=True)
        pics[p['folder']].save(os.path.join(d, 'face.jpg'), quality=92)
        open(os.path.join(d, 'prompt.md'), 'w').write(prompt(p))
    open(os.path.join(OUT, 'README.md'), 'w').write(index(all_))
    print(len(all_), 'people')
