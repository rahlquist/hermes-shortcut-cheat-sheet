# Rahl's Hermes Desktop Shortcut Key Cheat Sheet

A complete, accurate keyboard-shortcut cheat sheet for the **Hermes Desktop**
app — every rebindable hotkey **and** every fixed key, not just the headline
ones the docs list.

Generated directly from the desktop app's **keybind registry** (the source of
truth), then exported as interactive HTML, a print-optimized HTML, and PNG
images of both.

## What's in this repo

| File | What it is |
|---|---|
| `hermes-shortcuts.html` | Full dark-themed sheet, per-OS columns (Mac / Windows-Linux). Open in any browser. |
| `hermes-shortcuts-print.html` | Light, single-page, 3-column print layout. Print to PDF or hang on a wall. |
| `hermes-shortcuts.png` | PNG of the full sheet (2560×6808 @2x). |
| `hermes-shortcuts-print.png` | PNG of the print sheet (2560×1800 @2x). |
| `PROMPT.md` | The exact prompt to regenerate (or let others generate) these from source. Share it freely. |
| `desk-mat/` | 800 × 400 mm (31.5 × 15.75 in) desk-mat variants (emblem centred / right) as HTML + 300-DPI PNG + SVG. See [`desk-mat/`](desk-mat/). |

## Previews

**Shortcut cheat sheet** — the full dark sheet and the paper print sheet:

| Full sheet | Print sheet (paper) |
|:--:|:--:|
| <a href="hermes-shortcuts.png"><img src="hermes-shortcuts.png" width="380" alt="Full shortcut cheat sheet"></a> | <a href="hermes-shortcuts-print.png"><img src="hermes-shortcuts-print.png" width="420" alt="Print shortcut cheat sheet"></a> |

**Desk mats (800 × 400 mm · 31.5 × 15.75 in)** — around the badge emblem:

| Emblem centred | Emblem right |
|:--:|:--:|
| <a href="desk-mat/hermes-deskmat-badge-center.png"><img src="desk-mat/thumb-badge-center.jpg" width="480" alt="Desk mat — emblem centred"></a> | <a href="desk-mat/hermes-deskmat-badge-right.png"><img src="desk-mat/thumb-badge-right.jpg" width="480" alt="Desk mat — emblem on the right"></a> |

_Click any image to open the full-size file._

## Why source, not docs

The published docs (`hermes-agent.nousresearch.com/docs/user-guide/desktop`)
document only ~12 shortcuts. The real list lives in the desktop source:

- `apps/desktop/src/lib/keybinds/actions.ts` — rebindable `KEYBIND_ACTIONS` +
  fixed `KEYBIND_READONLY`, plus generated profile/session slot actions.
- `apps/desktop/src/lib/keybinds/combo.ts` — the `mod`/`ctrl`/`alt`/`shift`
  token rules and macOS-vs-other platform display.
- `apps/desktop/src/i18n/en.ts` — human-readable action labels.
- `apps/desktop/electron/quick-entry.ts` and `hud-snap-shortcut.ts` — the
  two global OS hotkeys (Quick Entry, HUD-to-pointer).

## Key facts captured

- **`mod`** = ⌘ Cmd (macOS) / Ctrl (Windows-Linux).
- **`ctrl`** = literal Control — distinct from ⌘ even on Mac (⌘Tab is
  OS-reserved, so terminal/session-cycle use `ctrl`).
- **⌘/Ctrl+G** is dual-purpose: toggles the Git review pane normally, but steps
  find matches while the find bar (⌘/Ctrl+F) is open; `Esc` restores it.
- **Browser-tab defaults**: in a real browser tab the browser claims
  `⌘/Ctrl+N/T/W`, `Ctrl+Tab` and `Ctrl+PgUp/PgDn` before the page sees them, so
  those actions ship a browser-safe alternate — `Alt+letter` on Windows/Linux,
  `⌃⌘+key` on Mac. A Chromium app window uses the native chords.
- **Voice** conversation is `⌃B` (literal Control+B) on Mac — distinct from the
  ⌘B sidebar toggle. On Windows/Linux `ctrl` folds to `mod`, so it ships
  `Ctrl+Alt+V` instead of stealing the sidebar chord.
- **Tab slots** ⌘/Ctrl+1…9 jump to the Nth tab when a tab strip is under the
  pointer (else focus, else the workspace) and pass through to profile N
  otherwise. Profile slots ⌘1…⌘9 then ⌘⌥1…⌘⌥9 (18); session slots ⌃1…⌃9.
  Positional.
- Many `nav.*` actions ship **unbound** (assignable in the panel at ⌘/Ctrl+/).

## Regenerate / generate your own

See [`PROMPT.md`](PROMPT.md). Paste it into any Hermes (or coding agent) session
with the Hermes desktop source available, and it rebuilds the HTML + PNGs from
the current registry — so the sheet stays correct across app versions.

## Verification

Both HTMLs were executed headlessly (render logic run under Node with a stubbed
DOM): 0 JS errors, expected row/card counts, and no broken-word key chips
("Ctrl"/"Shift" always render whole, never "Ctr"/"Shif"). PNGs were captured
with headless Chromium at 2× scale.

## Desk mats (800 × 400 mm · 31.5 × 15.75 in)

Two large-format layouts of the same registry set, around the badge emblem —
one with the emblem centred (columns flow left and right), one with the emblem
on the right edge (all columns to its left). Each ships as editable HTML, a
true 800 × 400 mm (31.5 × 15.75 in) 300-DPI PNG, and a scalable SVG. See [`desk-mat/`](desk-mat/)
for details, printing notes, and regeneration.

## License

MIT — do what you like; attribution appreciated.
