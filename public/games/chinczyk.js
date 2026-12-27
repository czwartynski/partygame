(function () {
  var ROAD = [[0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [4, 3], [4, 2], [4, 1], [4, 0], [5, 0]], HOME = [[1, 5], [2, 5], [3, 5], [4, 5]], BASE = [[0.6, 0.6], [2, 0.6], [0.6, 2], [2, 2]];
  /* Obrót o ćwierć planszy (11x11, środek w 5,5). */
  function turn(p, k) { var x = p[0], y = p[1], t; while (k--) { t = x; x = 10 - y; y = t; } return [x, y]; }
  function place(side, i, v) { return v < 0 ? turn(BASE[i], side) : v > 39 ? turn(HOME[v - 40], side) : turn(ROAD[v % 10], (side + Math.floor(v / 10)) % 4); }
  function dieHtml(n) { return '<i class="die d' + n + '">' + [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function () { return '<u></u>'; }).join('') + '</i>'; }

  function Board(host) {
    var el = document.createElement('div'), men = {}, seen = -1, built = '';
    el.className = 'chin'; host.appendChild(el);
    this.el = el;
    function build(v) {
      var col = {}, h = '';
      v.seats.forEach(function (s) { col[s.side] = color(s.id); });
      function dot(p, c, cls) { return '<div class="pt ' + (cls || '') + '" style="left:' + (p[0] + 0.5) / 11 * 100 + '%;top:' + (p[1] + 0.5) / 11 * 100 + '%;' + (c ? 'background:' + c : '') + '"></div>'; }
      for (var k = 0; k < 4; k++) {
        var b = turn([1.3, 1.3], k), c = col[k] || '#b9b09a';
        h += '<div class="yard" style="left:' + (b[0] + 0.5) / 11 * 100 + '%;top:' + (b[1] + 0.5) / 11 * 100 + '%;border-color:' + c + '"></div>';
        ROAD.forEach(function (p, i) { h += dot(turn(p, k), i ? '' : c, i ? '' : 'st'); });
        HOME.forEach(function (p) { h += dot(turn(p, k), c, 'hm'); });
        BASE.forEach(function (p) { h += dot(turn(p, k), c, 'hm'); });
      }
      el.innerHTML = h + '<div class="mid"></div>'; men = {}; seen = -1;
    }
    this.draw = function (v, can) {
      var sig = v.seats.map(function (s) { return s.id + s.side; }).join();
      if (sig !== built) { built = sig; build(v); }
      var L = v.last, walk = L && seen >= 0 && L.n !== seen ? L : null, t0 = 0;
      if (L) seen = L.n; else seen = 0;
      v.seats.forEach(function (s) {
        s.p.forEach(function (at, i) {
          var id = s.side + '_' + i, m = men[id];
          if (!m) { m = men[id] = document.createElement('div'); m.className = 'pawn'; m.style.color = color(s.id); m.setAttribute('data-p', i); m.setAttribute('data-s', s.side); m.innerHTML = '<svg viewBox="0 0 40 52"><ellipse cx="20" cy="46" rx="15" ry="5" fill="rgba(0,0,0,.3)"/><path d="M20 4a9 9 0 0 1 5.5 16C27 30 31 36 34 43c-6 5-22 5-28 0 3-7 7-13 8.5-23A9 9 0 0 1 20 4z" fill="currentColor" stroke="#10262b" stroke-width="2.5"/><circle cx="17" cy="11" r="2.5" fill="rgba(255,255,255,.6)"/></svg>'; el.appendChild(m); }
          function go(p) { m.style.left = (p[0] + 0.5) / 11 * 100 + '%'; m.style.top = (p[1] + 0.5) / 11 * 100 + '%'; m.style.zIndex = 5 + Math.round(p[1]); }
          if (walk && walk.side === s.side && walk.i === i) {
            var q = walk.from < 0 ? 0 : walk.from + 1, k = 0;
            for (; q <= walk.to; q++, k++) (function (u, w) { setTimeout(function () { go(place(s.side, i, u)); }, w * 170); })(q, k);
            t0 = k * 170;
          } else if (walk && walk.hit && walk.hit.side === s.side && walk.hit.i === i) setTimeout(function () { go(place(s.side, i, -1)); }, (walk.from < 0 ? 1 : walk.to - walk.from) * 170 + 60);
          else go(place(s.side, i, at));
          m.className = 'pawn' + (can && can.side === s.side && can.list.indexOf(i) >= 0 ? ' can' : '');
        });
      });
    };
  }
  var tb = null, pb = null, rolled = -1;
  function shake(el, v) { if (v.phase === 'roll' || rolled === v.n) return; if (v.phase === 'move') { rolled = v.n; el.className += ' rolling'; } }
  GAMES.chinczyk = {
    icon: '<svg viewBox="0 0 48 48"><path fill="currentColor" d="M24 4a10 10 0 0 1 6 18c1 9 6 14 9 21H9c3-7 8-12 9-21a10 10 0 0 1 6-18z"/><circle cx="21" cy="11" r="3" fill="#fff3d9"/></svg>',
    tv: {
      start: function (el) { el.innerHTML = '<div class="szach"><div class="ram"></div><div class="obok"></div></div>'; tb = new Board(el.querySelector('.ram')); rolled = -1; },
      render: function (el, v, mid) {
        var s = v.seats.filter(function (x) { return x.id === v.cur; })[0];
        tb.draw(v, v.phase === 'move' && s ? { side: s.side, list: v.moves } : null);
        mid.textContent = v.phase === 'roll' ? 'Rzuca ' + People.get(v.cur).name + (v.tries > 1 ? ' (próby: ' + v.tries + ')' : '') : v.phase === 'move' && !v.moves.length ? 'Brak ruchu' : '';
        el.querySelector('.obok').innerHTML = '<div class="dbox">' + (v.dice ? dieHtml(v.dice) : dieHtml(6)) + '</div>' + v.seats.map(function (x) {
          return '<section class="' + (x.id === v.cur ? 'on' : '') + '">' + face(x.id) + '<div><strong>' + nameOf(x.id) + '</strong><small>' + (x.place ? x.place + '. miejsce' : 'w domku: ' + x.p.filter(function (q) { return q > 39; }).length + ' z 4') + '</small></div></section>';
        }).join('');
        shake(el.querySelector('.die'), v);
      }
    },
    pad: {
      start: function () { pb = null; rolled = -1; },
      render: function (el, v, act) {
        if (!pb) { el.innerHTML = '<div class="status" id="cst"></div><div id="cbd"></div><div class="center" id="cbt"></div>'; pb = new Board($('cbd')); pb.el.onclick = function (e) { var m = e.target.closest('.can'); if (m) act({ k: 'm', i: +m.getAttribute('data-p') }); }; }
        var s = v.seats.filter(function (x) { return x.id === v.cur; })[0];
        pb.draw(v, v.mine && v.phase === 'move' && s ? { side: s.side, list: v.moves } : null);
        $('cst').innerHTML = !v.mine ? (v.playing ? '' : 'Kibicujesz. ') + 'Kolej: ' + nameOf(v.cur) : v.phase === 'roll' ? 'Twoja kolej!' : v.phase === 'move' ? (v.moves.length ? 'Dotknij pionka' : 'Brak ruchu') : 'Idzie pionek…';
        $('cbt').innerHTML = v.mine && v.phase === 'roll' ? '<div class="row"><button class="big" id="crl">Rzuć kostką' + (v.tries > 1 ? ' (próby: ' + v.tries + ')' : '') + '</button></div>' : '<div class="pdie">' + (v.dice ? dieHtml(v.dice) : '') + '</div>';
        if ($('crl')) $('crl').onclick = function () { act({ k: 'roll' }); };
        else if (el.querySelector('.die')) shake(el.querySelector('.die'), v);
      }
    }
  };
})();
