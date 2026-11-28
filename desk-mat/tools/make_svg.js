#!/usr/bin/env node
/* Generate a true SVG (mm-unit, vector text) of each desk-mat layout by
 * walking the live rendered DOM: every text run, chip box, rule and the
 * emblem image is placed from its real measured geometry. Text stays as text
 * (editable, infinitely scalable); the emblem is embedded as a data URI.
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const os = require('os');

const DIR = path.join(__dirname, '..');
const emblemB64 = fs.readFileSync(path.join(DIR, 'badge-emblem.png')).toString('base64');
const EMBLEM_URI = 'data:image/png;base64,' + emblemB64;

// Runs inside the page; returns the <svg> element markup (emblem href left as
// the literal token __EMBLEM__ so node can splice the data URI in).
function pageBuild() {
  const mat = document.getElementById('mat');
  const mr = mat.getBoundingClientRect();
  const u = 800 / mr.width;                      // px -> mm
  const M = v => +(v * u).toFixed(2);
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const cs = el => getComputedStyle(el);
  const relX = x => M(x - mr.left);
  const relY = y => M(y - mr.top);

  const out = [];
  const add = s => out.push(s);

  // ---- background + grid --------------------------------------------------
  add('<defs>'
    + '<radialGradient id="matbg" cx="50%" cy="42%" r="72%">'
    + '<stop offset="0" stop-color="#131722"/><stop offset="0.48" stop-color="#0b0e15"/><stop offset="1" stop-color="#06070a"/>'
    + '</radialGradient>'
    + '</defs>');
  add('<rect x="0" y="0" width="800" height="400" fill="url(#matbg)"/>');
  for (let x = 0; x <= 800; x += 10) add('<line x1="' + x + '" y1="0" x2="' + x + '" y2="400" stroke="rgba(120,140,180,0.03)" stroke-width="0.15"/>');
  for (let y = 0; y <= 400; y += 10) add('<line x1="0" y1="' + y + '" x2="800" y2="' + y + '" stroke="rgba(120,140,180,0.03)" stroke-width="0.15"/>');

  // ---- text-run walker ----------------------------------------------------
  const SKIP = /(^|\s)(tag|keys)(\s|$)/;
  function linesOf(node) {
    const text = node.nodeValue; const res = [];
    const rng = document.createRange();
    let curTop = null, start = 0;
    for (let i = 0; i <= text.length; i++) {
      if (i < text.length) { rng.setStart(node, i); rng.setEnd(node, i + 1); }
      const r = i < text.length ? rng.getClientRects()[0] : null;
      const top = r ? Math.round(r.top) : null;
      if (curTop === null && r) { curTop = top; start = i; }
      else if (r && Math.abs(top - curTop) > 2) { res.push([start, i, curTop]); curTop = top; start = i; }
    }
    if (curTop !== null) res.push([start, text.length, curTop]);
    return { text, res };
  }
  function emitText(node, styleEl) {
    const st = cs(styleEl);
    if (st.display === 'none' || st.visibility === 'hidden') return;
    const { text, res } = linesOf(node);
    const fs = M(parseFloat(st.fontSize));
    const rng = document.createRange();
    for (const [a, b, top] of res) {
      let slice = text.slice(a, b);
      const lead = slice.length - slice.trimStart().length;
      slice = slice.trim();
      if (!slice) continue;
      rng.setStart(node, a + lead); rng.setEnd(node, a + lead + 1);
      const r = rng.getClientRects()[0]; if (!r) continue;
      const x = relX(r.left), y = relY(r.top);
      add('<text x="' + x + '" y="' + (y + fs * 0.8).toFixed(2) + '" font-size="' + fs
        + '" font-weight="' + (st.fontWeight || '400') + '" fill="' + st.color
        + '" font-family="' + st.fontFamily.replace(/"/g, "'") + '"'
        + (st.fontStyle === 'italic' ? ' font-style="italic"' : '') + '>'
        + esc(slice) + '</text>');
    }
  }
  function walk(el) {
    for (const child of el.childNodes) {
      if (child.nodeType === 3) { if (child.nodeValue.trim()) emitText(child, el); }
      else if (child.nodeType === 1) {
        if (child.tagName === 'KBD') { emitKbd(child); continue; }
        const cls = child.className || '';
        if (SKIP.test(cls)) continue;
        if (child.tagName === 'IMG') continue;
        walk(child);
      }
    }
  }

  // ---- chips (kbd) --------------------------------------------------------
  function emitKbd(k) {
    const r = k.getBoundingClientRect(); const st = cs(k);
    const x = relX(r.left), y = relY(r.top), w = M(r.width), h = M(r.height);
    const rad = M(parseFloat(st.borderTopLeftRadius) || 1.4);
    add('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rad
      + '" fill="' + st.backgroundColor + '" stroke="' + st.borderTopColor + '" stroke-width="' + M(parseFloat(st.borderTopWidth) || 0.3) + '"/>');
    const fs = M(parseFloat(st.fontSize));
    add('<text x="' + (x + w / 2) + '" y="' + (y + h / 2 + fs * 0.35).toFixed(2)
      + '" text-anchor="middle" font-size="' + fs + '" font-weight="' + (st.fontWeight || '600')
      + '" fill="' + st.color + '" font-family="' + st.fontFamily.replace(/"/g, "'") + '">'
      + esc(k.textContent.trim()) + '</text>');
  }
  function emitKeys(keysEl) {
    for (const c of keysEl.children) {
      const cls = c.className || '';
      if (c.tagName === 'KBD') emitKbd(c);
      else if (/\bpair\b/.test(cls)) emitKeys(c);
      else emitInlineEl(c);
    }
  }
  function emitInlineEl(el) {
    for (const n of el.childNodes) {
      if (n.nodeType === 3) { if (n.nodeValue.trim()) emitText(n, el); }
      else if (n.nodeType === 1 && n.tagName !== 'KBD') emitInlineEl(n);
    }
  }

  // ---- structural passes --------------------------------------------------
  // header / footer plain text
  walk(document.querySelector('.mat > header'));
  walk(document.querySelector('.mat > footer'));

  // cards
  for (const card of mat.querySelectorAll('.card')) {
    const h2 = card.querySelector('h2');
    // title text (exclude the tag pill)
    for (const n of h2.childNodes) if (n.nodeType === 3 && n.nodeValue.trim()) emitText(n, h2);
    // tag pill
    const tag = h2.querySelector('.tag');
    if (tag) {
      const r = tag.getBoundingClientRect(); const st = cs(tag);
      const x = relX(r.left), y = relY(r.top), w = M(r.width), h = M(r.height);
      add('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + M(parseFloat(st.borderTopLeftRadius) || 2)
        + '" fill="none" stroke="' + st.borderTopColor + '" stroke-width="' + M(parseFloat(st.borderTopWidth) || 0.25) + '"/>');
      const fs = M(parseFloat(st.fontSize));
      add('<text x="' + (x + w / 2) + '" y="' + (y + h / 2 + fs * 0.35).toFixed(2) + '" text-anchor="middle" font-size="' + fs
        + '" fill="' + st.color + '" font-family="' + st.fontFamily.replace(/"/g, "'") + '">' + esc(tag.textContent.trim()) + '</text>');
    }
    // h2 rule
    const h2r = h2.getBoundingClientRect();
    add('<line x1="' + relX(h2r.left) + '" y1="' + M(h2r.bottom) + '" x2="' + relX(h2r.right) + '" y2="' + M(h2r.bottom)
      + '" stroke="#2a3140" stroke-width="0.35"/>');
    // rows
    for (const row of card.querySelectorAll('.row')) {
      const desc = row.querySelector('.desc');
      const keys = row.querySelector('.keys');
      if (desc) walk(desc);
      if (keys) emitKeys(keys);
      const rr = row.getBoundingClientRect();
      const last = row === card.querySelector('.row:last-child');
      if (!last) add('<line x1="' + relX(rr.left) + '" y1="' + M(rr.bottom) + '" x2="' + relX(rr.right) + '" y2="' + M(rr.bottom)
        + '" stroke="#1e2531" stroke-width="0.2" stroke-dasharray="0.6 0.6"/>');
    }
  }

  // emblem
  const img = mat.querySelector('.emblem');
  const ir = img.getBoundingClientRect();
  add('<image x="' + relX(ir.left) + '" y="' + relY(ir.top) + '" width="' + M(ir.width) + '" height="' + M(ir.height)
    + '" href="__EMBLEM__" preserveAspectRatio="xMidYMid meet"/>');

  return out.join('\n');
}

(async () => {
  const browser = await chromium.launch();
  for (const version of ['badge-center', 'badge-right']) {
    const htmlFile = path.join(DIR, 'hermes-deskmat-' + version + '.html');
    const ctx = await browser.newContext({ viewport: { width: 3200, height: 1700 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto('file://' + htmlFile);
    await page.waitForSelector('.row');
    await page.waitForTimeout(500);
    const body = await page.evaluate(pageBuild);
    const svg = '<?xml version="1.0" encoding="UTF-8"?>\n'
      + '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '
      + 'width="800mm" height="400mm" viewBox="0 0 800 400">\n'
      + '<title>Hermes Desktop — Shortcut Desk Mat (800×400 mm · 31.5×15.75 in) — ' + version + '</title>\n'
      + body.replace(/__EMBLEM__/g, EMBLEM_URI) + '\n</svg>\n';
    const svgFile = path.join(DIR, 'hermes-deskmat-' + version + '.svg');
    fs.writeFileSync(svgFile, svg);
    // verify: re-render the SVG in the browser and screenshot
    const vp = await ctx.newPage();
    const vres = await vp.goto('file://' + svgFile);
    await vp.waitForTimeout(500);
    const png = path.join(os.tmpdir(), 'hermes-svgcheck-' + version + '.png');
    await vp.screenshot({ path: png, clip: { x: 0, y: 0, width: 3200, height: 1600 } });
    const errs = [];
    console.log(version + ': svg ' + (svg.length / 1024).toFixed(0) + ' KB, elements=' + (body.match(/<(text|rect|image|line)\b/g) || []).length);
    await ctx.close();
  }
  await browser.close();
})();
