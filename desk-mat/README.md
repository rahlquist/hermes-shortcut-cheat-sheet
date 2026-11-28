# Hermes Desktop — Shortcut Desk Mats (800 × 400 mm · 31.5 × 15.75 in)

Large-format versions of the shortcut sheet: the same complete registry set on a
real desk-mat size, around the "rebellion will not be televised" emblem. Two
layouts, each as editable HTML, a print PNG, and a scalable SVG.

## Previews

| Emblem centred | Emblem right |
|:--:|:--:|
| <a href="hermes-deskmat-badge-center.png"><img src="thumb-badge-center.jpg" width="480" alt="Desk mat — emblem centred"></a> | <a href="hermes-deskmat-badge-right.png"><img src="thumb-badge-right.jpg" width="480" alt="Desk mat — emblem on the right"></a> |

_Click a thumbnail for the full-size 300-DPI PNG; the `.svg` next to each is the scalable version._

## Files

| File | What it is |
|---|---|
| `hermes-deskmat-badge-center.html` / `.png` / `.svg` | Emblem centred; shortcut columns flow left and right of it. |
| `hermes-deskmat-badge-right.html` / `.png` / `.svg` | Emblem on the right edge; all columns to its left. |
| `badge-emblem.png` | The emblem cut from the artwork onto transparency (referenced by the HTML). |
| `deskmat-render.js` | Renderer the HTML loads; the HTML itself carries the data. |
| `thumb-badge-center.jpg` / `thumb-badge-right.jpg` | README preview thumbnails (1600 × 800). |
| `tools/` | Regeneration scripts (see below). |

- **PNG** — true 800 × 400 mm (31.5 × 15.75 in) at 300 DPI (9450 × 4725 px), DPI metadata stamped
  so a print app reads it at final size. Give this to the printer.
- **HTML** — the editable source. Open in a browser; `@page { size: 800mm 400mm }`
  means **Print → Save as PDF** gives an exact-size, text-selectable PDF. Keep
  it in the same folder as `badge-emblem.png` and `deskmat-render.js`.
- **SVG** — same layout as infinitely-scalable vector, `width="800mm"`,
  `viewBox="0 0 800 400"` (units are millimetres). Text is live text (editable in
  Inkscape/Illustrator); the emblem is embedded as a data URI, so the SVG is
  self-contained.

## Printing

Both layouts are dark canvas / light text with a faint 10 mm grid. At 100% scale
the PNG is exactly 800 × 400 mm (31.5 × 15.75 in); do not "fit to page".

## Regenerating

```
cd tools
python3 prep_emblem.py <path-to-badge-artwork.jpg>   # → ../badge-emblem.png
node build_deskmat.js                                # → ../hermes-deskmat-*.html + .png
node make_svg.js                                     # → ../hermes-deskmat-*.svg
python3 finalize.py                                  # stamps 300 DPI + writes _preview-*.jpg
```

`node` scripts need Playwright installed (`npm i playwright && npx playwright
install chromium`) plus headless Chromium; `prep_emblem.py`/`finalize.py` need
`numpy` and `Pillow`. The shortcut data lives in `tools/build_deskmat.js`.

## Resolution note

The emblem source is only ~759 px across, so printed at ~280 mm it is ~66 dpi
and will look soft. Everything else (labels, key chips, rules, grid) is vector.
Supply a larger or vector version of the artwork for a crisp emblem.

## Artwork & licence

The badge artwork is the author's own and is **not** covered by this repo's MIT
licence — that covers the code, markup and layout only.
