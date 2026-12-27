(function () {
  var st = null, shown = null, lastView = null, lastRoom = '';

  function fit() { document.documentElement.style.fontSize = Math.min(innerWidth / 100, innerHeight / 56.25) + 'px'; }
  fit();
  addEventListener('resize', fit);

  /* ---- dźwięki ---- */
  var ac = null;
  function wake() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; } }
  addEventListener('click', wake);
  addEventListener('keydown', wake);
  function tone(f, at, len, type, vol, to) {
    var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol || 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g); g.connect(ac.destination);
    o.start(t); o.stop(t + len);
  }
  var SFX = {
    join: [[523, 0, 0.15], [784, 0.1, 0.25]], card: [[900, 0, 0.05, 'square', 0.04, 300]], chip: [[1400, 0, 0.06], [1800, 0.05, 0.08]],
    check: [[200, 0, 0.07], [200, 0.1, 0.07]], fold: [[300, 0, 0.15, 'sine', 0.1, 150]], coins: [[1050, 0, 0.1], [1320, 0.08, 0.1], [1760, 0.16, 0.25]],
    bust: [[260, 0, 0.35, 'sawtooth', 0.07, 90]], splash: [[500, 0, 0.3, 'sine', 0.12, 120]], boom: [[160, 0, 0.45, 'square', 0.14, 40]],
    sunk: [[160, 0, 0.5, 'square', 0.14, 35], [392, 0.35, 0.12], [523, 0.47, 0.25]],
    ready: [[440, 0, 0.12], [440, 0.25, 0.12]], go: [[880, 0, 0.35]],
    win: [[523, 0, 0.18], [659, 0.15, 0.18], [784, 0.3, 0.18], [1047, 0.45, 0.6]]
  };
  function sfx(n) { if (ac && ac.state === 'running' && SFX[n]) SFX[n].forEach(function (a) { tone.apply(null, a); }); }

  /* ---- pokój: całą grę prowadzi ta przeglądarka ---- */
  var saved = {}, pending = null, room, net;
  try { saved = JSON.parse(localStorage.getItem('pokoj') || '{}'); } catch (e) { /* prywatny tryb */ }
  function store() { try { localStorage.setItem('pokoj', JSON.stringify(saved)); } catch (e) { /* bez zapisu */ } }
  if (!saved.code || !saved.key) saved = { code: Silnik.newCode(), key: Silnik.token() };
  var screen = { readyState: 1, close: function () {}, send: function (s) { var m = JSON.parse(s); setTimeout(function () { receive(m); }, 0); } };
  var link = { send: function (m) { room.message(screen, m); } };

  function receive(m) {
    if (m.t === 'state') { st = m; People.set(m.players); draw(); }
    else if (m.t === 'rt') { if (shown && GAMES[shown].tv.rt) GAMES[shown].tv.rt(m.d); else pending = m.d; }
    else if (m.t === 'ev') sfx(m.n);
    else if (m.t === 'toast' || m.t === 'err') toast(m.m);
  }
  function openRoom() {
    room = new Silnik.Room(saved.code);
    if (saved.room) room.restore(saved.room);
    var before = '';
    room.onChange = function () { var s = JSON.stringify(room.save()); if (s !== before) { before = s; saved.room = room.save(); store(); } };
    store();
    var url = location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '') + 'graj.html#' + saved.code, svg = Silnik.qrSvg(url);
    $('qr').innerHTML = $('miniqr').innerHTML = svg;
    $('url').textContent = url.replace(/^https?:\/\//, '').replace(/#.*/, '');
    $('code').textContent = $('code2').textContent = saved.code;
    room.attachTv(screen);
    net = new HostNet(saved.code, saved.key, {
      client: function (ws) { ws.onmessage = function (e) { onPhone(ws, e.data); }; ws.onclose = function () { if (ws.room) ws.room.disconnect(ws); }; },
      online: function (ok) { $('lost').hidden = ok; },
      taken: function () { net.stop(); saved = { code: Silnik.newCode(), key: Silnik.token(), noc: saved.noc }; openRoom(); theme(); },
      broken: function () { $('lost').hidden = false; $('lost').textContent = 'Nie działa plik sygnal.php. Sprawdź, czy został wgrany i czy hosting obsługuje PHP.'; }
    });
  }
  function onPhone(ws, raw) {
    if (raw.length > 8192) return;
    var m;
    try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m !== 'object') return;
    // Błąd jednego telefonu nie może zatrzymać gry reszcie.
    try { if (m.t === 'join') { if (!ws.room) room.join(ws, m); } else if (ws.room) room.message(ws, m); } catch (e) { console.error(e); }
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-c]') : null;
    if (b) link.send({ t: 'cmd', c: b.getAttribute('data-c'), game: b.getAttribute('data-g'), k: b.getAttribute('data-k'), i: +b.getAttribute('data-i') });
  });

  /* Pilot: strzałki wybierają najbliższy przycisk w danym kierunku. */
  addEventListener('keydown', function (e) {
    var dir = { 37: [-1, 0], 38: [0, -1], 39: [1, 0], 40: [0, 1] }[e.keyCode];
    if (!dir) return;
    var all = [].slice.call(document.querySelectorAll('button')).filter(function (b) { return b.offsetParent; });
    if (!$('over').hidden) all = all.filter(function (b) { return $('over').contains(b); });
    if (!all.length) return;
    e.preventDefault();
    var cur = document.activeElement;
    if (all.indexOf(cur) < 0) return (all.filter(function (b) { return b.hasAttribute('data-g'); })[0] || all[0]).focus();
    var r = cur.getBoundingClientRect(), best = null, bd = 1e9;
    all.forEach(function (b) {
      if (b === cur) return;
      var q = b.getBoundingClientRect(), dx = (q.left + q.right - r.left - r.right) / 2, dy = (q.top + q.bottom - r.top - r.bottom) / 2;
      var along = dx * dir[0] + dy * dir[1], side = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]);
      if (along > 5 && along + side * 2 < bd) { bd = along + side * 2; best = b; }
    });
    if (best) best.focus();
  });

  /* ---- rysowanie ---- */
  function draw() {
    $('lobby').hidden = !!st.game || !!st.setup;
    drawSetup();
    $('play').hidden = !st.game;
    if (!st.game) { shown = null; lastView = null; return st.setup || drawLobby(); }
    var g = GAMES[st.game], el = $('game');
    if (shown !== st.game) {
      shown = st.game; lastView = null; seenCards = {};
      el.innerHTML = ''; $('mid').innerHTML = '';
      $('title').textContent = st.games.filter(function (x) { return x.id === st.game; })[0].name;
      if (g.tv.start) g.tv.start(el);
      if (pending && g.tv.rt) g.tv.rt(pending);
    }
    pending = null;
    if (!lastView || !sameView(lastView, st.view)) { g.tv.render(el, st.view, $('mid')); lastView = st.view; }
    drawOver();
  }

  var lastSetup = '';
  function drawSetup() {
    var s = st.game ? null : st.setup, el = $('setup'), sig = s ? JSON.stringify([s, st.host, st.players]) : '';
    el.hidden = !s;
    if (sig === lastSetup) return;
    var f = document.activeElement, keep = f && el.contains(f) ? f.getAttribute('data-c') + f.getAttribute('data-k') + f.getAttribute('data-i') : 'gonullnull';
    lastSetup = sig;
    if (!s) return void (el.innerHTML = '');
    var g = st.games.filter(function (x) { return x.id === s.game; })[0];
    el.innerHTML = '<div class="shead">' + GAMES[g.id].icon + '<div><h1>' + esc(g.name) + '</h1><p>' + esc(g.tag) + '</p></div><div class="crew">' + st.players.map(function (p) { return face(p.id); }).join('') + '</div></div><div class="rules">' + ['O co chodzi', 'Jak grać', 'Kto wygrywa'].map(function (t, i) {
      return '<section><h3>' + t + '</h3><p>' + esc(s.rules[i]) + '</p></section>';
    }).join('') + '</div>' + (s.opts.length ? '<div class="opts' + (s.opts.some(function (o) { return o.multi; }) ? ' many' : '') + '">' + optRows(s, function (k, i, t, on) { return '<button class="' + (on ? 'on' : '') + '" data-c="opt" data-k="' + k + '" data-i="' + i + '">' + esc(t) + '</button>'; }).map(function (r) {
      return '<div><h3>' + esc(r[0]) + '</h3>' + r[1] + '</div>';
    }).join('') + '</div>' : '') + '<div class="sgo"><button class="main" data-c="go">Start</button><button data-c="back">Inna gra</button><span>' + (st.host ? 'Ustawia i startuje ' + nameOf(st.host) + ' na telefonie albo pilot.' : 'Zeskanujcie kod QR telefonem.') + '</span></div>';
    [].forEach.call(el.querySelectorAll('button'), function (b) { if (b.getAttribute('data-c') + b.getAttribute('data-k') + b.getAttribute('data-i') === keep) b.focus(); });
  }

  function drawLobby() {
    var sig = JSON.stringify([st.players, st.host]);
    if (sig !== lastRoom) {
      lastRoom = sig;
      var h = st.players.map(function (p) {
        var sub = p.bot ? 'komputer' : !p.on ? 'telefon uśpiony' : p.id === st.host ? 'prowadzi' : 'gotowy telefon';
        return '<div class="person' + (p.on ? '' : ' off') + '" style="' + (drawn[p.id] ? 'animation:none' : '') + '">' + face(p.id) + '<strong>' + esc(p.name) + '</strong><small>' + (p.trophies ? '🏆 ' + p.trophies + ' · ' : '') + sub + '</small></div>';
      });
      drawn = {};
      st.players.forEach(function (p) { drawn[p.id] = 1; });
      while (h.length < 8) h.push('<div class="person empty">wolne miejsce</div>');
      $('people').innerHTML = h.join('');
    }
    var humans = st.players.filter(function (p) { return !p.bot; }).length;
    $('hint').textContent = humans ? 'Grę wybiera telefon prowadzącego albo pilot.' : 'Nikogo w pobliżu? Zagraj z komputerem.';
    if (!$('tiles').children.length) $('tiles').innerHTML = groups(st.games).map(function (g) {
      return '<section><h3>' + esc(g.name) + '</h3>' + g.list.map(function (x) {
        return '<button class="tile" data-c="start" data-g="' + x.id + '">' + GAMES[x.id].icon + '<strong>' + esc(x.name) + '</strong></button>';
      }).join('') + '</section>';
    }).join('');
  }
  var drawn = {};

  function drawOver() {
    var o = $('over'), was = o.hidden;
    o.hidden = !st.over;
    if (!st.over || !was) return;
    var r = st.over.ranking;
    o.innerHTML = (r.length ? face(r[0].id) + '<h2>' + (st.over.title ? esc(st.over.title) : 'Wygrywa ' + nameOf(r[0].id) + '!') + '</h2>' : '<h2>Koniec gry</h2>') + '<ol>' + r.map(function (x, i) {
      return '<li class="' + (i && !x.win ? '' : 'first') + '"><span>' + (st.over.title ? '' : (i + 1) + '. ') + nameOf(x.id) + '</span><span>' + esc(x.text) + '</span></li>';
    }).join('') + '</ol><div><button class="main" data-c="again">Jeszcze raz</button><button data-c="setup">Ustawienia</button><button data-c="stop">Inna gra</button></div>';
    o.querySelector('.main').focus();
  }
  /* Jakość grafiki: wysoka na komputer, lekka na telewizor, prosta bez 3D. */
  var Q = ['wysoka', 'lekka', 'prosta'];
  function quality() { var q = G3.setting('grafika'); return Q.indexOf(q) >= 0 ? q : G3.hi() ? 'wysoka' : 'lekka'; }
  function showQuality() { $('gfx').textContent = 'Grafika: ' + quality(); }
  $('gfx').onclick = function () { G3.setting('grafika', Q[(Q.indexOf(quality()) + 1) % 3]); G3.setting('jakosc', 0); showQuality(); G3.load(); };
  if (window.G3) { showQuality(); G3.load(); } else $('gfx').hidden = true;
  /* Motyw wybiera telewizor, telefony przejmują go same. */
  function theme(flip) { if (flip) { saved.noc = !saved.noc; store(); } document.documentElement.className = saved.noc ? 'noc' : ''; $('motyw').textContent = 'Motyw: ' + (saved.noc ? 'ciemny' : 'kolorowy'); room.dark = !!saved.noc; room.update(); }
  $('motyw').onclick = function () { theme(true); };
  stayAwake();
  openRoom();
  theme();
})();
