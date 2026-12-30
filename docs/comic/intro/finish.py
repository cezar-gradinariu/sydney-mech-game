# Turns what scenes.mjs took into the pictures of the intro. Run from the top of the project.
# Fergus is `f1` from docs/comic/tallwood/heads.mjs, so run that first
from PIL import Image, ImageEnhance, ImageFilter

S = 'tests/shots/comic/'
for name, taken, bright in (
    ('storm', 'storm', 1.08),
    ('wall', 'wall', 1.12),
    ('fight', 'fight', 1.1),
    ('river', 'river2', 1.12),
    ('claim', 'claim', 1.12),
    ('office', 'office', 1.5),
):
    m = Image.open(f'{S}g-i-{taken}.png').convert('RGB').filter(ImageFilter.MedianFilter(3))
    m = ImageEnhance.Color(m).enhance(1.2)
    # the night is lifted without burning its lamps white
    if bright > 1.4:
        m = m.point([round(255 * (i / 255) ** (1 / bright)) for i in range(256)] * 3)
    else:
        m = ImageEnhance.Brightness(m).enhance(bright)
    if name == 'office':
        f = Image.open(S + 'f1.png').convert('RGBA')
        f = f.resize((1010, round(1010 * f.height / f.width)), Image.LANCZOS)
        m.paste(f, (480, 120), f)
    m.resize((960, 720), Image.LANCZOS).save(f'assets/intro/{name}.webp', quality=80)
