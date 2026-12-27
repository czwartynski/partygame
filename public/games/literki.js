/* Słowotwory: plansza z klocków na telewizorze, a na telefonie własne literki do przeciągania. */
(function () {
  var g3 = null, ABC = 'aąbcćdeęfghijklłmnńoóprsśtuwyzźż', PT = ['', 'L×2', 'L×3', 'S×2', 'S×3'];
  function up(l) { return l === '*' ? '★' : l.toUpperCase(); }
  function block(l, v, cls, attr) { return '<i class="lt ' + (l !== l.toLowerCase() || l === '*' ? 'jk ' : '') + (cls || '') + '"' + (attr || '') + '><b>' + esc(up(l)) + '</b>' + (v ? '<u>' + v + '</u>' : '') + '</i>'; }
  /* put: {pole: litera} to klocki położone, ale jeszcze niezatwierdzone. */
  function board(v, put) {
    var h = '', last = {}, i, l; if (v.last) v.last.c.forEach(function (q) { last[q] = 1; });
    for (i = 0; i < v.b.length; i++) { l = v.b[i]; h += '<div class="lc p' + (i === 84 ? 3 : v.prem[i]) + '" data-q="' + i + '">' + (l ? block(l, v.val[l], last[i] ? 'nw' : '', last[i] && v.last.id ? ' style="outline-color:' + color(v.last.id) + '"' : '') : put[i] ? put[i] : '<s>' + (i === 84 ? '★' : PT[v.prem[i]]) + '</s>') + '</div>'; }
    return '<div class="lb">' + h + '</div>';
  }
  function rounds(v) { return v.phase === 'laduje' ? '' : 'Runda ' + v.round + (v.rounds ? ' z ' + v.rounds : '') + ' · w woreczku: ' + v.bag; }
  function letters(n) { return n + ' ' + plural(n, 'punkt', 'punkty', 'punktów'); }

  /* ---------- telefon ---------- */
  var P = { put: {}, order: [], sel: null, drag: null, sw: null, tip: 0, ply: -1, v: null, el: null, act: null, bound: false };
  function mine(id) { return P.v.me.rack.filter(function (t) { return t.id === id; })[0]; }
  function list() { return P.order.filter(function (id) { return P.put[id]; }).map(function (id) { return [id, P.put[id][0], P.put[id][1]]; }); }
  function tryIt() { if (P.v.me.can) P.act({ k: 'try', n: P.v.ply, t: list() }, true); redraw(); }
  function place(id, q) {
    var t = mine(id), k; if (!t || P.v.b[q]) return redraw(); for (k in P.put) if (P.put[k][0] === q && +k !== id) delete P.put[k]; P.sel = null;
    if (t.l !== '*') { P.put[id] = [q, t.l]; return tryIt(); } if (P.put[id]) { P.put[id][0] = q; return tryIt(); }
    var d = document.createElement('div'); d.className = 'lpick'; d.innerHTML = '<h2>Jaka to ma być litera?</h2><div>' + ABC.split('').map(function (c) { return '<button data-l="' + c + '">' + c.toUpperCase() + '</button>'; }).join('') + '</div>'; P.el.appendChild(d);
    d.onclick = function (e) { var l = e.target.getAttribute('data-l'); if (d.parentNode) d.parentNode.removeChild(d); if (l && mine(id) && !P.v.b[q]) { P.put[id] = [q, l]; tryIt(); } else redraw(); };
  }
  function redraw() {
    var v = P.v, m = v.me, el = P.el, put = {}, n = 0, k; if (m) for (k in P.put) { n++; put[P.put[k][0]] = block(mine(+k).l === '*' ? P.put[k][1].toUpperCase() : P.put[k][1], mine(+k).v, 'my', ' data-t="' + k + '"'); }
    el.querySelector('.lbw').innerHTML = board(v, put); if (!m) { el.querySelector('.lrow').innerHTML = el.querySelector('.lbt').innerHTML = el.querySelector('.lms').innerHTML = ''; return; }
    el.querySelector('.lrow').innerHTML = P.order.map(function (id) { var t = mine(id); return P.put[id] ? '<i class="lt no"></i>' : block(t.l, t.v, (P.sel === id ? 'on ' : '') + (P.sw && P.sw[id] ? 'sw' : ''), ' data-t="' + id + '"'); }).join('');
    var p = m.pre, s = '', good = p && p.ok && !(p.bad && p.bad.length); if (P.sw) s = 'Zaznacz literki do wymiany. Tracisz kolejkę.'; else if (!m.can) s = v.phase === 'gra' ? (v.dup ? 'Wysłane! Czekamy na resztę.' : 'Możesz już planować swoje słowo.') : esc(v.news); else if (!n) s = 'Przeciągnij literki na planszę.'; else if (p) s = !p.ok ? esc(p.why) : p.bad && p.bad.length ? 'Nie ma słowa „' + esc(p.bad[0]) + '”.' : '„' + esc(p.w) + '” to ' + letters(p.pts) + (p.bad ? '. Jest w słowniku!' : '. Na pewno istnieje?'); el.querySelector('.lms').className = 'lms' + (n && p && m.can && !P.sw ? (good ? ' ok' : ' no') : ''); el.querySelector('.lms').innerHTML = s;
    var c = 0; if (P.sw) for (k in P.sw) if (P.sw[k]) c++; function b(id, t, off, cls) { return '<button data-b="' + id + '" class="' + (cls || 'alt') + '"' + (off ? ' disabled' : '') + '>' + t + '</button>'; }
    el.querySelector('.lbt').innerHTML = P.sw ? '<div class="row">' + b('swgo', 'Wymień: ' + c, !c, 'big') + b('swno', 'Anuluj') + '</div>' : '<div class="row">' + b('ok', good && n ? 'Zatwierdź · ' + p.pts : 'Zatwierdź', !m.can || !n || !p || !p.ok, 'big') + '</div><div class="row">' + (n ? b('back', 'Zbierz') : b('mix', 'Mieszaj')) + b('hint', 'Pomoc ' + m.hints, !m.can || !m.hints) + (v.dup ? '' : b('swap', 'Wymień', !m.can || !m.swap)) + b('pass', 'Pas', !m.can) + '</div>';
  }
  function press(b) {
    var n = P.v.ply, ids = []; if (b === 'ok') P.act({ k: 'ok', n: n, t: list() }); else if (b === 'back') { P.put = {}; P.sel = null; tryIt(); } else if (b === 'mix') { P.order.sort(function () { return Math.random() - 0.5; }); redraw(); } else if (b === 'hint') P.act({ k: 'hint', n: n }); else if (b === 'swap') { P.put = {}; P.sel = null; P.sw = {}; tryIt(); } else if (b === 'swno') { P.sw = null; redraw(); } else if (b === 'swgo') { for (var k in P.sw) if (P.sw[k]) ids.push(+k); P.sw = null; P.act({ k: 'swap', n: n, ids: ids }); } else if (b === 'pass') { P.put = {}; P.act({ k: 'pass', n: n }); }
  }
  function under(x, y) { var c = document.elementFromPoint(x, y); while (c && !(c.getAttribute && c.getAttribute('data-q'))) c = c.parentNode; return c; }
  function move(e) {
    var d = P.drag; if (!d || e.pointerId !== d.p) return; if (!d.g) { if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) < 9) return; var t = mine(d.id); if (!t) { P.drag = null; return; } d.g = document.createElement('div'); d.g.className = 'lgh'; d.g.innerHTML = block(P.put[d.id] && t.l === '*' ? P.put[d.id][1].toUpperCase() : t.l, t.v); document.body.appendChild(d.g); }
    // Klocek wisi nad palcem, żeby było widać, na które pole spadnie.
    d.g.style.transform = 'translate(' + (e.clientX - 28) + 'px,' + (e.clientY - 84) + 'px)'; var c = under(e.clientX, e.clientY - 48); if (d.c && d.c !== c) d.c.className = d.c.className.replace(' hov', ''); if (c && c !== d.c) c.className += ' hov'; d.c = c;
  }
  function drop(e) {
    var d = P.drag; if (!d || e.pointerId !== d.p) return; P.drag = null; if (d.g) { document.body.removeChild(d.g); var c = e.type === 'pointerup' ? under(e.clientX, e.clientY - 48) : null; if (!mine(d.id)) return redraw(); if (c && !P.v.b[+c.getAttribute('data-q')]) return place(d.id, +c.getAttribute('data-q')); if (P.put[d.id]) { delete P.put[d.id]; return tryIt(); } return redraw(); }
    if (P.put[d.id]) { delete P.put[d.id]; return tryIt(); } P.sel = P.sel === d.id ? null : d.id; redraw();
  }

  GAMES.literki = {
    icon: '<svg viewBox="0 0 48 48"><g transform="rotate(-9 18 26)"><rect x="5" y="17" width="25" height="25" rx="5" fill="#b98545"/><rect x="5" y="13" width="25" height="25" rx="5" fill="#f8e7c4"/><text x="17.5" y="33" text-anchor="middle" font-family="Baloo,sans-serif" font-weight="800" font-size="21" fill="#17414a">A</text></g><g transform="rotate(8 34 18)"><rect x="24" y="9" width="21" height="21" rx="4" fill="#a8432d"/><rect x="24" y="6" width="21" height="21" rx="4" fill="#ffc233"/><text x="34.5" y="23" text-anchor="middle" font-family="Baloo,sans-serif" font-weight="800" font-size="18" fill="#17414a">Ż</text></g></svg>',
    tv: {
      start: function (el) { g3 = null; var d = window.G3 && G3.on(); el.innerHTML = '<div class="lit' + (d ? ' d3' : '') + '"><div class="lbox"></div><div class="lside"></div></div>'; if (d) g3 = G3.letters(el.querySelector('.lbox')); },
      render: function (el, v, mid) {
        mid.textContent = rounds(v); var gh = {}, bx = el.querySelector('.lbox'); v.ghost.forEach(function (x) { gh[x[0]] = block(x[1], v.val[x[1]], 'my'); });
        if (g3) { var go = function () { if (g3) g3.view(v, v.val); }; if (document.fonts && document.fonts.load && !el.fontOk) { el.fontOk = true; document.fonts.load('800 46px Baloo', 'L×2').then(go, go); } else go(); } else bx.innerHTML = board(v, gh) + (v.rack ? '<div class="lrow">' + v.rack.map(function (l) { return block(l, v.val[l]); }).join('') + '</div>' : '');
        var h = ''; if (v.phase === 'laduje') h = '<h2>Literki wstają z woreczka…</h2><p>Wczytuję słownik.</p>'; else if (v.phase === 'blad') h = '<h2>Brak słownika</h2><p>Nie udało się pobrać pliku slowa.bin. Sprawdź, czy jest na hostingu, w tym samym folderze co index.html.</p>';
        else if (v.phase === 'gra') h = (v.dup ? '<h2>Wszyscy układają!</h2>' : '<div class="lnow">' + face(v.turn) + '<h2>' + nameOf(v.turn) + '</h2></div>') + clockHtml(v.clock) + (v.dup ? '<p>Najlepsze słowo trafi na planszę.</p>' : '');
        else h = '<h2>' + (v.last && v.last.w ? '„' + esc(v.last.w) + '”' : v.phase === 'koniec' ? 'Koniec!' : 'Oj!') + '</h2><p class="lnews">' + esc(v.news) + '</p>';
        var words = {}; if (v.all) v.all.forEach(function (a) { words[a.id] = a; });
        el.querySelector('.lside').innerHTML = '<div class="ltop">' + h + '</div><ul class="scores">' + v.seats.slice().sort(function (a, b) { return b.score - a.score; }).map(function (s) { var w = words[s.id]; return '<li class="' + (s.id === v.turn && v.phase === 'gra' ? 'on' : '') + '">' + face(s.id) + '<span>' + nameOf(s.id) + (w ? '<small>' + (w.w ? esc(w.w) + ' +' + w.pts : 'nic') + '</small>' : v.dup && s.sent && v.phase === 'gra' ? '<small>gotowe</small>' : '') + '</span><b>' + s.score + '</b></li>'; }).join('') + '</ul>';
      }
    },
    pad: {
      start: function (el, act) {
        P.put = {}; P.order = []; P.sel = P.drag = P.sw = null; P.tip = 0; P.ply = -1; P.act = act; P.el = el; el.innerHTML = '<div class="lpad"><div class="lst"></div><div class="lbw"></div><div class="lms"></div><div class="lrow"></div><div class="lbt"></div></div>';
        el.firstChild.onpointerdown = function (e) { var t = e.target; while (t && t !== el && !(t.getAttribute && t.getAttribute('data-t'))) t = t.parentNode; if (!t || t === el || !P.v || !P.v.me) return; e.preventDefault(); var id = +t.getAttribute('data-t'); if (P.sw) { P.sw[id] = !P.sw[id]; return redraw(); } if (!P.drag) P.drag = { id: id, x: e.clientX, y: e.clientY, p: e.pointerId }; };
        el.firstChild.onclick = function (e) { var b = e.target.getAttribute && e.target.getAttribute('data-b'); if (b) return press(b); if (P.sel === null || (e.target.getAttribute && e.target.getAttribute('data-t'))) return; var c = e.target; while (c && c !== el && !(c.getAttribute && c.getAttribute('data-q'))) c = c.parentNode; if (c && c !== el) place(P.sel, +c.getAttribute('data-q')); };
        if (!P.bound) { P.bound = true; document.addEventListener('pointermove', move); document.addEventListener('pointerup', drop); document.addEventListener('pointercancel', drop); }
      },
      stop: function () { if (P.drag && P.drag.g) document.body.removeChild(P.drag.g); P.drag = null; },
      render: function (el, v) {
        P.v = v; var m = v.me, st = el.querySelector('.lst'), dirty = false; if (m) {
          var ids = m.rack.map(function (t) { return t.id; }); P.order = P.order.filter(function (i) { return ids.indexOf(i) >= 0; }); ids.forEach(function (i) { if (P.order.indexOf(i) < 0) P.order.push(i); });
          for (var k in P.put) if (ids.indexOf(+k) < 0 || v.b[P.put[k][0]]) { delete P.put[k]; dirty = true; } if (P.sel !== null && ids.indexOf(P.sel) < 0) P.sel = null; if (P.sw && !m.can) P.sw = null; if (v.ply !== P.ply && m.can) { P.ply = v.ply; dirty = dirty || list().length > 0; }
          if (m.tip && m.tip.n !== P.tip) { P.tip = m.tip.n; P.put = {}; m.tip.t.forEach(function (x) { P.put[x[0]] = [x[1], x[2]]; }); dirty = true; }
        } else P.put = {};
        st.className = 'lst' + (m && m.can ? ' mine' : ''); st.innerHTML = '<b>' + (v.phase === 'laduje' ? 'Wczytuję słownik…' : v.phase === 'blad' ? 'Brak pliku slowa.bin na hostingu' : m && m.can ? (v.dup ? 'Układaj!' : 'Twoja kolej!') : v.phase === 'gra' && v.turn ? 'Układa ' + nameOf(v.turn) : 'Patrz na telewizor') + '</b>' + (m ? '<span>' + m.score + ' pkt</span>' : '') + (v.phase === 'gra' ? clockHtml(v.clock) : ''); redraw(); if (dirty && m.can) tryIt();
      }
    }
  };
})();
