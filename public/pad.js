(function () {
  var AV = ['🦊', '🐼', '🐸', '🦁', '🐙', '🦄', '🐧', '🐯', '🐨', '🐷', '🦉', '🐢'];
  var st = null, me = null, shown = null, lastView = null, joining = false, saved = {};
  try { saved = JSON.parse(localStorage.getItem('pad') || '{}'); } catch (e) { /* prywatny tryb */ }
  function save() { try { localStorage.setItem('pad', JSON.stringify(saved)); } catch (e) { /* bez zapisu */ } }

  var urlCode = location.hash.slice(1).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  var code = urlCode || saved.code || '';
  var avatar = saved.avatar || AV[Math.floor(Math.random() * AV.length)];

  var link = new Link(
    function () { return new PadSocket(code); },
    function () {
      if (saved.token && saved.code === code && !joining) link.send({ t: 'join', code: code, token: saved.token, resume: 1 });
      else if (joining) sendJoin();
    },
    function (m) {
      if (m.t === 'me') { me = People.me = m.id; joining = false; saved.token = m.token; saved.code = code = m.code; save(); history.replaceState(null, '', '#' + m.code); stayAwake(); }
      else if (m.t === 'state') { st = m; document.documentElement.className = m.dark ? 'noc' : ''; document.querySelector('meta[name=theme-color]').content = m.dark ? '#070809' : '#0c2a2f'; People.set(m.players); draw(); }
      else if (m.t === 'rt') { if (shown && GAMES[shown].pad.rt) GAMES[shown].pad.rt(m.d); else pending = m.d; }
      else if (m.t === 'toast') toast(m.m);
      else if (m.t === 'err') {
        if (shown && GAMES[shown].pad.stop) GAMES[shown].pad.stop();
        joining = false; st = null; me = null; shown = null;
        if (m.code) { saved.token = null; if (m.code !== 'moved') save(); }
        form(m.m); link.stop();
      }
    },
    function (ok, why) {
      if (why === 'noroom' && !me) { joining = false; link.stop(); return form('Nie widzę telewizora z tym kodem. Sprawdź kod i czy gra jest na nim otwarta.'); }
      if (!ok && me) $('lost').hidden = false;
      if (ok) $('lost').hidden = true; if (ok && navigator.vibrate) vib = true; }
  );
  var vib = false, pending = null;
  var act = function (a, quiet) { link.send({ t: 'act', a: a }); if (vib && !quiet) try { navigator.vibrate(12); } catch (e) { /* bez wibracji */ } };
  var cmd = function (c, extra) { var m = extra || {}; m.t = 'cmd'; m.c = c; link.send(m); };

  /* ---- dołączanie ---- */
  function form(err) {
    $('join').hidden = false; $('app').hidden = true; $('sheet').hidden = true; $('lost').hidden = true;
    $('fcode').value = code; $('fname').value = saved.name || $('fname').value;
    $('ferr').textContent = err || '';
    marks();
    $('avs').innerHTML = AV.map(function (a) { return '<button type="button" data-a="' + a + '" class="' + (a === avatar ? 'on' : '') + '">' + a + '</button>'; }).join('');
  }
  $('avs').onclick = function (e) { var a = e.target.getAttribute('data-a'); if (a) { avatar = a; [].forEach.call($('avs').children, function (b) { b.className = b === e.target ? 'on' : ''; }); } };
  $('sex').onclick = function (e) { var s = e.target.getAttribute('data-s'); if (s) { saved.sex = s; marks(); } };
  function marks() { [].forEach.call($('sex').children, function (b) { b.className = b.getAttribute('data-s') === saved.sex ? 'on' : ''; }); }
  function sendJoin() { link.send({ t: 'join', code: code, name: saved.name, avatar: avatar, sex: saved.sex, token: saved.token }); }
  $('join').onsubmit = function (e) {
    e.preventDefault();
    code = $('fcode').value.trim().toUpperCase();
    saved.name = $('fname').value.trim(); saved.avatar = avatar;
    if (code.length !== 4) return void ($('ferr').textContent = 'Wpisz 4 litery z telewizora.');
    if (!saved.name) return void ($('ferr').textContent = 'Wpisz swoje imię.');
    if (saved.code !== code) saved.token = null;
    save(); joining = true; $('ferr').textContent = 'Łączę z telewizorem…'; link.stop();
    setTimeout(link.start, 50);
  };

  function ask(text, yes, fn) { $('ask').textContent = text; $('yes').textContent = yes; $('sheet').hidden = false; $('yes').onclick = function () { $('sheet').hidden = true; fn(); }; }
  $('no').onclick = function () { $('sheet').hidden = true; };
  $('menu').onclick = function () {
    if (st.game && st.host === me) ask('Zakończyć grę dla wszystkich?', 'Zakończ grę', function () { cmd('stop'); });
    else ask('Wyjść z pokoju?', 'Wyjdź', function () { cmd('leave'); });
  };

  /* ---- ekrany ---- */
  function draw() {
    if (!me) return;
    $('join').hidden = true; $('app').hidden = false;
    var p = People.get(me), host = st.host === me, el = $('main');
    $('me').innerHTML = face(me) + esc(p.name) + (p.trophies ? ' 🏆 ' + p.trophies : '');
    $('menu').textContent = st.game && host ? 'Zakończ grę' : 'Wyjdź';
    if (shown && (shown !== st.game || st.over) && GAMES[shown].pad.stop) GAMES[shown].pad.stop();
    if (!st.game || st.over) { shown = null; lastView = null; return st.over ? drawOver(el, host) : st.setup ? drawSetup(el, host) : drawLobby(el, host); }
    if (shown !== st.game) { shown = st.game; lastView = null; seenCards = {}; el.innerHTML = ''; el.onclick = null; if (GAMES[shown].pad.start) GAMES[shown].pad.start(el, act); if (pending && GAMES[shown].pad.rt) GAMES[shown].pad.rt(pending); }
    pending = null;
    if (lastView && sameView(lastView, st.view)) return;
    lastView = st.view;
    GAMES[shown].pad.render(el, st.view, act, me);
  }

  function drawSetup(el, host) {
    var s = st.setup, g = st.games.filter(function (x) { return x.id === s.game; })[0], top = el.scrollTop;
    el.innerHTML = '<h2>' + esc(g.name) + '</h2>' + (host ? '<div class="row"><button class="big" data-c="go">Start</button></div>' + optRows(s, function (k, i, t, on) { return '<button class="' + (on ? 'on' : '') + '" data-o="' + k + '" data-i="' + i + '">' + esc(t) + '</button>'; }).map(function (r) {
      return '<h3 class="cat">' + esc(r[0]) + '</h3><div class="chips">' + r[1] + '</div>';
    }).join('') + '<div class="row"><button class="alt" data-c="back">Inna gra</button></div>' : '<p class="muted">Startuje ' + (st.host ? nameOf(st.host) : 'telewizor') + '. Zdążysz przeczytać zasady.</p>') +
      ['O co chodzi', 'Jak grać', 'Kto wygrywa'].map(function (t, i) { return '<h3 class="cat">' + t + '</h3><p>' + esc(s.rules[i]) + '</p>'; }).join('');
    el.scrollTop = top;
    el.onclick = click;
  }

  function drawLobby(el, host) {
    var h = '<h2>' + (host ? 'Wybierz grę' : 'Czekamy na start') + '</h2>';
    if (host) h += groups(st.games).map(function (c) { return '<h3 class="cat">' + esc(c.name) + '</h3>' + c.list.map(function (g) { return '<button class="pick" data-g="' + g.id + '">' + GAMES[g.id].icon + '<span><strong>' + esc(g.name) + '</strong><small>' + esc(g.tag) + '</small></span></button>'; }).join(''); }).join('');
    else h += '<p class="muted">Grę wybiera ' + (st.host ? nameOf(st.host) : 'telewizor') + '. Patrz na telewizor.</p>';
    h += '<ul class="plist">' + st.players.map(function (p) {
      return '<li>' + face(p.id) + '<span>' + esc(p.name) + (p.id === me ? ' (ty)' : '') + '</span>' + (host && p.id !== me ? '<button data-k="' + p.id + '">Usuń</button>' : '') + '</li>';
    }).join('') + '</ul>';
    if (host) h += '<button class="alt" data-c="addbot">Dodaj komputer</button>';
    el.innerHTML = h;
    el.onclick = click;
  }
  function drawOver(el, host) {
    var r = st.over.ranking, pos = -1;
    r.forEach(function (x, i) { if (x.id === me) pos = i; });
    el.innerHTML = '<div class="grow"></div><div class="center"><h2>' + (pos === 0 || (pos > 0 && r[pos].win) ? 'Wygrywasz! 🏆' : st.over.title ? esc(st.over.title) : pos > 0 ? pos + 1 + '. miejsce' : 'Koniec gry') + '</h2><p class="muted">' + (pos >= 0 ? esc(r[pos].text) : '') + '</p></div><div class="grow"></div>' +
      (host ? '<button class="big" data-c="again">Jeszcze raz</button><div class="row"><button class="alt" data-c="setup">Ustawienia</button><button class="alt" data-c="stop">Inna gra</button></div>' : '<p class="muted center">Dalej prowadzi ' + (st.host ? nameOf(st.host) : 'telewizor') + '.</p>');
    el.onclick = click;
  }
  function click(e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.o) cmd('opt', { k: b.dataset.o, i: +b.dataset.i });
    else if (b.dataset.g) cmd('start', { game: b.dataset.g });
    else if (b.dataset.k) cmd('kick', { id: b.dataset.k });
    else if (b.dataset.c) cmd(b.dataset.c);
  }

  if (saved.token && saved.code === code) { form(); $('ferr').textContent = 'Łączę z telewizorem…'; link.start(); } else form();
})();
