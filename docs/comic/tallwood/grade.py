# Matches the game's pictures to the clean line of the faces. Run from the top of the project
from PIL import Image,ImageFilter,ImageEnhance
O='tests/shots/comic/'
for n,b in dict(town=1.14,ridge=1.14,won=1.14,door=1.14,lost=1.1,night=1.3,leak=1.35).items():
    m=Image.open(O+f'g-{n}.png').convert('RGB').filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MedianFilter(3))
    m=ImageEnhance.Color(m).enhance(1.2)
    m=m.point([round(255*(i/255)**(1/b)) for i in range(256)]*3) if b>1.5 else ImageEnhance.Brightness(m).enhance(b)
    m.save(O+f'c-{n}.png')
