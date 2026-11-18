# RIMARC AI brand kit

These files match the logo in the website header exactly. Text is converted to outlines, so no font is needed.

| File | Use it for |
|---|---|
| `rimarc-ai-logo.svg` / `.png` | Main logo, transparent background, for light backgrounds |
| `rimarc-ai-logo-white.svg` / `.png` | Transparent background, for dark backgrounds and photos |
| `rimarc-ai-logo-on-light.svg` / `.png` | Logo on a solid off-white background (tools that don't handle transparency) |
| `rimarc-ai-logo-on-dark.svg` / `.png` | Logo on solid navy |
| `rimarc-ai-icon.svg` / `.png` | "R + arc" icon with rounded corners |
| `rimarc-ai-icon-dark.svg` / `.png` | Icon on navy |
| `rimarc-ai-icon-square.svg` / `.png` | Full-square icon: profile pictures (LinkedIn, WhatsApp, Instagram), app icons |
| `rimarc-ai-icon-maskable.svg` / `.png` | Android adaptive icon (artwork inside the safe zone) |
| `rimarc-ai-social-preview.png` | Link preview / banner, 1200 x 630 |

Use SVG wherever it's accepted (websites, Canva, Figma, print); it stays sharp at any size. Use PNG elsewhere.
Logos are 2000 px wide; icons are 1024 px.

Colours: ink `#0B0B0F`, navy `#0B1426`, off-white `#FDFCFC`; arc gradient `#FF7A1A` → `#F2367E` → `#8B5CF6` → `#14B8A6`.
Font: Inter (ExtraBold for the wordmark).

To rebuild: `python3 scripts/brand/make_brand_svgs.py /tmp/svgs && node scripts/brand/render_brand_pngs.cjs /tmp/svgs brand-kit client/public && python3 -I scripts/brand/finish_icons.py /tmp/svgs client/public`
