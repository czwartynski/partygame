(function () {
  /* Tusze na papierze; ostatni to gumka. */
  var INK = ['#10262b', '#d8351f', '#1c6fc4', '#1f8f4e', '#e09a00', '#8a5a2b', '#fff3d9'];
  var INKN = ['czarny', 'czerwony', 'niebieski', 'zielony', 'żółty', 'brązowy', 'gumka'], WID = [6, 13, 34];
  /* Płótno odtwarza pociągnięcia przysłane przez serwer. */
  function Sheet(cv) {
    var c = cv.getContext('2d'), last = null;
    c.lineCap = c.lineJoin = 'round';
    this.clear = function () { c.fillStyle = INK[6]; c.fillRect(0, 0, 1000, 750); last = null; };
    this.line = function (s, fresh) {
      var p = s.p, i = 0;
      c.strokeStyle = INK[s.c]; c.lineWidth = WID[s.w];
      c.beginPath();
      if (fresh || !last) { c.moveTo(p[0], p[1]); c.lineTo(p[0] + 0.1, p[1]); i = 2; } else c.moveTo(last[0], last[1]);
      for (; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
      c.stroke();
      last = [p[p.length - 2], p[p.length - 1]];
    };
    this.all = function (list) { this.clear(); for (var k = 0; k < list.length; k++) this.line(list[k], true); };
    this.clear();
  }
  function blanks(m) {
    return '<span class="' + (m.length > 26 ? 'tiny' : m.length > 14 ? 'small' : '') + '">' + m.split(' ').map(function (w) {
      return '<span class="wd">' + w.split('').map(function (c) { return /[,.\-]/.test(c) ? '<u>' + c + '</u>' : '<i>' + (c === '_' ? '' : esc(c)) + '</i>'; }).join('') + '</span>';
    }).join(' ') + '</span>';
  }

  var tvSheet = null, padSheet = null, key = '', ink = 0, wid = 0, snap = null, others = null;

  GAMES.kalambury = {
    icon: '<svg viewBox="0 0 48 48"><path fill="currentColor" d="M33 4l11 11-25 25-14 4 4-14z"/><path d="M28 10l10 10" stroke="#fff3d9" stroke-width="3"/><path d="M26 44c6-5 8 2 17-3" fill="none" stroke="#fff3d9" stroke-width="3" stroke-linecap="round"/></svg>',
    tv: {
      start: function (el) {
        el.innerHTML = '<div class="kal"><div class="sheet"><canvas width="1000" height="750"></canvas><div class="cover"></div></div><div class="info2"></div></div>';
        tvSheet = new Sheet(el.querySelector('canvas'));
      },
      rt: function (d) { if (!tvSheet) return; if (d.k === 's') tvSheet.all(d.s); else if (d.k === 'l') tvSheet.line(d, d.n); },
      render: function (el, v, mid) {
        mid.textContent = 'Rysunek ' + v.turn + ' z ' + v.turns;
        var cover = el.querySelector('.cover');
        cover.hidden = v.phase !== 'pick';
        cover.innerHTML = face(v.artist) + '<h2>Rysuje ' + nameOf(v.artist) + '</h2><p>Zgadujcie na głos albo na telefonach</p>';
        el.querySelector('.info2').innerHTML = (v.kind ? '<div class="kind">' + esc(v.kind) + '</div>' : '') + (v.phase === 'reveal' ? '<div class="word' + (v.word.length > 16 ? ' long' : '') + '">' + esc(v.word) + '</div>' : v.mask ? '<div class="blanks">' + blanks(v.mask) + '</div>' : '') +
          '<div style="margin:1rem 0">' + (v.phase === 'draw' ? clockHtml(v.clock) : '') + '</div><ul class="scores">' + v.seats.slice().sort(function (a, b) { return b.score - a.score; }).map(function (s) {
            return '<li class="' + (s.ok ? 'ok' : '') + '">' + face(s.id) + '<span>' + nameOf(s.id) + (s.id === v.artist ? ' (rysuje)' : s.ok ? ' ✓' : '') + '</span><b>' + (s.gain ? '<span class="plus">+' + s.gain + '</span> ' : '') + s.score + '</b></li>';
          }).join('') + '</ul><div class="feed">' + v.feed.slice(-5).map(function (f) {
            return '<p' + (f.ok ? ' class="plus"' : '') + '>' + nameOf(f.id) + ': ' + (f.ok ? 'zgadnięte!' : f.text === null ? 'bardzo blisko…' : esc(f.text)) + '</p>';
          }).join('') + '</div>';
      }
    },
    pad: {
      start: function () { key = ''; padSheet = null; snap = null; },
      rt: function (d) { if (d.k !== 's') return; if (padSheet) padSheet.all(d.s); else snap = d.s; },
      render: function (el, v, act) {
        /* Płótno i pole tekstowe budujemy raz na rundę, żeby nie zgubić kreski ani klawiatury. */
        var k = v.turn + v.phase + v.mine + v.ok;
        if (k === key) { if ($('kmask')) $('kmask').innerHTML = blanks(v.mask); others = v.others; return; }
        key = k; padSheet = null; el.onclick = null; others = v.others;
        if (v.phase === 'reveal') el.innerHTML = '<div class="grow"></div><div class="center"><p class="muted">Hasło</p><h2>' + esc(v.word) + '</h2><div class="status">' + (v.gain ? '+' + v.gain + ' pkt' : v.mine ? 'Nikt nie zgadł' : 'Tym razem bez punktów') + '</div><p class="muted">Razem: ' + v.score + ' pkt</p></div><div class="grow"></div>';
        else if (v.mine && v.phase === 'pick') {
          el.innerHTML = '<h2>Twoja kolej na rysowanie</h2><p class="muted">Wybierz hasło. Nie pokazuj nikomu!</p>' + clockHtml(v.clock) + v.choices.map(function (w, i) { return '<div class="row"><button class="big" data-i="' + i + '"><small>' + esc(v.kinds[i]) + '</small>' + esc(w) + '</button></div>'; }).join('');
          el.onclick = function (e) { var b = e.target.closest('button'); if (b) act({ k: 'word', i: +b.dataset.i }); };
          if (navigator.vibrate) try { navigator.vibrate([60, 60, 60]); } catch (e) { /* nic */ }
        } else if (v.mine) drawPad(el, v, act);
        else if (v.phase === 'pick') el.innerHTML = '<div class="grow"></div><div class="status">Rysuje ' + nameOf(v.artist) + '</div><p class="center muted">Przygotuj się do zgadywania</p><div class="grow"></div>';
        else if (v.ok) el.innerHTML = '<div class="grow"></div><div class="status">Zgadnięte! +' + v.gain + ' pkt</div><p class="center muted">Nie zdradzaj hasła reszcie</p><div class="grow"></div>';
        else {
          el.innerHTML = '<div class="status">' + esc(v.kind) + '</div>' + clockHtml(v.clock) + '<div class="blanks" id="kmask">' + blanks(v.mask) + '</div><form id="kf" autocomplete="off"><input id="kg" maxlength="60" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="Twoja odpowiedź" placeholder="Wpisz, co widzisz"><div class="row"><button class="big">Zgaduję</button></div></form>';
          $('kf').onsubmit = function (e) { e.preventDefault(); var t = $('kg').value.trim(); if (t) act({ k: 'guess', s: t }); $('kg').value = ''; $('kg').focus(); };
        }
      }
    }
  };

  function drawPad(el, v, act) {
    ink = 0; wid = 0;
    el.innerHTML = '<div class="kword"><span class="muted">Rysujesz:</span> <b>' + esc(v.secret) + '</b></div>' + clockHtml(v.clock) + '<canvas id="kc" width="1000" height="750"></canvas><div class="inks">' + INK.map(function (c, i) {
      return '<button data-c="' + i + '" aria-label="' + INKN[i] + '" style="background:' + c + '">' + (i === 6 ? 'gumka' : '') + '</button>';
    }).join('') + '</div><div class="row"><button data-w="1">Cienka kreska</button><button data-u="undo">Cofnij</button><button data-u="clear">Wyczyść</button></div><div class="row"><button class="big" data-hit="1">Odgadli!</button></div><div class="who2" id="kwho" hidden></div>';
    var cv = $('kc'), sh = padSheet = new Sheet(cv), buf = [], fresh = false, on = null, strokes = [], lx = 0, ly = 0;
    if (snap) { sh.all(snap); strokes = snap.slice(); snap = null; }
    var all = sh.all;
    sh.all = function (list) { strokes = list.slice(); all.call(sh, list); }; // powrót po odświeżeniu lub cofnięcie
    function mark() { [].forEach.call(el.querySelectorAll('[data-c]'), function (b) { b.className = +b.dataset.c === ink ? 'on' : ''; }); el.querySelector('[data-w]').textContent = wid ? 'Gruba kreska' : 'Cienka kreska'; }
    mark();
    function width() { return ink === 6 ? 2 : wid; }
    function flush() {
      if (!buf.length) return;
      act({ k: 'line', n: fresh, c: ink, w: width(), p: buf }, true);
      fresh = false; buf = [];
    }
    function add(e, first) {
      var r = cv.getBoundingClientRect(), x = Math.round((e.clientX - r.left) / r.width * 1000), y = Math.round((e.clientY - r.top) / r.height * 750);
      x = Math.max(0, Math.min(1000, x)); y = Math.max(0, Math.min(750, y));
      if (!first && Math.abs(x - lx) + Math.abs(y - ly) < 4) return;
      lx = x; ly = y; buf.push(x, y);
      var s = { c: ink, w: width(), p: [x, y] };
      sh.line(s, first);
      if (first) strokes.push(s); else strokes[strokes.length - 1].p.push(x, y);
      if (buf.length > 200) flush();
    }
    cv.onpointerdown = function (e) { e.preventDefault(); if (on !== null) return; on = e.pointerId; try { cv.setPointerCapture(on); } catch (x) { /* nic */ } flush(); fresh = true; add(e, true); };
    cv.onpointermove = function (e) { if (e.pointerId === on) add(e, false); };
    cv.onpointerup = cv.onpointercancel = function (e) { if (e.pointerId === on) { on = null; flush(); } };
    var iv = setInterval(function () { if (!cv.isConnected) return clearInterval(iv); flush(); }, 60);
    el.onclick = function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      flush();
      var box = $('kwho');
      if (b.dataset.hit) {
        if (!others || !others.length) return toast('Tu zgaduje tylko komputer.');
        box.hidden = false;
        box.innerHTML = '<h2>Kto zgadł?</h2>' + others.map(function (id) { return '<button data-h="' + id + '">' + face(id) + ' ' + nameOf(id) + '</button>'; }).join('') + '<button class="alt" data-h="">Jeszcze nikt</button>';
        return;
      }
      if (b.hasAttribute('data-h')) { box.hidden = true; if (b.dataset.h) act({ k: 'hit', id: b.dataset.h }); return; }
      if (b.dataset.c) ink = +b.dataset.c;
      else if (b.dataset.w) { wid = wid ? 0 : 1; if (ink === 6) ink = 0; }
      else { strokes = b.dataset.u === 'undo' ? strokes.slice(0, -1) : []; all.call(sh, strokes); act({ k: b.dataset.u }); }
      mark();
    };
  }
})();
