"""Кадрирует портреты костюмов так, чтобы глаза стояли там же и того же размера, что у обычного портрета героя.
   python3 tools/fit_portraits.py папка_с_оригиналами(герой_костюм.png)"""
import sys
from PIL import Image
# герой: костюм, глаза обычного (середина, расстояние), глаза в черновом кадре костюма, масштаб
FIT = {
    'bulldozer': ('knight', (214, 181), (185, 139), 1.66),
    'acid':      ('doctor', (185, 219), (197, 167), 1.42),
    'soyka':     ('ninja',  (186, 205), (190, 131), 1.57),
    'tesla':     ('cosmo',  (159, 214), (176, 152), 1.50),
    'baryga':    ('pirate', (160, 213), (203, 125), 1.71),
}
for hero, (skin, std, cos, s) in FIT.items():
    im = Image.open(f'{sys.argv[1]}/{hero}_{skin}.png').convert('RGB')
    k = im.height / 640          # черновой кадр: оригинал, ужатый до 640 по высоте, по центру ширины 370
    pad = (370 - round(im.width / k)) / 2
    x0 = (cos[0] - std[0] / s - pad) * k; y0 = (cos[1] - std[1] / s) * k
    x1 = x0 + 370 / s * k; y1 = y0 + 640 / s * k
    assert x0 >= 0 and y0 >= 0 and x1 <= im.width and y1 <= im.height, (hero, x0, y0, x1, y1)
    im.resize((370, 640), Image.LANCZOS, box=(x0, y0, x1, y1)).save(f'assets/portraits/{hero}_{skin}.jpg', quality=88)
    print(hero, skin, 'ok')
