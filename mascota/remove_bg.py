from pathlib import Path
import sys
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

folder = sys.argv[1] if len(sys.argv) > 1 else "1"
src = Path(r"C:\sprites\input") / folder
dst = Path(r"C:\sprites\outputs") / folder
dst.mkdir(parents=True, exist_ok=True)

for path in sorted(src.glob("*.jpeg")):
    im = Image.open(path).convert("RGB")
    rgb = np.asarray(im).astype(np.int16)
    hi = rgb.max(axis=2)
    lo = rgb.min(axis=2)
    # The source backdrop is warm ivory. Include its soft floor shadow as
    # removable neutral background while keeping enclosed ivory plumage.
    candidate = ((hi > 205) & ((hi - lo) < 52) & (rgb.mean(axis=2) > 190))
    # Small JPEG variations can fragment the matte, so close pinholes first.
    mask = Image.fromarray(np.where(candidate, 255, 0).astype(np.uint8), "L")
    mask = mask.filter(ImageFilter.MaxFilter(3))
    mask = mask.filter(ImageFilter.MinFilter(3))
    draw = ImageDraw.Draw(mask)
    w, h = im.size
    # Flood all backdrop connected to the frame. ImageDraw's RGB tolerance
    # flood fill keeps interior light feathers protected by their dark outlines.
    for x, y in [(0, 0), (w // 2, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
        if mask.getpixel((x, y)):
            ImageDraw.floodfill(mask, (x, y), 128, thresh=0)
    # Alpha is hard-edged to preserve the original pixel-art silhouette.
    alpha = np.where(np.asarray(mask) == 128, 0, 255).astype(np.uint8)
    rgba = im.convert("RGBA")
    rgba.putalpha(Image.fromarray(alpha, "L"))
    rgba.save(dst / f"{path.stem}.png", optimize=True)
    print(f"{path.name}: {w}x{h} -> {path.stem}.png")
