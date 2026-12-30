# tests/shots/scenes/*.png, from missions.mjs, into assets/comic: brightened, the size they are shown at, and small.
# Tallwood's own come from docs/comic/tallwood/scenes.mjs. Run from the top of the project
import glob, os
from PIL import Image, ImageEnhance, ImageFilter, ImageStat

W, H = 1200, 480
os.makedirs('assets/comic', exist_ok=True)
F = {os.path.basename(f)[:-4]: f for f in glob.glob('tests/shots/scenes/*.png')}
C = 'tests/shots/comic/g-'
F |= {'timber-before': C + 'town.png', 'timber-won': C + 'won.png', 'timber-lost': C + 'lost.png', 'client-won': C + 'night.png', 'town-offer': C + 'i-office.png'}
# the river by day is what you are shown in the morning
if 'gauges2-won' in F:
    F['gauges-won'] = F.pop('gauges2-won')
    F['town-river'] = F.pop('gauges2-river')
total = 0
for n, f in sorted(F.items()):
    m = Image.open(f).convert('RGB').filter(ImageFilter.MedianFilter(3))
    w, h = m.size
    if w / h < W / H:
        t = round(h - w * H / W)
        m = m.crop((0, t * 6 // 10, w, h - t * 4 // 10))
    m = ImageEnhance.Color(m).enhance(1.2)
    # the darker it is, the more it is lifted, without burning its lamps white
    dark = ImageStat.Stat(m.convert('L')).median[0]
    if dark < 100:
        k = 1.0 + (100 - dark) / 100 * 0.72
        m = m.point([round(255 * (i / 255) ** (1 / k)) for i in range(256)] * 3)
        m = ImageEnhance.Contrast(m).enhance(1.2)
    else:
        m = ImageEnhance.Brightness(m).enhance(1.08)
    o = f'assets/comic/{n}.webp'
    m.resize((W, H), Image.LANCZOS).save(o, quality=76, method=6)
    total += os.path.getsize(o)
print(len(F), total // 1024, 'KB')
