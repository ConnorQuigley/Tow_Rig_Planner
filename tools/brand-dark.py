# Optional: makes stand-in dark-background logos (logo-header-dark.webp, logo-mark-dark.webp) by recolouring
# logo-header.png and logo-mark.png. Not needed when you supply your own dark versions (the current ones are supplied). Navy text and outlines turn white, the white truck body turns dark blue-grey, yellow stays.
# Usage: python3 tools/brand-dark.py     (needs Pillow). Skip it if you supply your own *-dark.png files.
import colorsys
from pathlib import Path
from PIL import Image

brand = Path(__file__).resolve().parent.parent / 'img' / 'brand'
WHITE, BODY = (255, 255, 255), (52, 66, 86)   # outlines / text  ->  white; truck body  ->  dark blue-grey
NAVY_L, WHITE_L = 40, 245                      # luminance of the source navy and white

def recolor(p):
    r, g, b, a = p
    if a == 0: return p
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    # how "yellow" the pixel is (keep those); navy, white and the greys between them are remapped by lightness
    yel = max(0.0, min(1.0, (s - 0.35) / 0.3)) * (1.0 if 0.09 <= h <= 0.2 else 0.0)
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    t = max(0.0, min(1.0, (lum - NAVY_L) / (WHITE_L - NAVY_L)))   # 0 = navy, 1 = white
    m = tuple(WHITE[i] + (BODY[i] - WHITE[i]) * t for i in range(3))
    return tuple(round(yel * c + (1 - yel) * mc) for c, mc in zip((r, g, b), m)) + (a,)

for name in ('logo-header', 'logo-mark'):
    im = Image.open(brand / f'{name}.png').convert('RGBA')
    px = im.get_flattened_data() if hasattr(im, "get_flattened_data") else im.getdata()
    im.putdata([recolor(p) for p in px])
    im.save(brand / f'{name}-dark.webp', quality=88, method=6, alpha_quality=90)
    print('wrote', brand / f'{name}-dark.webp')
