#!/usr/bin/env node
/* Build two 800x400mm desk-mat layouts from the Hermes Desktop shortcut
 * registry data: each as an editable HTML + a 300-DPI PNG.
 *   v1 badge-center : emblem centred, shortcut columns flow left & right.
 *   v2 badge-right  : emblem on the right edge, all columns to its left.
 * The renderer lives in deskmat-render.js; the HTML carries the data.
 */
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..');
const DPI = 300, MM_W = 800, MM_H = 400;
const scale = DPI / 96; // 3.125 -> 800mm CSS(3023.6px) * scale = 9449px

const SECTIONS = [
  { title: "Composer", tag: "rebindable", rows: [
    { label: "Focus composer", combos: ["/", "enter"], note: "⌘/Ctrl+L focuses from anywhere" },
    { label: "Open model picker", combos: ["mod+shift+m"] },
    { label: "Start / stop voice", mac: ["ctrl+b"], win: ["mod+alt+v"], note: "Mac ⌃B · Win/Linux Ctrl+Alt+V" },
    { label: "Start / stop dictation", combos: [], unbound: true },
    { label: "Reasoning level up", combos: [], unbound: true },
    { label: "Reasoning level down", combos: [], unbound: true },
  ]},
  { title: "Profiles", tag: "rebindable", rows: [
    { label: "Switch to default profile", combos: ["mod+d"] },
    { label: "Switch to profile 1–9", combos: ["mod+1"], note: "⌘1…⌘9 / Ctrl+1…9" },
    { label: "Switch to profile 10–18", combos: ["mod+alt+1"], note: "⌘⌥1…⌘⌥9 / Ctrl+Alt+1…9" },
    { label: "Next profile", combos: ["mod+shift+bracketright"] },
    { label: "Previous profile", combos: ["mod+shift+bracketleft"] },
    { label: "Toggle all-profiles view", combos: ["mod+shift+0"] },
    { label: "Create profile", combos: [], unbound: true },
  ]},
  { title: "Sessions", tag: "rebindable", rows: [
    { label: "New session", combos: ["mod+n"], note: "Browser: Alt+N / ⌃⌘N" },
    { label: "New session tab", combos: ["mod+t"], note: "Browser: Alt+T / ⌃⌘T" },
    { label: "New window", combos: ["mod+shift+n"], note: "Browser: Alt+⇧N / ⌃⌘⇧N" },
    { label: "Next session", combos: ["ctrl+tab", "ctrl+pagedown"], note: "Browser: Alt+] / ⌃⌘]" },
    { label: "Previous session", combos: ["ctrl+shift+tab", "ctrl+pageup"], note: "Browser: Alt+[ / ⌃⌘[" },
    { label: "Switch to recent session 1–9", combos: ["ctrl+1"], note: "⌃1…⌃9 / Ctrl+1…9" },
    { label: "Search sessions", combos: ["mod+shift+f"] },
    { label: "Pin / unpin current session", combos: [], unbound: true },
    { label: "Archive current session", combos: [], unbound: true },
    { label: "New worktree (git branch)", combos: ["mod+shift+b"] },
    { label: "Open folder as project", combos: ["mod+o"] },
  ]},
  { title: "Navigation", tag: "rebindable", rows: [
    { label: "Open command palette", combos: ["mod+k", "mod+p"] },
    { label: "Open command center", combos: ["mod+."] },
    { label: "Open settings", combos: ["mod+,"] },
    { label: "Open profiles", combos: [], unbound: true },
    { label: "Open skills", combos: [], unbound: true },
    { label: "Open messaging", combos: [], unbound: true },
    { label: "Open artifacts", combos: [], unbound: true },
    { label: "Open scheduled jobs", combos: [], unbound: true },
    { label: "Open agents", combos: [], unbound: true },
  ]},
  { title: "View — Tab slots", tag: "rebindable", rows: [
    { label: "Switch to tab 1–9", combos: ["mod+1"], note: "⌘1…⌘9 / Ctrl+1…9 · Nth tab under the pointer, else profile N" },
  ]},
  { title: "View — Sidebars, Panes & Find", tag: "rebindable", rows: [
    { label: "Toggle sessions sidebar", combos: ["mod+b"] },
    { label: "Cycle session grouping", combos: [], unbound: true },
    { label: "Toggle file browser (right)", combos: ["mod+j"] },
    { label: "Toggle status bar", combos: ["mod+shift+s"] },
    { label: "Toggle tabs", combos: ["mod+alt+t"], note: "⌥⌘T / Ctrl+Alt+T" },
    { label: "Toggle profile rail", combos: [], unbound: true },
    { label: "Toggle Simple mode", combos: [], unbound: true },
    { label: "Toggle review pane (git)", combos: ["mod+g"], note: "Steps find matches while find bar open" },
    { label: "Show file browser", combos: [], unbound: true },
    { label: "Toggle browser", combos: ["mod+shift+l"] },
    { label: "Swap sidebar sides", combos: ["mod+\\"] },
    { label: "Close tab", combos: ["mod+w"], note: "Browser: Alt+W / ⌃⌘W" },
    { label: "Reopen closed tab", combos: ["mod+shift+t"], note: "Browser: Alt+⇧T / ⌃⌘⇧T" },
    { label: "Find in page", combos: ["mod+f"] },
    { label: "Find next match", combos: [], note: "Active via ⌘/Ctrl+G while find open" },
    { label: "Find previous match", combos: [], note: "Active via ⌘/Ctrl+⇧G while find open" },
    { label: "Toggle light / dark", combos: ["shift+x"] },
    { label: "Open keyboard-shortcuts panel", combos: ["mod+/"] },
  ]},
  { title: "View — Terminal & HUD", tag: "rebindable", rows: [
    { label: "Toggle HUD mode", combos: ["mod+shift+h"] },
    { label: "Toggle terminal", combos: ["ctrl+`"], note: "Literal Ctrl+` (⌃ on Mac)" },
    { label: "New terminal", combos: ["ctrl+shift+`"] },
    { label: "Next terminal", combos: ["ctrl+shift+down"] },
    { label: "Previous terminal", combos: ["ctrl+shift+up"] },
    { label: "Close terminal", combos: ["ctrl+shift+w"], note: "Browser: Alt+⇧W (Win/Linux)" },
  ]},
  { title: "Composer — Fixed keys", tag: "fixed", rows: [
    { label: "Send message", combos: ["enter"] },
    { label: "Insert newline", combos: ["shift+enter"] },
    { label: "Steer the running turn", combos: ["enter"], note: "Enter while a turn streams" },
    { label: "Queue message", combos: ["mod+enter"] },
    { label: "Send next queued turn", combos: ["mod+shift+k"] },
    { label: "Reference files / folders / URLs", combos: ["@"] },
    { label: "Slash command palette", combos: ["/"] },
    { label: "Quick help", combos: ["?"] },
    { label: "Cycle composer history", combos: ["up", "down"] },
    { label: "Close popover · cancel run", combos: ["escape"] },
  ]},
  { title: "Terminal & HUD — Fixed keys", tag: "fixed", rows: [
    { label: "Focus composer (from anywhere)", combos: ["mod+l"] },
    { label: "Send selection to composer", combos: ["mod+l"], note: "Terminal text / preview lines → composer" },
    { label: "Copy terminal selection", mac: ["mod+c"], win: ["mod+shift+c"] },
    { label: "Paste into terminal", mac: ["mod+v"], win: ["mod+shift+v"] },
    { label: "Move HUD to pointer (global, HUD open)", combos: ["mod+shift+g"] },
    { label: "Quick Entry (global composer)", combos: ["mod+shift+space"], note: "Settings → Advanced → Quick Entry" },
  ]},
];

const CSS = `
  @page { size: ${MM_W}mm ${MM_H}mm; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #06070a; }
  :root { --ink:#e9ebef; --muted:#93a0b3; --dim:#6f7a8b; --accent:#e6b450;
    --line:#2a3140; --line-soft:#1e2531; --kdb-bg:#1c222c; --kdb-border:#3b4553; --kdb-fg:#f4f6f8; }
  .mat { position: relative; width: ${MM_W}mm; height: ${MM_H}mm; overflow: hidden; color: var(--ink);
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    -webkit-print-color-adjust: exact; print-color-adjust: exact;
    background: radial-gradient(150% 120% at 50% 42%, #131722 0%, #0b0e15 48%, #06070a 100%); }
  .mat::before { content: ""; position: absolute; inset: 0; pointer-events: none; opacity: .5;
    background-image: linear-gradient(rgba(120,140,180,.055) 1px, transparent 1px),
      linear-gradient(90deg, rgba(120,140,180,.055) 1px, transparent 1px); background-size: 10mm 10mm; }
  header { position: absolute; top: 0; left: 0; width: ${MM_W}mm; height: 33mm; padding: 7mm 12mm 0;
    border-bottom: 0.5mm solid var(--line); }
  h1 { margin: 0; font-size: 8.4mm; font-weight: 800; letter-spacing: -0.01em; }
  h1 .dot { color: var(--accent); }
  .sub { margin-top: 0.6mm; font-size: 3.5mm; color: var(--muted); }
  .legend { position: absolute; right: 12mm; top: 8mm; width: 320mm; text-align: right;
    font-size: 3.1mm; color: var(--muted); line-height: 1.5; }
  .legend kbd { margin: 0 0.4mm; } .legend b { color: var(--ink); font-weight: 600; }
  footer { position: absolute; bottom: 0; left: 0; width: ${MM_W}mm; height: 10mm; padding: 2.6mm 12mm 0;
    border-top: 0.4mm solid var(--line); font-size: 2.7mm; color: var(--dim); display: flex; justify-content: space-between; }
  footer .v { color: var(--muted); }
  .cols { position: absolute; top: 39mm; height: 345mm; }
  .cols-l { left: 11mm; width: 236mm; column-count: 2; column-gap: 6mm; }
  .cols-r { right: 11mm; width: 236mm; column-count: 2; column-gap: 6mm; }
  .cols-wide { left: 11mm; width: 492mm; column-count: 4; column-gap: 6mm; }
  .badge { position: absolute; top: 33mm; height: 356mm; display: flex; align-items: center; justify-content: center; }
  .badge-center { left: 50%; transform: translateX(-50%); width: 294mm; }
  .badge-right { right: 4mm; width: 286mm; }
  .emblemshell { position: relative; display: flex; align-items: center; justify-content: center; width: 100%; }
  .ringglow { position: absolute; width: 280mm; height: 280mm; border-radius: 50%; box-shadow: 0 0 44mm 8mm rgba(90,120,210,.10); }
  .emblem { display: block; position: relative; filter: drop-shadow(0 0 6mm rgba(120,150,230,.18)); }
  .badge-center .emblem { width: 280mm; }
  .badge-right .emblem { width: 266mm; }
  .card { break-inside: avoid; margin: 0 0 7mm; }
  .card h2 { margin: 0 0 2.6mm; padding-bottom: 1.6mm; border-bottom: 0.35mm solid var(--line);
    font-size: 5.2mm; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--accent);
    display: flex; justify-content: space-between; align-items: baseline; }
  .card h2 .tag { font-size: 3.1mm; letter-spacing: 0.02em; text-transform: none; color: var(--muted);
    border: 0.25mm solid var(--line); border-radius: 2mm; padding: 0.3mm 1.8mm; }
  .card h2 .tag.ro { color: #6ea8fe; border-color: #2b4a7a; }
  .row { display: flex; align-items: baseline; justify-content: space-between; gap: 4mm; padding: 2.3mm 0;
    border-bottom: 0.2mm dotted var(--line-soft); }
  .row:last-child { border-bottom: none; }
  .desc { flex: 1; min-width: 0; font-size: 3.8mm; line-height: 1.3; }
  .desc .note { display: block; font-size: 2.9mm; color: var(--muted); margin-top: 0.6mm; }
  .keys { flex: 0 1 auto; min-width: 0; display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: baseline; }
  .pair { white-space: nowrap; } .sep { color: var(--dim); }
  kbd { display: inline-block; min-width: 3mm; text-align: center; font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
    font-weight: 600; font-size: 3.4mm; color: var(--kdb-fg); background: var(--kdb-bg);
    border: 0.3mm solid var(--kdb-border); border-bottom-width: 0.7mm; border-radius: 1.4mm; padding: 0.7mm 1.5mm; margin: 0 0.2mm; }
  .unbound { color: var(--muted); font-style: italic; font-size: 3.4mm; }
`;

function html(version) {
  const center = version === 'badge-center';
  const label = center ? 'Emblem centred' : 'Emblem right';
  const containers = center
    ? '<div class="cols cols-l" id="left"></div>\n  <div class="badge badge-center"><div class="emblemshell"><div class="ringglow"></div><img class="emblem" src="badge-emblem.png" alt="emblem"/></div></div>\n  <div class="cols cols-r" id="right"></div>'
    : '<div class="cols cols-wide" id="wide"></div>\n  <div class="badge badge-right"><div class="emblemshell"><div class="ringglow"></div><img class="emblem" src="badge-emblem.png" alt="emblem"/></div></div>';
  const data = JSON.stringify({ mode: center ? 'center' : 'wide', sections: SECTIONS });
  return [
    '<!DOCTYPE html>', '<html lang="en"><head><meta charset="UTF-8" />',
    '<title>Hermes Desktop — Shortcut Desk Mat (800×400 mm · 31.5×15.75 in) · ' + label + '</title>',
    '<style>' + CSS + '</style></head>', '<body>',
    '<div class="mat" id="mat">',
    '  <header>',
    '    <h1><span class="dot">●</span> Hermes Desktop — Shortcut Desk Mat</h1>',
    '    <div class="sub">Every rebindable hotkey + fixed key · compiled from the desktop source registry</div>',
    '    <div class="legend">',
    '      <kbd>⌘</kbd> Cmd = macOS · <kbd>Ctrl</kbd> = Windows/Linux · <kbd>⌃</kbd> = literal Control<br/>',
    '      <b>Browser tab:</b> the browser takes <kbd>⌘/Ctrl</kbd>+N/T/W &amp; Ctrl+Tab first → those rows ship <b>Alt+letter</b> (Win/Linux) / <b>⌃⌘+key</b> (Mac)',
    '    </div>',
    '  </header>',
    '  ' + containers,
    '  <footer>',
    '    <span>Source: apps/desktop/src/lib/keybinds/actions.ts · combo.ts · i18n/en.ts · electron/quick-entry.ts / hud-snap-shortcut.ts. Rebindable defaults reflect a clean install; saved overrides win.</span>',
    '    <span class="v">800 × 400 mm · 31.5 × 15.75 in · ' + label + '</span>',
    '  </footer>',
    '</div>',
    '<script>window.DESKMAT=' + data + ';</scr' + 'ipt>',
    '<script src="deskmat-render.js"></scr' + 'ipt>',
    '</body></html>', '',
  ].join('\n');
}

(async () => {
  const browser = await chromium.launch();
  const results = [];
  for (const version of ['badge-center', 'badge-right']) {
    const file = path.join(DIR, 'hermes-deskmat-' + version + '.html');
    fs.writeFileSync(file, html(version));
    const ctx = await browser.newContext({ viewport: { width: 3200, height: 1700 }, deviceScaleFactor: scale });
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(String(e)));
    await page.goto('file://' + file);
    await page.waitForSelector('.row');
    await page.waitForTimeout(700);
    const png = path.join(DIR, 'hermes-deskmat-' + version + '.png');
    await page.locator('#mat').screenshot({ path: png });
    const info = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.card')], rows = [...document.querySelectorAll('.row')];
      const kbd = [...document.querySelectorAll('kbd')].map(k => k.textContent.trim());
      const broken = [...new Set(kbd.filter(t => /^[A-Za-z]{2,}$/.test(t) && !['Ctrl','Shift','Alt','Esc','PgUp','PgDn','Space','Tab','Enter','Del'].includes(t)))];
      let overflow = 0;
      document.querySelectorAll('.cols').forEach(c => {
        const cr = c.getBoundingClientRect();
        c.querySelectorAll('.card,.row').forEach(el => { const r = el.getBoundingClientRect();
          if (r.right > cr.right + 1 || r.left < cr.left - 1) overflow++; });
      });
      const img = document.querySelector('.emblem');
      let maxBottom = 0;
      document.querySelectorAll('.cols .card').forEach(c => { const r = c.getBoundingClientRect(); if (r.bottom > maxBottom) maxBottom = r.bottom; });
      const band = document.querySelector('.cols').getBoundingClientRect();
      const fill = +(((maxBottom - band.top) / band.height).toFixed(3));
      return { cards: cards.length, rows: rows.length, kbd: kbd.length, broken, overflow, fill,
               imgOk: img ? (img.complete && img.naturalWidth > 0) : false };
    });
    const dim = execSync("python3 -c \"import struct;d=open('" + png + "','rb').read(33);w,h=struct.unpack('>II',d[16:24]);print('%dx%d'%(w,h))\"").toString().trim();
    results.push({ version, png: dim, ...info, errs });
    await ctx.close();
  }
  await browser.close();
  const tgt = Math.round(MM_W / 25.4 * DPI) + 'x' + Math.round(MM_H / 25.4 * DPI);
  for (const r of results) {
    console.log('\n=== ' + r.version + ' ===');
    console.log('PNG ' + r.png + '  (target ' + tgt + ')  emblemLoaded=' + r.imgOk);
    console.log('cards=' + r.cards + ' rows=' + r.rows + ' chips=' + r.kbd + ' overflow=' + r.overflow + ' brokenChips=' + JSON.stringify(r.broken));
    console.log('verticalFill=' + r.fill);
    console.log('jsErrors=' + (r.errs.length ? JSON.stringify(r.errs) : 'NONE'));
  }
})();
