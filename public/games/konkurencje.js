/* Nowe konkurencje: sterowanie na telefonie, tablica z zadaniem i prosty widok 2D. Zasady są w silniku. */
(function () {
  var Z = ZAW, PAD = Z.PAD, DRAW = Z.DRAW, W = Z.W, H = Z.H, INK = '#10262b', PAPER = '#fff3d9';
  function lim(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function q(el, s) { return el.querySelector(s); }
  function top(v, t) { return '<div class="status">' + t + '</div>' + clockHtml(v.clock); }

  /* ---------- wspólne kontrolki ---------- */
  /* Proca: palec w dół i puść. Oddaje kąt od pionu (w prawo dodatni) i siłę 0–1. */
  function sling(el, kind, done) {
    var z = q(el, '.sling'), ln = q(z, 'line'), dot = q(z, 'circle'), out = q(el, '.slv'), on = null, x0, y0, x, y;
    function calc() { var d = Math.sqrt(x * x + y * y); return { p: Math.min(1, d / 150), a: kind === 'armata' ? lim(Math.atan2(y, -x), 0.17, 1.4) : lim(Math.atan2(-x, Math.max(1, y)), -0.5, 0.5), d: d }; }
    function draw() { var k = calc(), L = 150 * k.p, a = k.a, r = kind === 'armata' ? [Math.cos(a), -Math.sin(a)] : [Math.sin(a), -Math.cos(a)]; ln.setAttribute('x2', r[0] * L); ln.setAttribute('y2', r[1] * L); dot.setAttribute('cx', x); dot.setAttribute('cy', y); out.textContent = 'Siła ' + Math.round(k.p * 100) + '%' + (kind === 'armata' ? ' · kąt ' + Math.round(a * 57.3) + '°' : ''); }
    z.onpointerdown = function (e) { e.preventDefault(); on = e.pointerId; try { z.setPointerCapture(on); } catch (q1) { /* nic */ } x0 = e.clientX; y0 = e.clientY; x = y = 0; };
    z.onpointermove = function (e) { if (e.pointerId !== on) return; x = e.clientX - x0; y = e.clientY - y0; draw(); };
    z.onpointerup = z.onpointercancel = function (e) { if (e.pointerId !== on) return; on = null; var k = calc(); if (k.d < 25) return; Z.buzz(30); done(k.a, k.p); };
  }
  var SLING = '<div class="sling"><svg viewBox="-160 -160 320 320"><line x1="0" y1="0" x2="0" y2="0" stroke="#ffc233" stroke-width="16" stroke-linecap="round"/><circle r="26" fill="#ff6b4a"/></svg></div><p class="center slv">Odciągnij palec i puść</p>';

  /* Czujnik ruchu: iPhone pyta o zgodę dopiero po dotknięciu. */
  function sensor(name, fn, ok) {
    var E = window[name === 'deviceorientation' ? 'DeviceOrientationEvent' : 'DeviceMotionEvent'], got = false;
    if (!E) return void toast('Ten telefon nie udostępnia czujnika ruchu.');
    function start() {
      function h(e) { if (name === 'deviceorientation' && e.beta === null) return; got = true; fn(e); }
      addEventListener(name, h);
      ok(function () { removeEventListener(name, h); });
      setTimeout(function () { if (!got) toast('Czujnik nie odpowiada. Zwykle wymaga adresu https. Steruj palcem.'); }, 1500);
    }
    if (E.requestPermission) E.requestPermission().then(function (r) { if (r === 'granted') start(); else toast('Bez zgody na czujnik sterujesz palcem.'); }).catch(function () { toast('Czujnik jest niedostępny.'); });
    else start();
  }
  var tilting = false;
  /* Równowaga: przesuwanie palcem albo przechylanie telefonu, do tego przycisk. */
  function balance(el, v, act, o) {
    el.innerHTML = top(v, o.title) + '<div class="bal"><i></i></div><button class="alt tiltb">' + (tilting ? 'Steruj palcem' : 'Steruj przechylaniem') + '</button><button class="big hold">' + o.label + '</button>';
    var z = q(el, '.bal'), k = q(z, 'i'), b = q(el, '.hold'), t = q(el, '.tiltb'), x = 0, g = 0, on = null, last = '', offs = [], big = 0;
    function show() { k.style.left = 50 + x * 42 + '%'; }
    function set(e) { var r = z.getBoundingClientRect(); x = lim((e.clientX - r.left - r.width / 2) / (r.width * 0.42), -1, 1); show(); }
    z.onpointerdown = function (e) { e.preventDefault(); on = e.pointerId; try { z.setPointerCapture(on); } catch (y) { /* nic */ } set(e); };
    z.onpointermove = function (e) { if (e.pointerId === on) set(e); };
    z.onpointerup = z.onpointercancel = function (e) { if (e.pointerId === on) { on = null; if (o.spring !== false) { x = 0; show(); } } };
    b.onpointerdown = function (e) { e.preventDefault(); if (o.tap) { Z.buzz(20); act({ k: o.tap }); } else { g = 1; try { b.setPointerCapture(e.pointerId); } catch (y) { /* nic */ } b.classList.add('down'); } };
    b.onpointerup = b.onpointercancel = function () { g = 0; b.classList.remove('down'); };
    function motion() {
      sensor('deviceorientation', function (e) { if (on !== null) return; var land = window.innerWidth > window.innerHeight; x = lim((land ? e.beta : e.gamma) / 26, -1, 1); show(); }, function (f) { offs.push(f); tilting = true; t.textContent = 'Steruj palcem'; });
      if (o.tap) sensor('devicemotion', function (e) { var a = e.acceleration || {}, m = Math.abs(a.x || 0) + Math.abs(a.y || 0) + Math.abs(a.z || 0), n = Date.now(); if (m > 17 && n - big > 600) { big = n; Z.buzz(20); act({ k: o.tap }); } }, function (f) { offs.push(f); });
    }
    function off() { offs.forEach(function (f) { f(); }); offs = []; }
    t.onclick = function () { if (offs.length) { off(); tilting = false; x = 0; show(); t.textContent = 'Steruj przechylaniem'; } else motion(); };
    if (tilting) motion();
    var iv = setInterval(function () { var m = { k: 't', x: Math.round(x * 50) / 50, g: g }, s = JSON.stringify(m); if (s !== last) { last = s; act(m, true); } }, 50);
    Z.onStop(function () { clearInterval(iv); off(); });
  }
  function stick(el, act) {
    var z = q(el, '.stickzone'), st = q(z, '.stick'), n = st.firstChild, on = null, x0, y0, x = 0, y = 0, last = '';
    z.onpointerdown = function (e) { e.preventDefault(); on = e.pointerId; try { z.setPointerCapture(on); } catch (k) { /* nic */ } var r = st.getBoundingClientRect(); x0 = r.left + r.width / 2; y0 = r.top + r.height / 2; mv(e); };
    function mv(e) { x = (e.clientX - x0) / 58; y = (e.clientY - y0) / 58; var d = Math.max(1, Math.sqrt(x * x + y * y)); x /= d; y /= d; n.style.transform = 'translate(' + x * 58 + 'px,' + y * 58 + 'px)'; }
    z.onpointermove = function (e) { if (e.pointerId === on) mv(e); };
    z.onpointerup = z.onpointercancel = function (e) { if (e.pointerId === on) { on = null; x = y = 0; n.style.transform = ''; } };
    var iv = setInterval(function () { var m = { k: 'j', x: Math.round(x * 25) / 25, y: Math.round(y * 25) / 25 }, s = JSON.stringify(m); if (s !== last) { last = s; act(m, true); } }, 40);
    Z.onStop(function () { clearInterval(iv); });
  }

  /* ---------- olimpiada ---------- */
  PAD.curling = function (el, v, act) {
    var d = v.me.d;
    if (v.sig === 'shown') return void (el.innerHTML = '<div class="grow"></div><div class="status">' + (d.got === 10 ? 'Idealnie w środek! +10' : d.got ? '+' + d.got + ' pkt' : 'Kamień pojechał na zakupy') + '</div><div class="grow"></div>');
    if (v.sig === 'slide') {
      el.innerHTML = '<div class="status">Szoruj lód!</div><div class="scrub"><b>🧹</b></div><p class="center muted">Szoruj szybko, a kamień pojedzie dalej</p>';
      var z = q(el, '.scrub'), b = q(z, 'b'), lx = null, ly = 0, add = Z.batch(act);
      z.onpointermove = z.onpointerdown = function (e) { e.preventDefault(); var r = z.getBoundingClientRect(); if (lx !== null) add(Math.min(0.5, (Math.abs(e.clientX - lx) + Math.abs(e.clientY - ly)) / 260)); lx = e.clientX; ly = e.clientY; b.style.left = lx - r.left + 'px'; b.style.top = ly - r.top + 'px'; };
      z.onpointerup = z.onpointercancel = function () { lx = null; };
      return;
    }
    if (d.set) return void (el.innerHTML = '<div class="grow"></div><div class="status">Kamień gotowy. Czekamy na resztę</div><div class="grow"></div>');
    el.innerHTML = '<div class="status">Runda ' + v.try + ' z 3. Celuj w środek tarczy</div>' + SLING;
    sling(el, 'curling', function (a, p) { act({ k: 'sling', a: a, p: p }); });
  };
  PAD.armata = function (el, v, act) {
    var f = v.me.d.fly, l = f[f.length - 1];
    el.innerHTML = '<div class="status">' + (l ? (l[3] >= 8 ? 'Plusk! +' : l[3] ? 'Prawie! +' : 'Auć! +') + l[3] + ' · ' + String(l[2]).replace('.', ',') + ' m' : 'Basen jest ' + v.x.far + ' m stąd') + '</div><p class="center muted">Wiatr: ' + (v.x.wind > 0 ? 'z tyłu ' + v.x.wind : v.x.wind < 0 ? 'w twarz ' + -v.x.wind : 'cisza') + ' · strzały: ' + v.me.d.left + '</p>' + (v.me.d.left ? SLING : '');
    if (v.me.d.left) sling(el, 'armata', function (a, p) { act({ k: 'sling', a: a, p: p }); });
  };
  PAD.linoskok = function (el, v, act) { balance(el, v, act, { title: 'Równowaga!', label: 'Idź (trzymaj)' }); };
  PAD.poduszki = function (el, v, act) { balance(el, v, act, { title: 'Nie wpadnij w błoto!', label: 'Łup poduszką!', tap: 'b' }); };
  PAD.windsurfing = function (el, v, act) {
    if (v.me.d.gull) { el.innerHTML = '<div class="status">Mewa na żaglu!</div><button class="light wait gull">🐦<br>Stukaj!</button>'; q(el, 'button').onpointerdown = function (e) { e.preventDefault(); act({ k: 'tap' }); this.style.transform = 'rotate(' + (Math.random() * 12 - 6) + 'deg)'; }; return; }
    balance(el, v, act, { title: 'Żagiel jak chorągiewka', label: '', spring: false }); q(el, '.hold').style.display = 'none';
  };
  PAD.sumo = function (el, v, act) {
    el.innerHTML = '<div class="status">Wypchnij resztę!</div><div class="stickzone flat"><div class="stick"><i></i></div></div><button class="big hold">Brzuchem!</button>';
    stick(el, act); q(el, '.hold').onpointerdown = function (e) { e.preventDefault(); Z.buzz(25); act({ k: 'b' }); };
  };
  PAD.karate = function (el, v, act) {
    var h = v.me.d.hits, l = h[h.length - 1];
    el.innerHTML = '<div class="status">' + (h.length ? (l ? 'Pękło desek: ' + l : 'Auć! Deska wygrała') : 'Cios ' + (h.length + 1) + ' z 3') + '</div><div class="kar"><svg viewBox="-110 -110 220 125"><path d="M-95 0A95 95 0 0 1 95 0" fill="none" stroke="#d8351f" stroke-width="26"/><path d="M-60 -73.6A95 95 0 0 1 60 -73.6" fill="none" stroke="#ffc233" stroke-width="26"/><path d="M-24 -92A95 95 0 0 1 24 -92" fill="none" stroke="#5fd38d" stroke-width="26"/><path id="kn" d="M-5 0L0 -98L5 0z" fill="#fff3d9"/><circle r="11" fill="#fff3d9"/></svg></div>' + (h.length < 3 ? '<button class="light go">HAJA!</button>' : '');
    if (h.length >= 3) return;
    var run = true, x = 0, w = 1.9 + h.length * 0.8, n = $('kn'), t0 = performance.now() + (h.length ? 1300 : 300);
    Z.onStop(function () { run = false; });
    (function f() { if (!run || !n.isConnected) return; var t = Math.max(0, performance.now() - t0) / 1000; x = Math.sin(t * w - 1.57); n.setAttribute('transform', 'rotate(' + x * 88 + ')'); requestAnimationFrame(f); })();
    q(el, '.light').onpointerdown = function (e) { e.preventDefault(); if (!run || performance.now() < t0) return; run = false; Z.buzz(60); act({ k: 'cios', p: Math.max(0, 1 - Math.abs(x) * 1.15) }); };
  };
  PAD.sztafeta = function (el, v, act) {
    var d = v.me.d;
    if (d.role === 'run') return balance(el, v, act, { title: 'Pilnuj jajka!', label: 'Biegnij (trzymaj)' });
    if (d.role === 'pass') { el.innerHTML = top(v, d.giver ? 'Podaj jajko!' : 'Łap jajko!') + '<button class="light go">🥚<br>TERAZ RAZEM!</button><p class="center muted">Policzcie głośno: raz, dwa, trzy!</p>'; q(el, '.light').onpointerdown = function (e) { e.preventDefault(); Z.buzz(30); act({ k: 'tap' }); }; return; }
    el.innerHTML = '<div class="grow"></div><div class="status">' + (d.role === 'end' ? 'Jajko dowiezione!' : d.next > 0 ? 'Biegniesz ' + (d.next === 1 ? 'następna zmiana' : 'za ' + d.next + ' zmiany') : 'Kibicuj drużynie!') + '</div><div class="grow"></div>';
  };
  PAD.sztafeta.next = true;

  /* ---------- refleks ---------- */
  function cards(el, v, act) {
    var c = v.x && v.x.card, m = v.me, kura = v.ev === 'kura';
    if (!c) return void (el.innerHTML = '<div class="grow"></div><div class="status">Patrz na telewizor…</div><p class="center muted">Runda ' + v.try + '</p><div class="grow"></div>');
    var st = m.hit === null ? '' : m.d.ok ? (m.hit ? (m.hit / 1000).toFixed(2).replace('.', ',') + ' s' : 'Dobrze, to nie kura!') : 'Pudło! Kara';
    el.innerHTML = '<div class="status">' + st + '</div>' + (kura ? '<button class="light ' + (m.hit === null ? 'go' : 'off') + '" data-i="0">🐔<br>ŁAP!</button>' : '<div class="cards ' + c.type + '">' + c.opts.map(function (o, i) { return '<button data-i="' + i + '" class="' + (c.good === i ? 'good' : c.good !== null ? 'bad' : '') + '"' + (c.type === 'kolor' ? ' style="background:' + o + '" aria-label="kolor ' + (i + 1) + '">' : '>' + esc(o)) + '</button>'; }).join('') + '</div>');
    var t0 = performance.now(), used = m.hit !== null || v.sig !== 'go';
    requestAnimationFrame(function () { t0 = performance.now(); });
    [].forEach.call(el.querySelectorAll('[data-i]'), function (b) { b.onpointerdown = function (e) { e.preventDefault(); if (used) return; used = true; act({ k: 'ans', i: +b.dataset.i, ms: performance.now() - t0 }); }; });
  }
  PAD.kolor = PAD.kura = PAD.policz = cards;
  PAD.liczby = function (el, v, act) {
    var n = v.me.d.n;
    el.innerHTML = '<div class="status">Teraz: <b id="lnx">' + (n + 1) + '</b></div><div class="nums">' + v.me.d.order.map(function (x) { return '<button data-n="' + x + '"' + (x <= n ? ' class="done"' : '') + '>' + x + '</button>'; }).join('') + '</div>';
    [].forEach.call(el.querySelectorAll('[data-n]'), function (b) { b.onpointerdown = function (e) { e.preventDefault(); if (+b.dataset.n === n + 1) { n++; b.className = 'done'; act({ k: 'num', i: n }); $('lnx').textContent = Math.min(12, n + 1); } else if (+b.dataset.n > n) { b.className = 'bad'; Z.buzz(60); setTimeout(function () { b.className = ''; }, 250); } }; });
  };

  /* ---------- przetrwanie ---------- */
  PAD.babajaga = function (el, v, act) {
    var look = v.sig !== 'run';
    if (!q(el, '.bj')) {
      el.innerHTML = '<div class="status"></div><button class="light bj"></button><p class="center muted"></p>';
      var b = q(el, '.bj'); b.onpointerdown = function (e) { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* nic */ } act({ k: 'g', g: 1 }); };
      b.onpointerup = b.onpointercancel = function () { act({ k: 'g', g: 0 }); };
    }
    q(el, '.status').textContent = look ? 'STÓJ! Baba Jaga patrzy' : 'Biegnij!'; q(el, '.bj').className = 'light bj ' + (look ? 'wait' : 'go'); q(el, '.bj').textContent = look ? 'PUŚĆ!' : 'Trzymaj, żeby biec'; q(el, 'p').textContent = v.me.d.life > 1 ? 'Dwa życia' : 'Ostatnie życie!';
  };
  /* Kształt ciastka: 160 punktów w kwadracie od -1 do 1. */
  Z.shape = function (n) {
    var o = [], N = 160, i, t, r, x, y;
    for (i = 0; i <= N; i++) {
      t = i / N * Math.PI * 2 - Math.PI / 2;
      if (n === 'gwiazda') { var u = i / N * 10, k = Math.floor(u) % 10, f = u - Math.floor(u), a = k * Math.PI / 5 - Math.PI / 2, b = a + Math.PI / 5, ra = k % 2 ? 0.42 : 0.92, rb = k % 2 ? 0.92 : 0.42; x = Math.cos(a) * ra * (1 - f) + Math.cos(b) * rb * f; y = Math.sin(a) * ra * (1 - f) + Math.sin(b) * rb * f; }
      else if (n === 'serce') { var s = i / N * Math.PI * 2; x = 0.052 * 16 * Math.pow(Math.sin(s), 3); y = -0.052 * (13 * Math.cos(s) - 5 * Math.cos(2 * s) - 2 * Math.cos(3 * s) - Math.cos(4 * s)); }
      else if (n === 'parasol') { var p = i / N; if (p < 0.5) { r = Math.PI * (1 + p * 2); x = Math.cos(r) * 0.85; y = Math.sin(r) * 0.85 + 0.05; } else if (p < 0.7) { x = 0.85 - (p - 0.5) / 0.2 * 0.75; y = 0.05 + Math.abs(Math.sin((p - 0.5) / 0.2 * 6.28)) * -0.08; } else if (p < 0.77) { x = 0.1; y = 0.05 + (p - 0.7) / 0.07 * 0.8; } else if (p < 0.8) { x = 0.1 - (p - 0.77) / 0.03 * 0.2; y = 0.85; } else if (p < 0.87) { x = -0.1; y = 0.85 - (p - 0.8) / 0.07 * 0.8; } else { x = -0.1 - (p - 0.87) / 0.13 * 0.75; y = 0.05 + Math.abs(Math.sin((p - 0.87) / 0.13 * 6.28)) * -0.08; } }
      else if (n === 'kura') { r = 0.62 + 0.13 * Math.sin(t * 3 + 0.4) + 0.12 * Math.max(0, Math.cos(t + 0.9)) * Math.sin(t * 8) * 0.8 + 0.1 * Math.cos(t * 2); x = Math.cos(t) * r * 1.15; y = Math.sin(t) * r * 1.05; }
      else { x = Math.cos(t) * 0.82; y = Math.sin(t) * 0.82; }
      o.push([x, y]);
    }
    return o;
  };
  PAD.ciastko = function (el, v, act) {
    var P = Z.shape(v.x.shape), pos = Math.round((Z.done || 0) * 160), N = P.length - 1, cracks = v.me.d.crack, d = P.map(function (p, i) { return (i ? 'L' : 'M') + (p[0] * 100).toFixed(1) + ' ' + (p[1] * 100).toFixed(1); }).join('');
    if (v.clock && v.clock.left > v.clock.total - 1500) pos = 0;
    el.innerHTML = top(v, 'Jedź palcem po linii') + '<div class="cookie"><svg viewBox="-115 -115 230 230"><circle r="112" fill="#d9a04e"/><circle r="104" fill="#e8b866"/><path d="' + d + '" fill="none" stroke="#a8702c" stroke-width="9" stroke-linejoin="round"/><path id="cdone" fill="none" stroke="#fff3d9" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/><g id="ccr" stroke="#5e3a12" stroke-width="4" fill="none"></g><circle id="cdot" r="11" fill="#e8331c"/></svg></div><p class="center" id="cst"></p>';
    var z = q(el, 'svg'), on = null, bad = 0, sent = 0;
    function pt(e) { var r = z.getBoundingClientRect(); return [((e.clientX - r.left) / r.width * 230 - 115) / 100, ((e.clientY - r.top) / r.height * 230 - 115) / 100]; }
    function show() { $('cdot').setAttribute('cx', P[pos][0] * 100); $('cdot').setAttribute('cy', P[pos][1] * 100); $('cdone').setAttribute('d', P.slice(0, pos + 1).map(function (p, i) { return (i ? 'L' : 'M') + p[0] * 100 + ' ' + p[1] * 100; }).join('')); $('cst').textContent = 'Pęknięcia: ' + cracks + ' z 3'; Z.done = pos / 160; }
    function crack(p) { cracks++; Z.buzz(120); act({ k: 'crack' }); on = null; var a = Math.random() * 6, s = 'M' + p[0] * 100 + ' ' + p[1] * 100; for (var i = 1; i < 5; i++) s += 'L' + (p[0] * 100 + Math.cos(a) * i * 13 + (Math.random() - 0.5) * 14) + ' ' + (p[1] * 100 + Math.sin(a) * i * 13 + (Math.random() - 0.5) * 14); $('ccr').innerHTML += '<path d="' + s + '"/>'; show(); }
    function move(e) {
      if (e.pointerId !== on || pos >= N) return;
      var p = pt(e), best = 9, at = pos; for (var i = pos; i <= Math.min(N, pos + 9); i++) { var g = Math.sqrt(Math.pow(P[i][0] - p[0], 2) + Math.pow(P[i][1] - p[1], 2)); if (g < best) { best = g; at = i; } }
      if (best < 0.13) { bad = 0; if (at > pos) { pos = at; show(); var n = performance.now(); if (n - sent > 120 || pos >= N) { sent = n; act({ k: 'c', p: pos / N }, pos < N); } } } else if (best > 0.24 && ++bad > 3) { bad = 0; crack(p); }
    }
    z.onpointerdown = function (e) { e.preventDefault(); var p = pt(e); if (Math.sqrt(Math.pow(P[pos][0] - p[0], 2) + Math.pow(P[pos][1] - p[1], 2)) > 0.3) return toast('Zacznij od czerwonej kropki.'); on = e.pointerId; bad = 0; try { z.setPointerCapture(on); } catch (x) { /* nic */ } move(e); };
    z.onpointermove = move; z.onpointerup = z.onpointercancel = function (e) { if (e.pointerId === on) on = null; };
    show();
  };
  PAD.krzesla = function (el, v, act) {
    var m = v.me, sit = v.sig === 'sit', used = m.hit !== null;
    if (v.sig === 'shown') return void (el.innerHTML = '<div class="grow"></div><div class="status">Uff, masz krzesło!</div><div class="grow"></div>');
    el.innerHTML = '<p class="center muted">Runda ' + v.try + '</p><button class="light ' + (used ? 'off' : sit ? 'go' : 'wait') + '">' + (used ? (m.hit >= 1900 ? 'Za wcześnie!' : 'Siedzisz! ' + m.hit + ' ms') : sit ? 'SIADAJ!' : '🎵 Tańcz… 🎵') + '</button>';
    var t0 = performance.now(); requestAnimationFrame(function () { t0 = performance.now(); });
    q(el, '.light').onpointerdown = function (e) { e.preventDefault(); if (used) return; used = true; act(sit ? { k: 'ms', ms: performance.now() - t0 } : { k: 'early' }); };
  };
  PAD.most = function (el, v, act) {
    var d = v.me.d;
    if (v.sig === 'show') return void (el.innerHTML = '<div class="grow"></div><div class="status">Zapamiętaj drogę na telewizorze!</div><div class="grow"></div>');
    if (v.sig === 'shown') return void (el.innerHTML = '<div class="grow"></div><div class="status">' + (d.bad ? 'Brzdęk! Zostaje jedno życie' : 'Szyba trzyma!') + '</div><div class="grow"></div>');
    el.innerHTML = '<div class="status">Rząd ' + (v.x.row + 1) + ' z ' + v.x.rows + '</div><div class="steer glass"><button data-i="0">Lewa</button><button data-i="1">Prawa</button></div><p class="center muted">' + (d.set ? 'Skok! Czekamy na resztę' : d.life > 1 ? 'Możesz pomylić się raz' : 'Ostatnia szansa!') + '</p>';
    [].forEach.call(el.querySelectorAll('[data-i]'), function (b) { if (d.set) b.disabled = true; b.onpointerdown = function (e) { e.preventDefault(); if (!b.disabled) act({ k: 'side', i: +b.dataset.i }); }; });
  };

  /* ---------- strzelnica ---------- */
  var aimBy = false, GUN = '<svg viewBox="0 0 200 110"><path d="M14 30h150v26H84l-6 14H56l-8 34H18l10-44H14z" fill="#2b3338"/><path d="M14 30h150v8H14z" fill="#59666d"/><path d="M164 34h14v14h-14z" fill="#59666d"/><path d="M60 58q14 0 12 12" fill="none" stroke="#59666d" stroke-width="5"/><path d="M26 62l-7 40h27l7-38z" fill="#8a5a35"/><path d="M150 22h8v8h-8z" fill="#ff6b4a"/></svg>';
  PAD.tarcze = PAD.puszki = PAD.kaczki = function (el, v, act) {
    var d = v.me.d, s = Z.aim || (Z.aim = { x: 0, y: 0 });
    if (q(el, '.gunpad') && el.dataset.ev === v.no + v.ev) return ammo();
    el.dataset.ev = v.no + v.ev; s.x = s.y = 0;
    el.innerHTML = '<div class="gunpad"><p class="center muted">Przesuwaj palcem, żeby celować</p><div class="gun">' + GUN + '</div></div><p class="center" id="amm"></p><div class="row"><button class="alt" id="gmo"></button><button class="alt" id="grl">Przeładuj</button></div><button class="big hold" id="gfi">OGNIA!</button>';
    var z = q(el, '.gunpad'), on = null, lx, ly, last = '', off = null, c0 = null, raw = null;
    function clampAim() { s.x = lim(s.x, -1.6, 1.6); s.y = lim(s.y, -0.9, 0.9); }
    z.onpointerdown = function (e) { e.preventDefault(); on = e.pointerId; try { z.setPointerCapture(on); } catch (x) { /* nic */ } lx = e.clientX; ly = e.clientY; };
    z.onpointermove = function (e) { if (e.pointerId !== on || off) return; var k = 3 / z.clientWidth; s.x += (e.clientX - lx) * k; s.y -= (e.clientY - ly) * k; lx = e.clientX; ly = e.clientY; clampAim(); };
    z.onpointerup = z.onpointercancel = function () { on = null; };
    function start() { sensor('deviceorientation', function (e) { raw = e; if (!c0) c0 = { a: e.alpha, b: e.beta }; var da = e.alpha - c0.a; if (da > 180) da -= 360; if (da < -180) da += 360; s.x = -da / 24 * 1.6; s.y = (e.beta - c0.b) / 17 * 0.9; clampAim(); }, function (f) { off = f; aimBy = true; label(); }); }
    function label() { $('gmo').textContent = off ? 'Wyśrodkuj' : 'Celowanie ruchem'; q(z, 'p').textContent = off ? 'Celuj telefonem w telewizor' : 'Przesuwaj palcem, żeby celować'; }
    $('gmo').onclick = function () { if (off) c0 = raw ? { a: raw.alpha, b: raw.beta } : null; else start(); };
    label(); if (aimBy) start();
    $('grl').onclick = function () { act({ k: 'r' }); };
    $('gfi').onpointerdown = function (e) { e.preventDefault(); Z.buzz(40); act({ k: 'f', x: s.x, y: s.y }); var g = q(el, '.gun'); g.className = 'gun'; void g.offsetWidth; g.className = 'gun kick'; };
    var iv = setInterval(function () { if (!z.isConnected) { clearInterval(iv); if (off) off(); return; } var m = { k: 'a', x: Math.round(s.x * 200) / 200, y: Math.round(s.y * 200) / 200 }, t = JSON.stringify(m); if (t !== last) { last = t; act(m, true); } }, 45);
    ammo();
    function ammo() { $('amm').innerHTML = d.rel ? 'Przeładowanie…' : 'Punkty: <b>' + d.pts + '</b> · naboje: ' + (d.ammo ? new Array(d.ammo + 1).join('▮') : 'brak!'); $('grl').disabled = v.ev === 'tarcze' || d.rel; }
  };

  /* ---------- telewizor: tablica z zadaniem ---------- */
  Z.screen = function (v) {
    var c = v.x && v.x.card;
    if (v.ev === 'krzesla') return v.sig === 'sit' ? '<div class="ocard2 shout">SIADAJ!</div>' : v.sig === 'dance' ? '<div class="ocard2 small">🎵 Tańczymy! Krzeseł: ' + v.x.chairs + '</div>' : '';
    if (v.ev === 'babajaga') return '<div class="ocard2 small">' + (v.sig === 'run' ? 'Raz, dwa, trzy…' : v.sig === 'turn' ? 'Uwaga…' : 'BABA JAGA PATRZY!') + '</div>';
    if (v.ev === 'most') return v.sig === 'show' ? '<div class="ocard2 small">Zapamiętajcie jasne szyby!</div>' : '<div class="ocard2 small">Rząd ' + (v.x.row + 1) + ' z ' + v.x.rows + '</div>';
    if (v.ev === 'armata') return '<div class="ocard2 small">Basen: ' + v.x.far + ' m · wiatr ' + (v.x.wind > 0 ? '▶ ' : v.x.wind < 0 ? '◀ ' : '') + Math.abs(v.x.wind) + '</div>';
    if (v.ev === 'curling') return '<div class="ocard2 small">Runda ' + v.try + ' z 3: ' + (v.sig === 'aim' ? 'celujcie' : v.sig === 'slide' ? 'szorujcie!' : 'punkty') + '</div>';
    if (!/^(kolor|kura|policz)$/.test(v.ev)) return '';
    if (!c) return '<div class="ocard2"><span class="wait2">Uwaga…</span></div>';
    if (c.type === 'kolor') return '<div class="ocard2"><b style="color:' + c.c + '">' + c.t + '</b></div>';
    if (c.type === 'kura') return '<div class="ocard2"><b class="emo">' + c.e + '</b></div>';
    return '<div class="ocard2 meadow' + (c.good === null ? ' flash' : '') + '">' + c.p.map(function (p) { return '<i style="left:' + p[0] + '%;top:' + p[1] + '%">🐑</i>'; }).join('') + (c.good === null ? '' : '<b>' + c.opts[c.good] + '</b>') + '</div>';
  };

  /* ---------- prosty widok 2D ---------- */
  function lanes(txt) {
    return function () {
      var st = Z.st(), n = st.seats.length, h = Math.min(110, 700 / n), c = Z.ctx();
      st.seats.forEach(function (s, i) { var y = 60 + i * h, v = Z.sm(i) / (st.goal || 100); c.fillStyle = 'rgba(255,243,217,.12)'; c.fillRect(260, y + 8, 1240, h - 16); c.fillStyle = color(s.id); c.fillRect(260, y + 8, 1240 * v, h - 16); Z.text(Z.name(s.id), 20, y + h / 2 + 10, 28, PAPER, 'left'); Z.head(s.id, 260 + 1240 * v, y + h / 2, Math.min(34, h * 0.36)); Z.text(s.end ? '✓' : txt ? txt(i, s) : '', 1560, y + h / 2 + 10, 28); });
    };
  }
  function crew(txt) { return function () { var st = Z.st(), n = st.seats.length; st.seats.forEach(function (s, i) { var x = W * (i + 0.5) / n; Z.head(s.id, x, 600, 36); Z.text(Z.name(s.id), x, 668, Math.min(26, 200 / n + 8), s.end ? '#7c9c98' : PAPER); Z.text(txt(s, i), x, 720, Math.min(32, 220 / n + 8), '#ffc233'); }); }; }
  function qv(i) { var l = Z.live(); return l && l.q ? l.q[i] : null; }
  DRAW.linoskok = lanes(function (i) { var a = qv(i); return a && a[1] ? '💦' : a ? (a[0] < -0.3 ? '◀' : a[0] > 0.3 ? '▶' : '') : ''; });
  DRAW.windsurfing = function () { lanes(function (i) { var a = qv(i + 1); return a && a[1] ? '💦' : a && a[2] ? '🐦' : ''; })(); var w = qv(0) || 0, c = Z.ctx(); Z.seg([800, 760, 800 + w * 300, 760], '#ff6b4a', 14); c.lineWidth = 1; Z.text('wiatr', 800, 742, 22); };
  DRAW.babajaga = lanes(function (i, s) { return s.d ? '♥'.repeat(Math.max(0, s.d.life)) : ''; }); DRAW.ciastko = lanes(function (i, s) { return s.d && s.d.crack ? '⚡' + s.d.crack : ''; }); DRAW.liczby = lanes();
  DRAW.kolor = DRAW.kura = DRAW.policz = crew(function (s) { return s.hit === null ? '' : Z.st().sig === 'shown' ? (s.d.ok ? '✓ ' + (s.hit / 1000).toFixed(2) : '✗') : '…'; });
  DRAW.krzesla = crew(function (s) { return s.end ? 'odpada' : s.hit !== null ? (s.hit >= 1900 ? 'falstart' : s.hit + ' ms') : ''; });
  DRAW.karate = crew(function (s) { return s.d ? s.d.hits.join(' + ') : ''; }); DRAW.armata = crew(function (s) { return s.d ? s.d.fly.map(function (f) { return f[3]; }).join(' + ') : ''; });
  DRAW.most = function () { var v = Z.st(), c = Z.ctx(); for (var i = 0; i < v.x.rows; i++) for (var k = 0; k < 2; k++) { c.fillStyle = v.x.path[i] === k ? '#5fd38d' : v.x.path[i] === null ? '#7fb8c8' : '#41565c'; c.fillRect(180 + i * 155, 130 + k * 150, 140, 130); } crew(function (s) { return s.end ? 'spada' : '♥'.repeat(s.d ? s.d.life : 0) + (s.d && s.d.set ? ' ✓' : ''); })(); };
  DRAW.curling = function () { var c = Z.ctx(), st = Z.st(); c.fillStyle = '#e6f2f7'; c.fillRect(40, 180, 1520, 420); [[4, '#2f6ea8'], [2.8, '#fff'], [1.6, '#d8351f'], [0.7, '#fff']].forEach(function (r) { Z.disc(60 + 34 * 36, 390, r[0] * 36, r[1]); }); st.seats.forEach(function (s, i) { var a = qv(i); if (a && !a[2]) { Z.head(s.id, 60 + a[0] * 36, 390 + a[1] * 36, 20); } }); };
  DRAW.sumo = function () { var l = Z.live(), st = Z.st(); if (!l || !l.q) return; Z.disc(800, 390, l.q[0] * 56, '#d9b36c'); st.seats.forEach(function (s, i) { var a = l.q[i + 1]; if (a && !a[4]) Z.head(s.id, 800 + a[0] * 56, 390 + a[1] * 56, 42); }); };
  DRAW.poduszki = function () { var c = Z.ctx(); c.fillStyle = '#5b3f28'; c.fillRect(0, 600, W, 180); c.fillStyle = '#c08a4e'; c.fillRect(60, 480, 1480, 26); Z.st().seats.forEach(function (s, i) { var a = qv(i); if (a) Z.head(s.id, 800 + a[0] * 75 + a[1] * 40, a[5] ? 660 : 430 + Math.abs(a[1]) * 20, 42); }); };
  DRAW.sztafeta = function () { var l = Z.live(), v = Z.st(); if (!l || !l.q || !v.x) return; l.q.forEach(function (t, k) { var y = 230 + k * 300; Z.seg([120, y + 60, 1480, y + 60], PAPER, 6); var id = v.x.run[k][t[0]], x = 120 + 1360 * (t[0] + t[1]) / v.x.legs; if (id) Z.head(id, x, y, 46); Z.text(t[4] ? '🍳' : '🥚', x + 60 + t[2] * 20, y - 30 + Math.abs(t[2]) * 20, 44); Z.text(t[3] ? 'ZMIANA!' : 'Jajka: ' + t[5], 800, y + 110, 30); }); };
  DRAW.tarcze = DRAW.puszki = DRAW.kaczki = function () { var l = Z.live(), c = Z.ctx(); if (!l || !l.q) return; function X(x) { return 800 + x * 480; } function Y(y) { return 370 - y * 360; } l.q.o.forEach(function (o) { var x = X(o[2]), y = Y(o[3]); if (o[1] === 'tarcza') [120, 96, 72, 48, 24].forEach(function (r, i) { Z.disc(x, y, r, ['#fff', '#10262b', '#5bb8ff', '#ff6b4a', '#ffc233'][i]); }); else if (!o[4] || l.ev === 'kaczki') { c.font = '64px sans-serif'; c.textAlign = 'center'; c.fillText({ kaczka: '🦆', szybka: '🦆', zlota: '🐤', puszka: '🥫', zlota2: '🏆', krasnal: '🎅' }[o[1]] || '🥫', x, y + 22); } }); Z.st().seats.forEach(function (s, i) { var a = l.q.a[i]; if (a) { c.strokeStyle = color(s.id); c.lineWidth = 7; c.beginPath(); c.arc(X(a[0]), Y(a[1]), 26, 0, 7); c.stroke(); Z.disc(X(a[0]), Y(a[1]), 5, color(s.id)); } }); };

  GAMES.refleks = Z.meet('<svg viewBox="0 0 48 48"><path fill="currentColor" d="M27 2L8 28h13l-4 18 23-28H26z"/></svg>');
  GAMES.przetrwanie = Z.meet('<svg viewBox="0 0 48 48"><circle cx="24" cy="9" r="7" fill="currentColor"/><path d="M12 24h24v20H12z" fill="currentColor"/><path d="M24 18l8 14H16z" fill="#fff3d9"/><path d="M18 40h12" stroke="#fff3d9" stroke-width="3"/></svg>');
  GAMES.strzelnica = Z.meet('<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="currentColor"/><circle cx="24" cy="24" r="13" fill="#fff3d9"/><circle cx="24" cy="24" r="7" fill="currentColor"/><path d="M24 1v10M24 37v10M1 24h10M37 24h10" stroke="currentColor" stroke-width="4"/></svg>');
})();
