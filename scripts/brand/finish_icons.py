"""Builds favicon.ico (16/32/48 px) and makes the phone icons and link preview fully opaque.
Usage: python3 -I scripts/brand/finish_icons.py <svg folder used for rendering> client/public"""
import sys
from PIL import Image

kit, pub = sys.argv[1], sys.argv[2]
imgs = [Image.open(f"{kit}/_fav{s}.png").convert("RGBA") for s in (16, 32, 48)]
imgs[2].save(f"{pub}/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)], append_images=imgs[:2])
for f in ["apple-touch-icon.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "og-image.png"]:
    Image.open(f"{pub}/{f}").convert("RGB").save(f"{pub}/{f}", optimize=True)
print("favicon.ico and opaque icons written")
