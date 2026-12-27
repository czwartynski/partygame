/* Wykreślanka: ta sama plansza na telewizorze i telefonach, słowa zaznacza się palcem. */
(function () {
  function line(a, b, c, w, o) { return '<line x1="' + (a[0] * 10 + 5) + '" y1="' + (a[1] * 10 + 5) + '" x2="' + (b[0] * 10 + 5.01) + '" y2="' + (b[1] * 10 + 5) + '" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" opacity="' + o + '"/>'; }
  function board(v) { // własny rysunek SVG skaluje się na każdym ekranie
    var s = '', i, S = v.n * 10;
    v.words.forEach(function (w) { if (w.a) s += line(w.a, w.b, w.by ? color(w.by) : '#7c9c98', 8, w.by ? 0.85 : 0.45); });
    for (i = 0; i < v.grid.length; i++) s += '<text x="' + ((i % v.n) * 10 + 5) + '" y="' + (Math.floor(i / v.n) * 10 + 7.4) + '">' + v.grid.charAt(i) + '</text>';
    return '<svg class="wsb" viewBox="0 0 ' + S + ' ' + S + '">' + s + '<g class="wsel"></g></svg>';
  }
  function words(v) { return '<div class="wsw">' + v.words.map(function (w) { return '<span class="' + (w.by ? 'got' : w.secret ? 'sec' : '') + '"' + (w.by ? ' style="background:' + color(w.by) + '"' : '') + '>' + (w.w === null ? '??? (' + w.len + (w.len < 5 ? ' litery)' : ' liter)') : esc(w.w)) + '</span>'; }).join('') + '</div>'; }
  GAMES.wykreslanka = {
    icon: '<svg viewBox="0 0 48 48"><rect x="4" y="4" width="40" height="40" rx="7" fill="currentColor"/><path d="M13 35L35 13" stroke="#ffc233" stroke-width="10" stroke-linecap="round"/><g fill="#fff3d9" font-family="Baloo,sans-serif" font-weight="800" font-size="12"><text x="9" y="17">A</text><text x="20" y="28">H</text><text x="9" y="39">O</text><text x="31" y="17">J</text></g></svg>',
    tv: {
      render: function (el, v, mid) {
        mid.textContent = 'Plansza ' + v.round + ' z ' + v.rounds; var l = v.last;
        el.innerHTML = '<div class="ws"><div class="wsl">' + board(v) + '</div><div class="wsr"><h2>' + esc(v.theme) + '</h2>' + (v.phase === 'play' ? clockHtml(v.clock) : '') + words(v) + '<p class="wsn">' + (v.phase === 'show' ? (v.left ? 'Czas minął! Tych słów nikt nie znalazł: ' + v.left : 'Wszystko znalezione!') : l ? face(l.id) + ' <span>' + nameOf(l.id) + ': ' + (l.secret ? 'tajne słowo ' : '') + esc(l.w) + ', +' + l.n + '</span>' : 'Zaznaczajcie słowa palcem na telefonie') + '</p>' +
          '<ul class="scores">' + v.seats.slice().sort(function (a, b) { return b.score - a.score; }).map(function (s) { return '<li>' + face(s.id) + '<span>' + nameOf(s.id) + '</span><b>' + s.score + '</b></li>'; }).join('') + '</ul></div></div>';
      }
    },
    pad: {
      start: function () { this.sel = null; },
      render: function (el, v, act) {
        var P = GAMES.wykreslanka.pad, old = P.sel;
        el.innerHTML = '<p class="center wst"><b>' + esc(v.theme) + '</b>' + (v.me === null ? '' : ' · ' + v.me + ' pkt') + '</p>' + board(v) + (v.phase === 'play' ? words(v) : '<div class="status">' + (v.round < v.rounds ? 'Zaraz następna plansza' : 'Koniec! Liczymy punkty') + '</div>');
        var z = el.querySelector('.wsb'), g = el.querySelector('.wsel'); if (v.phase !== 'play' || v.me === null) { P.sel = null; return; }
        // Gdy ktoś inny znajdzie słowo w trakcie rysowania, plansza się odświeża, a zaczęta linia zostaje.
        function cell(e) { var r = z.getBoundingClientRect(); return [Math.max(0, Math.min(v.n - 1, Math.floor((e.clientX - r.left) / r.width * v.n))), Math.max(0, Math.min(v.n - 1, Math.floor((e.clientY - r.top) / r.height * v.n)))]; }
        function snap(a, b) { // linia zawsze prosta albo po skosie
          var dx = b[0] - a[0], dy = b[1] - a[1], k = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)), ux = Math.round(Math.cos(k * Math.PI / 4)), uy = Math.round(Math.sin(k * Math.PI / 4)), n = Math.max(Math.abs(dx), Math.abs(dy));
          while (n > 0 && (a[0] + ux * n < 0 || a[0] + ux * n >= v.n || a[1] + uy * n < 0 || a[1] + uy * n >= v.n)) n--; return [a[0] + ux * n, a[1] + uy * n];
        }
        function draw() { var s = P.sel; g.innerHTML = s ? line(s.a, s.b, '#ffc233', 8.6, 0.55) : ''; }
        P.sel = old; draw();
        z.onpointerdown = function (e) { e.preventDefault(); var c = cell(e); P.sel = { a: c, b: c, id: e.pointerId }; draw(); };
        if (!P.bound) { // ruch łapiemy na całej stronie, bo odświeżenie planszy podmienia element pod palcem
          P.bound = true;
          document.addEventListener('pointermove', function (e) { if (P.sel && e.pointerId === P.sel.id && P.mv) P.mv(e); });
          document.addEventListener('pointerup', function (e) { if (P.sel && e.pointerId === P.sel.id && P.up) P.up(e); });
          document.addEventListener('pointercancel', function () { P.sel = null; });
        }
        P.mv = function (e) { if (!z.isConnected) return; P.sel.b = snap(P.sel.a, cell(e)); draw(); };
        P.up = function () { var s = P.sel; P.sel = null; draw(); if (s.a[0] !== s.b[0] || s.a[1] !== s.b[1]) act({ k: 'w', a: s.a, b: s.b }); };
      },
      stop: function () { this.sel = null; }
    }
  };
})();
