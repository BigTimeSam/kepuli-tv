"""The stores' icons: the Codex-generated television on its canvas.

Run:  uv run --with pillow python3 brand/promo.py

The promo tiles are not made here: Codex draws them whole, words and all
(promo-small-prompt.txt, promo-marquee-prompt.txt).
"""
import os
from PIL import Image

BRAND = os.path.dirname(os.path.abspath(__file__))

def store_icon(out, art=96, canvas=128):
    """Chrome Web Store icon: the artwork fits a 96x96 box, centred on a
       128x128 transparent canvas (16 px of padding on every side)."""
    tv = Image.open(f'{BRAND}/tv-full.png').convert('RGBA')
    tv = tv.crop(tv.split()[3].getbbox())
    tv.thumbnail((art, art), Image.LANCZOS)
    img = Image.new('RGBA', (canvas, canvas), (0,0,0,0))
    img.alpha_composite(tv, ((canvas-tv.width)//2, (canvas-tv.height)//2))
    img.save(out, optimize=True)
    print(f'{out.split("/")[-1]}  {canvas}x{canvas}  artwork {tv.width}x{tv.height}')

store_icon(f'{BRAND}/store-icon-128.png')
# The Edge Add-ons store's logo: 300 px asked for, and no padding rule of
# its own, so the same proportion of art to canvas as Chrome's.
store_icon(f'{BRAND}/store-icon-300.png', art=225, canvas=300)
