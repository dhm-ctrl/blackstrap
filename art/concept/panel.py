"""Lay the six pictures out as one panel. python panel.py <folder of pngs> <font.ttf> out.jpg"""
import sys
from PIL import Image, ImageDraw, ImageFont
src, font, out = sys.argv[1:4]; W, H, g, m = 1440, 810, 28, 70; F = lambda s: ImageFont.truetype(font, s)
cols = [('classic', 'Remastered 2000s'), ('ink', 'Inked adventure comic'), ('gouache', 'Hand-painted')]; rows = [('blackstrap', 'Blackstrap'), ('second-dusk', 'Second Dusk')]
o = Image.new('RGB', (m * 2 + W * 3 + g * 2, m + 100 + 2 * (H + 110) + 10), '#17131a'); d = ImageDraw.Draw(o)
for i, (k, n) in enumerate(cols): d.text((m + i * (W + g), m - 4), n, font=F(58), fill='#ffffff')
for j, (r, n) in enumerate(rows):
    y = m + 100 + j * (H + 110)
    for i, (k, _) in enumerate(cols): o.paste(Image.open(f'{src}/{r}-{k}.png').convert('RGB').resize((W, H), Image.LANCZOS), (m + i * (W + g), y))
    d.text((m, y + H + 14), n, font=F(50), fill='#ffffff')
o.save(out, quality=92)
