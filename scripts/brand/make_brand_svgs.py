"""
Builds the RIMARC AI logo files as SVG, matching the website header logo exactly
(client/src/components/Brand.tsx: 176 x 50 box, arc stroke 3.4, dot r 4, "RIMARC AI" in Inter ExtraBold 26px).

Text is converted to outlines, so the files need no font and look identical everywhere.
Usage: python3 scripts/brand/make_brand_svgs.py <output folder>
"""
import os
import sys

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
FONT = TTFont("/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf")

INK = "#0B0B0F"
NAVY = "#0B1426"
CANVAS = "#FDFCFC"
TEAL = "#14B8A6"
ARC_STOPS = [("0", "#FF7A1A"), ("0.35", "#F2367E"), ("0.68", "#8B5CF6"), ("1", "#14B8A6")]
AI_STOPS = [("0", "#FF7A1A"), ("0.45", "#F2367E"), ("1", "#8B5CF6")]

# Header geometry (CSS px). The arc path and dot are copied from Brand.tsx.
ARC_D = "M4 37.5 C 4.5 10, 50 3.4, 104 4.4 C 132 5.5, 152 8.8, 165 12.6"
ARC_STROKE = 3.4
DOT = (166, 12.9, 4)
TEXT_SIZE = 26
TEXT_X = 13
TRACKING = -0.025  # em
# The span sits 3px above the bottom with line-height 1; Inter's baseline is ~0.852em below the line top.
BASELINE = (50 - 3 - TEXT_SIZE) + TEXT_SIZE * 0.852


def text_path(text, size, x, y, tracking=0.0):
    gs = FONT.getGlyphSet()
    cmap = FONT.getBestCmap()
    hmtx = FONT["hmtx"]
    s = size / FONT["head"].unitsPerEm
    pen = SVGPathPen(gs)
    cx = x
    for ch in text:
        name = cmap[ord(ch)]
        if ch != " ":
            gs[name].draw(TransformPen(pen, (s, 0, 0, -s, cx, y)))
        cx += hmtx[name][0] * s + tracking * size
    return pen.getCommands(), cx - x - tracking * size


def grad(id_, stops, x1, x2):
    s = "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops)
    return f'<linearGradient id="{id_}" gradientUnits="userSpaceOnUse" x1="{x1:.2f}" y1="0" x2="{x2:.2f}" y2="0">{s}</linearGradient>'


def wordmark(text_color, background=None, pad=6):
    """Full logo: arc + RIMARC AI. pad adds clear space (in header px) on every side."""
    d_rimarc, w_rimarc = text_path("RIMARC ", TEXT_SIZE, TEXT_X, BASELINE, TRACKING)
    ai_x = TEXT_X + w_rimarc + TRACKING * TEXT_SIZE
    d_ai, w_ai = text_path("AI", TEXT_SIZE, ai_x, BASELINE, TRACKING)
    w, h = 176, 50
    vb = f"{-pad} {-pad} {w + 2 * pad} {h + 2 * pad}"
    scale = 10  # nominal pixel size: 10x the header
    bg = f'<rect x="{-pad}" y="{-pad}" width="{w + 2 * pad}" height="{h + 2 * pad}" fill="{background}"/>' if background else ""
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{(w + 2 * pad) * scale}" height="{(h + 2 * pad) * scale}">
<title>RIMARC AI</title>
<defs>{grad("arc", ARC_STOPS, 4, 166)}{grad("ai", AI_STOPS, ai_x, ai_x + w_ai)}</defs>
{bg}<path d="{ARC_D}" fill="none" stroke="url(#arc)" stroke-width="{ARC_STROKE}" stroke-linecap="round"/>
<circle cx="{DOT[0]}" cy="{DOT[1]}" r="{DOT[2]}" fill="{TEAL}"/>
<path d="{d_rimarc}" fill="{text_color}"/>
<path d="{d_ai}" fill="url(#ai)"/>
</svg>
'''


def icon(background, letter, radius=0, inset=0.0):
    """Square app icon: R under the arc. radius rounds the corners; inset shrinks the art (for maskable icons)."""
    S = 1024
    size = 640
    cap = FONT["OS/2"].sCapHeight * size / FONT["head"].unitsPerEm
    _, w_r = text_path("R", size, 0, 0)
    x = (S - w_r) / 2 - 20
    base = S / 2 + cap / 2 + 90
    d_r, _ = text_path("R", size, x, base)
    k = 1 - inset
    t = S * inset / 2
    art = f'''<g transform="translate({t:.1f} {t:.1f}) scale({k:.4f})">
<path d="{d_r}" fill="{letter}"/>
<path d="M150,520 C300,170 650,110 880,300" fill="none" stroke="url(#arc)" stroke-width="64" stroke-linecap="round"/>
<circle cx="880" cy="300" r="54" fill="{TEAL}"/>
</g>'''
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {S} {S}" width="{S}" height="{S}">
<title>RIMARC AI icon</title>
<defs>{grad("arc", ARC_STOPS, 150, 880)}</defs>
<rect width="{S}" height="{S}" rx="{radius}" fill="{background}"/>
{art}
</svg>
'''


files = {
    # Logos with a transparent background
    "rimarc-ai-logo.svg": wordmark(INK),                    # for light backgrounds
    "rimarc-ai-logo-white.svg": wordmark("#FFFFFF"),        # for dark backgrounds
    # Logos with a solid background (for tools that don't handle transparency)
    "rimarc-ai-logo-on-light.svg": wordmark(INK, CANVAS, pad=14),
    "rimarc-ai-logo-on-dark.svg": wordmark("#FFFFFF", NAVY, pad=14),
    # Icon (R + arc)
    "rimarc-ai-icon.svg": icon(CANVAS, INK, radius=224),               # rounded, for general use and the browser tab
    "rimarc-ai-icon-dark.svg": icon(NAVY, "#FFFFFF", radius=224),
    "rimarc-ai-icon-square.svg": icon(CANVAS, INK),                    # full square: iPhone, Android, profile pictures
    "rimarc-ai-icon-maskable.svg": icon(CANVAS, INK, inset=0.2),       # Android adaptive icons (art inside the safe zone)
}
for name, svg in files.items():
    with open(os.path.join(OUT, name), "w") as f:
        f.write(svg)
print("SVGs:", ", ".join(files))
