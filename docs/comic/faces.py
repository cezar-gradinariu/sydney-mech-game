# tests/shots/faces/*.png, from faces.mjs, into assets/faces: small webp files with nothing behind them. A sheet of them all
# goes to tests/shots/faces.png
import glob, os, sys
from PIL import Image
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
if '--film' in sys.argv:
    # the ones for films, larger, because they fill the screen
    os.makedirs(f'{R}/assets/film', exist_ok=True)
    for f in glob.glob(f'{R}/tests/shots/film/*.png'):
        im = Image.open(f).convert('RGBA').resize((900, 1100), Image.LANCZOS)
        im.save(f'{R}/assets/film/{os.path.basename(f)[:-4]}.webp', quality=80, alpha_quality=85, method=6)
    sys.exit()
os.makedirs(f'{R}/assets/faces', exist_ok=True)
F = sorted(glob.glob(f'{R}/tests/shots/faces/*.png'))
names = sorted({os.path.basename(f).split('-')[0] for f in F})
sheet = Image.new('RGB', (len(names) // 3 * 230 + 230, 3 * 4 * 0 + 3 * 560), '#8fd0d2')
total = 0
for f in F:
    n, mood = os.path.basename(f)[:-4].split('-')
    im = Image.open(f).convert('RGBA').resize((540, 660), Image.LANCZOS)
    out = f'{R}/assets/faces/{n}-{mood}.webp'
    im.save(out, quality=78, alpha_quality=80, method=6)
    total += os.path.getsize(out)
    i, k = names.index(n), ['plain', 'glad', 'low', 'sharp'].index(mood)
    s = im.resize((115 if k else 225, 141 if k else 275))
    per = len(names) // 3 + 1
    x, y = i % per * 230, i // per * 560
    sheet.paste(s, (x, y) if not k else (x + (k - 1) * 115 % 230, y + 280 + (k - 1) // 2 * 141), s)
sheet.save(f'{R}/tests/shots/faces.png')
print(len(F), total // 1024, 'KB')
