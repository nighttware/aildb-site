#!/usr/bin/env python3
"""Draws public/images/social.png, the picture a link to the site is shown
with: the mark, the name, a line of what aildb is and the Search view.
It is run by hand when the picture of the window changes, with Pillow and
the fonts of DejaVu: python3 scripts/social-image.py"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONTS = Path('/usr/share/fonts/truetype/dejavu')
W, H = 1200, 630
BACK, TEXT, MUTED, ACCENT = '#1B1A18', '#F2EEE6', '#B8B2A7', '#D97757'

card = Image.new('RGB', (W, H), BACK)
draw = ImageDraw.Draw(card)

# the mark of favicon.svg, its 24 points drawn 4 to 1
def at(points, x, y, k=4.0):
    return [(x + px * k, y + py * k) for px, py in points]
x, y = 64, 56
draw.polygon(at([(12, 2.5), (21, 7.5), (12, 12.5), (3, 7.5)], x, y), fill='#48301F', outline=ACCENT, width=7)
draw.line(at([(3, 12.2), (12, 17.2), (21, 12.2)], x, y), fill=ACCENT, width=7, joint='curve')
draw.line(at([(3, 16.8), (12, 21.8), (21, 16.8)], x, y), fill=ACCENT, width=7, joint='curve')

bold = lambda size: ImageFont.truetype(str(FONTS / 'DejaVuSans-Bold.ttf'), size)
book = lambda size: ImageFont.truetype(str(FONTS / 'DejaVuSans.ttf'), size)
draw.text((184, 62), 'aildb', font=bold(76), fill=TEXT)
draw.text((64, 196), 'Local vector search', font=bold(46), fill=TEXT)
draw.text((64, 256), 'in one portable file', font=bold(46), fill=TEXT)
lines = ['No server. Embeddings built in.', 'Text, documents, pictures,', 'recordings and videos.', '', 'Desktop app · CLI · MCP · Rust']
for n, line in enumerate(lines):
    draw.text((64, 348 + 40 * n), line, font=book(27), fill=ACCENT if n == 4 else MUTED)

# the Search view, at the right and running off the card
shot = Image.open(ROOT / '.vitepress/theme/shots/search-feed-dark.png').convert('RGB')
width = 760
shot = shot.resize((width, round(shot.height * width / shot.width)), Image.LANCZOS)
frame = Image.new('RGB', (shot.width + 4, shot.height + 4), '#3A3732')
frame.paste(shot, (2, 2))
card.paste(frame, (600, 150))

card.save(ROOT / 'public/images/social.png', optimize=True)
