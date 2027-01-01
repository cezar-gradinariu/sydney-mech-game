# Cuts the sheets of portraits in this folder into assets/people, one picture for each name. Needs numpy, scipy and Pillow:
#   python3 tools/portraits/cut.py
# A sheet is a grid of busts, each on one flat colour, which is made see-through here. A new sheet needs a line in SHEETS, and a
# new name one in BUSTS in src/faces.js. A dash is somebody who has no part in the game yet.
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '../../assets/people')
# columns, rows, and who they are from left to right
SHEETS = {
    'pilots.webp': (8, 5, '''
        bluey kez macca jaz tilly old-stan bronte davo
        lin marnie percy noor wes oskar ada you
        col ash gus-petrakis dunmore trudy pip dazza -
        ivan ines sparrow tyson gwen tink jo boyd-marsh
        shaz felix fergus-baird - a-guard len-kelleher - joss-aldous'''),
    'crew.webp': (8, 5, '''
        - - - hamish bea - merle nora
        - - - - - - - -
        - - ravi - kev - - nan-kelleher
        - - bess-tully - - - - -
        tomasz minh-tran - kaye mai-tran - - -'''),
    'story.webp': (5, 3, '''
        dot-mazur dr-anh-pham wren sunny-marchetti dr-priya-raman
        adelaide-voss the-auditor halloran unit-nine number-eleven
        the-mayor-of-tallwood iris-blackwood celia-thorne kit-moran dr-maud-hallam'''),
}
# the sheet is blue, and so is what these wear: below this row their blue is left alone
BLUE = {'noor': 0, 'dunmore': 0, 'ash': 96, 'ada': 96, 'sparrow': 96, 'fergus-baird': 96,
        'felix': 100, 'dazza': 100}
INK = np.array([32.0, 27, 27])


def cut(t, back, name):
    far = np.sqrt(((t - back) ** 2).sum(2))
    lab, k = nd.label(far < 26)
    rim = {*lab[0], *lab[:, 0], *lab[:, -1]} - {0}
    bg = np.isin(lab, list(rim))
    # gaps, as between a headset and a cheek
    for j in range(1, k + 1):
        m = lab == j
        if j not in rim and m.sum() > 2 and np.median(far[m]) < (13 if BLUE.get(name) == 0 else 22):
            bg |= m
    depth = nd.distance_transform_edt(~bg)
    solid = depth > 2.9
    i = nd.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    inner = t[i[0], i[1]]
    # the rim is mixed with the sheet. What is under it is ink, or the colour further in, whichever explains it better
    err = None
    for c in (np.broadcast_to(INK, t.shape), inner, (inner + INK) / 2):
        v = c - back
        q = np.clip(((t - back) * v).sum(2) / np.maximum((v**2).sum(2), 1), 0, 1)
        e = ((back + v * q[..., None] - t) ** 2).sum(2)
        if err is None:
            err, alpha, under = e, q, np.array(c)
        else:
            w = e < err - 60
            err, alpha = np.where(w, e, err), np.where(w, q, alpha)
            under = np.where(w[..., None], c, under)
    own = solid | ((err > 900) & (t[..., 2] < t[..., 0] + 12))
    alpha = np.where(bg, 0, np.where(own, 1, alpha))
    alpha = np.where(alpha < 0.12, 0, alpha)
    colour = np.where(own[..., None], t, under)
    # what shines through thin hair
    blue = np.clip((t[..., 2] - t[..., 0] - 22) / 70, 0, 1) * (t[..., 1] < 128)
    blue = blue * (np.arange(t.shape[0])[:, None] < BLUE.get(name, 999))
    blue = np.where(nd.binary_opening(blue > 0, np.ones((2, 2))) | (depth < 5), blue, 0)
    alpha = alpha * (1 - blue)
    colour = np.where((blue > 0.08)[..., None], INK, colour)
    # one piece, without the dust round it
    lab, k = nd.label(alpha > 0.3)
    big = 1 + int(np.argmax(nd.sum(np.ones_like(alpha), lab, range(1, k + 1))))
    alpha = np.where(nd.binary_dilation(lab == big, iterations=2), alpha, 0)
    colour = np.where(alpha[..., None] > 0, colour, 0)
    return Image.fromarray(np.dstack([colour, alpha * 255]).round().astype('uint8'), 'RGBA')


os.makedirs(OUT, exist_ok=True)
for sheet, (cols, rows, names) in SHEETS.items():
    im = np.asarray(Image.open(os.path.join(HERE, sheet)).convert('RGB')).astype(float)
    h, w = im.shape[0] / rows, im.shape[1] / cols
    for i, name in enumerate(names.split()):
        if name == '-':
            continue
        r, c = divmod(i, cols)
        t = im[round(r * h) + 1 : round((r + 1) * h) - 1, round(c * w) : round((c + 1) * w)]
        # the edge of a cell may be a line of its own, so its colour is read a little further in
        back = np.median(t[4:12, 6:-6].reshape(-1, 3), 0)
        cut(t, back, name).save(os.path.join(OUT, f'{name}.webp'), quality=92, method=6)
        print(name)
