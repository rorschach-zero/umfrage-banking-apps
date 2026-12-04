/* Ergebnisseite PA6a, v4 (überarbeiteter Bericht vom 3.12.2026, ohne Kürzel). Liest nur daten.json (nachweise/ergebnisseite_daten.py).
   Jeder Satz, Titel und jede Anmerkung kommt aus daten.texte und damit aus dem aktuellen Berichtsquelltext;
   hier stehen nur Bedienelemente und Achsen. Balken ab null, «x von n», Prozent nur ab n = 20. */
(function () {
  'use strict';
  var root = document.getElementById('inhalt');
  var tips = [];

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }).replace(/(\d) %/g, '$1 %');
  }
  /* Text mit hervorgehobenen «x von n» */
  function txt(s) { return esc(s).replace(/(\d+ von \d+)/g, '<b class="num">$1</b>'); }
  function notes(x) { return (Array.isArray(x) ? x : [x]).filter(Boolean).map(esc).join(' '); }
  function kn(d) { return d.k + ' von ' + d.n; }
  function share(d) { return d.n ? 100 * d.k / d.n : 0; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function valText(d, mode) {
    if (d.k == null) return '<span class="p">' + d.p + ' %</span>';
    if (mode === 'kn' || d.p == null) return '<span class="p">' + d.k + '</span><span class="m"> von ' + d.n + '</span>';
    return '<span class="p">' + d.p + ' %</span><span class="m"> · ' + kn(d) + '</span>';
  }

  function bars(groups, series, opts) {
    opts = opts || {};
    var h = '<ul class="bars ' + (opts.cls || '') + (opts.mode === 'kn' ? ' kn' : '') + '">';
    groups.forEach(function (g) {
      var i = tips.length;
      tips.push({ t: g.label, rows: g.werte.map(function (d, j) { return { s: series[d.si != null ? d.si : j] || series[0], d: d }; }), mode: opts.mode });
      h += '<li class="grp" tabindex="0" data-tip="' + i + '"><div class="grp-l"><span>' + esc(g.label) + '</span>' + (g.sub ? '<small>' + esc(g.sub) + '</small>' : '') + '</div>';
      g.werte.forEach(function (d, j) {
        var s = series[d.si != null ? d.si : j] || series[0], cls = 'br', w = d.k == null ? d.p : share(d);
        if (d.klein) { cls += ' leer'; w = 0; }
        h += '<div class="' + cls + '"><div class="tr"><i class="' + (w === 0 ? 'z' : '') + '" data-w="' + w.toFixed(2) + '" data-c="' + s.c + '"></i></div>' +
          '<div class="v">' + valText(d, opts.mode) + (d.klein ? '<span class="m"> · n&lt;20</span>' : '') + '</div></div>';
      });
      h += '</li>';
    });
    h += '</ul>';
    if (opts.axis !== false) h += '<div class="axis" aria-hidden="true"><div><span>0 %</span><span>50 %</span><span>100 %</span></div><span></span></div>';
    return h;
  }
  function legend(series) {
    return '<ul class="legend">' + series.map(function (s) { return '<li><span class="sw ' + (s.cls || '') + '" data-c="' + s.c + '"></span>' + esc(s.label) + '</li>'; }).join('') + '</ul>';
  }
  function cell(cls, title, say, body, note, id) {
    return '<article class="cell ' + cls + '"' + (id ? ' id="' + id + '"' : '') + '>' + (title ? '<h3>' + esc(title) + '</h3>' : '') + (say ? '<p class="say">' + txt(say) + '</p>' : '') + body + (note ? '<p class="note">' + note + '</p>' : '') + '</article>';
  }
  function section(id, tag, title, lead, cells) {
    return '<section class="sec" id="' + id + '" aria-labelledby="' + id + '-h"><div class="sec-head"><h2 id="' + id + '-h">' + (tag ? '<span class="tag">' + esc(tag) + '</span>' : '') + esc(title) + '</h2>' +
      (lead ? '<p class="lead">' + txt(lead) + '</p>' : '') + '</div><div class="bento">' + cells.join('') + '</div></section>';
  }
  function tiles(list, cls) {
    return '<ul class="tiles ' + (cls || '') + '">' + list.map(function (t) {
      return '<li class="tile' + (t.klein ? ' klein' : '') + '"><b class="tile-n">' + t.k + '<span> von ' + t.n + '</span></b>' +
        '<span class="tile-p">' + (t.p != null ? t.p + ' %' : 'n&lt;20, nur Anzahl') + '</span><span class="tile-l">' + esc(t.label) + '</span></li>';
    }).join('') + '</ul>';
  }
  function funnel(steps) {
    var top = steps[0].werte[0].k;
    return '<ol class="funnel">' + steps.map(function (s) {
      var d = s.werte[0], w = 100 * d.k / top;
      return '<li><div class="f-l"><span>' + esc(s.label) + '</span></div><div class="f-b"><i data-w="' + w.toFixed(2) + '" data-c="var(--d-ink)"></i></div><div class="v">' + valText(d) + '</div></li>';
    }).join('') + '</ol>';
  }
  function dumbbell(rows, series, keys) {
    var h = '<ul class="dumb">';
    rows.forEach(function (r) {
      var a = r[keys[0]], b = r[keys[1]], pa = share(a), pb = share(b), i = tips.length;
      tips.push({ t: r.label, rows: [{ s: series[0], d: a }, { s: series[1], d: b }] });
      h += '<li class="grp" tabindex="0" data-tip="' + i + '"><div class="grp-l"><span>' + esc(r.label) + '</span></div>' +
        '<div class="db"><div class="db-t"><i class="db-line" data-l="' + Math.min(pa, pb).toFixed(2) + '" data-r="' + Math.max(pa, pb).toFixed(2) + '"></i>' +
        '<i class="db-dot" data-x="' + pa.toFixed(2) + '" data-c="' + series[0].c + '"></i><i class="db-dot sq" data-x="' + pb.toFixed(2) + '" data-c="' + series[1].c + '"></i></div>' +
        '<div class="db-v"><span><i class="sw round" data-c="' + series[0].c + '"></i>' + valText(a) + '</span><span><i class="sw sq" data-c="' + series[1].c + '"></i>' + valText(b) + '</span></div></div></li>';
    });
    return h + '</ul><div class="db db-axis" aria-hidden="true"><div class="axis-in"><span>0 %</span><span>50 %</span><span>100 %</span></div><span></span></div>';
  }
  /* Gestapelter Balken je Zeile (Teile einer Zelle), Segmente mit 2 px Abstand */
  function stack(rows, series) {
    var h = '<ul class="stack">';
    rows.forEach(function (r) {
      var i = tips.length;
      tips.push({ t: r.label, rows: r.werte.map(function (d, j) { return { s: series[j], d: d }; }), mode: 'kn' });
      var klein = r.werte[0].klein;
      h += '<li class="grp" tabindex="0" data-tip="' + i + '"><span class="st-l">' + esc(r.label) + '</span><div class="st-b' + (klein ? ' klein' : '') + '">' +
        (klein ? '' : r.werte.map(function (d, j) { return '<i data-w="' + share(d).toFixed(2) + '" data-c="' + series[j].c + '"></i>'; }).join('')) +
        '</div><span class="v"><span class="p">' + r.werte[0].k + '</span><span class="m"> · ' + r.werte[1].k + ' · ' + r.werte[2].k + ' von ' + r.werte[0].n + '</span></span></li>';
    });
    return h + '</ul>';
  }
  function heatmap(H) {
    var h = '<div class="heat" data-cols="' + H.spalten.length + '" role="table"><div class="hm-row hm-head" role="row"><span role="columnheader"></span>' +
      H.spalten.map(function (s) { return '<span role="columnheader">' + esc(s.label) + '</span>'; }).join('') + '</div>';
    H.zeilen.forEach(function (z) {
      h += '<div class="hm-row" role="row"><span class="hm-l" role="rowheader">' + esc(z.label) + '</span>';
      z.werte.forEach(function (d, j) {
        var i = tips.length, t = Math.min(1, share(d) / 60);
        tips.push({ t: z.label + ' · ' + H.spalten[j].label, rows: [{ s: { label: H.spalten[j].label, c: 'var(--d-heat)' }, d: d }] });
        h += '<span class="hm-c' + (d.klein ? ' klein' : '') + (t > 0.55 && !d.klein ? ' dark' : '') + '" role="cell" tabindex="0" data-tip="' + i + '" data-t="' + t.toFixed(3) + '"><b>' + d.k + '</b><small>von ' + d.n + '</small></span>';
      });
      h += '</div>';
    });
    return h + '</div><div class="hm-scale" aria-hidden="true"><span>0 %</span><i></i><span>60 % und mehr</span><span class="hm-grey"><i></i>n &lt; 20, nur Anzahl</span></div>';
  }
  function table(kopf, rows, cls) {
    return '<div class="tw"><table class="' + (cls || '') + '"><thead><tr>' + kopf.map(function (k) { return '<th scope="col">' + esc(k) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr>' + r.map(function (c, j) { return j ? '<td' + (c.cls ? ' class="' + c.cls + '"' : '') + '>' + (c.h != null ? c.h : esc(c)) + '</td>' : '<th scope="row">' + (c.h != null ? c.h : esc(c)) + '</th>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table></div>';
  }

  function median(a) { var s = a.slice().sort(function (x, y) { return x - y; }), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  var IPA_LAB = { 'Rasche Antwort': [-9, 18, 'end'], 'Erstlösung': [9, -8, 'start'], 'Mensch': [-9, 4, 'end'], 'Abend': [9, -4, 'start'], 'Wochenende': [-9, 14, 'end'],
    'Telefon': [-9, -9, 'end'], 'Standort Schweiz': [-9, 4, 'end'], 'Sprache': [9, 4, 'start'], 'Stand des Anliegens': [9, 4, 'start'], 'Selbsthilfe': [9, 4, 'start'] };
  function ipaChart(P, quadrant) {
    var W = 640, Hh = 420, L = 56, R = 150, T = 18, B = 46, x0 = 30, x1 = 100, y0 = 30, y1 = 100;
    function X(v) { return L + (v - x0) / (x1 - x0) * (W - L - R); }
    function Y(v) { return T + (1 - (v - y0) / (y1 - y0)) * (Hh - T - B); }
    var pts = P.map(function (p) { return { l: p.label, w: share(p.w), e: share(p.e), d: p }; });
    var mx = median(pts.map(function (p) { return p.w; })), my = median(pts.map(function (p) { return p.e; }));
    var q = quadrant.indexOf(', ') > 0 ? quadrant.split(', ') : quadrant.replace(' und ', '\n und ').split('\n'), komma = quadrant.indexOf(', ') > 0;
    var s = '<svg class="ipa" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-labelledby="ipa-t"><title id="ipa-t">Wichtigkeit und Erfüllung je Merkmal</title>';
    s += '<rect class="q" x="' + X(mx) + '" y="' + Y(my) + '" width="' + (X(x1) - X(mx)) + '" height="' + (Y(y0) - Y(my)) + '"/>';
    s += '<text class="qt" x="' + (X(x1) - 8) + '" y="' + (Y(y0) - 24) + '" text-anchor="end">' + esc(cap(q[0])) + (q[1] && komma ? ',' : '') + '</text>' + (q[1] ? '<text class="qt" x="' + (X(x1) - 8) + '" y="' + (Y(y0) - 10) + '" text-anchor="end">' + esc(q[1]) + '</text>' : '');
    [30, 50, 70, 90].forEach(function (v) {
      s += '<line class="gl" x1="' + X(x0) + '" x2="' + X(x1) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text x="' + (L - 8) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + v + ' %</text>';
      s += '<line class="gl" y1="' + Y(y0) + '" y2="' + Y(y1) + '" x1="' + X(v) + '" x2="' + X(v) + '"/><text x="' + X(v) + '" y="' + (Hh - B + 18) + '" text-anchor="middle">' + v + ' %</text>';
    });
    s += '<line class="med" x1="' + X(mx) + '" x2="' + X(mx) + '" y1="' + Y(y0) + '" y2="' + Y(y1) + '"/><line class="med" x1="' + X(x0) + '" x2="' + X(x1) + '" y1="' + Y(my) + '" y2="' + Y(my) + '"/>';
    s += '<text class="axt" x="' + ((X(x0) + X(x1)) / 2) + '" y="' + (Hh - 6) + '" text-anchor="middle">Wichtigkeit</text>';
    s += '<text class="axt" transform="translate(14 ' + ((Y(y0) + Y(y1)) / 2) + ') rotate(-90)" text-anchor="middle">Erfüllung</text>';
    pts.forEach(function (p) {
      var r = 4 + 7 * Math.sqrt(p.d.null.k / 52), o = IPA_LAB[p.l] || [9, 4, 'start'], i = tips.length, hot = p.w > mx && p.e < my;
      tips.push({ t: p.d.nr + ' ' + p.l, rows: [{ s: { label: 'Wichtigkeit', c: 'var(--d-ink)' }, d: p.d.w }, { s: { label: 'Erfüllung', c: 'var(--d-blue)' }, d: p.d.e }, { s: { label: 'kann ich nicht beurteilen', c: 'var(--d-ref)' }, d: p.d.null }] });
      s += '<g class="pt' + (hot ? ' hot' : '') + '" tabindex="0" data-tip="' + i + '"><circle cx="' + X(p.w) + '" cy="' + Y(p.e) + '" r="' + r.toFixed(1) + '"/>' +
        '<text class="pl" x="' + (X(p.w) + o[0] + (o[0] > 0 ? r - 4 : 4 - r)) + '" y="' + (Y(p.e) + o[1]) + '" text-anchor="' + o[2] + '">' + esc(p.d.nr) + '</text></g>';
    });
    s += '</svg>';
    var list = pts.slice().sort(function (a, b) { return (b.w - b.e) - (a.w - a.e); }).map(function (p) { return { label: p.d.nr + ' ' + p.l, w: p.d.w, e: p.d.e }; });
    var lg1 = '<ul class="legend"><li><span class="sw round" data-c="var(--d-ink)"></span>Merkmal</li><li><span class="sw round" data-c="var(--d-orange)"></span>' + esc(cap(quadrant)) + '</li><li><span class="sw line"></span>Median</li></ul>';
    var lg2 = legend([{ label: 'Wichtigkeit', c: 'var(--d-ink)', cls: 'round' }, { label: 'Erfüllung', c: 'var(--d-blue)', cls: 'sq' }]);
    return '<div class="ipa-wrap">' + lg1 + s + '</div><div class="ipa-list">' + lg2 + dumbbell(list, [{ label: 'Wichtigkeit', c: 'var(--d-ink)' }, { label: 'Erfüllung', c: 'var(--d-blue)' }], ['w', 'e']) + '</div>';
  }

  /* Wirkungsnetz wie Abbildung «Wirkungsnetz des Kundendiensts» im Bericht: nur die Grössen und Beziehungen,
     die der Bericht zeigt (im_bericht), in seiner Lage; Kreislaufmarken mit der Nummer aus dem Bericht. Keine Kürzel. */
  function verst(c) { return /^verstärkend/.test(c.art); }
  function netzSvg(N) {
    var S = 6, W = N.bericht_breite * S, Hh = N.bericht_hoehe * S, NW = N.bericht_knoten[0] * S, NH = N.bericht_knoten[1] * S, pos = {};
    var K = N.knoten.filter(function (k) { return k.im_bericht; }), E = N.kanten.filter(function (e) { return e.im_bericht; });
    K.forEach(function (k) { pos[k.id] = { x: k.bx * S, y: k.by * S, k: k }; });
    function clip(a, b) {
      var dx = b.x - a.x, dy = b.y - a.y, hw = NW / 2 + 3, hh = NH / 2 + 3;
      var t = Math.min(dx ? hw / Math.abs(dx) : 1e9, dy ? hh / Math.abs(dy) : 1e9);
      return { x: a.x + dx * t, y: a.y + dy * t };
    }
    function wrap(t) {
      var w = t.split(' '), l = [''];
      w.forEach(function (x) { if ((l[l.length - 1] + ' ' + x).trim().length > 18 && l[l.length - 1]) l.push(x); else l[l.length - 1] = (l[l.length - 1] + ' ' + x).trim(); });
      return l;
    }
    var s = '<svg class="netz" viewBox="-8 -8 ' + (W + 16) + ' ' + (Hh + 16) + '" role="img" aria-labelledby="netz-t netz-d"><title id="netz-t">Wirkungsnetz</title><desc id="netz-d">' + K.length + ' von ' + N.knoten.length + ' Einflussgrössen und ' + E.length + ' Beziehungen, wie im Bericht.</desc>' +
      '<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 1 L10 5 L0 9 z" class="ahp"/></marker>' +
      '<marker id="ah-on" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 1 L10 5 L0 9 z" class="ahp-on"/></marker></defs><g class="edges">';
    E.forEach(function (e) {
      var p = clip(pos[e.von], pos[e.nach]), q = clip(pos[e.nach], pos[e.von]), mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
      s += '<g class="edge ' + e.linie + '" data-e="' + e.von + '>' + e.nach + '"><path d="M' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ' L' + q.x.toFixed(1) + ' ' + q.y.toFixed(1) + '" marker-end="url(#ah)"/>' +
        '<circle cx="' + mx.toFixed(1) + '" cy="' + my.toFixed(1) + '" r="8"/><text class="sg' + (e.zeichen === '≠' ? ' neg' : '') + '" x="' + mx.toFixed(1) + '" y="' + (my + 4).toFixed(1) + '" text-anchor="middle">' + e.zeichen + '</text></g>';
    });
    s += '</g><g class="marks">';
    N.kreise.forEach(function (c) { if (c.nr_bericht && c.bx != null) s += '<g class="mark ' + (verst(c) ? 'rv' : 'bv') + '" data-m="' + c.id + '"><circle cx="' + c.bx * S + '" cy="' + c.by * S + '" r="12"/><text x="' + c.bx * S + '" y="' + (c.by * S + 4) + '" text-anchor="middle">' + c.nr_bericht + '</text></g>'; });
    s += '</g><g class="nodes">';
    K.forEach(function (k) {
      var p = pos[k.id], lines = wrap(k.label);
      s += '<g class="node' + (k.aktiv ? ' hebel' : '') + '" data-k="' + k.id + '"><rect x="' + (p.x - NW / 2) + '" y="' + (p.y - NH / 2) + '" width="' + NW + '" height="' + NH + '" rx="8"/>' +
        lines.map(function (l, j) { return '<text class="kl" x="' + p.x + '" y="' + (p.y + 4 + (j - (lines.length - 1) / 2) * 14).toFixed(1) + '" text-anchor="middle">' + esc(l) + '</text>'; }).join('') + '</g>';
    });
    return s + '</g></svg>';
  }

  var URTEIL = function (u) { return /^stützt/.test(u) ? 'u-st' : /^ergänzt/.test(u) ? 'u-er' : /^widerspricht/.test(u) ? 'u-wi' : /^begrenzt/.test(u) ? 'u-wi' : 'u-sw'; };
  function chip(u) { return '<span class="chip ' + URTEIL(u) + '">' + esc(u) + '</span>'; }
  var C = { ink: 'var(--d-ink)', ref: 'var(--d-ref)', blue: 'var(--d-blue)', blue2: 'var(--d-blue-2)', yuh: 'var(--a-yuh)', zak: 'var(--a-zak)', orange: 'var(--d-orange)' };

  function render(D) {
    var T = D.texte, st = D.stichprobe, k = D.kopf, V = D.vernetzt, KE = V.ke, html = '';
    var ut = T.untertitel, cut = ut.indexOf(' und was sie öffentlich');
    html += '<div class="hero"><h1>' + (cut > 0 ? esc(ut.slice(0, cut)) + ' <span>' + esc(ut.slice(cut + 1)) + '</span>' : esc(ut)) + '</h1>' +
      '<ul class="facts"><li>Befragung <b>3.11.–1.12.2026</b></li><li><b>' + k.n.k + '</b> auswertbare Antworten</li><li>Bewertungsanalyse <b>' + k.bewertungen.k + '</b> Bewertungen</li><li>Service-Momentaufnahmen <b>17.–20.11.2026</b></li></ul>' +
      '<p class="caveat"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M8 7.2v4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><circle cx="8" cy="4.9" r=".9" fill="currentColor"/></svg>' +
      '<span>' + esc(cap(T.repraesentativ)) + '. ' + esc(T.einleitung) + ' ' + esc(T.grenzen) + '</span></p>' +
      '<div class="ke-index"><h2 class="ke-index-h">Sechs Kernerkenntnisse</h2><ol>' + KE.map(function (e) { return '<li><a href="#' + e.id.toLowerCase() + '"><span>' + esc(e.kurz) + '</span></a></li>'; }).join('') + '</ol></div></div>';
    html += '<nav class="toc" aria-label="Abschnitte"><ol>' + [['stichprobe', 'Stichprobe'], ['f1', 'F1 Bekanntheit'], ['f2', 'F2 Erwartungen'], ['f3', 'F3 Service'], ['f4', 'F4 Bewertungen'], ['vernetzt', 'Erkenntnisse'], ['robust', 'Robustheit'], ['swot', 'SWOT'], ['empfehlung', 'Stossrichtungen']]
      .map(function (x) { return '<li><a href="#' + x[0] + '">' + x[1] + '</a></li>'; }).join('') + '</ol></nav>';

    /* Stichprobe */
    var serRef = [{ label: 'Stichprobe', c: C.ink }, { label: 'Grundgesamtheit (BFS)', c: C.ref }];
    var qk = st.quoten_kopf;
    var quota = table(qk, st.quoten.map(function (r) { return [r.label, r.soll, String(r.neo.k), String(r.ohne.k)]; })
      .concat([[{ h: '<b>Summe (total ' + st.total.k + ')</b>' }, '', { h: '<b>' + st.neo_summe.k + '</b>' }, { h: '<b>' + st.ohne_summe.k + '</b>' }], ['davon Yuh-Nutzende', 'mindestens 30', String(st.yuh.k), '–']]), 'quoten');
    html += section('stichprobe', '', 'Stichprobe', T.st_lead, [
      cell('c12', T.st_vgl_titel, T.st_zuerich, legend(serRef) + '<div class="pair"><div><p class="tiles-h">Alter</p>' + bars(st.alter, serRef) + '</div><div><p class="tiles-h">Sprachregion</p>' + bars(st.region, serRef) + '</div></div>',
        notes([T.st_vgl_note, T.st_region_regel])),
      cell('c5', T.st_quoten_titel, T.st_yuh, quota, notes([T.st_quoten_note, T.planwert])),
      cell('c7', T.st_wege_titel, T.st_wege, bars(st.wege.map(function (w) { return { label: w.label, sub: w.mails ? w.gruppe + ' · ' + w.mails.k.toLocaleString('de-CH') + ' Mails' : w.gruppe, werte: w.werte }; }), [{ label: 'Antworten', c: C.ink }], { mode: 'kn', cls: 'slim' }),
        notes([T.st_wege_note, T.st_ruecklauf])),
      cell('c12', T.st_ber_titel, T.st_ber_abgaenge, table(['Schritt', 'ausgeschlossen', 'verbleibend'], [['Gespeicherte Antwortzeilen', '', String(k.gespeichert.k)]].concat(st.bereinigung.map(function (r) { return [r.label, String(r.ausgeschlossen.k), String(r.verbleibend.k)]; })), 'ber'),
        notes([T.st_ber_note, T.st_ber_regel, T.st_ber_durchklicken, T.st_ber_dauer]))
    ]);

    /* F1 */
    var f1 = D.f1, one = [{ label: 'Anteil', c: C.ink }];
    html += section('f1', 'F1', 'Bekanntheit und Mehrwert des Schweizer Kundendiensts', T.f1_lead, [
      cell('c7', T.f1_trichter_titel, T.f1_trichter_say, funnel(f1.trichter), notes([T.f1_h1_note, T.f1_t0])),
      cell('c5', T.f1_ww_titel, T.f1_ww_say, f1.wertwissen.map(function (g) { return '<p class="tiles-h">' + esc(g.titel) + '</p>' + tiles(g.kacheln, 'two'); }).join(''), notes(T.f1_ww_note)),
      cell('c12 soft', T.f1_mw_titel, T.f1_mw_say, bars(f1.mehrwert, one, { cls: 'slim' }), '')
    ]);

    /* F2 */
    var f2 = D.f2, serStd = [{ label: f2.anliegen_serien[0], c: C.blue, cls: 'round' }, { label: f2.anliegen_serien[1], c: C.orange, cls: 'sq' }];
    html += section('f2', 'F2', 'Erwartungen und Erfüllung', T.f2_lead, [
      cell('c12', T.f2_ipa_titel, T.f2_ipa_say, ipaChart(f2.ipa, T.f2_ipa_quadrant), notes([T.f2_ipa_note, T.f2_einl])),
      cell('c6', T.f2_beides_titel, T.f2_beides_say, '<p class="tiles-h">' + esc(T.f2_beides_tiles) + '</p>' + tiles(f2.beides, 'four') + '<p class="tiles-h">' + esc(T.f2_beides_pref) + '</p>' + bars(f2.pref_t15b, one, { mode: 'kn', cls: 'slim' }), notes(T.f2_beides_note)),
      cell('c6', T.f2_anl_titel, T.f2_anl_say, legend(serStd) + dumbbell(f2.anliegen, serStd, ['standard', 'bearbeitung']), notes(T.f2_anl_note)),
      cell('c6', T.f2_t16p_titel, T.f2_t16p_say, bars(f2.t16p, one, { cls: 'slim' }), ''),
      cell('c6 soft', T.f2_verhalten_titel, T.f2_verhalten_say, '', ''),
      cell('c6 soft', T.f2_konto_titel, T.f2_konto_say, '', '')
    ]);

    /* F3 */
    var f3cells = D.f3.zeilen.map(function (z) {
      return '<article class="cell c6 obs"><div class="who"><span class="sw" data-c="' + (z.anbieter === 'Yuh' ? C.yuh : C.zak) + '"></span><h3>' + esc(z.anbieter) + '</h3></div>' +
        '<dl><dt>Ablauf</dt><dd>' + esc(z.ablauf) + '</dd><dt>Eindruck</dt><dd>' + esc(cap(z.eindruck)) + '</dd><dt>Grenze</dt><dd>' + esc(cap(z.grenze)) + '</dd></dl></article>';
    });
    html += section('f3', 'F3', 'Erfahrungen bei den Service-Momentaufnahmen', T.f3_lead, f3cells.concat([
      cell('c12 soft', T.f3_titel, T.f3_ablauf, '<p class="pre">' + txt(T.f3_kontakte) + '</p>', notes([T.f3_einheit + '.', T.f3_grenze, T.f3_note]))
    ]));

    /* F4 */
    var f4 = D.f4;
    var serK = [{ label: f4.kontakt_kd_serien[0], c: C.ink }, { label: f4.kontakt_kd_serien[1], c: C.ref }, { label: f4.kontakt_kd_serien[2], c: 'var(--track)' }];
    var serZ = [{ label: f4.zeit_serien[0], c: C.ref, cls: 'round' }, { label: f4.zeit_serien[1], c: C.ink, cls: 'sq' }];
    var serL = [{ label: f4.lob_serien[0], c: C.ink }, { label: f4.lob_serien[1], c: C.blue }];
    var e33 = table(['Anbieter'].concat(f4.sperrung_serien), f4.sperrung.map(function (r) { return [r.label].concat(r.werte.map(function (d) { return { h: d.k + ' <span class="m">von ' + d.n + '</span>' }; })); }), 'e33');
    html += section('f4', 'F4', 'Themen der öffentlichen Kritik', T.f4_lead, [
      cell('c12', T.f4_heat_titel, T.f4_heat_say, heatmap(f4.heat), notes(T.f4_heat_note)),
      cell('c5', T.f4_gem_titel, T.f4_gem_say, heatmap(f4.heat_gemeinsam), ''),
      cell('c7', T.f4_kontakt_titel, T.f4_kontakt_say, legend(serK) + stack(f4.kontakt_kd, serK), notes(T.f4_kontakt_note)),
      cell('c12', T.f4_e33_titel, T.f4_sperr_say, e33, notes(T.f4_e33_note)),
      cell('c6', T.f4_zeit_titel, '', legend(serZ) + dumbbell(f4.zeit, serZ, ['a', 'b']), notes(T.f4_zeit_note)),
      cell('c6 soft', T.f4_lob_titel, T.f4_lob_say, legend(serL) + bars(f4.lob, serL, { mode: 'kn', cls: 'slim' }), notes(T.f4_lob_note))
    ]);

    /* Vernetzte Erkenntnisse */
    var N = V.netz;
    var loops = '<div class="loops" role="group" aria-label="Kreislauf hervorheben"><button type="button" class="loop-b" aria-pressed="true" data-loop="">Alle Beziehungen</button>' +
      N.kreise.map(function (c) { return '<button type="button" class="loop-b ' + (verst(c) ? 'rv' : 'bv') + '" aria-pressed="false" data-loop="' + c.id + '">' + (c.nr_bericht ? '<b>' + c.nr_bericht + '</b> ' : '') + esc(c.name) + '</button>'; }).join('') + '</div>';
    var netzLegend = '<ul class="legend netz-legend"><li><i class="ln eigen"></i>durchgezogen</li><li><i class="ln gestrichelt"></i>gestrichelt</li><li><i class="ln annahme"></i>gepunktet</li><li><b class="sg-l">+</b> gleichläufig</li><li><b class="sg-l neg">≠</b> gegenläufig</li><li><span class="sw hebel-sw"></span>bewegt viele andere</li></ul>';
    var rollen = '<div class="rollen">' + (T.vn_matrix_titel ? '<h4>' + esc(T.vn_matrix_titel) + '</h4>' : '') + '<ul>' + T.vn_matrix_saetze.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    var kreise = '<details class="more-d"><summary>' + esc(T.vn_kreise_titel) + '</summary><p class="pre">' + esc(T.vn_kreise_text) + '</p>' + table(['Kreislauf', 'Kette', 'Art'], N.kreise.map(function (c) { return [{ h: esc(c.name) + (c.zusatz ? ' <span class="m">(' + esc(c.zusatz) + ')</span>' : '') }, { h: esc(c.kette), cls: 'wrap' }, { h: esc(c.art), cls: 'wrap' }]; }), 'kanten') + '<p class="note">' + esc(T.vn_kreise_note) + '</p></details>';
    var keCards = KE.map(function (e) {
      return '<article class="cell c6 ke" id="' + e.id.toLowerCase() + '"><div class="ke-head"><h3>' + esc(e.kurz) + '</h3></div><p class="ke-satz">' + txt(e.satz) + '</p>' +
        '<dl class="kette">' + e.kette.map(function (x) { return '<div><dt>' + esc(x.methode) + '</dt><dd>' + chip(x.urteil) + (x.text ? ' <span>' + txt(x.text) + '</span>' : '') + '</dd></div>'; }).join('') +
        '</dl><p class="lesart"><span>' + esc(V.e40_kopf[5]) + '</span>' + esc(e.lesart) + '</p></article>';
    });
    var mx = '<div class="mx" role="table"><div class="mx-row mx-head" role="row">' + V.tri_kopf.map(function (h) { return '<span role="columnheader">' + esc(h) + '</span>'; }).join('') + '</div>' +
      KE.map(function (e) {
        return '<div class="mx-row" role="row"><span class="mx-ke" role="rowheader">' + esc(e.kurz) + '</span>' + e.matrix.map(function (m) { return '<span role="cell"><em class="mx-m">' + esc(m.methode) + '</em>' + chip(m.urteil) + '</span>'; }).join('') +
          '<span class="mx-l" role="cell">' + esc(e.matrix_lesart) + '</span></div>';
      }).join('') + '</div>';
    var gb = '<div class="gegen">' + V.gegenbefunde.map(function (g) {
      return '<div class="gegen-i"><h4>' + esc(g.titel) + '</h4><dl class="kette">' + g.zellen.filter(function (c) { return c.text !== 'schweigt'; }).map(function (c) { return '<div><dt>' + esc(c.methode) + '</dt><dd>' + txt(c.text) + '</dd></div>'; }).join('') + '</dl><p class="lesart"><span>' + esc(V.e40_kopf[5]) + '</span>' + esc(g.lesart) + '</p></div>';
    }).join('') + '</div>';
    html += section('vernetzt', '', 'Vernetzte Erkenntnisse', T.vn_lead, [
      cell('c12 netz-cell', T.vn_netz_titel, '', loops + '<p class="loop-info" id="loop-info" aria-live="polite"></p><p class="swipe">Grafik seitlich verschieben</p><div class="netz-wrap">' + netzSvg(N) + '</div>' + netzLegend +
        '<p class="say">' + esc(T.vn_hebel) + '.</p>' + rollen + kreise, notes(T.vn_netz_note))
    ].concat(keCards).concat([
      cell('c12', T.vn_tri_titel, '', mx + gb, notes(T.vn_tri_note))
    ]));

    /* Robustheit */
    var R = D.robust;
    var ng = table(T.rb_ng_kopf, R.nachgewichtung.map(function (r) { return [r.label, { h: '<span class="nw">' + kn(r.roh) + '</span> <span class="m">(' + r.roh.p + ' %)</span>' }, r.wohnkanton.p + ' %'].concat(T.rb_ng_kopf.length > 3 ? [r.sprache.p + ' %'] : []); }), 'ng');
    var kpErkl = '<details class="more-d"><summary>Kappa und PABAK erklärt</summary>' + R.kappa_erklaert.map(function (x) { return '<p class="pre"><b>' + esc(x.titel) + '.</b> ' + txt(x.text) + '</p>'; }).join('') + '</details>';
    var kp = table(T.rb_kappa_kopf, R.kappa.map(function (r) { var low = parseFloat(r.pabak.d.replace(',', '.')) < 0.6; return [r.label, r.gleich.p + ' %', r.kappa.d, { h: r.pabak.d, cls: low ? 'low' : '' }, String(r.n.k)]; }), 'kp');
    html += section('robust', '', 'Robustheit', T.rb_lead, [
      cell('c12', T.rb_ng_titel, T.rb_ng_text, ng, notes(T.rb_ng_note)),
      cell('c12 soft', T.rb_kappa_titel, T.rb_kappa_say, kp + kpErkl, notes(T.rb_kappa_note))
    ]);

    /* SWOT (Kapitel 2.7): Einträge mit Belegstärke und Gewichtung, Matrix mit vier Feldern */
    var SW = D.swot, FELD = { S: 'Stärken', W: 'Schwächen', O: 'Chancen', T: 'Gefahren' }, swRows = [];
    'SWOT'.split('').forEach(function (b) {
      swRows.push([{ h: '<b>' + FELD[b] + '</b>' }, '', '', '']);
      SW.eintraege.filter(function (x) { return x.code[0] === b; }).forEach(function (x) { swRows.push([{ h: '<b>' + esc(x.code) + '</b> ' + esc(x.name) }, { h: txt(x.grund), cls: 'wrap' }, String(x.belegstaerke), String(x.gewicht)]); });
    });
    html += section('swot', '', 'SWOT', T.swot_fazit, [
      cell('c12', T.swot_titel, '', table(SW.kopf, swRows, 'nw'), esc(T.swot_note))
    ].concat(SW.felder.map(function (f) { return cell('c6 soft', f.kurz + ' · ' + f.titel, f.text, '', ''); })));

    /* Stossrichtungen, Ideen und Empfehlung (Kapitel 3, Anhang A6) */
    var EM = D.empfehlung;
    var srCards = EM.stossrichtungen.map(function (r) {
      return '<article class="cell c4 obs"><h3>' + r.nr + ' ' + esc(r.name) + '</h3><dl><dt>Befund</dt><dd>' + txt(r.befund) + '</dd><dt>Hebel im Netz</dt><dd>' + esc(r.hebel) + '</dd><dt>Ideen</dt><dd>' +
        r.ideen.map(function (i) { return i.nr + ' ' + esc(i.titel); }).join('<br>') + '</dd><dt>Risiko</dt><dd>' + txt(r.risiko) + '</dd><dt>Nutzwert</dt><dd>' + esc(r.mittel.d) + ' im Durchschnitt</dd></dl></article>';
    });
    var nwRows = [];
    EM.stossrichtungen.forEach(function (r) {
      nwRows.push([{ h: '<b>' + r.nr + '</b>' }, { h: '<b>' + esc(r.name) + '</b>', cls: 'wrap' }].concat(EM.ideen_kopf.slice(2).map(function () { return ''; })));
      EM.ideen.filter(function (i) { return i.stossrichtung === r.nr; }).forEach(function (i) {
        nwRows.push([String(i.nr), { h: '<b>' + esc(i.titel) + '.</b> ' + esc(i.text), cls: 'wrap' }, i.feld].concat(i.werte.map(function (w) { return String(w.k); })).concat([{ h: '<b>' + esc(i.nutzwert.d) + '</b>' }, i.gleich.d, i.kapazitaet40.d]));
      });
    });
    var krit = '<details class="more-d"><summary>' + esc(T.sr_kriterien_titel) + '</summary>' + table(EM.kriterien_kopf, EM.kriterien.map(function (x) { return [x.kriterium, x.gewicht, { h: esc(x.hoch), cls: 'wrap' }, { h: esc(x.tief), cls: 'wrap' }]; }), 'kanten') + '<p class="note">' + esc(T.sr_kriterien_note) + '</p></details>';
    html += section('empfehlung', '', 'Stossrichtungen und Empfehlung', T.sr_lead, [
      cell('c12 soft', T.sr_titel, T.sr_untertitel, '', notes(T.sr_note))
    ].concat(srCards).concat([
      cell('c12', T.sr_nw_titel, T.sr_bewertung, table(EM.ideen_kopf, nwRows, 'nw') + krit, notes(T.sr_nw_note)),
      cell('c12 soft', 'Empfehlung zur Vertiefung', T.sr_empfehlung, '<p class="pre">' + txt(T.sr_weitere) + '</p>', '')
    ]));


    root.innerHTML = html;
    root.setAttribute('aria-busy', 'false');
    paint(root);
    document.getElementById('stand').textContent = 'Datenstand ' + D.stand.text + ' · Wortlaut und Zahlen aus dem Bericht PA6a, ' + k.n.k + ' auswertbare Antworten, ' + k.bewertungen.k + ' Bewertungen';
    wireTips(); wireToc(); wireLoops(N);
  }

  function paint(el) {
    el.querySelectorAll('[data-w]').forEach(function (i) { i.style.setProperty('--w', i.getAttribute('data-w') + '%'); });
    el.querySelectorAll('[data-c]').forEach(function (i) { i.style.setProperty('--c', i.getAttribute('data-c')); });
    el.querySelectorAll('[data-x]').forEach(function (i) { i.style.setProperty('--x', i.getAttribute('data-x') + '%'); });
    el.querySelectorAll('[data-l]').forEach(function (i) { i.style.setProperty('--l', i.getAttribute('data-l') + '%'); i.style.setProperty('--r', i.getAttribute('data-r') + '%'); });
    el.querySelectorAll('[data-cols]').forEach(function (i) { i.style.setProperty('--cols', i.getAttribute('data-cols')); });
    el.querySelectorAll('[data-t]').forEach(function (i) { i.style.setProperty('--t', i.getAttribute('data-t')); });
  }

  function wireLoops(N) {
    var svg = root.querySelector('.netz'), info = document.getElementById('loop-info');
    if (!svg) return;
    var byId = {}; N.kreise.forEach(function (c) { byId[c.id] = c; });
    root.querySelectorAll('.loop-b').forEach(function (b) {
      b.addEventListener('click', function () {
        root.querySelectorAll('.loop-b').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        var c = byId[b.getAttribute('data-loop')];
        svg.classList.toggle('focus', !!c);
        svg.querySelectorAll('.edge').forEach(function (e) { e.classList.remove('on'); e.querySelector('path').setAttribute('marker-end', 'url(#ah)'); });
        svg.querySelectorAll('.node,.mark').forEach(function (n) { n.classList.remove('on'); });
        if (!c) { info.textContent = ''; return; }
        var p = c.pfad;
        p.forEach(function (kid, i) {
          var e = svg.querySelector('.edge[data-e="' + kid + '>' + p[(i + 1) % p.length] + '"]');
          if (e) { e.classList.add('on'); e.querySelector('path').setAttribute('marker-end', 'url(#ah-on)'); }
          var n = svg.querySelector('.node[data-k="' + kid + '"]'); if (n) n.classList.add('on');
        });
        var m = svg.querySelector('.mark[data-m="' + c.id + '"]'); if (m) m.classList.add('on');
        info.textContent = c.name + (c.zusatz ? ' (' + c.zusatz + ')' : '') + ': ' + c.kette + ' · ' + c.art;
      });
    });
    var m = /^#kreis-([RB]\d)$/.exec(location.hash);
    if (m) { var b = root.querySelector('.loop-b[data-loop="' + m[1] + '"]'); if (b) { b.click(); b.scrollIntoView({ block: 'center' }); } }
  }

  function wireTips() {
    var tip = document.createElement('div');
    tip.className = 'tip'; tip.hidden = true; tip.setAttribute('role', 'tooltip');
    document.body.appendChild(tip);
    function show(g) {
      var t = tips[+g.getAttribute('data-tip')];
      tip.innerHTML = '<div class="t">' + esc(t.t) + '</div>' + t.rows.map(function (r) {
        var d = r.d, val = d.k == null ? d.p + ' %' : (d.p != null && t.mode !== 'kn' ? d.p + ' % · ' : '') + kn(d) + (d.klein ? ' · n < 20' : '');
        return '<div class="row"><span><i class="sw" data-c="' + r.s.c + '"></i>' + esc(r.s.label) + '</span><b>' + esc(val) + '</b></div>';
      }).join('');
      paint(tip); tip.hidden = false;
      var b = g.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
      var x = Math.min(Math.max(8, b.left + window.scrollX + 24), window.scrollX + document.documentElement.clientWidth - tw - 8);
      var y = b.top + window.scrollY - th - 8;
      if (y < window.scrollY + 60) y = b.bottom + window.scrollY + 8;
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
    }
    function hide() { tip.hidden = true; }
    var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    root.querySelectorAll('[data-tip]').forEach(function (g) {
      if (fine) { g.addEventListener('mouseenter', function () { show(g); }); g.addEventListener('mouseleave', hide); }
      g.addEventListener('focus', function () { if (g.matches(':focus-visible')) show(g); });
      g.addEventListener('blur', hide);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
    window.addEventListener('scroll', hide, { passive: true });
  }

  function wireToc() {
    var links = Array.prototype.slice.call(root.querySelectorAll('.toc a'));
    if (!('IntersectionObserver' in window)) return;
    var map = {}; links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) {
          links.forEach(function (a) { a.removeAttribute('aria-current'); });
          var a = map[e.target.id]; if (a) { a.setAttribute('aria-current', 'true'); var ol = a.closest('ol'); ol.scrollLeft = Math.max(0, a.offsetLeft - 16); }
        }
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  fetch('daten.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(render).catch(function (e) {
    root.setAttribute('aria-busy', 'false');
    root.innerHTML = '<p class="fehler">Die Ergebnisse konnten nicht geladen werden. Bitte die Seite neu laden.</p>';
    if (window.console) console.error(e);
  });
})();
