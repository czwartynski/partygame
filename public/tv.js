(function () {
  var st = null, links = [], linkNo = 0, shown = null, lastView = null, lastRoom = '';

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
    win: [[523, 0, 0.18], [659, 0.15, 0.18], [784, 0.3, 0.18], [1047, 0.45, 0.6]]
  };
  function sfx(n) { if (ac && ac.state === 'running' && SFX[n]) SFX[n].forEach(function (a) { tone.apply(null, a); }); }

  /* ---- połączenie ---- */
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem('tv') || '{}'); } catch (e) { /* prywatny tryb */ }
  var link = new Link(
    function () { link.send({ t: 'tv', code: saved.code, secret: saved.secret }); },
    function (m) {
      if (m.t === 'tv') {
        saved = { code: m.code, secret: m.secret };
        try { localStorage.setItem('tv', JSON.stringify(saved)); } catch (e) { /* bez zapisu */ }
        links = m.links;
        if (linkNo >= links.length) linkNo = 0;
        drawLink(m.code);
      } else if (m.t === 'state') { st = m; People.set(m.players); draw(); }
      else if (m.t === 'rt') { if (shown && GAMES[shown].tv.rt) GAMES[shown].tv.rt(m.d); else pending = m.d; }
      else if (m.t === 'ev') sfx(m.n);
      else if (m.t === 'toast' || m.t === 'err') toast(m.m);
    },
    function (ok) { $('lost').hidden = ok; }
  );
  var pending = null;

  function drawLink(code) {
    var l = links[linkNo];
    $('qr').innerHTML = l.svg;
    $('miniqr').innerHTML = l.svg;
    $('url').textContent = l.url.replace(/^https?:\/\//, '');
    $('code').textContent = code;
    $('code2').textContent = code;
    $('addr').hidden = links.length < 2;
  }
  $('addr').onclick = function () { linkNo = (linkNo + 1) % links.length; drawLink(st.code); };

  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-c]') : null;
    if (b) link.send({ t: 'cmd', c: b.getAttribute('data-c'), game: b.getAttribute('data-g') });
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
    $('lobby').hidden = !!st.game;
    $('play').hidden = !st.game;
    if (!st.game) { shown = null; lastView = null; return drawLobby(); }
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
    if (!$('tiles').children.length) $('tiles').innerHTML = st.games.map(function (g) {
      return '<button class="tile" data-c="start" data-g="' + g.id + '">' + GAMES[g.id].icon + '<strong>' + esc(g.name) + '</strong><small>' + esc(g.tag) + '</small></button>';
    }).join('');
  }
  var drawn = {};

  function drawOver() {
    var o = $('over'), was = o.hidden;
    o.hidden = !st.over;
    if (!st.over || !was) return;
    var r = st.over.ranking;
    o.innerHTML = (r.length ? face(r[0].id) + '<h2>Wygrywa ' + nameOf(r[0].id) + '!</h2>' : '<h2>Koniec gry</h2>') + '<ol>' + r.map(function (x, i) {
      return '<li class="' + (i ? '' : 'first') + '"><span>' + (i + 1) + '. ' + nameOf(x.id) + '</span><span>' + esc(x.text) + '</span></li>';
    }).join('') + '</ol><div><button class="main" data-c="again">Jeszcze raz</button><button data-c="stop">Inna gra</button></div>';
    o.querySelector('.main').focus();
  }
  link.start();
})();
