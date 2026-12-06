# Regenerates the app icons from img/brand/app-icon.png (square, at least 512 px; 1024 recommended).
# Usage: python3 tools/brand-icons.py     (needs Pillow: pip install pillow)
# Writes img/brand/favicon-32.png, apple-touch-icon.png (180), icon-192.png and icon-512.png, then run
# `npm run stamp && npm run build:offline` so browsers and the offline file pick them up.
from pathlib import Path
from PIL import Image

brand = Path(__file__).resolve().parent.parent / 'img' / 'brand'
src = Image.open(brand / 'app-icon.png').convert('RGBA')
if src.width != src.height:
    side = min(src.size)
    src = src.crop(((src.width - side) // 2, (src.height - side) // 2, (src.width + side) // 2, (src.height + side) // 2))
for name, size in [('favicon-32.png', 32), ('apple-touch-icon.png', 180), ('icon-192.png', 192), ('icon-512.png', 512)]:
    im = src.resize((size, size), Image.LANCZOS)
    if name == 'apple-touch-icon.png':
        im = im.convert('RGB')  # iOS adds its own rounded corners; no transparency
    if name != 'apple-touch-icon.png':
        im = im.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)  # flat art: small files
    im.save(brand / name, optimize=True)
    print('wrote', brand / name)
