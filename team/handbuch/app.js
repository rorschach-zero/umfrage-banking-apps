/* Datenstück PA6a: scrollytelling with unit marks. All numbers come from data.json (build/make_data.py). */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const POOL = 400;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let D, V, units = [], current = null, geo = null, altOn = false, chartFamily = null, weights = null;

  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  };
  const h = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // value lookup: 'key' -> k, 'key.n' -> n
  const num = ref => { if (ref == null) return 0; const [key, attr] = String(ref).split('.'); return V[key][attr || 'k']; };
  const deNum = x => String(x).replace('.', ',');
  const pctTxt = key => (V[key].p != null ? ` (${V[key].p} %)` : '');
  const kvn = key => `${V[key].k} von ${V[key].n}${pctTxt(key)}`;

  /* ---------- geometry ---------- */
  function measure() {
    const W = window.innerWidth, narrow = W <= 900;
    const H = narrow ? window.innerHeight * 0.56 : window.innerHeight;
    const textCol = Math.min(500, Math.max(340, W * 0.27));
    const gutter = Math.min(96, Math.max(32, W * 0.05));
    const x0 = narrow ? 16 : gutter + textCol + Math.max(40, W * 0.035);
    const x1 = narrow ? W - 16 : W - 64;
    const y0 = narrow ? 44 : H * 0.09, y1 = narrow ? H - 12 : H * 0.92;
    return { W, H, x0, x1, y0, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0, narrow, p: 20 };
  }
  // choose a pitch so that a layout of cellsW x cellsH cells (plus fixed px) fills the stage
  function fit(cellsW, cellsH, extraW = 0, extraH = 0, max = 44) {
    const p = Math.min((geo.w - extraW) / cellsW, (geo.h - extraH) / cellsH, max);
    geo.p = Math.max(geo.narrow ? 6 : 9, p);
    geo.d = geo.p * 0.76;
    return geo.p;
  }
  function block(n, cols, x, y, bottom = false) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const c = i % cols, r = Math.floor(i / cols);
      out.push({ x: x + c * geo.p + geo.p / 2, y: bottom ? y - r * geo.p - geo.p / 2 : y + r * geo.p + geo.p / 2 });
    }
    return out;
  }
  const bw = cols => cols * geo.p;
  const bh = (n, cols) => Math.ceil(n / cols) * geo.p;
  const hidden = () => Array.from({ length: POOL }, () => null);

  /* ---------- labels ---------- */
  const lbl = (x, y, text, cls = 'lbl note', anchor = 'start') => ({ kind: 'text', x, y, text, cls, anchor });
  function markLabel(x, y, text, anchor = 'start') {
    if (!text) return null;
    if (geo.narrow) return { kind: 'mark', x: 16, y: 26, text, anchor: 'start' };
    return { kind: 'mark', x, y, text, anchor };
  }
  const hit = (x, y, w, hh, html) => ({ x, y, w, h: hh, html });

  // hand-drawn marginal note: curved arrow from the text to a target point
  function annot(x, y, lines, tx, ty, anchor = 'start') { return { kind: 'annot', x, y, lines: [].concat(lines), tx, ty, anchor }; }
  function sketchBrace(x, y1, y2, dir = 1) {
    const m = (y1 + y2) / 2, k = 9 * dir;
    return `M${x},${y1} C${x + k},${y1 + 2} ${x + k * 0.6},${y1 + 10} ${x + k * 0.8},${y1 + 18} L${x + k * 0.9},${m - 12} C${x + k},${m - 3} ${x + k * 1.4},${m - 1} ${x + k * 1.8},${m} C${x + k * 1.4},${m + 1} ${x + k},${m + 3} ${x + k * 0.9},${m + 12} L${x + k * 0.8},${y2 - 18} C${x + k * 0.6},${y2 - 10} ${x + k},${y2 - 2} ${x},${y2}`;
  }
  function sketchArrow(x1, y1, x2, y2) {
    const mx = (x1 + x2) / 2 + (y2 - y1) * 0.18, my = (y1 + y2) / 2 - (x2 - x1) * 0.18;
    const a = Math.atan2(y2 - my, x2 - mx), L = 9;
    const h1 = [x2 - L * Math.cos(a - 0.45), y2 - L * Math.sin(a - 0.45)], h2 = [x2 - L * Math.cos(a + 0.45), y2 - L * Math.sin(a + 0.45)];
    return `M${x1},${y1} Q${mx},${my} ${x2},${y2} M${h1[0]},${h1[1]} L${x2},${y2} L${h2[0]},${h2[1]}`;
  }

  function drawLabels(L, F) {
    const g = $('.labels');
    [...g.children].forEach(c => { c.classList.remove('on'); setTimeout(() => c.remove(), 420); });
    const grp = el('g', {}, g);
    (F || []).forEach(f => el('rect', { class: 'frame', x: f.x, y: f.y, width: f.w, height: f.h, rx: 3 }, grp));
    for (const l of (L || []).filter(Boolean)) {
      if (geo.narrow && l.kind === 'text' && /note|big/.test(l.cls)) continue;
      if (geo.narrow && (l.kind === 'brace' || l.kind === 'annot')) continue;
      if (l.kind === 'brace') { el('path', { class: 'sketch', d: sketchBrace(l.x, l.y1, l.y2, l.dir || 1) }, grp); continue; }
      if (l.kind === 'annot') {
        const t = el('text', { x: l.x, y: l.y, class: 'lbl hand', 'text-anchor': l.anchor }, grp);
        l.lines.forEach((ln, i) => { const s = el('tspan', { x: l.x, dy: i ? '1.25em' : 0 }, t); s.textContent = ln; });
        if (l.tx != null) el('path', { class: 'sketch', d: l.anchor === 'middle' ? (l.ty > l.y ? sketchArrow(l.x, l.y + (l.lines.length - 1) * 20 + 8, l.tx, l.ty) : sketchArrow(l.x, l.y - 24, l.tx, l.ty)) : sketchArrow(l.anchor === 'end' ? l.x + 6 : l.x - 6, l.y - 6, l.tx, l.ty) }, grp);
        continue;
      }
      if (l.kind === 'endkreis') { el('circle', { class: 'endkreis' + (l.voll ? ' voll' : ''), cx: l.x, cy: l.y, r: 11 }, grp); continue; }
      if (l.kind === 'line') { el('line', { class: 'ziel-linie', x1: l.x1, y1: l.y1, x2: l.x2, y2: l.y2 }, grp); continue; }
      if (l.kind === 'text') { const t = el('text', { x: l.x, y: l.y, class: l.cls, 'text-anchor': l.anchor }, grp); t.textContent = l.text; continue; }
      const m = /^([\d,]+)(?:\s(.*))?$/.exec(l.text);
      const t = el('text', { x: l.x, y: l.y + 10, 'text-anchor': l.anchor, class: 'mark' }, grp);
      const a = el('tspan', { class: 'lbl mark-n' }, t); a.textContent = (m ? m[1] : '') + ' ';
      const b = el('tspan', { class: 'lbl mark-t' }, t); b.textContent = m ? (m[2] || '') : l.text;
    }
    requestAnimationFrame(() => setTimeout(() => grp.classList.add('on'), reduce.matches ? 0 : 380));
  }

  function drawHits(hits) {
    const g = $('.hits'); g.replaceChildren();
    const tip = $('.tip');
    (hits || []).forEach(hh => {
      const r = el('rect', { class: 'hit', x: hh.x - 6, y: hh.y - 6, width: hh.w + 12, height: hh.h + 12, 'data-tip': hh.html }, g);
      el('rect', { class: 'hit-outline', x: hh.x - 6, y: hh.y - 6, width: hh.w + 12, height: hh.h + 12, rx: 4 }, g);
      r.addEventListener('pointermove', e => { tip.hidden = false; tip.innerHTML = hh.html; tip.style.left = Math.min(e.clientX + 16, innerWidth - 320) + 'px'; tip.style.top = (e.clientY + 16) + 'px'; });
      r.addEventListener('pointerleave', () => { tip.hidden = true; });
    });
  }

  /* ---------- unit layouts ---------- */
  const U = {
    one() {
      fit(10, 10);
      const u = hidden(); u[0] = { x: geo.cx, y: geo.cy, s: 3, c: 'base' };
      return { u, L: [lbl(geo.cx, geo.cy + geo.d * 2.4, 'eine Person', 'lbl big', 'middle')], from: { x: geo.cx, y: geo.cy } };
    },
    grid() {
      const cols = 16, n = num('n'); fit(cols, 12, 0, 60);
      const bx = geo.cx - bw(cols) / 2, by = geo.cy - bh(n, cols) / 2;
      const u = block(n, cols, bx, by).map(q => ({ ...q, s: 1, c: 'base' }));
      return { u, L: [lbl(bx, by - 16, V.n.label)], hits: [hit(bx, by, bw(cols), bh(n, cols), `<b>${V.n.k}</b> ${esc(V.n.label)}`)] };
    },
    age(vz, step) {
      const cols = 6, n = num('n'), extraW = vz.neo ? 240 : 0; fit(3 * cols + 2 * 2.4, 17.5, extraW, 120);
      const gap = geo.p * 2.4, totalW = 3 * bw(cols) + 2 * gap;
      const bx = geo.x0 + extraW + (geo.w - extraW - totalW) / 2, base = geo.y1 - 44;
      const u = [], L = [], F = [], hits = [];
      ['alter0', 'alter1', 'alter2'].forEach((key, g) => {
        const cnt = num(key), x = bx + g * (bw(cols) + gap), nNeo = num(key + '_neo');
        block(cnt, cols, x, base, true).forEach((q, i) => u.push({ ...q, s: 1, c: vz.neo ? (i < nNeo ? 'hi' : 'base') : (g === 0 ? 'hi' : 'base') }));
        L.push(lbl(x + bw(cols) / 2, base + 30, V[key].label.replace(' bis ', '–'), 'lbl cat', 'middle'));
        const top = base - bh(cnt, cols);
        hits.push(hit(x, top, bw(cols), base - top, `<b>${esc(V[key].label)}</b><br>${kvn(key)}<br>Bevölkerung ${V['bfs' + g].p} %` + (vz.neo ? `<br>davon Neobank ${nNeo}` : '')));
        if (!vz.neo) {
          const fh = n * V['bfs' + g].p / 100 / cols * geo.p;
          F.push({ x: x - 4, y: base - fh, w: bw(cols) + 8, h: fh + 4 });
          if (g === 0) L.push(markLabel(x + bw(cols) / 2, top - 26, step.mark, 'middle'));
          if (g === 1) { const x0c = bx + bw(cols), fh0 = n * V.bfs0.p / 100 / cols * geo.p;  }
        }
      });
      if (vz.neo) { const t0 = base - bh(num('alter0_neo'), cols); L.push(markLabel(bx - 18, t0 + geo.p * 0.6, step.mark, 'end')); L.push(annot(bx - 30, t0 - 60, ['orange in allen', 'drei Säulen'], bx - 6, t0 - 4, 'end')); }
      return { u, L, F, hits };
    },
    neo(vz, step) {
      const cols = 10, n = num('neo'), hi = num(vz.hi), other = num('n') - n, oc = 10;
      fit(cols + oc + 3, Math.ceil(other / oc) + 3, 260, 40);
      const totalW = bw(cols + oc) + geo.p * 3;
      const ox = geo.x0 + (geo.w - 260 - totalW) / 2, bx = ox + bw(oc) + geo.p * 3, by = geo.cy - bh(other, oc) / 2;
      const u = [];
      block(n, cols, bx, by).forEach((q, i) => u.push({ ...q, s: 1, c: i < hi ? 'hi' : 'base' }));
      block(other, oc, ox, by).forEach(q => u.push({ ...q, s: 0.8, c: 'dim' }));
      const L = [lbl(bx, by - 16, 'Neobank-Nutzende'), lbl(ox, by - 16, 'übrige Befragte'), markLabel(bx + bw(cols) + 20, by + bh(hi, cols) / 2, step.mark)];
      if (vz.hi === 'yuh') { const z = V.yuh_ziel.k, yl = by + Math.ceil(z / cols) * geo.p - (geo.p - geo.d) / 2; L.push({ kind: 'line', x1: bx - 6, x2: bx + bw(cols) + 6, y1: yl, y2: yl }); L.push(annot(bx + bw(cols) + 34, yl + 34, ['bis hier wären es', 'mindestens ' + z + ' gewesen'], bx + bw(cols) + 8, yl + 2)); }
      return { u, L,
        hits: [hit(bx, by, bw(cols), bh(n, cols), `<b>${hi} von ${n}</b> ${esc(V[vz.hi].label)}`)] };
    },
    funnel(vz, step) {
      // rows 0-1 narrow the group (all Neobank users, of them who know Yuh); rows 2+ are separate questions to the same 54, each drawn on its own frame of 54
      const rows = [['neo', 'nutzen eine Neobank'], ['kennt', 'kennen Yuh'], ['tel', 'wissen vom Telefon'], ['ort', 'wissen vom Standort Schweiz'], ['nicht_beurteilbar', 'können einen Unterschied nicht beurteilen'], ['besser', 'sehen einen Unterschied zum Besseren']];
      const cols = Math.ceil(num('neo') / 3), base = num('kennt');
      const lines = rows.map(([k], r) => Math.ceil((r >= 2 ? base : num(k)) / cols));
      const totalLines = lines.reduce((a, b) => a + b, 0);
      fit(cols, totalLines + rows.length * 1.3 + 1.2, vz.brace ? 430 : 200, rows.length * 18 + 30, 30);
      const lh = geo.p * 1.3 + 18;
      const total = lines.reduce((a, b) => a + b * geo.p, 0) + rows.length * lh + 30;
      const bx = geo.x0 + 10;
      let y = geo.cy - total / 2 + lh;
      const u = hidden(), L = [], hits = [];
      let idx = 0, prevPos = null, kenntPos = null, braceTop = 0, braceBot = 0;
      rows.forEach(([key, text], r) => {
        if (r === 2) { if (r < vz.rows) L.push(lbl(bx, y - 4, `Jede Reihe ist eine eigene Frage an alle ${base}, die Yuh kennen`, 'lbl note')); y += 30; }
        const cnt = num(key), frame = r >= 2 ? base : cnt, pos = block(frame, cols, bx, y);
        const visible = r < vz.rows;
        pos.forEach((q, i) => {
          if (visible) {
            const src = r >= 2 ? kenntPos : prevPos; const from = src ? src[Math.min(i, src.length - 1)] : null;
            const filled = i < cnt;
            u[idx] = { ...q, s: 1, c: !filled ? 'dim' : r === vz.hi ? 'hi' : 'base', fx: from && from.x, fy: from && from.y };
          }
          idx++;
        });
        if (visible) {
          L.push(lbl(bx, y - 10, text, r === vz.hi ? 'lbl cat strong' : 'lbl cat'));
          const basis = key === 'neo' ? `von ${V.neo.n} Befragten` : key === 'kennt' ? `von ${V.kennt.n} Neobank-Nutzenden` : `von ${base}, die Yuh kennen`;
          hits.push(hit(bx, y - 28, Math.max(bw(Math.min(cols, frame)), 300), bh(frame, cols) + 28, `<b>${cnt}</b> ${esc(text)}<br>${basis}`));
          const xr = bx + bw(Math.min(cols, frame)) + 16, ym = y + Math.min(bh(frame, cols), geo.p * 2) / 2;
          if (r === vz.hi) L.push(markLabel(xr, ym, step.mark));
          else L.push(lbl(xr, ym + 5, r >= 2 ? `${cnt} von ${base}` : String(cnt), 'lbl cat'));
          if (r === 2) braceTop = y - 26;
          if (r >= 2 && r <= 3) braceBot = y + bh(frame, cols);
        }
        if (r <= 1) prevPos = pos;
        if (r === 1) kenntPos = pos;
        y += bh(frame, cols) + lh;
      });
      if (vz.brace) {
        const xb = bx + bw(cols) + 110;
        L.push({ kind: 'brace', x: xb, y1: braceTop, y2: braceBot });
        L.push(annot(xb + 30, (braceTop + braceBot) / 2 - 6, ['Was der Kundendienst bietet,', 'wissen wenige.']));
      }
      return { u, L, hits };
    },
    blocks(vz, step) {
      const B = vz.blocks, shape = vz.shape === 'sq';
      const maxRows = Math.max(...B.map(b => Math.ceil(num(b.n) / b.cols)));
      const ghostN = vz.ghost ? num(vz.ghost.n) - num(vz.ghost.minus) : 0, gcols = 4;
      const totalCols = B.reduce((a, b) => a + b.cols, 0) + (B.length - 1) * 3 + (vz.ghost ? gcols + 3 : 0);
      const markW = B.some(b => b.mark !== false) ? 230 : 0;
      fit(totalCols, Math.max(maxRows, vz.ghost ? Math.ceil(ghostN / gcols) : 0) + 3, vz.oben ? 0 : markW + B.slice(0, -1).filter(b => b.mark && b.k).length * 170, 90, vz.small ? 22 : 40);
      const gap = geo.p * 3;
      const markGaps = vz.oben ? 0 : B.slice(0, -1).filter(b => (b.mark || B.length === 1) && b.k).length * 170;
      const totalW = B.reduce((a, b) => a + bw(b.cols), 0) + (B.length - 1) * gap + (vz.ghost ? bw(gcols) + gap : 0) + markGaps;
      let x = geo.x0 + Math.max(0, (geo.w - (vz.oben ? 0 : markW) - totalW) / 2);
      const top = geo.cy - (maxRows * geo.p) / 2 + 10;
      const u = [], L = [], hits = [];
      if (vz.target) {}
    if (vz.ghost) {
        block(ghostN, gcols, x, top).forEach(q => u.push({ ...q, s: 0.8, c: 'dim', sq: shape }));
        L.push(lbl(x, top - 16, vz.ghost.label)); x += bw(gcols) + gap;
      }
      B.forEach((b, bi) => {
        const n = num(b.n), k = b.k ? num(b.k) : 0, layers = b.layers;
        block(n, b.cols, x, top).forEach((q, i) => {
          let c = 'base';
          if (layers) { for (const [ref, tone] of layers) if (i < num(ref)) c = tone; }
          else if (i < k) c = b.tone === 'base' ? 'mid' : (b.tone || 'hi');
          u.push({ ...q, s: 1, c, sq: shape });
        });
        L.push(lbl(x, top - 16, b.label, B.length > 1 ? 'lbl cat' : 'lbl note'));
        const isMark = b.mark || (B.length === 1);
        if (isMark && step.mark && b.k) {
          const text = B.filter(z => z.mark).length > 1 ? (vz.oben ? `${k} von ${num(b.n)}` : String(k)) : step.mark;
          if (vz.oben) L.push({ kind: 'mark', x: x, y: top - 44, text, anchor: 'start' });
          else L.push(markLabel(x + bw(b.cols) + 14, top + Math.max(bh(k, b.cols), geo.p) / 2, text));
        }
        if (b.rest) L.push(lbl(x, top + bh(n, b.cols) + 24, `${num(b.rest)} ${V[b.rest].label}`, 'lbl note'));
        if (!(isMark && step.mark && b.k)) L.push(lbl(x, top + bh(n, b.cols) + 24, b.k ? `${k} von ${n}` : String(n), 'lbl note'));  // every group carries its number
        const html = b.k ? `<b>${k} von ${V[b.k].n || n}</b>${V[b.k].p != null ? ` (${V[b.k].p} %)` : ''}<br>${esc(V[b.k].label)}` : `<b>${n}</b> ${esc(b.label)}`;
        hits.push(hit(x, top, bw(b.cols), bh(n, b.cols), html));
        x += bw(b.cols) + gap + (!vz.oben && isMark && step.mark && b.k && bi < B.length - 1 ? 170 : 0);
      });
      return { u, L, hits };
    },
    pair() {
      const a = V.ww_tel, b = V.pos_kontakt, ca = 7, cb = 10;
      fit(ca + cb + 4, Math.max(Math.ceil(a.n / ca), Math.ceil(b.n / cb)) + 4, 0, 60, 40);
      const gap = geo.p * 4, tw = bw(ca) + gap + bw(cb);
      const ax = geo.cx - tw / 2, bx = ax + bw(ca) + gap, ty = geo.cy - Math.max(bh(a.n, ca), bh(b.n, cb)) / 2;
      const u = [];
      block(a.n, ca, ax, ty).forEach((q, i) => u.push({ ...q, s: 1, c: i < a.k ? 'hi' : 'base' }));
      block(b.n, cb, bx, ty).forEach((q, i) => u.push({ ...q, s: 1, c: i < b.k ? 'hi' : 'base', sq: true }));
      const yb = ty + Math.max(bh(a.n, ca), bh(b.n, cb)) + 40;
      return { u, L: [lbl(ax, ty - 40, 'kennen Yuhs Telefon nicht', 'lbl cat'), lbl(ax, ty - 16, 'orange, wer ein Telefon als Vorteil sieht'),
        lbl(bx, ty - 40, 'positive Bewertungen', 'lbl cat'), lbl(bx, ty - 16, 'orange, wenn ein Kontakt geschildert wird'),
        lbl(ax, yb, 'Der Vorteil gefällt.', 'lbl big'), lbl(bx, yb, 'Ein Kontakt wird kaum erwähnt.', 'lbl big')],
        hits: [hit(ax, ty, bw(ca), bh(a.n, ca), `<b>${a.k} von ${a.n}</b> ${esc(a.label)}`), hit(bx, ty, bw(cb), bh(b.n, cb), `<b>${b.k} von ${b.n}</b> ${esc(b.label)}`)] };
    },
    split(vz, step) {
      const G = vz.groups, cols = vz.cols || 5;
      const maxRows = Math.max(...G.map(g => Math.ceil(num(g) / cols)));
      fit(G.length * cols + (G.length - 1) * 3.5, maxRows + 6, 60, 70, 36);
      const gap = geo.p * 3.5, totalW = G.length * bw(cols) + (G.length - 1) * gap;
      const bx = geo.cx - totalW / 2, base = geo.y1 - 70;
      const u = [], L = [], hits = [];
      G.forEach((g, gi) => {
        const cnt = num(g), x = bx + gi * (bw(cols) + gap);
        block(cnt, cols, x, base, true).forEach(q => u.push({ ...q, s: 1, c: gi === vz.hi ? 'hi' : 'base' }));
        const maxc = Math.max(7, Math.floor((bw(cols) + gap * 0.6) / 7.6)), lines = [];
        V[g].label.split(' ').forEach(w => { const last = lines[lines.length - 1]; if (last && (last + ' ' + w).length <= maxc) lines[lines.length - 1] = last + ' ' + w; else lines.push(w); });
        const crowd = G.some(z => Math.max(...V[z].label.split(' ').map(w => w.length)) * 7.4 > bw(cols) + gap), dy = crowd && gi % 2 ? 36 : 0;  // stagger long names
        lines.slice(0, 3).forEach((ln, li) => L.push(lbl(x + bw(cols) / 2, base + 24 + dy + li * 18, ln, 'lbl cat', 'middle')));
        if (gi === vz.hi) L.push(markLabel(x + bw(cols) / 2, base - bh(cnt, cols) - 26, step.mark, 'middle'));
        else L.push(lbl(x + bw(cols) / 2, base - bh(cnt, cols) - 12, String(cnt), 'lbl note', 'middle'));
        hits.push(hit(x, base - bh(cnt, cols), bw(cols), bh(cnt, cols), `<b>${kvn(g)}</b><br>${esc(V[g].lang || V[g].label)}`));
      });
      return { u, L, hits };
    },
    themen(vz, step) {
      const R = vz.rows, cols = 25, n = num(R[0] + '.n');
      fit(cols + 2, R.length * 3.2, 230, 40, 30);
      const lh = geo.p * 2.2 + 26, bx = geo.x0 + 10, top = geo.cy - (R.length * lh) / 2 + 20;
      const u = [], L = [], hits = [];
      R.forEach((key, r) => {
        const y = top + r * lh, cnt = num(key);
        block(cnt, cols, bx, y).forEach(q => u.push({ ...q, s: 1, sq: true, c: key === vz.hi ? 'hi' : 'base' }));
        L.push(lbl(bx, y - 10, V[key].label, key === vz.hi ? 'lbl cat strong' : 'lbl cat'));
        if (key === vz.hi) L.push(markLabel(bx + bw(Math.min(cols, cnt)) + 16, y + Math.min(bh(cnt, cols), geo.p * 2) / 2, step.mark));
        hits.push(hit(bx, y - 24, bw(cols), bh(cnt, cols) + 24, `<b>${cnt} von ${V[key].n}</b> kritische Yuh-Bewertungen bei Google Play kritisieren ${esc(V[key].label)}`));
      });
      return { u, L, hits };
    },
    week(vz, step) {
      const cols = 24, rows = 7; fit(cols + 3, rows + 4, 40, 60, 34);
      const bx = geo.cx - bw(cols) / 2 + 20, by = geo.cy - bh(rows * cols, cols) / 2;
      const days = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
      const u = block(rows * cols, cols, bx, by).map((q, i) => {
        const d = Math.floor(i / cols), hh = i % cols;
        return { ...q, s: 1, sq: true, c: d < 5 && hh >= D.woche.von && hh < D.woche.bis ? 'hi' : 'base' };
      });
      const L = days.map((d, i) => lbl(bx - 12, by + i * geo.p + geo.p * 0.62, d, 'lbl cat', 'end'));
      L.push(lbl(bx, by - 14, 'Mitternacht'), lbl(bx + bw(12), by - 14, 'Mittag', 'lbl note', 'middle'), lbl(bx + bw(24), by - 14, 'Mitternacht', 'lbl note', 'end'));
      L.push(markLabel(bx + bw(D.woche.von), by + bh(rows * cols, cols) + 30, step.mark));
      L.push(annot(bx + bw(24) - 4, by + bh(rows * cols, cols) + 44, ['bei dringenden Anliegen ein', 'Partner, Standort offen'], bx + bw(22), by + bh(6 * cols, cols) + geo.p * 0.3, 'end'));
      return { u, L, hits: [hit(bx, by, bw(cols), bh(rows * cols, cols), `<b>${V.wochenstunden.k} von ${V.wochenstunden.n}</b> Wochenstunden mit Schweizer Team`)] };
    },
  };

  /* ---------- chart families (non-unit) ---------- */
  const C = {};
  function chartRoot(family) {
    const g = $('.chart');
    if (chartFamily !== family) {
      [...g.children].forEach(c => { c.classList.add('out'); setTimeout(() => c.remove(), 420); });
      const root = el('g', { class: 'family f-' + family }, g);
      chartFamily = family;
      requestAnimationFrame(() => root.classList.add('on'));
      return { root, fresh: true };
    }
    return { root: g.lastElementChild, fresh: false };
  }
  function clearChart() {
    if (!chartFamily) return;
    const g = $('.chart');
    [...g.children].forEach(c => { c.classList.add('out'); setTimeout(() => c.remove(), 420); });
    chartFamily = null;
  }

  // dumbbell: important (open) vs fulfilled (filled), rows sorted by importance
  // importance against fulfilment. Focus screen (vz.only): two bars on a 0–100 % axis, the orange piece is the gap.
  // Full chart: dumbbells on 40–100 %. Switching tweens bars into endpoints, the axis rescales, the other rows fade in.
  C.ipa = (vz) => {
    const { root, fresh } = chartRoot('ipa');
    const rows = D.ipa.zeilen.slice().sort((a, b) => V[b.w].p - V[a.w].p);
    const only = vz.only, labW = 300, x0 = geo.x0 + labW, x1 = geo.x1 - 230, rh = Math.min(64, geo.h / 12);
    const yFull = i => geo.cy - (rows.length * rh) / 2 + i * rh + rh / 2;
    const fi = rows.findIndex(r => r.nr === (only || 9)), F = rows[fi];
    if (fresh) {
      const ax = el('g', { class: 'axis' }, root);
      el('line', { class: 'axisline' }, ax);
      [0, 1, 2].forEach(() => { el('line', { class: 'tick' }, ax); el('text', { class: 'lbl note', 'text-anchor': 'middle' }, ax); });
      el('line', { class: 'median' }, ax); el('text', { class: 'lbl note mlab' }, ax).textContent = 'mittlerer Wert';
      rows.forEach(r => {
        const g = el('g', { class: 'row', 'data-nr': r.nr }, root);
        el('line', { class: 'bar' }, g); el('circle', { class: 'w', r: 9 }, g); el('circle', { class: 'e', r: 9 }, g);
        el('text', { class: 'lbl cat name', 'text-anchor': 'end' }, g);
      });
      const fb = el('g', { class: 'fokus' }, root);
      el('rect', { class: 'fb-w', height: 18, rx: 9 }, fb); el('rect', { class: 'fb-gap', height: 18 }, fb); el('rect', { class: 'fb-e', height: 18, rx: 9 }, fb);
      el('text', { class: 'lbl cat fb-tw' }, fb); el('text', { class: 'lbl cat fb-te' }, fb);
      el('text', { class: 'lbl note fb-frage', 'text-anchor': 'end' }, fb).textContent = '«Ich erfahre, wie es weitergeht»';
      root.__t = only ? 0 : 1;
    }
    const target = only ? 0 : 1;
    const draw = t => {
      // t = 0 focus layout, t = 1 full chart; phase a shrinks the bars, phase b moves the axis and rows
      const a = Math.min(1, t / 0.35), b = Math.max(0, (t - 0.35) / 0.65), ease = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      const A = ease(a), Bq = ease(b), lo = 40 * Bq, sx = p => x0 + (p - lo) / (100 - lo) * (x1 - x0);
      const ax = root.querySelector('.axis'), yAx = (geo.cy + 80) + (geo.y1 - 20 - geo.cy - 80) * Bq;
      const [axl, ...rest] = ax.children; axl.setAttribute('x1', x0); axl.setAttribute('x2', x1); axl.setAttribute('y1', yAx); axl.setAttribute('y2', yAx);
      const ticks = [lo === 0 ? 0 : Math.round(lo), 50 + 20 * Bq, 100].map(v => Math.round(v));
      [0, 1, 2].forEach(k => { const tl = rest[k * 2], tt = rest[k * 2 + 1], v = [0, 50, 100][k] * (1 - Bq) + [40, 70, 100][k] * Bq; tl.setAttribute('x1', sx(v)); tl.setAttribute('x2', sx(v)); tl.setAttribute('y1', yAx - 5); tl.setAttribute('y2', yAx + 5); tt.setAttribute('x', sx(v)); tt.setAttribute('y', yAx + 22); tt.textContent = Math.round(v) + ' %'; });
      void ticks;
      const med = rest[6], mlab = rest[7], mh = geo.y0 + 20 + (yAx - geo.y0 - 20) * (1 - Bq);
      med.setAttribute('x1', sx(D.ipa.median)); med.setAttribute('x2', sx(D.ipa.median)); med.setAttribute('y1', yAx); med.setAttribute('y2', mh); med.style.opacity = Bq;
      mlab.setAttribute('x', sx(D.ipa.median) + 8); mlab.setAttribute('y', geo.y0 + 34); mlab.style.opacity = Bq;
      const yF = geo.cy - 10, yRow = yF + (yFull(fi) - yF) * Bq;
      rows.forEach((r, i) => {
        const g = root.querySelector(`.row[data-nr="${r.nr}"]`), w = V[r.w].p, e = V[r.e].p, isF = i === fi;
        const y = isF ? yRow : yFull(i);
        const stag = Math.max(0, Math.min(1, (b - 0.3 - i * 0.04) / 0.4));
        g.style.transition = 'none'; g.style.transform = `translate(0px, ${y}px)`;
        g.style.opacity = isF ? 1 : stag;
        g.classList.toggle('hi', t >= 0.99 ? D.ipa.quadrant.includes(r.nr) : isF);
        const [line, cw, ce, tx] = g.children;
        line.setAttribute('x1', sx(Math.min(w, e))); line.setAttribute('x2', sx(Math.max(w, e))); line.setAttribute('y1', 0); line.setAttribute('y2', 0);
        cw.setAttribute('cx', sx(w)); ce.setAttribute('cx', sx(e)); cw.setAttribute('cy', 0); ce.setAttribute('cy', 0);
        tx.setAttribute('x', x0 - 26); tx.setAttribute('y', 6); tx.textContent = r.label;
        if (isF) [line, cw, ce].forEach(n => { n.style.opacity = t >= 0.35 ? 1 : 0; });
      });
      // focus bars: retract to their endpoints during phase a
      const fb = root.querySelector('.fokus'), w = V[F.w].p, e = V[F.e].p;
      const [rw, rg, re, tw, te, fq] = fb.children, yW = yF - 26, yE = yF + 26;
      const bxW = sx(0) + (sx(w) - sx(0)) * A, bxE = sx(0) + (sx(e) - sx(0)) * A;
      rw.setAttribute('x', bxW); rw.setAttribute('width', Math.max(0, sx(w) - bxW)); rw.setAttribute('y', yW - 9);
      re.setAttribute('x', bxE); re.setAttribute('width', Math.max(0, sx(e) - bxE)); re.setAttribute('y', yE - 9);
      rg.setAttribute('x', Math.max(bxW, sx(e))); rg.setAttribute('width', Math.max(0, sx(w) - Math.max(bxW, sx(e)))); rg.setAttribute('y', yW - 9);
      tw.setAttribute('x', sx(w) + 22); tw.setAttribute('y', yW + 6); tw.textContent = `${w} % finden es wichtig`;
      te.setAttribute('x', sx(e) + 22); te.setAttribute('y', yE + 6); te.textContent = `${e} % sehen es bei ihrer App erfüllt`;
      fq.setAttribute('x', x0 - 26); fq.setAttribute('y', yF + 26);
      fb.style.opacity = 1 - A;
      root.querySelector('.fokus').__ends = { yW, yE, w, e, sx };
    };
    const from = root.__t, dur = reduce.matches ? 0 : 1500;
    cancelAnimationFrame(root.__raf);
    if (dur === 0 || from === target || fresh) { root.__t = target; draw(target); }
    else {
      const t0 = performance.now();
      const step = now => { const k = Math.min(1, (now - t0) / dur), t = from + (target - from) * k; root.__t = t; draw(t); if (k < 1) root.__raf = requestAnimationFrame(step); };
      root.__raf = requestAnimationFrame(step);
    }
    const L = [], hits = [];
    rows.forEach((r, i) => { const y = only ? geo.cy - 10 : yFull(i); if (!only || r.nr === only) hits.push(hit(x0 - labW, y - rh / 2 + 4, x1 - x0 + labW, rh - 8, `<b>${esc(r.label)}</b><br>wichtig ${V[r.w].k} von ${V[r.w].n} (${V[r.w].p} %)<br>erfüllt ${V[r.e].k} von ${V[r.e].n} (${V[r.e].p} %)`)); });
    if (only) {
      const yW = geo.cy - 10 - 26, sx = p => x0 + p / 100 * (x1 - x0), w = V[F.w].p, e = V[F.e].p;  // focus layout, 0–100 %, independent of a running tween
      L.push(annot(sx((w + e) / 2), yW - 64, ['die Lücke'], sx((w + e) / 2), yW - 12, 'middle'));
      // the full circle and empty circle at the bar ends
      L.push({ kind: 'endkreis', x: sx(w), y: yW, voll: false }, { kind: 'endkreis', x: sx(e), y: yW + 52, voll: true });
    } else L.push({ kind: 'dotlegend', x: geo.x0, y: geo.y0 + 6 });
    return { L, hits };
  };

  // contacts with Yuh and Zak: one tile per contact, channel icon drawn in SVG
  const ICONS = {
    // handset from Lucide «phone» (ISC licence, see fonts/LICENSE-lucide.txt), drawn on its 24 grid and centred here
    telefon: 'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z',
    chat: 'M-10,-8 h20 a3,3 0 0 1 3,3 v9 a3,3 0 0 1 -3,3 h-12 l-6,5 v-5 h-2 a3,3 0 0 1 -3,-3 v-9 a3,3 0 0 1 3,-3z',
    formular: 'M-8,-11 h12 l5,5 v17 h-17z M-4,-3 h8 M-4,2 h8 M-4,7 h5',
  };
  C.contacts = (vz) => {
    const { root, fresh } = chartRoot('contacts');
    const lanes = Object.entries(D.kontakte);
    const tile = Math.min(110, geo.w / 6.5), gap = tile * 0.28;
    const laneH = tile + 90, top = geo.cy - (lanes.length * laneH) / 2 + 40;
    if (fresh) {
      lanes.forEach(([anb, list], li) => {
        const lane = el('g', { class: 'lane' }, root);
        el('text', { class: 'lbl big', x: geo.x0, y: top + li * laneH - 18 }, lane).textContent = anb;
        let i = 0;
        list.forEach(([kanal, n]) => {
          for (let j = 0; j < n; j++, i++) {
            const x = geo.x0 + i * (tile + gap), y = top + li * laneH;
            const g = el('g', { class: 'tile', 'data-kanal': kanal, 'data-anb': anb, transform: `translate(${x},${y})` }, lane);
            el('rect', { width: tile, height: tile, rx: tile * 0.22 }, g);
            const ic = el('g', { transform: `translate(${tile / 2},${tile / 2 - 6}) scale(${tile / 42})` }, g);
            el('path', { d: ICONS[kanal], class: 'icon', transform: kanal === 'telefon' ? 'translate(-11,-11) scale(0.92)' : null }, ic);
            el('text', { class: 'lbl tile-t', x: tile / 2, y: tile - 12, 'text-anchor': 'middle' }, g).textContent = kanal === 'telefon' ? 'Telefon' : kanal === 'chat' ? 'Chat' : 'Formular';
          }
        });
      });
    }
    root.querySelectorAll('.tile').forEach(t => {
      const k = t.dataset.kanal, on = vz.hi === null ? false : vz.hi === 'schriftlich' ? k !== 'telefon' : vz.hi === 'chat' ? (k === 'chat') : k === vz.hi;
      t.classList.toggle('hi', on); t.classList.toggle('dim', vz.hi !== null && !on);
    });
    const L = [];
    if (vz.hi === 'chat') root.querySelectorAll('.tile[data-kanal="telefon"], .tile[data-anb="Zak"]').forEach(t => t.classList.add('dim'));
    if (vz.frage) L.push(annot(geo.x0 + 1.5 * (tile + gap), top - 74, ['im Chat ein Mensch?'], geo.x0 + 1.5 * (tile + gap), top - 4, 'middle'));
    if (vz.hi === 'schriftlich') {
      const third = root.querySelectorAll('.tile[data-kanal="chat"]')[2];
      if (third) { third.classList.remove('hi'); third.classList.add('dim'); }
      L.push(annot(geo.x0 + 2.6 * (tile + gap), top - 92, ['Zahlung, Antwort nicht', 'vollständig dokumentiert'], geo.x0 + 2.5 * (tile + gap) - gap / 2, top - 4, 'middle'));
      L.push(annot(geo.x0 + (tile + gap) * 0.9, top - 74, ['ein Automat'], geo.x0 + (tile + gap) * 0.9 - gap / 2, top - 4, 'middle'));
      L.push(lbl(geo.x0 + 1.5 * (tile + gap) - gap / 2, top + laneH + tile + 30, 'nach rund einem Tag ein Rückrufangebot', 'lbl note', 'middle'));
    }
    return { L, hits: [] };
  };

  // four methods per finding: full = stützt, half = ergänzt, empty = schweigt, strike = widerspricht
  const STATE = u => /widerspricht/.test(u) ? 'wid' : /stützt/.test(u) ? 'full' : /ergänzt/.test(u) ? 'half' : 'empty';
  const STATE_WORD = { full: 'stützt', half: 'ergänzt', empty: 'schweigt', wid: 'widerspricht teilweise' };
  const METH = ['Befragung', 'Momentaufnahmen', 'Bewertungen', 'weitere Quellen'];
  // full sentence per method, e.g. «Die Bewertungen stützen das», «Die Momentaufnahmen sagen nichts dazu»
  const methSatz = (i, urteil) => {
    const subj = ['Die Befragung', 'Die Momentaufnahmen', 'Die Bewertungen', 'Weitere Quellen'][i], plural = i > 0;
    const [verb0, ...rest] = urteil.trim().split(' ');
    const komma = verb0.endsWith(','), verb = verb0.replace(/,$/, '');
    if (komma) return methSatz(i, verb) + ', ' + rest.join(' ');
    const tail = rest.join(' ');
    if (verb === 'schweigt' || verb === 'schweigen') return `${subj} ${plural ? 'sagen' : 'sagt'} nichts ${tail ? tail.replace(/^zur?\b/, m => m) : 'dazu'}`;
    const pl = { 'stützt': 'stützen', 'ergänzt': 'ergänzen', 'widerspricht': 'widersprechen' }[verb] || verb;
    return `${subj} ${plural ? pl : verb} ${tail ? tail.replace(/^teils$/, 'teilweise') : 'das'}`.replace(/(stützt|stützen|ergänzt|ergänzen) (indirekt)$/, '$1 das $2');
  };
  C.strip = (vz) => {
    const { root } = chartRoot('strip-' + vz.ke);
    const ke = D.ke.find(k => k.id === vz.ke), rows = ke.methoden, x0 = geo.x0 + 10;
    // wrap every row to the stage width; the row grows with its text
    const maxc = Math.max(40, Math.floor((geo.w - 80) / 8.4));
    const wrap = t => { const out = []; t.split(' ').forEach(w => { const l = out[out.length - 1]; if (l != null && (l + ' ' + w).length <= maxc) out[out.length - 1] = l + ' ' + w; else out.push(w); }); return out; };
    const lines = rows.map((m, i) => { const st = STATE(ke.matrix[i]), txt = m.text || (st === 'empty' ? 'sagt nichts dazu' : ''); return txt.split(' | ').map((part, pi) => wrap(part).map(l => ({ l, quelle: pi > 0 }))).flat(); });
    const hs = lines.map(ls => 40 + ls.length * 20), gap = 10, total = hs.reduce((a, b) => a + b + gap, 0);
    let y = geo.cy - total / 2 + 20;
    const ys = hs.map(h => { const v = y; y += h + gap; return v; });
    if (!root.childElementCount) {
      el('text', { class: 'lbl big lesart', x: x0 - 10, y: ys[0] - 14 }, root).textContent = { KE1: 'Der Vorteil, den kaum jemand mit Yuh verbindet', KE2: 'Fallbearbeitung und Kritik', KE3: 'Lösung, Tempo und Zufriedenheit', KE4: 'Selbsthilfe und Mensch', KE5: 'Kritik an erlebten Kontakten', KE6: 'Servicezeiten' }[ke.id] || ke.kurz;
      rows.forEach((m, i) => {
        const st = STATE(ke.matrix[i]);
        const g = el('g', { class: 'erow', 'data-state': st, transform: `translate(${x0},${ys[i]})` }, root);
        el('rect', { class: 'erow-bg', x: -10, y: 0, width: geo.w - 10, height: hs[i], rx: 12 }, g);
        const mk = el('g', { class: 'meth mini', 'data-state': st, transform: 'translate(16,26)' }, g);
        el('circle', { class: 'ring', r: 12 }, mk); const f = el('circle', { class: 'fill', r: 12 }, mk); if (st === 'half') f.setAttribute('clip-path', 'url(#halb)');
        el('line', { class: 'strike', x1: -9, y1: 9, x2: 9, y2: -9 }, mk);
        el('text', { class: 'erow-m', x: 44, y: 24 }, g).textContent = methSatz(i, m.urteil || STATE_WORD[st]);
        lines[i].forEach((ln, li) => { el('text', { class: 'erow-t' + (st === 'empty' || ln.quelle ? ' leer' : ''), x: 44, y: 48 + li * 20 }, g).textContent = ln.l; });
      });
    }
    return { L: [], hits: rows.map((m, i) => hit(x0 - 10, ys[i], geo.w - 10, hs[i], `<b>${METH[i]}</b><br>${esc(m.urteil)}${m.text ? '<br>' + esc(m.text.replace(' | ', '. ')) : ''}`)) };
  };

  // influence network after Thommen, coordinates from the report figure (mm)
  C.pfeil = () => {
    const { root, fresh } = chartRoot('pfeil');
    const N = D.netz, lab = id => N.knoten.find(k => k.id === id).label;
    const pairs = [['K1', 'K2'], ['K4', 'K7']].map(([a, b]) => ({ a, b, e: N.kanten.find(k => k.von === a && k.nach === b) }));
    const w = Math.min(250, geo.w / 3.4), hh = 84, xa = geo.x0 + 10, xb = geo.x1 - w - 10;
    const ys = [geo.y0 + geo.h * 0.2, geo.y0 + geo.h * 0.52];
    if (fresh) {
      pairs.forEach((pr, i) => {
        const y = ys[i];
        [[pr.a, xa], [pr.b, xb]].forEach(([id, x]) => {
          const g = el('g', { class: 'node', transform: `translate(${x},${y - hh / 2})` }, root);
          el('rect', { width: w, height: hh, rx: 20 }, g);
          const lines = []; lab(id).split(' ').forEach(wd => { const last = lines[lines.length - 1]; if (last && (last + ' ' + wd).length <= 16) lines[lines.length - 1] = last + ' ' + wd; else lines.push(wd); });
          const t = el('text', { class: 'node-t', 'text-anchor': 'middle', x: w / 2, y: hh / 2 - (lines.length - 1) * 11 + 7 }, g);
          lines.forEach((ln, j) => { const sp = el('tspan', { x: w / 2, dy: j ? '1.15em' : 0 }, t); sp.textContent = ln; });
        });
        const p = el('path', { class: 'arrow ' + pr.e.linie, d: `M${xa + w + 14},${y} L${xb - 18},${y}` }, root);
        const L = xb - 18 - (xa + w + 14);
        if (!reduce.matches) { p.style.opacity = 0; requestAnimationFrame(() => { p.style.transition = `opacity 600ms ease ${300 + i * 500}ms`; p.style.opacity = 1; }); }
        el('text', { class: 'sign', x: (xa + w + xb) / 2, y: y - 18, 'text-anchor': 'middle' }, root).textContent = pr.e.zeichen;
        void L;
      });
      // line styles: what each stroke says about the evidence
      const ly = geo.y0 + geo.h * 0.74, items = [['eigen', 'eigene Daten an beiden Enden'], ['gestrichelt', 'eigene Daten als Lesart, Anbieterangabe, Thommen-Logik oder Definition'], ['annahme', 'Annahme']];
      items.forEach(([cls, txt], i) => {
        const x = geo.x0 + 10, yy = ly + i * 30;
        el('path', { class: 'legend-line ' + cls, d: `M${x},${yy} h56` }, root);
        el('text', { class: 'lbl note', x: x + 70, y: yy + 5 }, root).textContent = txt;
      });
    }
    return { L: [annot((xa + w + xb) / 2, ys[0] + 74, ['mehr Kundschaft, mehr Anfragen'], (xa + w + xb) / 2, ys[0] + 10, 'middle'),
                 annot((xa + w + xb) / 2, ys[1] + 74, ['mehr Belastung, weniger Lösungen'], (xa + w + xb) / 2, ys[1] + 10, 'middle')], hits: [] };
  };


  // one loop as a compact circle: its nodes evenly around, short arcs between them, a badge with + or ≠ on each arc
  C.kreis = (vz) => {
    const { root } = chartRoot('kreis-' + vz.kreis);
    const N = D.netz, c = N.kreise.find(k => k.id === vz.kreis), pfad = c.pfad, n = pfad.length;
    const lab = id => N.knoten.find(k => k.id === id).label;
    const R = Math.min(geo.w * 0.44, geo.h * 0.41) * (n > 6 ? 1 : 0.9), cx = geo.cx + 40, cy = geo.cy + 14;
    const bw_ = Math.min(170, R * (n > 6 ? 0.5 : 0.8)), bh_ = n > 6 ? 54 : 64;
    const ang = i => -Math.PI / 2 + i * 2 * Math.PI / n;
    const pos = i => [cx + R * Math.cos(ang(i)), cy + R * Math.sin(ang(i))];
    const verst = c.art.startsWith('verstärkend');
    if (!root.childElementCount) {
      const ctr = el('g', { class: 'centre' }, root);
      el('text', { class: 'c-name', x: cx, y: cy - 4, 'text-anchor': 'middle' }, ctr).textContent = c.name;
      el('text', { class: 'c-art', x: cx, y: cy + 26, 'text-anchor': 'middle' }, ctr).textContent = verst ? 'verstärkt sich' : 'gleicht aus';
      // arcs first, nodes on top
      const arcs = el('g', { class: 'arcs' }, root);
      pfad.forEach((id, i) => {
        const j = (i + 1) % n, e = N.kanten.find(k => k.von === id && k.nach === pfad[j]);
        const a0 = ang(i) + (n > 6 ? 0.24 : 0.26), a1 = ang(j) - (n > 6 ? 0.26 : 0.3), Ra = R;
        const p0 = [cx + Ra * Math.cos(a0), cy + Ra * Math.sin(a0)], p1 = [cx + Ra * Math.cos(a1), cy + Ra * Math.sin(a1)];
        const g = el('g', { class: `arc ${e.linie}`, 'data-i': i }, arcs);
        const path = el('path', { d: `M${p0[0]},${p0[1]} A${Ra},${Ra} 0 0 1 ${p1[0]},${p1[1]}`, 'marker-end': 'url(#pfeil-k)' }, g);
        const am = (a0 + a1) / 2 + (a1 < a0 ? Math.PI : 0), bx = cx + (Ra + 0) * Math.cos(am), by = cy + (Ra + 0) * Math.sin(am);
        const bd = el('g', { class: 'badge' + (e.zeichen === '≠' ? ' gegen' : ''), transform: `translate(${bx},${by})` }, g);
        el('circle', { r: 17 }, bd); el('text', { 'text-anchor': 'middle', dy: '0.36em' }, bd).textContent = e.zeichen;
        const L = path.getTotalLength ? path.getTotalLength() : 200;
        if (!reduce.matches) {
          if (e.linie === 'eigen') { path.style.strokeDasharray = `${L} ${L}`; path.style.strokeDashoffset = L; }
          else { path.style.opacity = 0; }
          bd.style.opacity = 0;
          requestAnimationFrame(() => requestAnimationFrame(() => {
            const delay = 250 + i * 420;
            path.style.transition = `stroke-dashoffset 520ms cubic-bezier(0.77, 0, 0.175, 1) ${delay}ms, opacity 420ms ease ${delay}ms`;
            path.style.strokeDashoffset = 0; path.style.opacity = 1;
            bd.style.transition = `opacity 300ms ease ${delay + 380}ms`; bd.style.opacity = 1;
          }));
        }
      });
      const nodes = el('g', { class: 'nodes' }, root);
      pfad.forEach((id, i) => {
        const [x, y] = pos(i);
        const g = el('g', { class: 'knode', transform: `translate(${x - bw_ / 2},${y - bh_ / 2})` }, nodes);
        el('rect', { width: bw_, height: bh_, rx: 16 }, g);
        const lines = []; lab(id).split(' ').forEach(wd => { const last = lines[lines.length - 1]; if (last && (last + ' ' + wd).length <= Math.floor(bw_ / 9.2)) lines[lines.length - 1] = last + ' ' + wd; else lines.push(wd); });
        const t = el('text', { class: 'knode-t', 'text-anchor': 'middle', x: bw_ / 2, y: bh_ / 2 - (lines.length - 1) * 10 + 6 }, g);
        lines.slice(0, 3).forEach((ln, k) => { const sp = el('tspan', { x: bw_ / 2, dy: k ? '1.2em' : 0 }, t); sp.textContent = ln; });
      });
      // line-style legend
      const lg = el('g', { class: 'kleg' }, root);
      [['eigen', 'eigene Daten an beiden Enden'], ['gestrichelt', 'eigene Daten als Lesart, Anbieterangabe, Thommen-Logik oder Definition'], ['annahme', 'Annahme']].forEach(([cls, txt], i) => {
        const y = geo.y0 + 6 + i * 24;
        el('path', { class: 'legend-line ' + cls, d: `M${geo.x0},${y} h44` }, lg);
        el('text', { class: 'lbl note', x: geo.x0 + 54, y: y + 5 }, lg).textContent = txt;
      });
    }
    const hits = pfad.map((id, i) => { const j = (i + 1) % n, e = N.kanten.find(k => k.von === id && k.nach === pfad[j]); const [x, y] = pos(i); return hit(x - bw_ / 2, y - bh_ / 2, bw_, bh_, `<b>${esc(lab(id))} → ${esc(lab(pfad[j]))}</b> (${esc(e.zeichen)})<br>${esc(e.beleg)}<br>${esc(e.art)}`); });
    return { L: [], hits };
  };

  // all eight loops side by side, each as a short chain list: the overview without a tangle of long edges
  C.kreise = () => {
    const { root, fresh } = chartRoot('kreise');
    const N = D.netz, K = N.kreise, cols = 3, rowsN = Math.ceil(K.length / cols);
    const cw = geo.w / cols, ch = Math.min((geo.h + 40) / rowsN, 300), top = geo.cy - (ch * rowsN) / 2;
    const lab = id => N.knoten.find(k => k.id === id).label.replace(' inkl. Folgekontakte', '').replace(', Folgekontakte', '');
    if (fresh) K.forEach((c, i) => {
      const x = geo.x0 + (i % cols) * cw + 8, y = top + Math.floor(i / cols) * ch, verst = c.art.startsWith('verstärkend');
      const g = el('g', { class: 'kcell' + (verst ? ' verst' : ''), transform: `translate(${x},${y})` }, root);
      el('rect', { class: 'kcell-bg', x: -8, y: 0, width: cw - 12, height: ch - 14, rx: 12 }, g);
      el('text', { class: 'kcell-name', x: 6, y: 28 }, g).textContent = c.name;
      el('text', { class: 'kcell-art', x: 6, y: 48 }, g).textContent = verst ? 'verstärkt sich' : 'gleicht aus';
      const lh = Math.min(20, (ch - 70) / (c.pfad.length + 1));
      c.pfad.concat([c.pfad[0]]).forEach((id, j) => {
        const yy = 76 + j * lh;
        if (j) {
          const e = N.kanten.find(k => k.von === c.pfad[j - 1] && k.nach === id);
          el('path', { class: 'kcell-l ' + e.linie, d: `M14,${yy - lh + 6} V${yy - 9}` }, g);
          const b = el('g', { class: 'kcell-b' + (e.zeichen === '≠' ? ' gegen' : ''), transform: `translate(14,${yy - 5})` }, g);
          el('circle', { r: 7 }, b); el('text', { 'text-anchor': 'middle', dy: '0.35em' }, b).textContent = e.zeichen;
        }
        const t = el('text', { class: 'kcell-t' + (j === c.pfad.length ? ' zurueck' : ''), x: 28, y: yy }, g);
        t.textContent = j === c.pfad.length ? 'und wieder zum Anfang' : lab(id);
      });
    });
    return { L: [], hits: [] };
  };

  C.netz = (vz) => {
    const { root, fresh } = chartRoot('netz');
    const N = D.netz, s = Math.min(geo.w / N.breite, geo.h / N.hoehe) * 0.98;
    const ox = geo.x0 + (geo.w - N.breite * s) / 2, oy = geo.y0 + (geo.h - N.hoehe * s) / 2;
    // nodes evenly on an ellipse in the order of the report's layout, so no box overlaps another
    const ord = N.knoten.map(k => k.id).sort((a, b) => { const A = N.knoten.find(n => n.id === a), B = N.knoten.find(n => n.id === b); const ang = k => (Math.atan2(k.y - N.hoehe / 2, k.x - N.breite / 2) + Math.PI * 2.5) % (Math.PI * 2); return ang(A) - ang(B); });
    const nw = Math.min(104, Math.PI * (geo.w + geo.h) / 2 / 18 - 34), nh = 44, ecx = geo.x0 + geo.w / 2, ecy = geo.y0 + geo.h / 2, rx = geo.w / 2 - nw / 2 - 6, ry = geo.h / 2 - nh / 2 - 4;
    // equal arc length between neighbours, so the flat top and bottom of the ellipse do not crowd
    const SM = 720, pts = [], cum = [0];
    for (let j = 0; j <= SM; j++) { const t = -Math.PI / 2 + j * 2 * Math.PI / SM; pts.push([ecx + rx * Math.cos(t), ecy + ry * Math.sin(t)]); if (j) cum.push(cum[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1])); }
    const P = id => { const want = (ord.indexOf(id) + 0.5) * cum[SM] / ord.length; let j = 0; while (cum[j] < want) j++; return pts[j]; };
    if (fresh) {
      const eg = el('g', { class: 'edges' }, root), ng = el('g', { class: 'nodes' }, root), cg = el('g', { class: 'loops' }, root);
      N.kanten.forEach(e => {
        const [x1, y1] = P(e.von), [x2, y2] = P(e.nach);
        const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
        const tx = Math.min(1, (nw / 2) / Math.abs(dx || 1e-6), (nh / 2) / Math.abs(dy || 1e-6));
        const sx = x1 + dx * tx, sy = y1 + dy * tx, ex = x2 - dx * tx * 1.08, ey = y2 - dy * tx * 1.08;
        const g = el('g', { class: `edge ${e.linie}`, 'data-von': e.von, 'data-nach': e.nach }, eg);
        const p = el('path', { d: `M${sx},${sy} L${ex},${ey}`, 'marker-end': 'url(#pfeil)' }, g);
        const L = Math.hypot(ex - sx, ey - sy); p.dataset.len = L;
        const t = el('text', { class: 'sign', x: (sx + ex) / 2 + (dy / len) * 9, y: (sy + ey) / 2 - (dx / len) * 9 + 4, 'text-anchor': 'middle' }, g);
        t.textContent = e.zeichen;
      });
      N.knoten.forEach(k => {
        const [x, y] = P(k.id);
        const g = el('g', { class: 'node', 'data-id': k.id, transform: `translate(${x},${y})` }, ng);
        el('rect', { x: -nw / 2, y: -nh / 2, width: nw, height: nh, rx: nh * 0.32 }, g);
        const words = k.label.split(' '), lines = [];
        words.forEach(w => { const last = lines[lines.length - 1]; if (last && (last + ' ' + w).length <= 16) lines[lines.length - 1] = last + ' ' + w; else lines.push(w); });
        const t = el('text', { class: 'node-t', 'text-anchor': 'middle', y: -((lines.length - 1) * 0.55) + 'em' }, g);
        t.setAttribute('dy', '0.35em');
        lines.slice(0, 3).forEach((ln, i) => { const sp = el('tspan', { x: 0, dy: i ? '1.1em' : 0 }, t); sp.textContent = ln; });
      });
    }
    root.dataset.mode = vz.mode;
    const kreis = vz.kreis ? N.kreise.find(c => c.id === vz.kreis) : null;
    const inLoop = new Set(), loopEdges = new Set();
    if (kreis) kreis.pfad.forEach((id, i) => { inLoop.add(id); loopEdges.add(id + '>' + kreis.pfad[(i + 1) % kreis.pfad.length]); });
    root.querySelectorAll('.node').forEach(g => {
      const id = g.dataset.id, k = N.knoten.find(n => n.id === id);
      const show = vz.mode !== 'pfeil' || id === 'K1' || id === 'K2';
      g.classList.toggle('gone', !show);
      g.classList.toggle('lit', vz.mode === 'kreis' ? inLoop.has(id) : vz.mode === 'hebel' ? k.rolle === 'aktiv' : false);
      g.classList.toggle('faint', (vz.mode === 'kreis' && !inLoop.has(id)) || (vz.mode === 'hebel' && !['aktiv', 'kritisch'].includes(k.rolle)));
      g.classList.toggle('krit', vz.mode === 'hebel' && k.rolle === 'kritisch');
      g.classList.toggle('mute', vz.mode === 'kreis' && !inLoop.has(id));
    });
    root.querySelectorAll('.edge').forEach((g, i) => {
      const key = g.dataset.von + '>' + g.dataset.nach;
      const show = vz.mode !== 'pfeil' || key === 'K1>K2';
      const lit = vz.mode === 'kreis' && loopEdges.has(key);
      g.classList.toggle('gone', !show); g.classList.toggle('lit', lit); g.classList.toggle('faint', vz.mode === 'kreis' && !lit || vz.mode === 'hebel');
      const p = g.querySelector('path'), L = +p.dataset.len;
      const solid = g.classList.contains('eigen');
      if (lit && !reduce.matches && solid && !vz.still) {
        p.style.transition = 'none'; p.style.strokeDasharray = `${L} ${L}`; p.style.strokeDashoffset = L; p.getBoundingClientRect();
        const order = kreis.pfad.indexOf(g.dataset.von);
        p.style.transition = `stroke-dashoffset 700ms cubic-bezier(0.77, 0, 0.175, 1) ${200 + order * 380}ms, stroke 300ms ease`;
        p.style.strokeDashoffset = 0;
      } else if (lit && !reduce.matches && !vz.still) {
        const order = kreis.pfad.indexOf(g.dataset.von);
        p.style.transition = 'none'; p.style.opacity = 0; p.getBoundingClientRect();
        p.style.transition = `opacity 500ms ease ${200 + order * 380}ms, stroke 300ms ease`; p.style.opacity = 1;
      } else { p.style.strokeDashoffset = 0; p.style.opacity = ''; }
    });
    root.querySelectorAll('.loop').forEach(g => g.classList.toggle('lit', kreis && g.dataset.id === kreis.id));
    const L = [];
    if (kreis && !vz.still) {
      const cx = ox + kreis.x * s, cy = oy + kreis.y * s, right = cx < geo.x0 + geo.w * 0.6;
      L.push(annot(right ? cx + 46 : cx - 46, cy + 52, ['«' + kreis.name + '»'], cx + (right ? 8 : -8), cy + 8, right ? 'start' : 'end'));
    }
    const hits = N.knoten.map(k => { const [x, y] = P(k.id); return hit(x - nw / 2, y - nh / 2, nw, nh, `<b>${esc(k.label)}</b><br>Rolle ${esc(k.rolle || 'ohne')}, ${k.aus} aus, ${k.ein} ein`); });
    return { L, hits: vz.mode === 'pfeil' ? [] : hits };
  };

  // SWOT: four fields, entry tiles sized by weight
  C.swot = (vz) => {
    const { root, fresh } = chartRoot('swot');
    const F = [['S', 'Stärken'], ['W', 'Schwächen'], ['O', 'Chancen'], ['T', 'Gefahren']];
    const gw = geo.w / 2 - 12, gh = geo.h / 2 - 12;
    if (fresh) {
      F.forEach(([key, name], i) => {
        const x = geo.x0 + (i % 2) * (gw + 24), y = geo.y0 + Math.floor(i / 2) * (gh + 24);
        const g = el('g', { class: 'quad q-' + key }, root);
        el('rect', { class: 'qbg', x, y, width: gw, height: gh, rx: 14 }, g);
        el('text', { class: 'lbl big', x: x + 20, y: y + 36 }, g).textContent = name;
        const items = D.swot.eintraege.filter(e => e.code[0] === key);
        // width by weight; shrink all cards of this field until they fit inside it
        const lay = sc => {
          let cx = x + 20, cy = y + 56, rowH = 0; const out = [];
          items.forEach(e => {
            const wdt = Math.min(gw - 40, (30 + e.gewicht * 24) * sc), maxc = Math.max(9, Math.floor((wdt - 20) / 7.6)), lines = [];
            e.name.split(' ').forEach(w => { const last = lines[lines.length - 1]; if (last && (last + ' ' + w).length <= maxc) lines[lines.length - 1] = last + ' ' + w; else lines.push(w); });
            const hgt = 22 + lines.length * 18;
            if (cx + wdt > x + gw - 14) { cx = x + 20; cy += rowH + 10; rowH = 0; }
            out.push({ e, cx, cy, wdt, hgt, lines }); cx += wdt + 10; rowH = Math.max(rowH, hgt);
          });
          return { out, bottom: cy + rowH };
        };
        let sc = 1, L = lay(sc);
        while (L.bottom > y + gh - 12 && sc > 0.5) { sc -= 0.05; L = lay(sc); }
        L.out.forEach(({ e, cx, cy, wdt, hgt, lines }) => {
          const t = el('g', { class: 'entry', 'data-code': e.code, transform: `translate(${cx},${cy})` }, g);
          el('rect', { width: wdt, height: hgt, rx: 10 }, t);
          const tx = el('text', { class: 'entry-t', x: 12, y: 24 }, t);
          lines.forEach((ln, k) => { const sp = el('tspan', { x: 12, dy: k ? '1.2em' : 0 }, tx); sp.textContent = ln; });
        });
      });
    }
    root.querySelectorAll('.entry').forEach(t => { t.classList.toggle('hi', vz.hi.includes(t.dataset.code)); t.classList.toggle('dim', vz.hi.length > 0 && !vz.hi.includes(t.dataset.code)); });
    const hits = [];
    root.querySelectorAll('.entry').forEach(t => {
      const e = D.swot.eintraege.find(x => x.code === t.dataset.code), r = t.getBoundingClientRect(), sv = $('.stage-svg').getBoundingClientRect();
      hits.push(hit(r.left - sv.left, r.top - sv.top, r.width, r.height, `<b>${esc(e.name)}</b><br>${esc(e.grund)}<br>Gewicht ${e.gewicht}, Belegstärke ${e.beleg}`));
    });
    return { L: [], hits };
  };

  C.diagnose = () => {
    const { root, fresh } = chartRoot('diagnose');
    if (fresh) {
      const lh = geo.h / 4.6;
      D.diagnose.forEach((d, i) => {
        const g = el('g', { class: 'diag' + (i === 0 ? ' hi' : ''), transform: `translate(${geo.x0},${geo.y0 + 40 + i * lh})` }, root);
        el('text', { class: 'lbl cat', y: 0 }, g).textContent = d.titel;
        const words = d.text.replace(/\s*\([^)]*\)\.?$/, '.').split(' '), lines = [];
        words.forEach(w => { const last = lines[lines.length - 1]; if (last && (last + ' ' + w).length <= Math.floor(geo.w / 14)) lines[lines.length - 1] = last + ' ' + w; else lines.push(w); });
        const t = el('text', { class: 'diag-t', y: 38 }, g);
        lines.forEach((ln, j) => { const sp = el('tspan', { x: 0, dy: j ? '1.2em' : 0 }, t); sp.textContent = ln; });
      });
    }
    return { L: [], hits: [] };
  };

  const fmt2 = x => (Math.round(x * 100) / 100).toFixed(2).replace('.', ',');
  const nutz = (w, i) => { const v = D.ideen[i].werte, sw = w.reduce((a, b) => a + b, 0) || 1; return v.reduce((a, b, j) => a + b * w[j], 0) / sw; };
  C.ideen = (vz) => {
    const { root, fresh } = chartRoot('ideen');
    if (vz.mode === 'lanes') {
      root.dataset.mode = 'lanes';
      root.replaceChildren();
      const lw = (geo.w - 40) / 3;
      D.stossrichtungen.forEach((sr, i) => {
        const x = geo.x0 + i * (lw + 20), g = el('g', { class: 'lane' + (vz.hi && vz.hi.includes(sr.nr) ? ' hi' : '') + (vz.hi && !vz.hi.includes(sr.nr) ? ' dim' : '') }, root);
        el('rect', { class: 'lane-bg', x, y: geo.y0, width: lw, height: geo.h, rx: 14 }, g);
        const words = sr.name.split(' '), lines = [];
        words.forEach(w => { const last = lines[lines.length - 1]; if (last && (last + ' ' + w).length <= Math.floor(lw / 13)) lines[lines.length - 1] = last + ' ' + w; else lines.push(w); });
        const t = el('text', { class: 'lane-t', x: x + 20, y: geo.y0 + 44 }, g);
        lines.forEach((ln, j) => { const sp = el('tspan', { x: x + 20, dy: j ? '1.15em' : 0 }, t); sp.textContent = ln; });
        let y = geo.y0 + 60 + lines.length * 30;
        D.ideen.filter(d => d.sr === sr.nr).forEach(d => {
          const card = el('g', { class: 'idee' + (vz.hiIdeen && vz.hiIdeen.includes(d.nr) ? ' hi' : ''), transform: `translate(${x + 14},${y})` }, g);
          const iw = lw - 28, wl = [];
          d.name.replace(/\s*\(.*\)/, '').split(' ').forEach(w => { const last = wl[wl.length - 1]; if (last && (last + ' ' + w).length <= Math.floor(iw / 9.4)) wl[wl.length - 1] = last + ' ' + w; else wl.push(w); });
          const ch = 26 + wl.length * 22;
          el('rect', { width: iw, height: ch, rx: 10 }, card);
          const it = el('text', { class: 'idee-t', x: 16, y: 30 }, card);
          wl.forEach((ln, j) => { const sp = el('tspan', { x: 16, dy: j ? '1.25em' : 0 }, it); sp.textContent = ln; });
          y += ch + 12;
        });
      });
      return { L: [], hits: [] };
    }
    root.dataset.mode = 'bars';
    if (fresh || !root.querySelector('.bar-row')) {
      root.replaceChildren();
      D.ideen.forEach((d, i) => {
        const g = el('g', { class: 'bar-row', 'data-i': i }, root);
        el('rect', { class: 'track' }, g); el('rect', { class: 'val' }, g);
        el('text', { class: 'lbl cat name' }, g).textContent = d.name.replace(/\s*\(.*\)/, '');
        el('text', { class: 'lbl mark-n v' }, g);
      });
    }
    const w = weights || D.gewichte[vz.w || 'basis'];
    const vals = D.ideen.map((d, i) => nutz(w, i));
    const order = vals.map((v, i) => i).sort((a, b) => vals[b] - vals[a] || a - b);
    const rh = Math.min(70, geo.h / 9), x0 = geo.x0, bwid = geo.w - 120, top = geo.cy - (8 * rh) / 2;
    root.querySelectorAll('.bar-row').forEach(g => {
      const i = +g.dataset.i, rank = order.indexOf(i), v = vals[i];
      g.style.transform = `translate(0px, ${top + rank * rh}px)`;
      g.classList.toggle('hi', rank < 2);
      const [track, bar, name, vt] = g.children;
      track.setAttribute('x', x0); track.setAttribute('y', 26); track.setAttribute('width', bwid); track.setAttribute('height', 14); track.setAttribute('rx', 7);
      bar.setAttribute('x', x0); bar.setAttribute('y', 26); bar.setAttribute('height', 14); bar.setAttribute('rx', 7);
      bar.style.transform = `scaleX(${v / 5})`; bar.style.transformOrigin = `${x0}px 0px`; bar.setAttribute('width', bwid);
      name.setAttribute('x', x0); name.setAttribute('y', 16);
      vt.setAttribute('x', x0 + bwid * v / 5 + 12); vt.setAttribute('y', 40); vt.textContent = rank < 2 ? fmt2(v) : '';
    });
    return { L: [lbl(x0 + bwid, top - 12, 'Nutzwert', 'lbl note', 'end')], hits: D.ideen.map((d, i) => hit(x0, top + order.indexOf(i) * rh, bwid, rh - 8, `<b>${esc(d.name)}</b><br>Nutzwert ${fmt2(vals[i])}<br>Punkte ${d.werte.join(', ')}`)) };
  };

  C.ng = () => {
    const { root, fresh } = chartRoot('ng');
    const rows = D.nachgewichtung, labW = 260, x0 = geo.x0 + labW, x1 = geo.x1 - 30, sx = p => x0 + p / 100 * (x1 - x0);
    const raw = r => r.roh.k / r.roh.n * 100;
    const rh = Math.min(56, (geo.h - 40) / rows.length), top = geo.cy - (rows.length * rh) / 2;
    const maxRow = rows.reduce((a, r, i) => (r.diff > rows[a].diff ? i : a), 0);
    if (fresh) rows.forEach((r, i) => {
      const y = top + i * rh + rh / 2, p = raw(r), pw = r.pw, ps = r.ps;
      const g = el('g', { class: 'row' + (i === maxRow ? ' hi' : '') }, root);
      el('line', { class: 'bar', x1: sx(Math.min(p, pw)), x2: sx(Math.max(p, pw)), y1: y, y2: y }, g);
      el('circle', { class: 'w', cx: sx(p), cy: y, r: 8 }, g); el('circle', { class: 'e', cx: sx(pw), cy: y, r: 8 }, g); el('line', { class: 'var', x1: sx(ps), x2: sx(ps), y1: y - 11, y2: y + 11 }, g);
      el('text', { class: 'lbl cat name', x: x0 - 20, y: y + 5, 'text-anchor': 'end' }, g).textContent = r.label;
    });
    void 0;
    return { L: [annot(sx(Math.min(raw(rows[maxRow]), rows[maxRow].pw, rows[maxRow].ps)) - 40, top + maxRow * rh + rh / 2 - 6, ['grösste Abweichung'], sx(Math.min(raw(rows[maxRow]), rows[maxRow].pw, rows[maxRow].ps)) - 12, top + maxRow * rh + rh / 2 - 10, 'end'), ...[0, 50, 100].map(v => lbl(sx(v), top + rows.length * rh + 18, v + ' %', 'lbl note', 'middle')), { kind: 'dotlegend', x: geo.x0, y: top - 30, w: 'ungewichtet', e: 'gewichtet', v: 'Region aus Umfragesprache' }],
      hits: rows.map((r, i) => hit(x0 - labW, top + i * rh, x1 - x0 + labW, rh - 4, `<b>${esc(r.label)}</b><br>ungewichtet ${r.roh.k} von ${r.roh.n} (${r.roh.p} %)<br>gewichtet ${Math.round(r.pw)} %`)) };
  };

  C.kappa = () => {
    const { root, fresh } = chartRoot('kappa');
    const rows = D.kappa, labW = 250, x0 = geo.x0 + labW, x1 = geo.x1 - 70, sx = p => x0 + p / 100 * (x1 - x0);
    const rh = Math.min(52, (geo.h - 40) / rows.length), top = geo.cy - (rows.length * rh) / 2;
    const low = rows.reduce((a, r, i) => (parseFloat(r.pabak.replace(',', '.')) < parseFloat(rows[a].pabak.replace(',', '.')) ? i : a), 0);
    if (fresh) rows.forEach((r, i) => {
      const y = top + i * rh;
      const g = el('g', { class: 'row' + (i === low ? ' low' : '') }, root);
      el('rect', { class: 'track', x: x0, y: y + 10, width: x1 - x0, height: 14, rx: 7 }, g);
      el('rect', { class: 'val', x: x0, y: y + 10, width: sx(r.po) - x0, height: 14, rx: 7 }, g);
      el('text', { class: 'lbl note', x: x1 + 8, y: y + 22 }, g).textContent = r.po + ' %';
      el('text', { class: 'lbl cat name', x: x0 - 18, y: y + 22, 'text-anchor': 'end' }, g).textContent = r.label.replace(/^(?:Kategorie )?\d+ /, '').replace('Richtung, Fall-Kategorie-Entscheide', 'Richtung des Urteils, je Fall und Kategorie');
    });
    return { L: [lbl(x1, top - 12, 'Anteil gleicher Entscheide', 'lbl note', 'end')],
      hits: rows.map((r, i) => hit(x0 - labW, top + i * rh, x1 - x0 + labW, rh - 4, `<b>${esc(r.label)}</b><br>Übereinstimmung ${r.po} %<br>PABAK ${r.pabak}`)) };
  };

  C.tests = () => {
    const { root, fresh } = chartRoot('tests');
    const x0 = geo.x0 + 30, x1 = geo.x1 - 30, sx = p => x0 + p * (x1 - x0), y = geo.cy;
    const alpha = D.alpha;
    if (fresh) {
      el('line', { class: 'axisline', x1: x0, x2: x1, y1: y, y2: y }, root);
      el('rect', { class: 'zone', x: x0, y: y - 200, width: sx(alpha) - x0, height: 220 }, root);
      D.tests.forEach((t, i) => {
        const g = el('g', { class: 'test' }, root), cx = sx(t.p_holm.x), cy = y - 170 + i * 60;
        el('line', { class: 'stem', x1: cx, x2: cx, y1: y - 8, y2: y + 8 }, g);  // tick on the axis, no long stem through other labels
        el('circle', { cx, cy, r: 11 }, g);
        const right = t.p_holm.x > 0.55;
        el('text', { class: 'lbl cat', x: right ? cx - 18 : cx + 18, y: cy + 5, 'text-anchor': right ? 'end' : 'start' }, g).textContent = t.label + ', p ' + t.p_holm.d;
      });
    }
    return { L: [lbl((x0 + x1) / 2, y + 150, 'p-Wert nach der Holm-Korrektur, je kleiner, desto eher gesichert', 'lbl note', 'middle'), ...[[0.5, '0,5'], [1, '1']].map(([v, t]) => lbl(sx(v), y + 26, t, 'lbl note', 'middle')), lbl(x0, y + 150, 'gesichert', 'lbl cat'), lbl(x1, y + 150, 'nicht gesichert', 'lbl cat', 'end'), annot(sx(alpha) + 50, y + 100, ['Grenze ' + deNum(alpha)], sx(alpha) + 2, y + 6)],
      hits: D.tests.map((t, i) => hit(sx(t.p_holm.x) - 14, y - 184 + i * 60, 28, 28, `<b>${esc(t.label)}</b><br>p nach Holm ${t.p_holm.d}`)) };
  };

  /* ---------- apply a step ---------- */
  function vizOf(step) { return altOn && step.alt ? step.alt.viz : step.viz; }
  function markOf(step) { return altOn && step.alt ? step.alt.mark : step.mark; }

  function apply(step, instant = false) {
    geo = measure();
    const vz = vizOf(step);
    const view = { ...step, mark: markOf(step) };
    let res;
    if (U[vz.t]) { clearChart(); res = U[vz.t](vz, view); }
    else { res = C[vz.t](vz, view); res.u = []; }
    const d = geo.d || 14;
    units.forEach((node, i) => {
      const s = res.u[i];
      const wasHidden = node.classList.contains('hide');
      node.style.transitionDelay = instant || reduce.matches ? '0ms' : `${Math.min(i, 260) * 1.6}ms`;
      if (!s) { node.setAttribute('class', 'u hide'); return; }
      const size = s.sq ? d : d;
      node.setAttribute('width', size); node.setAttribute('height', size); node.setAttribute('x', -size / 2); node.setAttribute('y', -size / 2);
      const rx = s.sq ? size * 0.18 : size / 2;
      if (wasHidden && (s.fx != null || res.from)) {
        const fx = s.fx != null ? s.fx : res.from.x, fy = s.fy != null ? s.fy : res.from.y;
        node.style.transition = 'none'; node.style.transform = `translate(${fx}px, ${fy}px) scale(${s.s * 0.9})`; node.getBoundingClientRect(); node.style.transition = '';
      } else if (wasHidden && !instant) {
        node.style.transition = 'none'; node.style.transform = `translate(${s.x}px, ${s.y + 14}px) scale(${s.s * 0.6})`; node.getBoundingClientRect(); node.style.transition = '';
      }
      if (instant) node.style.transition = 'none';
      node.style.rx = rx + 'px'; node.style.ry = rx + 'px';
      node.style.transform = `translate(${s.x}px, ${s.y}px) scale(${s.s})`;
      node.setAttribute('class', 'u ' + s.c);
      if (instant) { node.getBoundingClientRect(); node.style.transition = ''; }
    });
    drawLabels(res.L, res.F);
    drawLegend(res.L);
    drawHits(res.hits);
  }
  function drawLegend(L) {
    const grp = $('.labels').lastElementChild;
    (L || []).filter(l => l && l.kind === 'dotlegend').forEach(l => {
      const g = el('g', { class: 'dotlegend', transform: `translate(${l.x},${l.y})` }, grp);
      el('circle', { class: 'w', cx: 9, cy: 0, r: 8 }, g); el('text', { class: 'lbl note', x: 24, y: 5 }, g).textContent = l.w || 'wichtig';
      const ex = l.w ? 150 : 109; el('circle', { class: 'e', cx: ex, cy: 0, r: 8 }, g); el('text', { class: 'lbl note', x: ex + 15, y: 5 }, g).textContent = l.e || 'erfüllt';
      if (l.v) { el('line', { class: 'var', x1: 380, x2: 380, y1: -10, y2: 10 }, g); el('text', { class: 'lbl note', x: 392, y: 5 }, g).textContent = l.v; }
    });
    (L || []).filter(l => l && l.kind === 'legend').forEach(l => {
      const g = el('g', { class: 'meth mini', 'data-state': l.st, transform: `translate(${l.x + l.r},${l.y})` }, grp);
      el('circle', { class: 'ring', r: l.r }, g);
      el('circle', { class: 'fill', r: l.r, 'clip-path': l.st === 'half' ? 'url(#halb)' : null }, g);
      el('line', { class: 'strike', x1: -l.r * 0.8, y1: l.r * 0.8, x2: l.r * 0.8, y2: -l.r * 0.8 }, g);
      el('text', { class: 'lbl cat', x: l.r + 10, y: 5 }, g).textContent = l.w;
    });
  }

  /* ---------- documentation ---------- */
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/></svg>';
  function werteTabelle(werte) {
    if (!werte.length) return '';
    const hasN = werte.some(w => w.n), hasP = werte.some(w => w.p != null && w.n >= 20);
    const gz = v => typeof v === 'number' && v > 9999 ? v.toLocaleString('de-CH') : v;
    return '<h5>Alle Werte</h5><table><thead><tr><th>Was</th><th class="num">' + (werte.some(w => w.d != null) ? 'Punkte' : 'Anzahl') + '</th>' + (hasN ? '<th class="num">von</th>' : '') + (hasP ? '<th class="num">Prozent</th>' : '') + '</tr></thead><tbody>' +
      werte.map(w => `<tr><td>${esc(w.label)}</td><td class="num">${w.d != null ? w.d : (w.k != null ? gz(w.k) : (w.p != null ? w.p + ' %' : ''))}</td>` + (hasN ? `<td class="num">${w.n ? gz(w.n) : ''}</td>` : '') + (hasP ? `<td class="num">${w.p != null && w.n >= 20 ? w.p + ' %' : ''}</td>` : '') + '</tr>').join('') + '</tbody></table>';
  }
  const firstSentence = t => { const parts = String(t || '').split(/(?<![0-9])(?<=[.!?»])\s+(?=[A-ZÄÖÜ«])/); return parts.find(x => !/^(Eigene Darstellung|In Anlehnung|Quelle)/.test(x)) || parts[0]; };
  function miniBar(w) {
    if (!w.n) return '';
    if (w.n < 20) return `<div class="mb"><span class="mb-l">${esc(w.label)}</span><span class="mb-bar none"></span><span class="mb-t">${w.k} von ${w.n}</span></div>`;
    const share = Math.max(0, Math.min(1, w.k / w.n));
    return `<div class="mb"><span class="mb-l">${esc(w.label)}</span><span class="mb-bar"><i style="width:${(share * 100).toFixed(1)}%"></i></span><span class="mb-t">${w.n > 99999 ? w.p + ' %' : `${w.k} von ${w.n}${w.p != null ? ` · ${w.p} %` : ''}`}</span></div>`;
  }
  function kurzVon(step) {
    const d = step.doc, key = (step.nums || [])[0];
    const w = (key && d.werte.find(x => x.key === key)) || d.werte.find(x => x.n);
    if (w && w.n && w.k != null) return `${w.k} von ${w.n}${w.p != null ? ` (${w.p} %)` : ''} ${w.label}.`;
    return step.titel;
  }
  function herleitung(step) {
    const d = step.doc, P = step.panel; if (!d || !P) return '';
    let s = '';
    if (P.zahl) s += `<h4>Die Zahl</h4><p class="zahl">${esc(P.zahl)}</p>`;
    const bars = d.werte.filter(w => w.n && w.k != null);
    if (bars.length > 1 && bars.length <= 8 && !d.ohne_balken) { let lastN = null; s += '<div class="mbs">' + bars.slice(0, 8).map(w => { const head = new Set(bars.slice(0, 8).map(x => x.n)).size > 1 && w.n !== lastN ? `<p class="mb-basis">${w.n > 99999 ? 'Bevölkerung von 16 bis 65 Jahren' : 'von ' + w.n}</p>` : ''; lastN = w.n; return head + miniBar(w); }).join('') + '</div>'; }
    if (d.fragen && d.fragen.length) s += '<h4>So haben wir gefragt</h4>' + d.fragen.map(f => `<p class="frage">«${esc(f.text)}»</p>`).join('');
    if (P.gezaehlt && P.gezaehlt.length) s += `<h4>${esc(P.gezaehlt_titel || 'So haben wir gezählt')}</h4>` + P.gezaehlt.map(x => `<p>${esc(x)}</p>`).join('');
    if (d.kreis) { const c = D.netz.kreise.find(k => k.id === d.kreis); s += '<h4>Woher jeder Pfeil kommt</h4><div class="belege">' + c.pfad.map((id, i) => { const nx = c.pfad[(i + 1) % c.pfad.length], e = D.netz.kanten.find(k => k.von === id && k.nach === nx); return `<div class="beleg"><svg viewBox="0 0 44 10" class="bl ${e.linie}"><path d="M2,5 h40"/></svg><div><b>${esc(lab(id))} → ${esc(lab(nx))}</b> <span class="zeichen">${esc(e.zeichen)}</span><br>${esc(e.beleg)}</div></div>`; }).join('') + '</div>'; }
    if (P.nicht) s += `<h4>${P.zahl ? 'Was die Zahl nicht sagt' : 'Was das nicht sagt'}</h4><p>${esc(P.nicht)}</p>`;
    const kats = D.katalog.filter(k => k.story.includes(step.id));
    const orte = d.stelle.map(x => `<span class="ort">${esc(x)}</span>`).concat(kats.map(k => `<a class="ort" href="#${k.id}">${esc(k.band)}, ${esc(k.nr)}</a>`));
    if (step.id === 's-alle') s += `<h4>Zum Nachlesen</h4><details class="hl inl" data-von=".bereinigung"><summary>Von ${D.bereinigung.start} zu ${V.n.k} Antworten</summary><div class="hl-body hk"></div></details>`;
    if (d.kappa) s += '<h4>Zum Nachlesen</h4><details class="hl inl" data-von=".kappa-lehr"><summary>Kappa und PABAK Schritt für Schritt</summary><div class="hl-body hk"></div></details>';
    if (orte.length) s += `<h4>Im Bericht</h4><p class="orte">${orte.join('<span class="sep"> · </span>')}</p>`;
    // for reviewers, collapsed: answer options, all values, special tables, one quote
    let p = '';
    if (d.fragen && d.fragen.length) p += '<h5>Antwortmöglichkeiten</h5>' + d.fragen.map((f, fi) => `<p class="frage-meta">«${esc(f.text)}» ${esc(antwortText(fi > 0 && / Zeilen: /.test(f.antworten) && (d.fragen[0].antworten || '').split(' Zeilen: ')[1] === f.antworten.split(' Zeilen: ')[1] ? f.antworten.split('; Zeilen: ')[0] + '; dieselben zehn Zeilen wie oben' : f.antworten))}${f.wer ? ' Gesehen haben die Frage ' + esc(werText(f.wer)) + '.' : ''}</p>`).join('');
    if (!d.ideen && d.werte.length > 1) p += werteTabelle(d.werte);
    if (d.ke) { const ke = D.ke.find(k => k.id === d.ke); p += '<h5>Was jede Methode beiträgt</h5><table><tbody>' + ke.methoden.map((m, i) => `<tr><td>${esc(methSatz(i, m.urteil))}</td><td>${esc((m.text || '').replace(' | ', '. '))}</td></tr>`).join('') + '</tbody></table>'; }
    if (d.tab_b) p += '<h5>Ablauf und Eindruck je Anbieter</h5><table><thead><tr><th>Anbieter</th><th>Ablauf</th><th>Eindruck</th></tr></thead><tbody>' + D.tab_b.map(r => `<tr><td>${esc(r.anbieter)}</td><td>${esc(r.ablauf)}</td><td>${esc(r.eindruck)}</td></tr>`).join('') + '</tbody></table>';
    // the full edge table stays in the catalogue (Materialband, Tabelle Kanten des Wirkungsnetzes), each loop panel shows its own edges
    if (d.swot && step.id === 'w-swot') p += '<h5>Alle Einträge der SWOT</h5><table><thead><tr><th>Eintrag</th><th>Begründung</th><th class="num">Beleg</th><th class="num">Gewicht</th></tr></thead><tbody>' + D.swot.eintraege.map(e => `<tr><td>${esc(e.name)}</td><td>${esc(e.grund)}</td><td class="num">${e.beleg}</td><td class="num">${e.gewicht}</td></tr>`).join('') + '</tbody></table>';
    if (d.ideen) p += `<h5>Die acht Ideen und ihre Punkte</h5><p class="frage-meta">Punkte von 1 bis 5 je Kriterium, dahinter der Nutzwert mit unseren Gewichten.</p><table><thead><tr><th>Idee</th><th class="num">${D.kriterien.map(esc).join(' · ')}</th><th class="num">Nutzwert</th></tr></thead><tbody>` + D.ideen.map(x => `<tr><td>${x.nr} ${esc(x.name)}</td><td class="num">${x.werte.join(' · ')}</td><td class="num">${deNum(nutz(D.gewichte.basis, x.nr - 1).toFixed(2))}</td></tr>`).join('') + '</tbody></table>';
    if (d.ng) p += '<h5>Alle Kennzahlen</h5><p class="frage-meta">Die beiden rechten Spalten sind gewichtet, die Region einmal aus dem Wohnkanton und einmal aus der Umfragesprache abgeleitet.</p><table><thead><tr><th>Kennzahl</th><th class="num">ungewichtet</th><th class="num">Wohnkanton</th><th class="num">Umfragesprache</th></tr></thead><tbody>' + D.nachgewichtung.map(r => `<tr><td>${esc(r.label)}</td><td class="num">${r.roh.k} von ${r.roh.n}<br>${Math.round(100 * r.roh.k / r.roh.n)} %</td><td class="num">${deNum(r.pw.toFixed(1))} %</td><td class="num">${deNum(r.ps.toFixed(1))} %</td></tr>`).join('') + '</tbody></table>';
    if (false && d.kappa) p += '<h5>Alle Merkmale</h5><table><thead><tr><th>Merkmal</th><th class="num">Bewertungen</th><th class="num">gleich entschieden</th><th class="num">Kappa</th><th class="num">PABAK</th></tr></thead><tbody>' + D.kappa.map(r => `<tr><td>${esc(r.label)}</td><td class="num">${r.n}</td><td class="num">${r.po} %</td><td class="num">${esc(r.kappa)}</td><td class="num">${esc(r.pabak)}</td></tr>`).join('') + '</tbody></table>';
    if (d.tests) p += '<h5>Die drei Tests</h5><table><thead><tr><th>Test</th><th class="num">Fälle</th><th class="num">Effekt</th><th class="num">p</th><th class="num">p nach Holm</th></tr></thead><tbody>' + D.tests.map(t => `<tr><td>${esc(t.label)}</td><td class="num">${t.n.k}</td><td class="num">${esc(t.effekt_name)} ${t.effekt.d}</td><td class="num">${t.p_raw.d}</td><td class="num">${t.p_holm.d}</td></tr>`).join('') + '</tbody></table>';
    if (P.regeln && P.regeln.length) p += '<h5>Weitere Regeln für dieses Bild</h5>' + P.regeln.map(x => `<p>${esc(x)}</p>`).join('');
    if (P.zitat) p += `<h5>Im Bericht steht</h5><blockquote>${esc(P.zitat)}</blockquote>`;
    if (d.tab_b) p += '<p class="frage-meta">Das sind eigene Beobachtungen vom 17. bis 20. November 2026, keine gerechneten Werte.</p>';
    else if (d.ideen) p += '<p class="frage-meta">Die Punkte haben wir selbst vergeben. Gerechnet ist nur die Summe aus Punkten mal Gewicht.</p>';
    else if (d.werte.some(w => w.k != null) || d.kappa) p += '<p class="frage-meta">Diese Zahlen rechnet unser Auswertungsskript aus den bereinigten Daten.</p>';
    if (p) s += `<details class="pruef"><summary>Mehr Einzelheiten</summary>${p}</details>`;
    return `<div class="hk">${s}</div>`;
  }
  const antwortText = a => { if (a === 'offen') return 'Offene Frage, die Antwort wird frei geschrieben.'; const m = /^(geschlossen|offen)([^:]*):\s*(.*)$/.exec(a || ''); return m ? `Antworten${/Mehrfach/.test(m[2]) ? ' (mehrere möglich)' : ''} ${m[3].replace(/ · /g, ', ')}.` : (a ? a + '.' : ''); };
  const titelLeiste = st => st.panel && st.panel.zahl ? 'Wie wir das berechnet haben' : (st.doc && st.doc.tab_b ? 'Wie wir das beobachtet haben' : 'Woher das kommt');
  const werText = w => (w || 'alle').replace(/^alle$/, 'alle Befragten').replace(/^kennt Yuh$/, 'alle, die Yuh kennen');
  const lab = id => D.netz.knoten.find(k => k.id === id).label;
  function katalogBody(k, titelOf) {
    let s = '';
    if (k.story.length) s += '<p class="kat-story">In der Geschichte: ' + k.story.map(id => `<a href="#${id}">${esc(titelOf(id))}</a>`).join(', ') + '</p>';
    if (k.typ === 'werte') {
      const ser = k.serien || [];
      s += '<div class="kat-werte">' + k.zeilen.map(z => `<div class="kz"><div class="kz-l">${esc(z.label)}</div><div class="kz-v">` + z.werte.map((w, i) => {
        const share = w.n ? w.k / w.n : 0, txt = w.n ? `${w.k} von ${w.n}${w.p != null ? ` (${w.p} %)` : ''}` : String(w.k);
        return `<div class="kz-r">${ser[i] ? `<span class="kz-s">${esc(ser[i])}</span>` : '<span class="kz-s"></span>'}<span class="kz-bar${w.n && w.n < 20 ? ' none' : ''}">${w.n >= 20 ? `<i style="width:${(share * 100).toFixed(1)}%"></i>` : ''}</span><span class="kz-t">${txt}</span></div>`;
      }).join('') + '</div></div>').join('') + '</div>';
      s += '<p class="frage-meta">Jeder Wert ist mit der Funktion nachgerechnet, die im Quelltext der Abbildung steht, und muss mit der gedruckten Zahl übereinstimmen.</p>';
    } else if (k.typ === 'tabelle') {
      s += '<div class="kat-tab"><table><thead><tr>' + k.kopf.map(x => `<th>${esc(x)}</th>`).join('') + '</tr></thead><tbody>' +
        k.zeilen.map(r => { const head = r.slice(1).every(c => !c); return `<tr${head ? ' class="grp"' : ''}>` + (head ? `<td colspan="${k.kopf.length}">${esc(r[0])}</td>` : r.map(c => `<td>${esc(c)}</td>`).join('')) + '</tr>'; }).join('') + '</tbody></table></div>';
    } else if (k.typ === 'text') {
      s += `<p class="kat-text">${esc(k.text)}</p><p class="frage-meta">Grafik ohne Datenreihe, hier ihr Inhalt in Textform.</p>`;
    } else {
      s += '<p>Bild im PDF. Aushang, Startseite und persönliche Beiträge zeigen wir hier nicht, weil sie Kontaktangaben oder Namen enthalten.</p>';
    }
    if (k.note) s += `<p class="frage-meta">${esc(k.note)}</p>`;
    return s;
  }

  // Kappa and PABAK explained from zero, numbers from kappa.json (built from nachweise/kappa_pabak.json)
  const r2 = x => deNum((Math.round(x * 100 + 1e-9) / 100).toFixed(2)), r3 = x => deNum((Math.round(x * 1000 + 1e-9) / 1000).toFixed(3)), pc = x => Math.round(x * 100 + 1e-9);
  function kappaLehre(K) {
    const W = K.schritte.find(x => x.name === 'Wartezeit'), A = K.schritte.find(x => x.name === 'App');
    const tief = K.alle.filter(x => x.pabak < 0.6).map(x => ({ App: 'der App', Kontakt: 'dem Kontakt', Richtung: 'der Richtung' }[x.name] || x.name));
    const ja = (S, wer) => S.anteil_a && (wer === 'a' ? S.anteil_a.True : S.anteil_b.True);
    let h = '<div class="kl-einstieg">';
    h += `<h4>Warum wir doppelt codieren</h4><p>Menschen lesen denselben Text verschieden. Deshalb haben zwei von uns ${W.n} Bewertungen unabhängig voneinander eingeteilt, ohne die Codes der anderen Person zu sehen. So prüfen wir, ob das Codebuch klar genug ist.</p>`;
    h += `<h4>Der einfachste Gedanke</h4><p>Bei der Wartezeit waren wir uns bei ${W.gleich} von ${W.n} Bewertungen einig, also bei ${pc(W.po)} Prozent. Das klingt sehr gut.</p>`;
    h += `<h4>Der Haken</h4><p class="kl-bsp"><span class="kl-tag">Gedankenbeispiel, keine Daten aus unserer Erhebung</span>Stellen wir uns 100 Fotos vor, und nur auf 5 ist ein Hund. Eine Person schaut genau hin, die andere sagt ohne hinzuschauen immer «kein Hund». Trotzdem sind sich beide bei 95 von 100 Fotos einig. Bei seltenen Themen ist Einigkeit also billig, und die Wartezeit ist ein seltenes Thema.</p>`;
    h += `<h4>Kappa</h4><p>Cohens Kappa fragt deshalb, wie viel besser wir waren als blosses Raten. Der Wert 1 heisst perfekt einig, der Wert 0 heisst nicht besser als Raten. Weil Kritik an der Wartezeit selten ist, ergäbe bei uns schon der Zufall ${pc(W.pe)} Prozent Einigkeit. Kappa ist deshalb nur ${r2(W.kappa)}.</p>`;
    h += `<h4>PABAK</h4><p>PABAK rechnet so, als kämen «ja» und «nein» gleich oft vor. Dann hängt der Wert nur noch davon ab, wie oft wir gleich entschieden haben, und seltene Themen werden nicht bestraft. Bei der Wartezeit ergeben ${W.gleich} gleiche Entscheide von ${W.n} einen PABAK von ${r2(W.pabak)}.</p>`;
    h += `<h4>Beide zusammen lesen</h4><p>Ist Kappa tief und PABAK hoch, ist das Thema selten, aber wir waren uns einig. So ist es bei der Wartezeit. Sind beide tief, waren wir uns wirklich uneinig. So ist es bei der App, mit Kappa ${r2(A.kappa)} und PABAK ${r2(A.pabak)}.</p>`;
    h += `<h4>Was daraus folgt</h4><p>${tief.length ? `Ausser bei ${tief.join(' und ')} liegt PABAK überall über dem Richtwert von 0,6 nach Landis und Koch (1977). Die Ergebnisse ${tief.join(' und ').replace(/^der App$/, 'zur App').replace(/^(?!zur )/, 'zu ').replace('zu zur', 'zur')} lesen wir deshalb besonders vorsichtig.` : 'PABAK liegt überall über 0,6.'} Das Codebuch sah bei tiefen Werten eine neue Codierung vor. Stattdessen haben wir die abweichenden Fälle gemeinsam besprochen und uns geeinigt.</p>`;
    // example slider, clearly not data
    h += `<div class="kl-spiel"><p class="kl-tag">Beispiel zum Ausprobieren, keine Daten. Zwei Personen sind sich bei 90 von 100 Fällen einig, beide sagen gleich oft ja.</p>
      <label>Wie oft kommt das Thema vor? <b class="kl-p">20</b> von 100 Fällen<input type="range" min="5" max="50" value="20" class="kl-range"></label>
      <div class="kl-werte"></div></div>`;
    h += '</div>';
    h += '<details class="hl"><summary>Für alle, die nachrechnen wollen</summary><div class="hl-body hk">';
    K.schritte.forEach(S => {
      const bin = S.kategorien === 2, T = (u, v) => (S.tafel.find(t => t[0] === u && t[1] === v) || [0, 0, 0])[2];
      h += `<h4>${esc(S.name)}</h4>`;
      if (bin) {
        h += `<table class="kl-tafel"><thead><tr><th></th><th class="num">B sagt ja</th><th class="num">B sagt nein</th></tr></thead><tbody><tr><td>A sagt ja</td><td class="num">${T('True', 'True')} beide ja</td><td class="num">${T('True', 'False')}</td></tr><tr><td>A sagt nein</td><td class="num">${T('False', 'True')}</td><td class="num">${T('False', 'False')} beide nein</td></tr></tbody></table>`;
        const pa = S.anteil_a.True, pb = S.anteil_b.True;
        h += `<ol class="kl-schritte">
          <li>Einig waren wir, wenn beide ja oder beide nein sagten. Das sind ${T('True', 'True')} + ${T('False', 'False')} = ${S.gleich} von ${S.n}. Also Po = ${S.gleich} ÷ ${S.n} = ${r3(S.po)}.</li>
          <li>Person A sagt in ${Math.round(pa * S.n)} von ${S.n} Fällen ja (${r3(pa)}), Person B in ${Math.round(pb * S.n)} von ${S.n} (${r3(pb)}).</li>
          <li>So oft wären wir rein zufällig gleich, wenn jede Person nur ihren Anteil ja würfelt: Pe = ${r3(pa)} × ${r3(pb)} + ${r3(1 - pa)} × ${r3(1 - pb)} = ${r3(S.pe)}.</li>
          <li>Kappa = (Po − Pe) ÷ (1 − Pe) = (${r3(S.po)} − ${r3(S.pe)}) ÷ (1 − ${r3(S.pe)}) = ${r2(S.kappa)}.</li>
          <li>PABAK = 2 × Po − 1 = 2 × ${r3(S.po)} − 1 = ${r2(S.pabak)}.</li></ol>`;
      } else {
        const werte = Object.keys(S.anteil_a), name = { '+': 'Lob', '-': 'Kritik', '0': 'gemischt' };
        h += `<table class="kl-tafel"><thead><tr><th></th>${werte.map(v => `<th class="num">B ${esc(name[v] || v)}</th>`).join('')}</tr></thead><tbody>${werte.map(u => `<tr><td>A ${esc(name[u] || u)}</td>${werte.map(v => `<td class="num">${T(u, v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
        h += `<ol class="kl-schritte">
          <li>Einig waren wir auf der Diagonale, ${S.gleich} von ${S.n}. Also Po = ${r3(S.po)}.</li>
          <li>Anteile je Person: ${werte.map(v => `${esc(name[v] || v)} A ${r3(S.anteil_a[v])}, B ${r3(S.anteil_b[v])}`).join(', ')}.</li>
          <li>Zufällig gleich wären wir mit Pe = ${werte.map(v => `${r3(S.anteil_a[v])} × ${r3(S.anteil_b[v])}`).join(' + ')} = ${r3(S.pe)}.</li>
          <li>Kappa = (${r3(S.po)} − ${r3(S.pe)}) ÷ (1 − ${r3(S.pe)}) = ${r2(S.kappa)}.</li>
          <li>Bei drei Möglichkeiten rechnet PABAK (3 × Po − 1) ÷ 2 = (3 × ${r3(S.po)} − 1) ÷ 2 = ${r2(S.pabak)}.</li></ol>`;
      }
    });
    h += '<h4>Alle Themen</h4><table><thead><tr><th>Merkmal</th><th class="num">Bewertungen</th><th class="num">gleich entschieden</th><th class="num">Kappa</th><th class="num">PABAK</th></tr></thead><tbody>' +
      K.alle.map(x => `<tr><td>${esc(x.name)}</td><td class="num">${x.n}</td><td class="num">${pc(x.po)} %</td><td class="num">${r2(x.kappa)}</td><td class="num">${r2(x.pabak)}</td></tr>`).join('') + '</tbody></table></div></details>';
    $('.kappa-lehr').innerHTML = h;
    const rg = $('.kl-range'), upd = () => {
      const p = +rg.value / 100, po = 0.9, pe = p * p + (1 - p) * (1 - p), k = (po - pe) / (1 - pe);
      $('.kl-p').textContent = rg.value;
      $('.kl-werte').innerHTML = `<span>einig 90 %</span><span>zufällig einig ${Math.round(pe * 100)} %</span><span>Kappa ${r2(k)}</span><span>PABAK ${r2(2 * po - 1)}</span>`;
    };
    rg.addEventListener('input', upd); upd();
  }

  function build() {
    document.querySelectorAll('[data-k]').forEach(n => { n.textContent = n.dataset.k.split('.').reduce((o, p) => o[p], D); });
    const t = $('.hero-titel'), parts = D.kopf.titel.split(', ');
    if (parts.length === 2) t.innerHTML = `<span>${esc(parts[0])},</span> <span>${esc(parts[1])}</span>`;
    const steps = $('.steps'), rail = $('.rail');
    const chapters = Object.fromEntries(D.kapitel.map((c, i) => [c.id, { ...c, i }]));
    let lastCh = null;
    D.steps.forEach((st, i) => {
      if (st.kapitel !== lastCh) {
        const c = chapters[st.kapitel];
        const op = h('section', 'opener'); op.id = 'kapitel-' + c.id;
        op.innerHTML = `<div class="opener-inner"><span class="zaehler">Teil ${c.i + 1} von ${D.kapitel.length}</span><h2>${esc(c.titel)}</h2><p>${esc(c.satz)}</p></div>`;
        steps.appendChild(op);
        const a = document.createElement('a'); a.href = '#kapitel-' + c.id; a.dataset.kapitel = c.id;
        a.innerHTML = `<span class="rail-dot"></span><span class="rail-t">${esc(c.titel)}</span>`;
        rail.appendChild(a);
        lastCh = st.kapitel;
      }
      const s = h('div', 'step'); s.id = st.id; s.dataset.i = i;
      const btn = st.doc ? `<button class="herleitung" type="button" data-step="${i}">${ICON}${titelLeiste(st)}</button>` : '';
      const alt = st.alt ? `<button class="umschalten" type="button" data-step="${i}" aria-pressed="false">${esc(st.alt.knopf)}</button>` : '';
      const sl = st.viz.slider ? sliderHtml() : st.viz.knoepfe ? `<div class="kreis-knoepfe">${D.netz.kreise.map(c => `<button type="button" data-kreis="${c.id}" aria-pressed="false">${esc(c.name)}</button>`).join('')}</div>` : '';
      s.innerHTML = `<div class="card"><h2>${esc(st.titel)}</h2><p>${esc(st.hinweis).replace(/\[(orange|grau):([^\]]+)\]/g, '<span class="w-$1">$2</span>')}</p>${alt}${sl}${btn}</div>`;
      steps.appendChild(s);
    });

    const list = $('.doku-liste');
    let ch = null, sec = null;
    D.steps.filter(st => st.doc).forEach(st => {
      if (st.kapitel !== ch) { ch = st.kapitel; sec = h('div', 'doku-kapitel'); sec.innerHTML = `<h3 class="doku-kap">${esc(chapters[ch].titel)}</h3>`; list.appendChild(sec); }
      const det = h('details', 'hl'); det.id = 'hl-' + st.id;
      det.innerHTML = `<summary>${esc((st.panel && st.panel.zahl) || st.titel)}</summary><div class="hl-body">${herleitung(st)}</div>`;
      sec.appendChild(det);
    });
    const m = D.methode;
    $('.methode').innerHTML = `
      <p>Jede Zahl auf dieser Seite rechnet unser eigenes Auswertungsskript aus den bereinigten Antworten und aus unserer Codierung der Bewertungen. Mit denselben Daten kommen immer dieselben Zahlen heraus. Prozente runden wir kaufmännisch und nennen sie erst ab 20 Fällen.</p>
      <p>Zusätzlich haben wir vier Verfahren gerechnet, drei Tests und eine Nachgewichtung. Festgelegt haben wir sie, bevor wir die Ergebnisse kannten. Nach der Holm-Korrektur liegt keiner der drei Tests unter 0,05.</p>
      <p>Alle Zahlen des Berichts stehen in einem Zahlenregister, das jede gedruckte Zahl mit ihrer Berechnung verbindet. Ein Test vergleicht jede Zahl auf dieser Seite mit diesem Register.</p>
      <p>Die Skripte haben wir mit KI-Unterstützung geschrieben, so wie es das Hilfsmittelverzeichnis des Berichts (Kapitel 6) ausweist.</p>` +
      (D.gemeinsam || []).map(x => `<details class="hl"><summary>${esc(x.titel)}</summary><div class="hl-body hk"><p>${esc(x.text)}</p></div></details>`).join('') +
      D.methoden.map(x => `<details class="hl"><summary>${esc(x.titel)}</summary><div class="hl-body hk">${x.absaetze.map(a => `<p>${esc(a)}</p>`).join('')}</div></details>`).join('');
    const titelOf = id => { const st = D.steps.find(x => x.id === id); return st ? st.titel : id; };
    const kat = $('.katalog');
    ['Bericht', 'Materialband'].forEach(band => {
      const sec = h('div', 'doku-kapitel'); sec.innerHTML = `<h3 class="doku-kap">${band}</h3>`;
      D.katalog.filter(k => k.band === band).forEach(k => {
        const det = h('details', 'hl kat'); det.id = k.id;
        det.innerHTML = `<summary><span class="kat-nr">${esc(k.nr)}</span> ${esc(k.titel)}</summary><div class="hl-body hk">${katalogBody(k, titelOf)}</div>`;
        sec.appendChild(det);
      });
      kat.appendChild(sec);
    });
    const BR = D.bereinigung, vv = k => `${V[k].k} von ${V[k].n}`;
    $('.bereinigung').innerHTML = `<p>${esc(BR.text.slice(0, 2).join(' '))}</p>
      <table class="br-tab"><thead><tr><th>Schritt</th><th class="num">weg</th><th class="num">bleiben</th></tr></thead><tbody>
      <tr><td>gespeicherte Antworten</td><td class="num"></td><td class="num">${BR.start}</td></tr>` +
      BR.schritte.map(x => `<tr><td>${esc(x.schritt)}</td><td class="num">${x.weg}</td><td class="num">${x.bleiben}</td></tr>`).join('') + `</tbody></table>
      <h4 id="basis">Warum die Basis wechselt</h4>
      <p>Ausgewertet haben wir ${V.n.k} Antworten. ${esc(BR.text.slice(2).join(' '))}</p>
      <ul class="br-bsp"><li>Das Telefon finden ${vv('tel_wichtig')} wichtig. Drei der ${V.n.k} wählten «kann ich nicht sagen» und zählen hier nicht mit.</li>
      <li>Den Stand des Anliegens finden ${vv('stand')} wichtig.</li>
      <li>Telefon und Selbsthilfe haben ${V.beides.n} gültig beurteilt, davon finden ${V.beides.k} beides wichtig.</li>
      <li>Die Fragen zu Telefon und Standort von Yuh werten wir für die ${V.kennt.k} Neobank-Nutzenden aus, die Yuh kennen.</li>
      <li>Die Erfüllung vergleichen wir nur bei Personen mit Kontakt zum Kundendienst ihrer meistgenutzten App, das sind ${V.mit_kontakt_hauptapp.n}.</li></ul>
`;
    fetch('kappa.json').then(r => r.json()).then(kappaLehre).catch(() => {});
    $('.glossar').innerHTML = D.glossar.map(g => `<dt>${esc(g.begriff)}</dt><dd>${esc(g.text)}${g.beispiel ? `<span class="bsp">Beispiel aus unseren Daten. ${esc(g.beispiel)}</span>` : ''}${/Kappa/.test(g.begriff) ? ' <a href="#kappa">Schritt für Schritt erklärt</a>' : ''}${/^Basis/.test(g.begriff) ? ' <a href="#basis">Warum die Basis wechselt</a>' : ''}</dd>`).join('');
    $('.faq-liste').innerHTML = D.faq.map((f, i) => `<details class="faq-item"${i === 0 ? ' open' : ''}><summary>${esc(f.frage)}</summary><div class="faq-a"><p class="faq-kurz">${esc(f.kurz)}</p>${f.antwort.length ? '<p class="faq-q">So steht es im Bericht</p>' : ''}${f.antwort.map(a => `<blockquote>${esc(a)}</blockquote>`).join('')}<p class="faq-q">Zu sehen in</p><div class="chips">${f.belege.map(id => `<a class="chip link" href="#${id}">${esc(titelOf(id))}</a>`).join('')}</div></div></details>`).join('');
    $('.quellen').innerHTML = D.quellen.map(q => `<li>${q}</li>`).join('');
    $('.stand').textContent = `Stand der Daten 2. Dezember 2026, Seite erstellt am ${D.stand}. Die Zahlen stammen aus unserer eigenen Erhebung mit Online-Befragung, Service-Momentaufnahmen und Bewertungsanalyse, die Bevölkerungszahlen vom Bundesamt für Statistik.`;

    // Nachlesen direkt in der Seitenleiste statt Sprung ans Seitenende
    document.addEventListener('toggle', e => {
      const t = e.target;
      if (!(t instanceof HTMLDetailsElement) || !t.classList.contains('inl') || !t.open) return;
      const body = t.querySelector('.hl-body'), src = document.querySelector(t.dataset.von);
      if (body && src && !body.innerHTML) body.innerHTML = src.innerHTML.replace(/ id="[^"]*"/g, '');
    }, true);
    const drawer = $('#drawer'), scrim = $('.scrim');
    let lastFocus = null;
    const open = i => {
      const st = D.steps[i];
      $('.drawer-body').innerHTML = `<p class="hk-top">${titelLeiste(st)}</p>${herleitung(st)}`;
      const dw = Math.min(460, innerWidth), shift = Math.max(0, Math.min(geo.x0 - 24, geo.x1 + 24 - (innerWidth - dw)));
      document.body.classList.add('hk-open'); $('.stage-svg').style.transform = `translateX(${-shift}px)`;
      lastFocus = document.activeElement;
      drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); scrim.hidden = false; drawer.scrollTop = 0;
      $('.drawer-zu').focus();
    };
    const close = () => { document.body.classList.remove('hk-open'); $('.stage-svg').style.transform = ''; drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); scrim.hidden = true; if (lastFocus) lastFocus.focus(); };
    document.addEventListener('click', e => {
      const b = e.target.closest('.herleitung'); if (b) open(+b.dataset.step);
      if (e.target.closest('#drawer a[href^="#"]')) close();
      const u = e.target.closest('.umschalten');
      if (u) {
        const st = D.steps[+u.dataset.step]; altOn = !altOn;
        u.setAttribute('aria-pressed', String(altOn)); u.textContent = altOn ? st.alt.zurueck : st.alt.knopf;
        u.closest('.card').querySelector('h2').textContent = altOn ? st.alt.titel : st.titel;
        apply(st);
      }
      const kb = e.target.closest('[data-kreis]');
      if (kb) { const on = kb.getAttribute('aria-pressed') !== 'true'; document.querySelectorAll('[data-kreis]').forEach(b => b.setAttribute('aria-pressed', 'false')); kb.setAttribute('aria-pressed', String(on)); const st = D.steps[current]; apply({ ...st, viz: on ? { t: 'netz', mode: 'kreis', kreis: kb.dataset.kreis, still: true } : st.viz }); }
      const p = e.target.closest('[data-preset]');
      if (p) { weights = D.gewichte[p.dataset.preset].slice(); syncSliders(); apply(D.steps[current]); updateWeightsHeadline(); }
    });
    document.addEventListener('input', e => {
      if (!e.target.matches('.gewicht input')) return;
      weights = [...document.querySelectorAll('.gewicht input')].map(x => +x.value); syncSliders(false); apply(D.steps[current]); updateWeightsHeadline();
    });
    $('.drawer-zu').addEventListener('click', close); scrim.addEventListener('click', close);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && drawer.classList.contains('open')) close(); });
  }
  function sliderHtml() {
    const b = D.gewichte.gleich;
    return `<div class="gewichte"><div class="presets"><button type="button" data-preset="basis">Unsere Gewichte</button><button type="button" data-preset="gleich">Alle gleich</button><button type="button" data-preset="last40">Kapazität zählt mehr</button></div>` +
      D.kriterien.map((k, i) => `<label class="gewicht"><span>${esc(k)}</span><input type="range" min="5" max="50" step="5" value="${b[i]}"><output>${b[i]}</output></label>`).join('') + '</div>';
  }
  function updateWeightsHeadline() {
    const st = D.steps[current]; if (!st || !st.viz.slider) return;
    const h2 = document.querySelector(`#${st.id} h2`);
    const preset = Object.keys(D.gewichte).find(k => D.gewichte[k].every((v, i) => v === weights[i]));
    document.querySelectorAll(`#${st.id} [data-preset]`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.preset === preset)));
    if (preset) { h2.textContent = st.titel; return; }
    const vals = D.ideen.map((d, i) => nutz(weights, i)), top = vals.map((v, i) => i).sort((a, b) => vals[b] - vals[a]).slice(0, 2);
    h2.textContent = `Mit diesen Gewichten liegen «${D.ideen[top[0]].name.replace(/\s*\(.*\)/, '')}» und «${D.ideen[top[1]].name.replace(/\s*\(.*\)/, '')}» vorne.`;
  }
  function syncSliders(setInputs = true) {
    document.querySelectorAll('.gewicht').forEach((l, i) => { if (setInputs) l.querySelector('input').value = weights[i]; l.querySelector('output').textContent = weights[i]; });
  }

  function initUnits() { const g = $('.units'); for (let i = 0; i < POOL; i++) units.push(el('rect', { class: 'u hide' }, g)); }

  function heroField() {
    const svg = $('.hero-feld'); if (!svg) return;
    const n = num('n'), neo = num('neo'), cols = 16, pitch = 24, rows = Math.max(Math.ceil(n / cols), Math.ceil(neo / 7), Math.ceil((n - neo) / 9));
    svg.setAttribute('viewBox', `0 0 ${cols * pitch + 3 * pitch} ${rows * pitch + 10}`);
    const dots = [];
    for (let i = 0; i < n; i++) dots.push(el('circle', { r: 7.5, cx: 0, cy: 0 }, svg));
    const grid = (i, c0 = 0, cs = cols) => [c0 * pitch + (i % cs) * pitch + pitch / 2, Math.floor(i / cs) * pitch + pitch / 2];
    dots.forEach((c, i) => { const [x, y] = grid(i); c.style.transform = `translate(${x}px,${y}px)`; c.style.animationDelay = `${200 + i * 5}ms`; });
    const regroup = () => dots.forEach((c, i) => {
      const isNeo = i < neo, [x, y] = isNeo ? grid(i, 0, 7) : grid(i - neo, 10, 9);
      c.style.transform = `translate(${x}px,${y}px)`; c.classList.toggle('neo', isNeo);
    });
    $('.hero-feld-text').textContent = D.kopf.feld;
    if (reduce.matches) regroup(); else setTimeout(regroup, 1700);
  }

  function observe() {
    const steps = [...document.querySelectorAll('.step')];
    const railA = [...document.querySelectorAll('.rail a')];
    const setActive = i => {
      if (current === i) return;
      if (current != null && altOn) { altOn = false; document.querySelectorAll('.umschalten').forEach(b => { const st = D.steps[+b.dataset.step]; b.textContent = st.alt.knopf; b.setAttribute('aria-pressed', 'false'); b.closest('.card').querySelector('h2').textContent = st.titel; }); }
      if (!D.steps[i].viz.slider) weights = null;
      current = i;
      steps.forEach(s => s.classList.toggle('is-active', +s.dataset.i === i));
      railA.forEach(a => a.classList.toggle('on', a.dataset.kapitel === D.steps[i].kapitel));
      if (D.steps[i].viz.slider && !weights) { weights = D.gewichte[D.steps[i].viz.w].slice(); syncSliders(); setTimeout(updateWeightsHeadline, 0); }
      apply(D.steps[i]);
      $('.tip').hidden = true;
    };
    const io = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting) setActive(+e.target.dataset.i); }); }, { rootMargin: '-50% 0px -50% 0px' });
    steps.forEach(s => io.observe(s));
    // chapter openers already light their chapter in the rail
    const io2 = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const k = e.target.id.slice(8); railA.forEach(a => a.classList.toggle('on', a.dataset.kapitel === k)); } }), { rootMargin: '-50% 0px -50% 0px' });
    document.querySelectorAll('.opener').forEach(o => io2.observe(o));
    const railEl = $('.rail');
    new IntersectionObserver(es => es.forEach(e => railEl.classList.toggle('on', e.isIntersecting)), { rootMargin: '-20% 0px -20% 0px' }).observe($('#geschichte'));
    let t; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (current != null) { chartFamily = null; $('.chart').replaceChildren(); apply(D.steps[current], true); } }, 150); });
    window.__ds = {
      steps: D.steps.map(s => s.id),
      go: i => { setActive(i); },
      alt: () => { const b = document.querySelector(`#${D.steps[current].id} .umschalten`); if (b) b.click(); },
      preset: p => { weights = D.gewichte[p].slice(); syncSliders(); apply(D.steps[current]); },
      collect: () => ({
        id: D.steps[current].id, alt: altOn,
        card: $(`#${D.steps[current].id} h2`).textContent + ' ' + $(`#${D.steps[current].id} .card p`).textContent,
        labels: [...document.querySelectorAll('.labels > g:last-child text, .chart > g:last-child text')].map(t => t.textContent).filter(Boolean),
        tips: [...document.querySelectorAll('.hits .hit')].map(r => r.getAttribute('data-tip')),
      }),
    };
  }

  fetch('data.json').then(r => r.json()).then(data => {
    D = data; V = data.werte;
    build(); heroField(); initUnits(); observe();
    document.documentElement.classList.add('ready');
  });
})();
