/* Nowe konkurencje: sterowanie na telefonie, tablica z zadaniem i prosty widok 2D. Zasady są w silniku. */
(function () {
  var Z = ZAW, PAD = Z.PAD, DRAW = Z.DRAW, W = Z.W, H = Z.H, INK = '#10262b', PAPER = '#fff3d9';
  function lim(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function q(el, s) { return el.querySelector(s); }
  function top(v, t) { return '<div class="status">' + t + '</div>' + clockHtml(v.clock); }

  /* ---------- wspólne kontrolki ---------- */
  /* Proca: palec w dół i puść. Oddaje kąt od pionu (w prawo dodatni) i siłę 0–1. */
  function sling(el, kind, done, aim) {
    var z = q(el, '.sling'), ln = q(z, 'line'), dot = q(z, 'circle'), out = q(el, '.slv'), on = null, x0, y0, x, y;
    function calc() { var d = Math.sqrt(x * x + y * y); return { p: Math.min(1, d / 150), a: kind === 'golf' ? Math.atan2(y, -x) : kind === 'armata' ? lim(Math.atan2(y, -x), 0.17, 1.4) : lim(Math.atan2(-x, Math.max(1, y)), -0.5, 0.5), d: d }; }
    function draw() { var k = calc(), L = 150 * k.p, a = k.a, r = kind !== 'curling' ? [Math.cos(a), -Math.sin(a)] : [Math.sin(a), -Math.cos(a)]; ln.setAttribute('x2', r[0] * L); ln.setAttribute('y2', r[1] * L); dot.setAttribute('cx', x); dot.setAttribute('cy', y); out.textContent = 'Siła ' + Math.round(k.p * 100) + '%' + (kind === 'armata' ? ' · kąt ' + Math.round(a * 57.3) + '°' : ''); }
    z.onpointerdown = function (e) { e.preventDefault(); on = e.pointerId; try { z.setPointerCapture(on); } catch (q1) { /* nic */ } x0 = e.clientX; y0 = e.clientY; x = y = 0; };
    z.onpointermove = function (e) { if (e.pointerId !== on) return; x = e.clientX - x0; y = e.clientY - y0; draw(); if (aim) { var k = calc(); aim(k.a, k.p); } };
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
      if (o.tap && o.shake !== false) sensor('devicemotion', function (e) { var a = e.acceleration || {}, m = Math.abs(a.x || 0) + Math.abs(a.y || 0) + Math.abs(a.z || 0), n = Date.now(); if (m > 17 && n - big > 600) { big = n; Z.buzz(20); act({ k: o.tap }); } }, function (f) { offs.push(f); });
    }
    function off() { offs.forEach(function (f) { f(); }); offs = []; }
    t.onclick = function () { if (offs.length) { off(); tilting = false; x = 0; show(); t.textContent = 'Steruj przechylaniem'; } else motion(); };
    if (tilting) motion();
    var iv = setInterval(function () { var m = { k: 't', x: Math.round(x * 50) / 50, g: g }, s = JSON.stringify(m); if (s !== last) { last = s; act(m, true); } }, 50);
    (o.onStop || Z.onStop)(function () { clearInterval(iv); off(); });
    if (o.ends) q(el, '.bal').insertAdjacentHTML('beforeend', '<em class="be">' + o.ends[0] + '</em><em class="be r">' + o.ends[1] + '</em>');
  }
  Z.balance = balance;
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

  /* Żonglowanie: lot rzeczy liczy telefon, żeby stuknięcia działały bez opóźnień. */
  var TOYS = ['⚽', '🐔', '🥿', '🎂', '🍉'];
  PAD.zongler = function (el, v, act) {
    el.innerHTML = '<div class="status" id="jgs">Stukaj po stronie, na którą spada!</div><div class="jug"><i class="hd l">🤲</i><i class="hd r">🤲</i></div>';
    var z = q(el, '.jug'), run = true, t0 = performance.now(), last = t0, it = [], busy = [0, 0], lost = v.me.d.lost, ups = 0, HAND = 0.8;
    Z.onStop(function () { run = false; });
    function free(side, T) { // dwie rzeczy nie spadają naraz do tej samej dłoni
      for (var k = 0; k < 6; k++) { var ok = true; it.forEach(function (o) { if (o.to === side && !o.out && Math.abs(o.T - o.t - T) < 0.34) ok = false; }); if (ok) return T; T += 0.2; } return T;
    }
    function add(now) { var to = it.length % 2, e = document.createElement('b'); e.textContent = TOYS[it.length % TOYS.length]; z.appendChild(e); it.push({ e: e, to: to, t: -0.4, T: free(to, 1.5), spin: 0 }); }
    function score() { $('jgs').textContent = 'Podbicia: ' + ups + ' · ' + (lost < 2 ? 'możesz upuścić: ' + (2 - lost) : 'ostatnia szansa!'); }
    (function f(now) {
      if (!run || !z.isConnected) return; now = now || performance.now();
      var dt = Math.min(0.1, (now - last) / 1000), s = (now - t0) / 1000, w = z.clientWidth, h = z.clientHeight; last = now;
      if (it.length < Math.min(5, 2 + Math.floor(s / 12))) add(now);
      it.forEach(function (o) {
        o.t += dt; var u = o.t / o.T, x = (o.to ? 0.25 + 0.5 * u : 0.75 - 0.5 * u), y = HAND - 4 * u * (1 - u) * 0.62;
        if (o.out) { o.out += dt; y = HAND + o.out * 0.9; x = o.to ? 0.75 : 0.25; if (o.out > 0.9) { o.out = 0; o.t = -0.2; o.to = 1 - o.to; o.T = free(o.to, 1.6); } }
        else if (o.t > o.T + 0.2) { o.out = 0.01; lost++; Z.buzz(120); act({ k: 'drop' }); score(); }
        else if (u < 0) { x = o.to ? 0.25 : 0.75; y = HAND; }
        o.spin += dt * 200; o.e.style.transform = 'translate(' + (x * w - 28) + 'px,' + (y * h - 34) + 'px) rotate(' + Math.round(o.spin) + 'deg)';
      });
      requestAnimationFrame(f);
    })();
    z.onpointerdown = function (e) {
      e.preventDefault(); var r = z.getBoundingClientRect(), side = e.clientX - r.left > r.width / 2 ? 1 : 0, best = null, now = performance.now(); if (now < busy[side]) return;
      it.forEach(function (o) { if (o.to === side && !o.out && o.T - o.t < 0.3 && (!best || o.T - o.t < best.T - best.t)) best = o; });
      var hd = q(z, side ? '.r' : '.l'); hd.classList.add('up'); setTimeout(function () { hd.classList.remove('up'); }, 130);
      if (!best) { busy[side] = now + 350; return; } // stukanie na oślep blokuje dłoń na chwilę
      var s = (now - t0) / 1000; best.to = 1 - side; best.t = 0; best.T = 9; best.T = free(best.to, Math.max(0.95, 1.5 - s * 0.008) + Math.random() * 0.25); ups++; Z.buzz(15); act({ k: 'up' }); score();
    };
    score();
  };
  PAD.sztanga = function (el, v, act) {
    var d = v.me.d, st = d.st, T = 800;
    if (st === 2 || st === 3) return void (el.innerHTML = '<div class="grow"></div><div class="status">' + (st === 3 ? d.best + ' kg w górze! 💪' : 'Łubudu! 💥') + '</div><p class="center muted">' + (st === 3 ? 'Dokładamy ' + 'ciężaru!' : d.left > 0 ? 'Zostały próby: ' + d.left : 'To była ostatnia próba.') + '</p><div class="grow"></div>');
    if (st === 1) { balance(el, v, act, { title: 'Trzymaj równo!', label: '', spring: false }); q(el, '.hold').style.display = 'none'; return; }
    el.innerHTML = '<div class="status">' + d.kg + ' kg: ' + d.what + '</div><div class="beat"><i></i><b>Hop!</b></div><p class="center" id="bq">Stuknij, gdy obręcz trafi w koło</p>';
    var z = q(el, '.beat'), r = q(z, 'i'), t0 = performance.now(), run = true, last = 0;
    Z.onStop(function () { run = false; });
    (function f() { if (!run || !z.isConnected) return; var k = ((performance.now() - t0) % T) / T; r.style.transform = 'scale(' + (1.9 - k * 0.9) + ')'; r.style.opacity = 0.25 + k * 0.75; requestAnimationFrame(f); })();
    z.onpointerdown = function (e) { e.preventDefault(); var n = performance.now(); if (n - last < 380) return; last = n; var k = ((n - t0) % T) / T, off = Math.min(k, 1 - k), g = Math.max(0, 1 - off / 0.3); act({ k: 'hop', q: Math.round(g * 100) / 100 }); Z.buzz(g > 0.35 ? 30 : 10); $('bq').textContent = g > 0.8 ? 'Idealnie!' : g > 0.35 ? 'Dobrze!' : k < 0.5 ? 'Za późno!' : 'Za wcześnie!'; z.className = 'beat ' + (g > 0.35 ? 'ok' : 'no'); setTimeout(function () { z.className = 'beat'; }, 160); };
  };
  PAD.golf = function (el, v, act) {
    var d = v.me.d;
    if (!d.still) return void (el.innerHTML = '<div class="grow"></div><div class="status">Piłka w ruchu…</div><p class="center muted">Uderzenia: ' + d.n + '</p><div class="grow"></div>');
    el.innerHTML = '<div class="status">' + (d.flip ? 'Jesteś na suficie: góra to dół!' : 'Uderzenie ' + (d.n + 1)) + '</div>' + SLING;
    var at = 0; sling(el, 'golf', function (a, p) { act({ k: 'sling', a: a, p: p }); }, function (a, p) { var n = performance.now(); if (n - at > 60) { at = n; act({ k: 'aim', a: a, p: p }, true); } });
  };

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
  /* Kształt ciastka: wygładzony obrys z kilku punktów, 160 równych odcinków w kwadracie od -1 do 1. */
  var COOKIE = {
    swinka: [-75, -5, -95, -15, -92, -42, -72, -32, -58, -40, -20, -50, 22, -50, 38, -82, 56, -48, 74, -30, 95, -20, 95, 10, 72, 16, 50, 42, 50, 82, 24, 82, 20, 52, -24, 52, -28, 82, -54, 82, -60, 42, -75, 20],
    kot: [-75, -10, -78, -88, -35, -52, 0, -56, 35, -52, 78, -88, 75, -10, 80, 30, 50, 70, 0, 85, -50, 70, -80, 30],
    kaczka: [-92, -12, -50, 5, -10, 5, 10, -20, 5, -60, 35, -88, 65, -66, 95, -50, 65, -36, 55, -10, 65, 30, 40, 70, -30, 75, -75, 40],
    kura: [-90, -38, -50, -5, -5, -5, 18, -40, 20, -70, 30, -92, 42, -74, 56, -90, 62, -60, 92, -45, 62, -34, 60, 10, 40, 55, 16, 66, 16, 92, -10, 92, -10, 66, -50, 45, -80, 10],
    kapec: [-95, 42, -90, 10, -50, 5, -10, -10, 20, -45, 70, -40, 95, 5, 95, 42, 40, 55, -40, 55],
    grzyb: [-90, 10, -80, -45, -35, -85, 35, -85, 80, -45, 90, 10, 35, 20, 40, 85, -40, 85, -35, 20],
    ogorek: [-92, -30, -75, -58, -30, -32, 30, -27, 75, -52, 95, -25, 70, 20, 20, 42, -30, 40, -75, 10],
    czajnik: [-55, 75, -65, 35, -95, 25, -95, -35, -50, -30, -25, -50, -10, -82, 10, -82, 25, -50, 50, -10, 95, -48, 70, 25, 55, 75]
  };
  Z.shape = function (n) {
    var c = COOKIE[n] || COOKIE.kot, m = c.length / 2, raw = [], len = [0], o = [], i, k, j = 0;
    function P(i, a) { return c[((i % m) + m) % m * 2 + a] / 100; }
    function cr(i, f, a) { var p = P(i - 1, a), q = P(i, a), r = P(i + 1, a), s = P(i + 2, a); return 0.5 * (2 * q + (r - p) * f + (2 * p - 5 * q + 4 * r - s) * f * f + (3 * q - p - 3 * r + s) * f * f * f); }
    for (i = 0; i < m; i++) for (k = 0; k < 24; k++) raw.push([cr(i, k / 24, 0), cr(i, k / 24, 1)]);
    raw.push(raw[0]);
    for (i = 1; i < raw.length; i++) len.push(len[i - 1] + Math.sqrt(Math.pow(raw[i][0] - raw[i - 1][0], 2) + Math.pow(raw[i][1] - raw[i - 1][1], 2)));
    for (i = 0; i <= 160; i++) { var L = len[len.length - 1] * i / 160; while (j < raw.length - 2 && len[j + 1] < L) j++; var f = (L - len[j]) / (len[j + 1] - len[j] || 1); o.push([raw[j][0] + (raw[j + 1][0] - raw[j][0]) * f, raw[j][1] + (raw[j + 1][1] - raw[j][1]) * f]); }
    return o;
  };
  PAD.ciastko = function (el, v, act) {
    var P = Z.shape(v.x.shape), pos = Math.round((Z.done || 0) * 160), N = P.length - 1, cracks = v.me.d.crack, sent = 0, d = P.map(function (p, i) { return (i ? 'L' : 'M') + (p[0] * 100).toFixed(1) + ' ' + (p[1] * 100).toFixed(1); }).join('');
    if (v.clock && v.clock.left > v.clock.total - 1500) pos = 0;
    el.innerHTML = top(v, 'Jedź palcem po linii') + '<div class="cookie"><svg viewBox="-115 -115 230 230"><circle r="112" fill="#d9a04e"/><circle r="104" fill="#e8b866"/><path d="' + d + '" fill="none" stroke="#a8702c" stroke-width="9" stroke-linejoin="round"/><path id="cdone" fill="none" stroke="#fff3d9" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/><g id="ccr" stroke="#5e3a12" stroke-width="4" fill="none"></g><circle id="cdot" r="11" fill="#e8331c"/></svg></div><p class="center" id="cst"></p>';
    var z = q(el, 'svg'), on = null;
    function pt(e) { var r = z.getBoundingClientRect(); return [((e.clientX - r.left) / r.width * 230 - 115) / 100, ((e.clientY - r.top) / r.height * 230 - 115) / 100]; }
    function show() { $('cdot').setAttribute('cx', P[pos][0] * 100); $('cdot').setAttribute('cy', P[pos][1] * 100); $('cdone').setAttribute('d', P.slice(0, pos + 1).map(function (p, i) { return (i ? 'L' : 'M') + p[0] * 100 + ' ' + p[1] * 100; }).join('')); $('cst').textContent = 'Pęknięcia: ' + cracks + ' z 3'; Z.done = pos / 160; }
    function crack(p) { cracks++; Z.buzz(120); act({ k: 'crack' }); on = null; var a = Math.random() * 6, s = 'M' + p[0] * 100 + ' ' + p[1] * 100; for (var i = 1; i < 5; i++) s += 'L' + (p[0] * 100 + Math.cos(a) * i * 13 + (Math.random() - 0.5) * 14) + ' ' + (p[1] * 100 + Math.sin(a) * i * 13 + (Math.random() - 0.5) * 14); $('ccr').innerHTML += '<path d="' + s + '"/>'; show(); }
    /* Napięcie ciastka 0–1: rośnie poza linią, przy szarpnięciu i mocnym nacisku, a przy spokojnym ruchu opada. */
    var strain = 0, off = 0, fast = 0, press = 0, pMin = 9, pMax = 0, lp = null, lt = 0, box = q(el, '.cookie'), buzzAt = 0;
    function move(e) {
      if (e.pointerId !== on || pos >= N) return;
      var p = pt(e), t = performance.now(), best = 9, at = pos; for (var i = pos; i <= Math.min(N, pos + 9); i++) { var g = Math.sqrt(Math.pow(P[i][0] - p[0], 2) + Math.pow(P[i][1] - p[1], 2)); if (g < best) { best = g; at = i; } }
      if (lp && t - lt > 4) fast = Math.max(fast, Math.sqrt(Math.pow(p[0] - lp[0], 2) + Math.pow(p[1] - lp[1], 2)) / (t - lt) * 1000); if (!lp || t - lt > 4) { lp = p; lt = t; }
      if (e.pressure > 0) { pMin = Math.min(pMin, e.pressure); pMax = Math.max(pMax, e.pressure); } press = pMax - pMin > 0.05 ? e.pressure : 0; // stała wartość znaczy, że telefon nie mierzy nacisku
      off = best < 0.13 ? 0 : best; if (!off && at > pos) { pos = at; show(); if (t - sent > 120 || pos >= N) { sent = t; act({ k: 'c', p: pos / N }, pos < N); } }
      if (best > 0.45) { strain = 0; off = 0; crack(p); }
    }
    var iv = setInterval(function () {
      var d = 0.06; if (on !== null && pos < N) strain += (off ? d * (0.45 + off * 2) : 0) + (fast > 3.5 ? Math.min(0.5, (fast - 3.5) * 0.09) : 0) + (press > 0.75 ? (press - 0.7) * d * 5 : 0);
      if (!off && fast < 3.5 || on === null) strain = Math.max(0, strain - d * 0.7); fast = 0;
      box.style.transform = strain > 0.3 ? 'translate(' + (Math.random() - 0.5) * strain * 7 + 'px,' + (Math.random() - 0.5) * strain * 7 + 'px)' : ''; $('cst').textContent = strain > 0.3 ? 'Trzeszczy! Delikatniej…' : 'Pęknięcia: ' + cracks + ' z 3';
      if (strain > 0.3 && performance.now() - buzzAt > 260) { buzzAt = performance.now(); Z.buzz(12); }
      if (strain >= 1 && lp) { strain = 0; off = 0; crack(lp); }
    }, 60);
    Z.onStop(function () { clearInterval(iv); });
    z.onpointerdown = function (e) { e.preventDefault(); var p = pt(e); if (Math.sqrt(Math.pow(P[pos][0] - p[0], 2) + Math.pow(P[pos][1] - p[1], 2)) > 0.3) return toast('Zacznij od czerwonej kropki.'); on = e.pointerId; lp = null; off = fast = 0; try { z.setPointerCapture(on); } catch (x) { /* nic */ } move(e); };
    z.onpointermove = move; z.onpointerup = z.onpointercancel = function (e) { if (e.pointerId === on) { on = null; off = 0; } };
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
    if (/^golf/.test(v.ev)) return '<div class="ocard2 small gtab">' + v.seats.map(function (s) { return '<span style="color:' + color(s.id) + '">' + nameOf(s.id) + ' ' + (s.end ? '✓' : '') + (s.d ? s.d.n : 0) + '</span>'; }).join('') + '</div>';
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

  DRAW.zongler = crew(function (s, i) { var a = qv(i), c = Z.ctx(), n = Z.st().seats.length, x0 = W * (i + 0.5) / n, t = performance.now() / 1000, k = Math.min(5, 2 + Math.floor((Z.st().clock ? Z.st().clock.total - Z.st().clock.left : 0) / 12000)); if (!s.end) for (var j = 0; j < k; j++) { var u = (t * 0.8 + j / k) % 1; c.font = '46px sans-serif'; c.textAlign = 'center'; c.fillText(TOYS[j], x0 + (u - 0.5) * Math.min(150, 1000 / n) * (j % 2 ? 1 : -1), 540 - 4 * u * (1 - u) * 330); } return s.end ? 'koniec' : '♥'.repeat(Math.max(0, 3 - (a ? a[0] : 0))); });
  DRAW.sztanga = crew(function (s, i) { var a = qv(i), c = Z.ctx(), n = Z.st().seats.length, x0 = W * (i + 0.5) / n, w = Math.min(110, 560 / n); if (!a) return ''; var y = a[0] === 1 || a[0] === 3 ? 330 : a[0] === 2 || a[0] === 4 ? 560 : 560 - a[1] * 110, d = a[0] === 1 ? a[2] * 45 : 0; Z.seg([x0 - w, y - d, x0 + w, y + d], '#dfe7ea', 10); P2(['🍉', '🛞', '📦', '🐄', '🚗', '🐘'][Math.min(5, a[0] === 3 ? a[3] - 1 : a[3])]); function P2(e) { c.font = Math.min(80, w) + 'px sans-serif'; c.textAlign = 'center'; c.fillText(e, x0 - w, y - d + 24); c.fillText(e, x0 + w, y + d + 24); } return a[0] === 4 ? s.d.best + ' kg' : 60 + a[3] * 40 + ' kg ' + '♥'.repeat(Math.max(0, 3 - a[4])); });
  DRAW.golf = function () {
    var v = Z.st(), l = Z.live(), c = Z.ctx(), x = v.x, S = 49; if (!x || !l || !l.q) return;
    function X(a) { return 60 + a * S; } function Y(b, z) { return 420 - b * S - (z || 0) * 22; } function P(a, b, t, z, h) { c.font = z + 'px sans-serif'; c.textAlign = 'center'; c.fillText(t, X(a), Y(b, h) + z * 0.35); }
    function at(f, a, b) { return f.z + (f.z2 - f.z) * (f.ax === 'x' ? (a - f.x0) / (f.x1 - f.x0) : (b - f.y0) / (f.y1 - f.y0)); }
    function poly(p, col) { c.beginPath(); p.forEach(function (q1, i) { if (i) c.lineTo(q1[0], q1[1]); else c.moveTo(q1[0], q1[1]); }); c.closePath(); c.fillStyle = col; c.fill(); }
    x.floors.slice().sort(function (a, b) { return Math.min(a.z, a.z2) - Math.min(b.z, b.z2); }).forEach(function (f) { // wyższe piętra są jaśniejsze i mają widoczny bok
      var A = at(f, f.x0, f.y0), B = at(f, f.x1, f.y0), C = at(f, f.x1, f.y1), D = at(f, f.x0, f.y1), up = x.flip && f.x0 >= x.flip[0] && f.x1 <= x.flip[1], k = Math.round(38 + (A + C) * 3.5);
      poly([[X(f.x0), Y(f.y0, A)], [X(f.x1), Y(f.y0, B)], [X(f.x1), Y(f.y0, 0) + 10], [X(f.x0), Y(f.y0, 0) + 10]], x.hole === 'lodowka' ? '#8fb3c4' : '#7a4a28'); poly([[X(f.x0), Y(f.y0, A)], [X(f.x1), Y(f.y0, B)], [X(f.x1), Y(f.y1, C)], [X(f.x0), Y(f.y1, D)]], up ? '#7a5cc2' : x.hole === 'lodowka' ? 'hsl(198,60%,' + (k + 38) + '%)' : 'hsl(112,36%,' + k + '%)');
    });
    x.hills.forEach(function (h) { c.beginPath(); c.arc(X(h[0]), Y(h[1], 1), h[2] * S, 0, 7); c.fillStyle = 'rgba(255,255,255,.13)'; c.fill(); });
    x.rails.concat(x.walls).forEach(function (w) { if (w[6] > 0.6 && w[6] !== 1.1) return; Z.seg([X(w[0]), Y(w[1], w[4]), X(w[2]), Y(w[3], w[5])], w[6] === 1.1 ? '#ffc233' : '#5b3a1f', 9); });
    x.pipes.forEach(function (p) { for (var i = 1; i < p.length; i++) Z.seg([X(p[i - 1][0]), Y(p[i - 1][1], p[i - 1][2]), X(p[i][0]), Y(p[i][1], p[i][2])], 'rgba(127,216,255,.6)', 26); });
    if (x.loop) { c.beginPath(); c.arc(X(x.loop.x), Y(0, 2), 80, 0, 7); c.lineWidth = 12; c.strokeStyle = '#ff8a3a'; c.stroke(); }
    x.posts.forEach(function (p) { Z.disc(X(p[0]), Y(p[1], p[4]), p[2] * S, '#fff3d9'); }); Z.disc(X(x.cup[0]), Y(x.cup[1], x.cup[2]), 22, '#10262b'); P(x.cup[0] + 0.1, x.cup[1] + 0.6, '⛳', 46, x.cup[2]);
    var m = l.q.m;
    if (x.hole === 'wiatrak') { if (m[1]) Z.seg([X(14), Y(-1, 2), X(14), Y(1, 2)], '#d8351f', 14); P(15, 2.4, '🥖', 80, 2); }
    if (x.hole === 'krowa') P(5.4, 3.3, m[0] ? '😋' : '🐄', 100);
    if (x.hole === 'lodowka') { Z.seg([X(23), Y(m[0] - 1.4), X(23), Y(m[0] + 1.4)], '#c9553a', 30); P(4.6, 1.7, '🧈', 60, 4); P(4.6, -1.7, '🥛', 60, 4); }
    if (x.hole === 'babcia') P(25.8, m[0], m[1] ? '😴' : '👵', m[2] > 0.5 ? 110 : 84, 1);
    if (x.moles) { x.moles.forEach(function (o, i) { Z.disc(X(o[0]), Y(o[1]), 28, '#5b3f28'); if (i === m[5]) P(o[0], o[1] + 0.1, '🐹', 52); }); P(m[0], m[1], '🦆', 56, m[2]); }
    v.seats.forEach(function (s, i) { var b = l.q.b[i]; if (!b || b[3] === 1 || b[3] === 3) return; var u = X(b[0]), w = Y(b[1], b[2]); if (b[4] !== null) Z.seg([u, w, u + Math.cos(b[4]) * b[5] * 170, w - Math.sin(b[4]) * b[5] * 170], color(s.id), 8); Z.disc(u, w, 15, '#10262b'); Z.disc(u, w, 12, color(s.id)); });
  };
  ['wiatrak', 'krowa', 'lodowka', 'sufit', 'babcia', 'krety'].forEach(function (h) { PAD['golf-' + h] = PAD.golf; DRAW['golf-' + h] = DRAW.golf; });

  GAMES.minigolf = Z.meet('<svg viewBox="0 0 48 48"><path d="M22 4l18 8-14 7v17h-4z" fill="currentColor"/><ellipse cx="24" cy="39" rx="19" ry="6" fill="currentColor"/><circle cx="12" cy="35" r="5" fill="#fff3d9"/></svg>');
  GAMES.refleks = Z.meet('<svg viewBox="0 0 48 48"><path fill="currentColor" d="M27 2L8 28h13l-4 18 23-28H26z"/></svg>');
  GAMES.przetrwanie = Z.meet('<svg viewBox="0 0 48 48"><circle cx="24" cy="9" r="7" fill="currentColor"/><path d="M12 24h24v20H12z" fill="currentColor"/><path d="M24 18l8 14H16z" fill="#fff3d9"/><path d="M18 40h12" stroke="#fff3d9" stroke-width="3"/></svg>');
  GAMES.strzelnica = Z.meet('<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="currentColor"/><circle cx="24" cy="24" r="13" fill="#fff3d9"/><circle cx="24" cy="24" r="7" fill="currentColor"/><path d="M24 1v10M24 37v10M1 24h10M37 24h10" stroke="currentColor" stroke-width="4"/></svg>');
})();
