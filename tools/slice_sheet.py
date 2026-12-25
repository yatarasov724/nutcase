"""Нарезает сгенерированный лист ходьбы в формат игры: 4 равных кадра, ступни на 0.9 высоты, тело по центру.
   python3 tools/slice_sheet.py вход.png выход.png высота_кадра доля_фигуры"""
import sys
import numpy as np
from PIL import Image

src, out, fh, fill = sys.argv[1], sys.argv[2], int(sys.argv[3]), float(sys.argv[4])
a = np.array(Image.open(src).convert('RGBA'))
a[a[..., 3] < 24] = 0
from scipy import ndimage
lab, n = ndimage.label(a[..., 3] > 0)
# четыре крупнейших куска — это фигуры; мелкие относим к той, чьему краю они ближе
sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1)); big = np.argsort(sizes)[::-1][:4] + 1
if sizes[big - 1].min() > sizes.sum() * .15:
    dist = np.stack([ndimage.distance_transform_edt(lab != b) for b in big])
    owner = dist.argmin(0)
    order = np.argsort([np.where(lab == b)[1].mean() for b in big])
    W = a.shape[1]; parts = []
    for k in order:
        part = a.copy(); part[~((owner == k) & (dist[k] < 14))] = 0; parts.append(part)
else:
    parts = None
# границы фигур — по самым широким пустым полосам
cols = (a[..., 3] > 0).sum(0)
runs, start = [], None
for x, v in enumerate(np.append(cols, 0)):
    if v and start is None: start = x
    if not v and start is not None: runs.append([start, x]); start = None
while len(runs) > 4:  # мелкие обрывки (сосульки, цепи) приклеиваем к ближайшему соседу
    i = min(range(len(runs) - 1), key=lambda i: runs[i + 1][0] - runs[i][1])
    runs[i:i + 2] = [[runs[i][0], runs[i + 1][1]]]
if len(runs) < 4:  # кадры касаются друг друга — режем по самым пустым столбцам около четвертей
    W = a.shape[1]; lo, hi = runs[0][0], runs[-1][1]; step = (hi - lo) / 4
    cuts = [lo] + [int(np.argmin(cols[int(lo + step * k - step * .25):int(lo + step * k + step * .25)]) + lo + step * k - step * .25) for k in (1, 2, 3)] + [hi]
    runs = [[cuts[k], cuts[k + 1]] for k in range(4)]
assert len(runs) == 4, f'нашлось фигур: {len(runs)}'
pick = []
for i, (x0, x1) in enumerate(runs):
    if parts is None: pick.append(a[:, x0:x1]); continue
    xs = np.where(parts[i][..., 3].any(0))[0]; pick.append(parts[i][:, xs[0]:xs[-1] + 1])
ys = [np.where(g[..., 3].any(1))[0] for g in pick]
scale = fh * fill / max(y[-1] - y[0] + 1 for y in ys)
frames = []
for g, y in zip(pick, ys):
    f = Image.fromarray(g[y[0]:y[-1] + 1])
    f = f.resize((max(1, round(f.width * scale)), max(1, round(f.height * scale))), Image.LANCZOS)
    top = np.array(f)[:f.height // 2, :, 3].astype(float)
    frames.append((f, (top.sum(0) * np.arange(f.width)).sum() / top.sum()))  # центр по корпусу, а не по ногам
half = int(max(max(c, f.width - c) for f, c in frames)) + 6
sheet = Image.new('RGBA', (half * 8, fh))
for i, (f, c) in enumerate(frames):
    sheet.alpha_composite(f, (round(i * half * 2 + half - c), round(fh * .9) - f.height))
sheet.save(out, optimize=True)
print(out, sheet.size)
