# Regenerates the icons: the browser-tab icons (favicon-32.png, favicon-96.png) from img/brand/tab-icon.png, and the
# home-screen icons (apple-touch-icon.png 180, icon-192.png, icon-512.png) from img/brand/app-icon.png. Both sources
# square, 1024 px recommended.
# Usage: python3 tools/brand-icons.py     (needs Pillow: pip install pillow)
# Then run
# `npm run stamp && npm run build:offline` so browsers and the offline file pick them up.
from pathlib import Path
from PIL import Image

brand = Path(__file__).resolve().parent.parent / 'img' / 'brand'
def square(file):
    src = Image.open(brand / file).convert('RGBA')
    side = min(src.size)
    return src.crop(((src.width - side) // 2, (src.height - side) // 2, (src.width + side) // 2, (src.height + side) // 2))
app = square('app-icon.png')
tab = square('tab-icon.png') if (brand / 'tab-icon.png').exists() else app
for name, size, src in [('favicon-32.png', 32, tab), ('favicon-96.png', 96, tab), ('apple-touch-icon.png', 180, app), ('icon-192.png', 192, app), ('icon-512.png', 512, app)]:
    im = src.resize((size, size), Image.LANCZOS)
    if name == 'apple-touch-icon.png':
        im = im.convert('RGB')  # iOS adds its own rounded corners; no transparency
    if name != 'apple-touch-icon.png':
        im = im.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)  # flat art: small files
    im.save(brand / name, optimize=True)
    print('wrote', brand / name)
