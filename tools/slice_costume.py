"""Режет лист костюма 4×4 (вбок, на нас, от нас, удар) в четыре листа игры с теми же высотами кадра, что у героя.
   python3 tools/slice_costume.py вход.png герой костюм [walk — вход это один ряд боковой ходьбы | du — два ряда: на нас и от нас]"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

src, hero, skin = sys.argv[1:4]
mode = sys.argv[4] if len(sys.argv) > 4 else ''
a = np.array(Image.open(src).convert('RGBA'))
a[a[..., 3] < 24] = 0

def cuts(profile, n=4):
    """границы n полос: режем по самым пустым местам около равных долей"""
    nz = np.where(profile > 0)[0]; lo, hi = nz[0], nz[-1] + 1; step = (hi - lo) / n
    res = [lo]
    for k in range(1, n):
        x0, x1 = int(lo + step * (k - .25)), int(lo + step * (k + .25))
        w = profile[x0:x1]; low = np.where(w == w.min())[0]
        res.append(x0 + int(low[len(low) // 2]))
    return res + [hi]

def split_row(row):
    lab, n = ndimage.label(row[..., 3] > 0)
    sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1)); big = np.argsort(sizes)[::-1][:4] + 1
    if len(big) == 4 and sizes[big - 1].min() > sizes.sum() * .12:
        dist = np.stack([ndimage.distance_transform_edt(lab != b) for b in big]); owner = dist.argmin(0)
        order = np.argsort([np.where(lab == b)[1].mean() for b in big])
        parts = []
        for k in order:
            p = row.copy(); p[~((owner == k) & (dist[k] < 45))] = 0; parts.append(p)
    else:
        c = cuts((row[..., 3] > 0).sum(0))
        parts = [np.where((np.arange(row.shape[1]) >= c[k]) & (np.arange(row.shape[1]) < c[k + 1]), 1, 0)[None, :, None] * row for k in range(4)]
    out = []
    for p in parts:
        ys, xs = np.where(p[..., 3] > 0)
        out.append(p[ys.min():ys.max() + 1, xs.min():xs.max() + 1].astype(np.uint8))
    return out

def height_part(path):
    im = np.array(Image.open(path).convert('RGBA'))[..., 3] > 24
    H, W = im.shape; hs = []
    for i in range(4):
        ys = np.where(im[:, i * W // 4:(i + 1) * W // 4].any(1))[0]; hs.append(ys[-1] - ys[0] + 1)
    return np.median(hs) / H, H

part, _ = height_part(f'assets/sprites/{hero}.png')
bands = {'walk': 1, 'du': 2, '': 4}[mode]
r = [0, a.shape[0]] if bands == 1 else cuts((a[..., 3] > 0).sum(1), bands)
rows = [split_row(a[r[k]:r[k + 1]]) for k in range(len(r) - 1)]
ref = np.median([g.shape[0] for g in rows[0]])  # рост по боковой ходьбе: один масштаб на все ряды
for row, suffix in zip(rows, ['_down', '_up'] if mode == 'du' else ['', '_down', '_up', '_atk']):
    _, fh = height_part(f'assets/sprites/{hero}{suffix}.png')
    scale = part * fh / (np.median([g.shape[0] for g in row]) if mode == 'du' else ref)
    frames = []
    for g in row:
        f = Image.fromarray(g)
        f = f.resize((max(1, round(f.width * scale)), max(1, round(f.height * scale))), Image.LANCZOS)
        al = np.array(f)[..., 3].astype(float)
        zone = al[int(f.height * .7):] if suffix == '_atk' else al[:f.height // 2]  # в ударе держимся за ноги
        frames.append((f, (zone.sum(0) * np.arange(f.width)).sum() / zone.sum()))
    half = int(max(max(c, f.width - c) for f, c in frames)) + 6
    fh2 = max(fh, int(max(f.height for f, _ in frames) / .9) + 2)
    sheet = Image.new('RGBA', (half * 8, fh))
    for i, (f, c) in enumerate(frames):
        sheet.alpha_composite(f, (round(i * half * 2 + half - c), max(0, round(fh * .9) - f.height)))
    out = f'assets/sprites/{hero}_{skin}{suffix}.png'
    sheet.save(out, optimize=True); print(out, sheet.size, max(f.height for f, _ in frames), 'из', fh)
