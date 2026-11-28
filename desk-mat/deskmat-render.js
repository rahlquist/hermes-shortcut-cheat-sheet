/* Shared renderer for the Hermes shortcut desk-mat layouts.
 * Reads window.DESKMAT = { mode: 'center'|'wide', sections: [...] }
 * and paints the shortcut cards into the layout's container(s). */
(function () {
  const D = window.DESKMAT || {};
  const SECTIONS = D.sections || [];

  const TOKEN = { enter: "↵", escape: "Esc", backspace: "⌫", tab: "⇥", pageup: "PgUp", pagedown: "PgDn", space: "Space", up: "↑", down: "↓", left: "←", right: "→" };
  function fmtMod(m) {
    if (m === "mod") return { mac: "⌘", win: "Ctrl" };
    if (m === "ctrl") return { mac: "⌃", win: "Ctrl" };
    if (m === "alt") return { mac: "⌥", win: "Alt" };
    if (m === "shift") return { mac: "⇧", win: "Shift" };
    return { mac: m, win: m };
  }
  function baseLabel(b) {
    if (TOKEN[b]) return TOKEN[b];
    if (b === "bracketright") return "]";
    if (b === "bracketleft") return "[";
    if (/^f\d{1,2}$/.test(b)) return b.toUpperCase();
    return b.length === 1 ? b.toUpperCase() : b;
  }
  function renderCombo(combo) {
    const p = combo.split("+"); const base = p.pop() || "";
    if (p[0] === "mod" && p[1] === "ctrl") p.splice(0, 2, "ctrl", "mod");
    const mods = p.map(fmtMod);
    return { mac: mods.map(m => m.mac).join("") + baseLabel(base),
             win: mods.map(m => m.win).join("+") + (mods.length ? "+" : "") + baseLabel(base) };
  }
  function kbdGroup(str) {
    const re = /[⌘⌃⌥⇧↵↑↓←→]|Ctrl|Shift|Alt|Esc|PgUp|PgDn|Space|[A-Za-z0-9]|[^⌘⌃⌥⇧↵↑↓←→A-Za-z0-9]/g;
    const chunks = str.split("+"); const out = [];
    chunks.forEach((c, i) => {
      if (i > 0) out.push('<span class="sep">+</span>');
      (c.match(re) || [c]).forEach(x => out.push("<kbd>" + x + "</kbd>"));
    });
    return out.join("");
  }
  function keysHTML(row) {
    if (row.unbound || ((row.combos || []).length === 0 && (row.mac || []).length === 0 && (row.win || []).length === 0))
      return '<span class="unbound">— unbound —</span>';
    const pairs = [];
    if (row.mac && row.win) {
      const n = Math.max(row.mac.length, row.win.length);
      for (let i = 0; i < n; i++) {
        const m = row.mac[i] ? renderCombo(row.mac[i]).mac : "";
        const w = row.win[i] ? renderCombo(row.win[i]).win : "";
        if (m || w) pairs.push([m, w]);
      }
    } else {
      (row.combos || []).forEach(c => { const r = renderCombo(c); pairs.push([r.mac, r.win]); });
    }
    return pairs.map(p =>
      '<span class="pair">' + (p[0] === p[1] ? kbdGroup(p[0]) : kbdGroup(p[0]) + '<span class="sep"> / </span>' + kbdGroup(p[1])) + "</span>"
    ).join('<span class="sep"> · </span>');
  }
  function cardHTML(s) {
    const tc = s.tag === "fixed" ? "ro" : "";
    return '<section class="card"><h2>' + s.title + '<span class="tag ' + tc + '">' + s.tag + "</span></h2>" +
      s.rows.map(r =>
        '<div class="row"><span class="desc">' + r.label +
        (r.note ? '<span class="note">' + r.note + "</span>" : "") +
        '</span><span class="keys">' + keysHTML(r) + "</span></div>"
      ).join("") + "</section>";
  }

  const by = names => SECTIONS.filter(s => names.includes(s.title)).map(cardHTML).join("");
  if (D.mode === "center") {
    const L = ["Composer", "Sessions", "View — Sidebars, Panes & Find", "View — Tab slots"];
    const R = ["Profiles", "Navigation", "View — Terminal & HUD", "Composer — Fixed keys", "Terminal & HUD — Fixed keys"];
    document.getElementById("left").innerHTML = by(L);
    document.getElementById("right").innerHTML = by(R);
  } else {
    document.getElementById("wide").innerHTML = SECTIONS.map(cardHTML).join("");
  }
})();
