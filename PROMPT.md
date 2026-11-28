# Generate a Hermes Desktop keyboard-shortcut cheat sheet

Goal: produce a complete, accurate Hermes Desktop shortcut cheat sheet — every
rebindable hotkey AND every fixed key — and export it as HTML + print HTML + PNG.

CRITICAL: do NOT rely on the published docs (hermes-agent.nousresearch.com/docs).
They document only ~12 headline shortcuts. The real source of truth is the desktop
app's keybind registry. Pull from there.

## 1. Locate the source
The desktop source lives under the Hermes checkout, typically
`~/.hermes/hermes-agent/apps/desktop/src`. If absent, clone
`https://github.com/NousResearch/hermes-agent` and use `apps/desktop/src`.

## 2. Read these files (the registry + labels + platform rules)
- `lib/keybinds/actions.ts` — `KEYBIND_ACTIONS` (rebindable: id, category,
  `defaults` combo list) and `KEYBIND_READONLY` (fixed, non-rebindable keys).
  Also note the generated slot actions: profile slots ⌘1…⌘9 then ⌘⌥1…⌘⌥9
  (18 total) and session slots ⌃1…⌃9. Many `nav.*` actions ship UNBOUND ([]).
- `lib/keybinds/combo.ts` — the token rules:
  * `mod` = ⌘ Cmd on macOS, Ctrl elsewhere.
  * `ctrl` = LITERAL Control (distinct from ⌘ even on Mac — ⌘Tab is OS-reserved,
    so terminal/session-cycle use `ctrl`).
  * `alt` = ⌥ / Alt; `shift` = ⇧ / Shift.
  * `IS_MAC` drives display: `⌘`/`⌃`/`⌥`/`⇧` on Mac, `Ctrl`/`Ctrl`/`Alt`/`Shift` elsewhere.
- `i18n/en.ts` — human labels for each action id (`keybinds.actions.*`).
- `apps/desktop/electron/quick-entry.ts` and `hud-snap-shortcut.ts` — the two
  GLOBAL OS hotkeys (work from any app): Quick Entry (`DEFAULT_QUICK_ENTRY_SHORTCUT
  = 'CommandOrControl+Shift+Space'`, user-set in Settings→Advanced→Quick Entry)
  and HUD-to-pointer (`DEFAULT_HUD_SNAP_SHORTCUT = 'CommandOrControl+Shift+G'`
  while HUD open). NOTE: the desktop `electron/` folder is a sibling of `src/`,
  not under it.

### 2b. Browser-tab defaults (`hostAction` / `BrowserChords`)
Some actions resolve their default per *window kind*, not just per platform.
When the app runs in a real **browser tab** (the web build), the browser claims
several chords before the page sees the keydown (`⌘/Ctrl+N/T/W`, their Shift
forms, `Ctrl+Tab`, `Ctrl+PgUp/PgDn`). For those actions `hostAction(id, cat,
native, browser)` swaps in a browser-safe chord: `Alt + letter` on Windows/Linux
and `⌃⌘ + key` on Mac. A **Chromium app window** (Install / "Open as window",
`--app=`) reserves none of them and keeps the native chords. Affected actions and
their browser chords:
- `session.new` native `mod+n` → mac `mod+ctrl+n`, other `alt+n`
- `session.newTab` native `mod+t` → mac `mod+ctrl+t`, other `alt+t`
- `session.newWindow` native `mod+shift+n` → mac `mod+ctrl+shift+n`, other `alt+shift+n`
- `session.next` native `ctrl+tab`,`ctrl+pagedown` → mac `mod+ctrl+]`, other `alt+]`
- `session.prev` native `ctrl+shift+tab`,`ctrl+pageup` → mac `mod+ctrl+[`, other `alt+[`
- `view.closeTab` native `mod+w` → mac `mod+ctrl+w`, other `alt+w`
- `view.reopenTab` native `mod+shift+t` → mac `mod+ctrl+shift+t`, other `alt+shift+t`
- `view.closeTerminal` native `ctrl+shift+w` → other `alt+shift+w` (mac unchanged)
MacOS writes Control BEFORE Command in a display (⌃⌘N) — match `combo.ts`'s
`comboTokens`, which swaps `mod,ctrl` → `ctrl,mod` on mac.

## 3. Capture these facts for the sheet
- Rebindable groups: Composer, Profiles, Sessions, Navigation, View (tab slots,
  sidebars/panes/find, terminal/HUD). Fixed groups: Composer fixed, Terminal/HUD
  fixed.
- Dual-purpose key: ⌘/Ctrl+G toggles the Git review pane normally, but steps
  find matches while the find bar (⌘/Ctrl+F) is open; Esc restores it.
- Voice (`composer.voice`): `⌃B` (literal Control+B) on macOS, distinct from the
  ⌘B sidebar toggle; `Ctrl+Alt+V` (`mod+alt+v`) on Windows/Linux (NOT unbound).
- Tab slots (`view.tabSlot.1`…`9`): `⌘1…⌘9` / `Ctrl+1…9`, `passthrough` — they
  jump to the Nth tab under the pointer and pass through to the profile switcher
  when no tab strip is eligible. Shipped unbound-ish composer actions:
  `composer.dictate`, `composer.reasoningUp`, `composer.reasoningDown`. Other
  unbound view actions: `view.cycleSidebarGrouping`, `view.toggleProfileRail`,
  `view.toggleSimpleMode`, `view.showFiles`. New bound: `view.toggleTabStrip`
  (`mod+alt+t`), `composer.modelPicker` (`mod+shift+m`), `workspace.openFolder`
  (`mod+o`), `workspace.newWorktree` (`mod+shift+b`).
- Slots are positional (follow tab/profile order), not fixed sessions.

## 4. Build TWO self-contained HTML files (inline CSS + inline JS, no deps)
(a) Full sheet — dark theme, with a Mac column AND a Windows/Linux column per
    row so both platforms are explicit.
(b) Print sheet — light theme, 3-column CSS (`column-count:3`), `@page { size:
    Letter }`, `@media print` with `print-color-adjust:exact`, Mac/Win chords
    combined per row as "⌘⇧M / Ctrl+Shift+M", `break-inside:avoid` per section.

Render each combo into <kbd> chips via the token rules above. Show a legend
(⌘=macOS, Ctrl=Win/Linux, ⌃=literal Control) and tag each row rebindable vs fixed.

PITFALL (cost me time — avoid it): source combos `mod+shift+]` and `mod+shift+[`
(profile next/prev) put a `]`/`[` adjacent to a quote in an object literal, which
trips JS parsers. Store them as `mod+shift+bracketright` / `mod+shift+bracketleft`
and map those tokens to `]`/`[` in your label function.

## 5. Verify before claiming done
- Execute the page's render logic (e.g. load the script under node with a stubbed
  `document.getElementById` capturing innerHTML). Assert: 0 JS errors, expected
  row/card counts, and NO broken-word key chips (e.g. "Ctr"/"Shif" should never
  appear as a chip — modifiers must render whole: "Ctrl"/"Shift").
- Visually confirm both HTMLs (render check or screenshot): readable chips, no
  blank/overflow areas.

## 6. Export PNGs
Render each HTML with a headless browser (Playwright/Puppeteer/Chromium
`--headless --screenshot`, or any local headless Chromium) at deviceScaleFactor 2,
fullPage:true. For the print file, emulate print media so the 3-column layout
kicks in. Save `hermes-shortcuts.png` and `hermes-shortcuts-print.png`.

Deliver the 4 files (2 HTML + 2 PNG) and a one-line note that they were generated
from the desktop source registry, not the docs.
