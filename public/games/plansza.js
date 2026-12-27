(function () {
  /* Figury rysowane w kwadracie 45x45; kolory ustawia CSS. */
  var P = {
    p: '<path d="M22.5 9a5 5 0 0 0-3.3 8.700c-3 1.6-4.7 4.5-4.7 7.8 0 1.9.7 3.7 1.8 5-3 1.2-6.8 4.8-6.8 9h26c0-4.2-3.8-7.8-6.8-9a7.8 7.8 0 0 0 1.8-5c0-3.3-1.7-6.2-4.7-7.800A5 5 0 0 0 22.5 9z"/>',
    r: '<path d="M10 39.500h25v-4l-3.5-2.500V18.500L34.5 15V8.500h-5V11h-4V8.500h-6V11h-4V8.500h-5V15l3 3.500V33L10 35.500z"/><path class="in" d="M14 18.500h17M14 32.500h17"/>',
    n: '<path d="M20 9.500l1.5-3 3 3.500C32 12.5 36 21 35.5 39.500H14c0-8 8-10.5 7.5-17-2 1.5-3.5 3.5-6.5 4l-2.5 3-3.5-1.5-1-4 6-8.500c0-3 2.5-5 6-6z"/><circle class="dot" cx="19.5" cy="15.5" r="1.5"/>',
    b: '<path d="M22.5 5.500a3 3 0 0 0-1.6 5.500c-3.9 3.2-7.9 7.5-7.9 12.5 0 3 1.5 5.5 3.5 7l-1 3.500c-3 1.5-5.5 2-7.5 3l1.5 2.500h26l1.5-2.500c-2-1-4.5-1.5-7.5-3l-1-3.500c2-1.5 3.5-4 3.5-7 0-5-4-9.3-7.9-12.500a3 3 0 0 0-1.6-5.500z"/><path class="in" d="M16.5 30.500h12M22.5 16v8M18.5 20h8"/>',
    q: '<path d="M8 11.500a2.5 2.5 0 1 0 0 .1L12.5 27l-1 5 .5 7.500h21l.5-7.5-1-5L37 11.5 29 22 28.5 8.5 22.5 21l-6-12.500L16 22z"/><circle cx="7" cy="11" r="2.5"/><circle cx="16.5" cy="7.5" r="2.5"/><circle cx="28.5" cy="7.5" r="2.5"/><circle cx="38" cy="11" r="2.5"/><path class="in" d="M12.5 27.500c6-2 14-2 20 0M12 33.500c6-1.5 15-1.5 21 0"/>',
    k: '<path d="M21 4h3v3h3v3h-3v3.500c1.5.5 2.5 2 3 3.5 5-3 12-1 12 5 0 4-4 7-6 10l.5 7.500h-22L12 32c-2-3-6-6-6-10 0-6 7-8 12-5 .5-1.5 1.5-3 3-3.500V10h-3V7h3z"/><path class="in" d="M12 32.500c6-2.5 15-2.5 21 0M22.5 17v12"/>'
  };
  function pieceHtml(p, dame) {
    var w = p < 'a' || (dame && p === 'w');
    if (dame) return '<i class="pw ' + (p === 'w' || p === 'W' ? 'w' : 'b') + '">' + (p === 'W' || p === 'B' ? '<svg viewBox="0 0 45 45"><path d="M8 32l-3-17 9 7 8.5-12 8.5 12 9-7-3 17z"/></svg>' : '') + '</i>';
    return '<svg class="fig ' + (w ? 'w' : 'b') + '" viewBox="0 0 45 45">' + P[p.toLowerCase()] + '</svg>';
  }

  /* Plansza, która pamięta figury, żeby ruchy były płynne. */
  function Board(host, dame, flip) {
    var el = document.createElement('div'), sq = [], men = [], n = -1;
    el.className = 'deska';
    for (var i = 0; i < 64; i++) { var d = document.createElement('div'), k = flip ? 63 - i : i; d.className = 'sq' + ((k % 8 + (k >> 3)) % 2 ? ' dark' : ''); d.setAttribute('data-q', k); sq[k] = d; el.appendChild(d); d.innerHTML = (i % 8 === 0 ? '<small>' + (8 - (k >> 3)) + '</small>' : '') + (i > 55 ? '<small class="f">' + 'abcdefgh'[k % 8] + '</small>' : ''); }
    host.appendChild(el);
    function put(m, q) { if (flip) q = 63 - q; m.style.transform = 'translate(' + (q % 8) * 100 + '%,' + (q >> 3) * 100 + '%)'; }
    function shift(f, t) { if (men[f]) { men[t] = men[f]; men[f] = null; put(men[t], t); men[t].className += ' go'; } }
    this.el = el;
    this.draw = function (v) {
      var L = v.last, i;
      if (L && L.n === n + 1) {
        L.x.forEach(function (x) { if (x !== L.t && men[x]) { var m = men[x]; men[x] = null; m.className += ' out'; setTimeout(function () { if (m.parentNode) el.removeChild(m); }, 320); } });
        if (men[L.t] && L.t !== L.f) { el.removeChild(men[L.t]); men[L.t] = null; }
        if (L.path.length > 1) { var mv = men[L.f]; men[L.f] = null; men[L.t] = mv; L.path.forEach(function (q, j) { setTimeout(function () { if (mv) put(mv, q); }, j * 240); }); } else shift(L.f, L.t);
        if (L.rook) shift(L.rook[0], L.rook[1]);
      }
      n = v.ply;
      for (i = 0; i < 64; i++) {
        var p = v.b[i];
        if (p === '.') { if (men[i]) { el.removeChild(men[i]); men[i] = null; } } else if (!men[i] || men[i].p !== p) {
          if (!men[i]) { men[i] = document.createElement('div'); men[i].className = 'man'; put(men[i], i); el.appendChild(men[i]); }
          men[i].innerHTML = pieceHtml(p, dame); men[i].p = p;
        }
        var king = v.check && p === (v.turn ? 'k' : 'K');
        sq[i].className = sq[i].className.replace(/ (last|chk|sel|can|hit)/g, '') + (L && (L.f === i || L.t === i) ? ' last' : '') + (king ? ' chk' : '');
      }
    };
    this.mark = function (from, list) { sq.forEach(function (s) { s.className = s.className.replace(/ (sel|can|hit)/g, ''); }); if (from >= 0) sq[from].className += ' sel'; list.forEach(function (q) { sq[q].className += men[q] ? ' hit' : ' can'; }); };
  }
  function status(v, dame) {
    var r = v.res;
    if (r) return r.win === null ? 'Remis: ' + r.why : 'Wygrywa ' + nameOf(r.win === 0 ? v.ids[0] : v.ids[1]) + '! ' + r.why.charAt(0).toUpperCase() + r.why.slice(1);
    return (v.check ? 'Szach! ' : '') + 'Ruch: ' + nameOf(v.ids[v.turn]);
  }
  function mins(ms) { var s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }

  function make(id, dame, icon) {
    var bd = null, pd = null, view = null, sel = -1, tick = null;
    function clocks(root) {
      clearInterval(tick);
      if (!view.left) return;
      var at = Date.now(), v = view;
      function show() { [0, 1].forEach(function (i) { var e = root.querySelector('[data-t="' + i + '"]'); if (e) e.textContent = mins(Math.max(0, v.left[i] - (v.turn === i && v.clock ? v.left[i] - v.clock.left + Date.now() - at : 0))); }); }
      show(); if (!v.res) tick = setInterval(function () { if (!root.isConnected) return clearInterval(tick); show(); }, 250);
    }
    GAMES[id] = {
      icon: icon,
      tv: {
        start: function (el) { el.innerHTML = '<div class="szach"><div class="ram"></div><div class="obok"></div></div>'; bd = new Board(el.querySelector('.ram'), dame, false); },
        render: function (el, v, mid) {
          view = v; bd.draw(v);
          mid.textContent = v.ply ? 'Ruch ' + Math.ceil(v.ply / 2) : 'Zaczynają białe';
          el.querySelector('.obok').innerHTML = [1, 0].map(function (i) {
            var got = v.taken.split('').filter(function (p) { var w = dame ? (p === 'w' || p === 'W') : p < 'a'; return w === (i === 1); });
            return '<section class="' + (v.turn === i && !v.res ? 'on' : '') + '">' + face(v.ids[i]) + '<div><strong>' + nameOf(v.ids[i]) + '</strong><small>' + (i ? 'czarne' : 'białe') + '</small></div>' + (v.left ? '<b data-t="' + i + '"></b>' : '') + '<p>' + got.map(function (p) { return '<span>' + pieceHtml(p, dame) + '</span>'; }).join('') + '</p></section>';
          }).join('<h2>' + status(v, dame) + '</h2>');
          clocks(el);
        }
      },
      pad: {
        start: function () { pd = null; sel = -1; },
        render: function (el, v, act) {
          view = v;
          if (!pd) {
            el.innerHTML = '<div class="status" id="pst"></div><div id="pbd"></div><div id="pbt"></div>';
            pd = new Board($('pbd'), dame, v.me === 1);
            pd.el.onclick = function (e) {
              var d = e.target.closest('[data-q]');
              if (d) tap(+d.getAttribute('data-q'));
            };
          }
          function to(q) { return view.moves.map(function (m, i) { return { f: m[0], t: m[1], p: m[2], i: i }; }).filter(function (m) { return m.f === q; }); }
          function tap(q) {
            var hit = sel >= 0 ? to(sel).filter(function (m) { return m.t === q; }) : [];
            if (hit.length) {
              var go = function (m) { act({ k: 'm', i: m.i, n: view.ply }); sel = -1; pd.mark(-1, []); $('pbt').innerHTML = ''; };
              if (hit.length > 1 && hit[0].p) {
                $('pbt').innerHTML = '<p class="center">Zamień pionka na:</p><div class="row promo">' + hit.map(function (m, j) { return '<button data-j="' + j + '">' + pieceHtml(view.me ? m.p : m.p.toUpperCase()) + '</button>'; }).join('') + '</div>';
                $('pbt').onclick = function (e) { var b = e.target.closest('[data-j]'); if (b) go(hit[+b.getAttribute('data-j')]); };
              } else go(hit[0]);
              return;
            }
            var l = to(q);
            sel = l.length ? q : -1;
            pd.mark(sel, l.map(function (m) { return m.t; }));
          }
          sel = -1; pd.draw(v); pd.mark(-1, []);
          var my = v.moves.length > 0;
          $('pst').innerHTML = v.res || v.me < 0 ? status(v, dame) : my ? (v.check ? 'Szach! ' : '') + 'Twój ruch (' + (v.me ? 'czarne' : 'białe') + ')' : 'Myśli ' + nameOf(v.ids[v.turn]);
          if (my && !v.res && dame) { var froms = {}; v.moves.forEach(function (m) { froms[m[0]] = 1; }); if (Object.keys(froms).length < 4) pd.mark(-1, Object.keys(froms).map(Number)); }
          $('pbt').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.x === 'draw') act({ k: 'draw' }); else if (b.dataset.x === 'giveup') { if (b.dataset.sure) act({ k: 'giveup' }); else { b.dataset.sure = 1; b.textContent = 'Na pewno?'; } } };
          $('pbt').innerHTML = (v.left ? '<p class="center">Ty <b data-t="' + Math.max(0, v.me) + '"></b> · przeciwnik <b data-t="' + (v.me === 1 ? 0 : 1) + '"></b></p>' : '') + (v.me >= 0 && !v.res ? '<div class="row two"><button class="alt" data-x="draw">' + (v.draw ? 'Zgoda na remis' : 'Zaproponuj remis') + '</button><button class="alt" data-x="giveup">Poddaj się</button></div>' : '');
          clocks(el);
        }
      }
    };
  }
  make('szachy', false, '<svg viewBox="0 0 48 48"><g fill="currentColor" transform="translate(1.5 1)">' + P.n.replace('class="dot"', 'fill="#fff3d9"') + '</g></svg>');
  make('warcaby', true, '<svg viewBox="0 0 48 48"><circle cx="19" cy="28" r="15" fill="currentColor"/><circle cx="29" cy="20" r="15" fill="#fff3d9"/><circle cx="29" cy="20" r="9" fill="none" stroke="currentColor" stroke-width="3"/></svg>');
})();
