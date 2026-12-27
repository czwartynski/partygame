(function () {
  var W = 1600, H = 780, INK = '#10262b', PAPER = '#fff3d9', TAU = Math.PI * 2;
  var c = null, cv = null, st = null, live = null, sm = [], spin = [0, 0], pos = 0, last = 0, ev = '', g3 = null;

  function disc(x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function text(s, x, y, size, col, align) { c.font = '800 ' + size + 'px Baloo'; c.fillStyle = col || PAPER; c.textAlign = align || 'center'; c.fillText(s, x, y); }
  function head(id, x, y, r) { disc(x, y, r, color(id)); c.font = r * 1.15 + 'px sans-serif'; c.textAlign = 'center'; c.fillStyle = INK; c.fillText(People.get(id).avatar, x, y + r * 0.4); }
  function name(id) { return People.get(id).name; }
  function seg(a, col, w) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(a[0], a[1]); for (var i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]); c.stroke(); }

  var DRAW = {
    sprint: function (t) {
      var n = st.seats.length, h = Math.min(120, 720 / n), y0 = (H - n * h) / 2, x0 = 260, x1 = 1480;
      st.seats.forEach(function (s, i) {
        var y = y0 + i * h, p = sm[i] / st.goal, x = x0 + (x1 - x0) * p, mv = !s.end && live && Math.abs(live.v[i] - sm[i]) > 0.05, r = Math.min(34, h * 0.32);
        c.fillStyle = i % 2 ? '#b9492f' : '#c8553a'; c.fillRect(0, y, W, h);
        c.fillStyle = 'rgba(255,243,217,.6)'; c.fillRect(0, y, W, 3);
        text(name(s.id), 20, y + h / 2 + 10, 28, PAPER, 'left');
        var g = y + h * 0.88, a = mv ? Math.sin(sm[i] * 3) : 0.3;
        c.lineCap = 'round';
        seg([x, y + h * 0.5, x + a * r * 0.9, g], INK, 8); seg([x, y + h * 0.5, x - a * r * 0.9, g], INK, 8);
        head(s.id, x, y + h * 0.42 - (mv ? Math.abs(a) * 4 : 0), r);
        if (s.end) text(s.text || '✓', x + r + 12, y + h / 2 + 10, 30, PAPER, 'left');
      });
      for (var k = 0; k < n * 4; k++) { c.fillStyle = k % 2 ? INK : PAPER; c.fillRect(x1 + 30, y0 + k * h / 4, 14, h / 4); c.fillStyle = k % 2 ? PAPER : INK; c.fillRect(x1 + 44, y0 + k * h / 4, 14, h / 4); }
    },
    lina: function (t, dt) {
      var y = 330, L = 330, R2 = 1270, mid = W / 2 + pos * 380, sway = Math.sin(t * 9) * 3;
      c.fillStyle = '#2d6b3f'; c.fillRect(0, 470, W, H);
      c.fillStyle = '#6b4a2a'; c.fillRect(W / 2 - 60, 470, 120, 26);
      [[L, 0], [R2, 1]].forEach(function (q) {
        var x = q[0], k = q[1], gain = (k ? pos : -pos), r = 62 + gain * 34, a = spin[k] * TAU * (k ? 1 : -1);
        c.fillStyle = '#6b4a2a'; c.fillRect(x - 14, y, 28, 160);
        // lina nawija się na bęben: więcej zwojów po stronie, która wygrywa
        for (var z = 0; z < 6; z++) { c.strokeStyle = z % 2 ? '#d9b36c' : '#b98d45'; c.lineWidth = r / 7; c.beginPath(); c.arc(x, y, r * (z + 1) / 6.5, 0, TAU); c.stroke(); }
        c.save(); c.translate(x, y); c.rotate(a);
        seg([0, 0, 118, 0], '#10262b', 14); disc(118, 0, 20, '#ff6b4a'); disc(0, 0, 18, INK);
        c.restore();
      });
      var ly = y - 40;
      seg([L, ly, mid, ly + 8 + sway, R2, ly], '#d9b36c', 13);
      for (var i = L + 30; i < R2 - 20; i += 28) { var o = (pos * 380 + i) % 1; seg([i + o, ly - 4, i + 10 + o, ly + 12], '#8f6a30', 4); }
      c.fillStyle = '#ff6b4a'; c.beginPath(); c.moveTo(mid - 16, ly + sway); c.lineTo(mid + 16, ly + sway); c.lineTo(mid, ly + 78 + sway); c.fill();
      seg([W / 2 - 380, 440, W / 2 - 380, 500], PAPER, 6); seg([W / 2 + 380, 440, W / 2 + 380, 500], PAPER, 6); seg([W / 2, 455, W / 2, 500], PAPER, 4);
      [0, 1].forEach(function (k) {
        st.seats.filter(function (s) { return s.team === k; }).forEach(function (s, i) {
          var x = (k ? 1150 : 90) + (i % 4) * 150 - (k ? 90 : 0), yy = 580 + (i > 3 ? 110 : 0);
          head(s.id, x, yy, 38); text(name(s.id), x, yy + 66, 21);
        });
      });
      text(pos < -0.02 ? '◀ Lewi ciągną' : pos > 0.02 ? 'Prawi ciągną ▶' : 'Kręćcie!', W / 2, 110, 58);
    },
    balon: function (t) {
      var n = st.seats.length;
      st.seats.forEach(function (s, i) {
        var x = W * (i + 0.5) / n, v = sm[i], r = 16 + v * 0.86 * Math.min(1, 5.5 / n + 0.2), y = 590 - r * 1.15, wob = s.end ? 0 : Math.sin(t * 20 + i) * v / 45;
        if (s.boom) { text('BUM!', x, 420, Math.min(70, 420 / n + 14), '#ff6b4a'); for (var k = 0; k < 8; k++) { var a = k * TAU / 8; seg([x + Math.cos(a) * 60, 400 + Math.sin(a) * 60, x + Math.cos(a) * 90, 400 + Math.sin(a) * 90], '#ffc233', 6); } }
        else {
          c.fillStyle = color(s.id); c.beginPath(); c.ellipse(x + wob, y, r, r * 1.15, 0, 0, TAU); c.fill();
          c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(x - r * 0.35 + wob, y - r * 0.45, r * 0.16, r * 0.28, 0.5, 0, TAU); c.fill();
          if (v > 12) text(Math.round(v) + ' cm', x, y + 10, Math.min(34, 14 + r / 3), INK);
        }
        seg([x, 590, x, 640], PAPER, 5);
        head(s.id, x, 668, 30); text(name(s.id) + (s.end && !s.boom ? ' ✓' : ''), x, 728, Math.min(28, 200 / n + 8));
      });
    },
    refleks: function () {
      var go = st.sig === 'go', sh = st.sig === 'shown';
      disc(W / 2, 300, 230, INK); disc(W / 2, 300, 205, go ? '#5fd38d' : sh ? '#2f757a' : '#d8351f');
      text(go ? 'TERAZ!' : sh ? 'Próba ' + st.try : 'Czekaj…', W / 2, 322, 76, INK);
      var n = st.seats.length;
      st.seats.forEach(function (s, i) {
        var x = W * (i + 0.5) / n;
        head(s.id, x, 610, 32); text(name(s.id), x, 672, Math.min(26, 200 / n + 8));
        text(s.hit === null ? '' : s.hit >= 1000 ? (st.sig === 'wait' ? 'za wcześnie!' : 'pudło') : s.hit + ' ms', x, 725, Math.min(36, 230 / n + 8), '#ffc233');
      });
    },
    luk: function () {
      var n = st.seats.length, cols = n <= 4 ? n : Math.ceil(n / 2), rows = Math.ceil(n / cols), r = Math.min(W / cols / 2 - 40, (H / rows) / 2 - 48);
      st.seats.forEach(function (s, i) {
        var x = W * (i % cols + 0.5) / cols, y = H * (Math.floor(i / cols) + 0.5) / rows - 18;
        ['#fff3d9', '#10262b', '#5bb8ff', '#ff6b4a', '#ffc233'].forEach(function (q, k) { disc(x, y, r * (1 - k * 0.2), q); });
        s.arrows.forEach(function (a) { var ax = x + a[0] * r, ay = y + a[1] * r; disc(ax, ay, 11, PAPER); disc(ax, ay, 8, color(s.id)); seg([ax, ay, ax + 26, ay - 22], INK, 5); });
        head(s.id, x - r * 0.75, y + r + 26, 22);
        text(name(s.id) + ': ' + s.arrows.reduce(function (q, a) { return q + a[2]; }, 0), x - r * 0.75 + 32, y + r + 36, 28, PAPER, 'left');
      });
    },
    mlot: function () {
      c.fillStyle = '#2d6b3f'; c.beginPath(); c.moveTo(90, 390); c.arc(90, 390, 1480, -0.27, 0.27); c.fill();
      for (var m = 20; m <= 90; m += 10) { c.strokeStyle = 'rgba(255,243,217,.55)'; c.lineWidth = 3; c.beginPath(); c.arc(90, 390, m * 16, -0.27, 0.27); c.stroke(); text(m + ' m', 90 + m * 16 * Math.cos(0.27) - 6, 390 + m * 16 * Math.sin(0.27) + 34, 24); }
      disc(90, 390, 46, '#a9cdc9');
      st.seats.forEach(function (s, i) {
        s.throws.forEach(function (q, k) {
          if (!q[0]) return;
          var a = q[1] * 0.25 + (i - st.seats.length / 2) * 0.012, x = 90 + q[0] * 16 * Math.cos(a), y = 390 + q[0] * 16 * Math.sin(a);
          disc(x, y, 9, INK); head(s.id, x, y - 30, 22); text(q[0].toFixed(1).replace('.', ','), x, y + 32, 24);
        });
        var fy = 40 + i * 40;
        text(name(s.id) + ': ' + (s.throws.length ? s.throws.map(function (q) { return q[0] ? q[0].toFixed(1).replace('.', ',') : 'spalony'; }).join(', ') : '–'), 20, fy > 280 ? fy + 220 : fy, 24, color(s.id), 'left');
      });
    }
  };

  DRAW.kamera = DRAW.sprint;

  function frame(now) {
    if (!cv || !cv.isConnected) return;
    var dt = Math.min(0.1, (now - last) / 1000 || 0);
    last = now;
    if (st && st.phase !== 'intro' && st.phase !== 'result' && DRAW[st.ev]) {
      if (live && live.ev === st.ev) {
        var k = Math.min(1, dt * 9);
        for (var i = 0; i < live.v.length; i++) sm[i] = (sm[i] || 0) + (live.v[i] - (sm[i] || 0)) * k;
        if (live.pull) { pos += ((live.pos || 0) - pos) * k; spin = [0, 1].map(function (q) { return spin[q] + (live.pull[q] - spin[q]) * k; }); }
      }
      for (var j = 0; j < st.seats.length; j++) sm[j] = sm[j] || 0;
      c.clearRect(0, 0, W, H);
      DRAW[st.ev](now / 1000, dt);
    }
    requestAnimationFrame(frame);
  }

  /* ---------- telefon ---------- */
  var key = '', stopUi = null;
  /* Kółka palcem: oddaje obroty (dodatnie), prędkość rad/s i kąt. */
  function crank(el, onMove, onUp) {
    var on = null, a0 = 0, dir = 0, acc = 0, t0 = 0, w = 0;
    function ang(e) { var r = el.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); }
    el.onpointerdown = function (e) { e.preventDefault(); if (on !== null) return; on = e.pointerId; try { el.setPointerCapture(on); } catch (x) { /* nic */ } a0 = ang(e); t0 = performance.now(); w = 0; onMove(0, 0, a0); };
    el.onpointermove = function (e) {
      if (e.pointerId !== on) return;
      var a = ang(e), d = a - a0, t = performance.now();
      if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
      a0 = a;
      dir = dir * 0.9 + d * 0.1; // szarpanie w tę i z powrotem się nie liczy
      var good = d * dir > 0 ? Math.abs(d) : 0, dt = Math.max(0.004, (t - t0) / 1000);
      t0 = t;
      w += (good / dt - w) * Math.min(1, dt * 7);
      onMove(good / TAU, w, a, dir > 0 ? 1 : -1);
    };
    el.onpointerup = el.onpointercancel = function (e) { if (e.pointerId !== on) return; on = null; if (onUp) onUp(performance.now() - t0 > 150 ? 0 : w, a0); };
  }
  function batch(act) { // zbiera ruchy i wysyła 10 razy na sekundę
    var n = 0, iv = setInterval(function () { if (n) { act({ k: 'n', n: Math.round(n * 1000) / 1000 }, true); n = 0; } }, 100);
    stopUi = function () { clearInterval(iv); };
    return function (d) { n += d; };
  }
  function buzz(n) { if (navigator.vibrate) try { navigator.vibrate(n); } catch (e) { /* nic */ } }

  /* ---- kamera: liczymy, jaka część obrazu się zmienia. Obraz nie opuszcza telefonu. ---- */
  var cam = null;
  function camOff() { if (cam) { cam.stream.getTracks().forEach(function (t) { t.stop(); }); cam = null; } }
  function camOn(done) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return done(false);
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } } }).then(function (s) {
      camOff();
      var v = document.createElement('video');
      v.muted = true; v.setAttribute('playsinline', ''); v.srcObject = s; v.play();
      cam = { stream: s, video: v };
      done(true);
    }).catch(function () { done(false); });
  }
  function watchMotion(onMove) {
    var q = document.createElement('canvas'), w = q.width = 48, h = q.height = 36, x = q.getContext('2d', { willReadFrequently: true }), prev = null, level = 0;
    var iv = setInterval(function () {
      if (!cam || cam.video.readyState < 2) return;
      x.drawImage(cam.video, 0, 0, w, h);
      var d = x.getImageData(0, 0, w, h).data, now = new Float32Array(w * h), i, mean = 0, moved = 0;
      for (i = 0; i < now.length; i++) now[i] = (d[i * 4] + d[i * 4 + 1] * 2 + d[i * 4 + 2]) / 4;
      if (prev) {
        for (i = 0; i < now.length; i++) mean += now[i] - prev[i];
        mean /= now.length; // zmiana światła w pokoju to nie ruch
        for (i = 0; i < now.length; i++) if (Math.abs(now[i] - prev[i] - mean) > 16) moved++;
        level += (Math.max(0, Math.min(1, (moved / now.length - 0.015) / 0.14)) - level) * 0.45;
        onMove(level);
      }
      prev = now;
    }, 80);
    return function () { clearInterval(iv); };
  }
  function camIntro(el, v) {
    function show(state) {
      el.innerHTML = '<h2>' + esc(v.name) + '</h2>' + clockHtml(v.clock) + (state === 'ok' ? '<div class="cam"></div><p class="center">Oprzyj telefon i odejdź dwa kroki, tak żeby było widać całą sylwetkę.</p>'
        : '<p style="margin:12px 0">Telefon popatrzy, jak biegniesz w miejscu. Obraz zostaje w telefonie, nigdzie go nie wysyłamy.</p>' + (state === 'no' ? '<p class="muted">Kamera jest niedostępna, więc pobiegniesz stukaniem w ekran.</p>' : '<button class="big" id="camb">Włącz kamerę</button><p class="muted center" style="margin-top:12px">Bez kamery pobiegniesz stukaniem w ekran.</p>'));
      if (state === 'ok') el.querySelector('.cam').appendChild(cam.video);
      if ($('camb')) $('camb').onclick = function () { camOn(function (ok) { if (key.indexOf('intro') >= 0) show(ok ? 'ok' : 'no'); else if (!ok) toast('Kamera jest niedostępna.'); }); };
    }
    show(cam ? 'ok' : 'ask');
  }

  var PAD = {
    kamera: function (el, v, act) {
      if (!cam) return PAD.sprint(el, v, act);
      el.innerHTML = '<div class="status">Biegnij w miejscu!</div>' + clockHtml(v.clock) + '<div class="cam"></div><div class="meter"><i></i></div>';
      el.querySelector('.cam').appendChild(cam.video);
      cam.video.play();
      var bar = el.querySelector('.meter i'), add = batch(act), end = stopUi, off = watchMotion(function (m) { bar.style.transform = 'scaleX(' + m + ')'; if (m > 0.05) add(m * 0.56); });
      stopUi = function () { end(); off(); };
    },
    sprint: function (el, v, act) {
      el.innerHTML = '<div class="status">Biegnij!</div><div class="steer"><button data-f="0">Lewa</button><button data-f="1">Prawa</button></div>';
      var add = batch(act), prev = -1;
      [].forEach.call(el.querySelectorAll('.steer button'), function (b) {
        b.onpointerdown = function (e) { e.preventDefault(); var f = +b.dataset.f; if (f === prev) return; prev = f; add(1); [].forEach.call(el.querySelectorAll('.steer button'), function (q) { q.className = q === b ? '' : 'down'; }); };
      });
    },
    lina: function (el, v, act) {
      el.innerHTML = '<div class="status">Kręć kółka! Ciągniesz w ' + (v.me.team ? 'prawo ▶' : '◀ lewo') + '</div><div class="crank"><i class="drum"></i><b class="arm"></b></div><p class="center muted">Im szybciej, tym mocniej</p>';
      var add = batch(act), z = el.querySelector('.crank'), arm = z.querySelector('.arm'), drum = z.querySelector('.drum'), tot = 0;
      crank(z, function (d, w, a) { add(d); var q = Math.floor(tot); tot += d; if (Math.floor(tot) > q) buzz(10); arm.style.transform = 'rotate(' + a + 'rad)'; drum.style.transform = 'scale(' + Math.min(1.7, 0.7 + tot / 40) + ')'; });
    },
    balon: function (el, v, act) {
      el.innerHTML = '<div class="status">Pompuj!</div><button class="pump"><i></i>Pompuj</button><div class="row"><button class="big no" id="ostop">Stop, wystarczy!</button></div>';
      var b = el.querySelector('.pump'), s = 1;
      b.onpointerdown = function (e) { e.preventDefault(); act({ k: 'n', n: 1 }); s += 0.05; b.querySelector('i').style.transform = 'scale(' + Math.min(3.4, s) + ')'; };
      $('ostop').onclick = function () { act({ k: 'stop' }); };
    },
    refleks: function (el, v, act) {
      var m = v.me, go = v.sig === 'go';
      var tx = m.hit !== null ? (m.hit >= 1000 ? (v.sig === 'wait' ? 'Za wcześnie!' : 'Pudło') : m.hit + ' ms') : go ? 'TERAZ!' : 'Czekaj na zielone…';
      el.innerHTML = '<p class="center muted">Próba ' + v.try + ' z 3</p><button class="light ' + (m.hit !== null ? 'off' : go ? 'go' : 'wait') + '">' + tx + '</button>';
      var t0 = performance.now(), b = el.querySelector('.light'), used = m.hit !== null;
      requestAnimationFrame(function () { t0 = performance.now(); }); // liczymy od pokazania zielonego na tym telefonie
      b.onpointerdown = function (e) { e.preventDefault(); if (used) return; used = true; act(go ? { k: 'ms', ms: performance.now() - t0 } : { k: 'early' }); };
    },
    luk: function (el, v, act) {
      var m = v.me, left = v.shots - m.arrows.length, lastA = m.arrows[m.arrows.length - 1];
      el.innerHTML = '<div class="status">' + (lastA ? 'Trafienie za ' + lastA[2] + '. ' : '') + (left ? 'Strzały: ' + left : 'Koniec strzałów') + '</div><div class="aim"><svg viewBox="-100 -100 200 200"><circle r="100" fill="#fff3d9"/><circle r="80" fill="#10262b"/><circle r="60" fill="#5bb8ff"/><circle r="40" fill="#ff6b4a"/><circle r="20" fill="#ffc233"/>' + m.arrows.map(function (a) { return '<circle cx="' + a[0] * 100 + '" cy="' + a[1] * 100 + '" r="6" fill="#5fd38d" stroke="#10262b" stroke-width="2"/>'; }).join('') + '<g id="cross" fill="none" stroke="#5fd38d" stroke-width="5"><circle r="15"/><path d="M-26 0h52M0-26v52"/></g></svg></div><p class="center muted">' + (left ? 'Przytrzymaj i puść' : 'Czekamy na resztę') + '</p>';
      var z = el.querySelector('.aim'), g = $('cross'), hold = 0, run = true, x = 0, y = 0, ph = Math.random() * 9;
      if (!left) return void (g.style.display = 'none');
      stopUi = function () { run = false; };
      (function step(t) {
        if (!run || !z.isConnected) return;
        // Naciągnięty łuk celuje spokojniej, ale po dwóch sekundach ręka zaczyna drżeć.
        var s = hold ? (performance.now() - hold) / 1000 : 0, amp = hold ? (s < 1.8 ? 0.75 - s * 0.3 : 0.21 + (s - 1.8) * 0.5) : 0.8, q = (t || 0) / 1000 + ph;
        x = amp * Math.sin(q * 2.3) + 0.12 * Math.sin(q * 5.7); y = amp * Math.cos(q * 1.7) + 0.12 * Math.cos(q * 6.3);
        g.setAttribute('transform', 'translate(' + x * 100 + ' ' + y * 100 + ')');
        g.setAttribute('stroke', hold ? '#fff3d9' : '#5fd38d');
        requestAnimationFrame(step);
      })();
      z.onpointerdown = function (e) { e.preventDefault(); try { z.setPointerCapture(e.pointerId); } catch (q) { /* nic */ } hold = performance.now(); };
      z.onpointerup = z.onpointercancel = function () { if (!hold) return; var long = performance.now() - hold > 250; hold = 0; if (!long) return toast('Przytrzymaj dłużej, żeby naciągnąć łuk.'); buzz(25); act({ k: 'shot', x: x, y: y }); };
    },
    mlot: function (el, v, act) {
      var m = v.me, left = v.shots - m.throws.length, lt = m.throws[m.throws.length - 1];
      el.innerHTML = '<div class="status">' + (lt ? (lt[0] ? 'Rzut: ' + lt[0].toFixed(1).replace('.', ',') + ' m. ' : 'Spalony! ') : '') + (left ? 'Rzuty: ' + left : '') + '</div><div class="crank hammer"><u></u><b class="arm"></b></div><p class="center muted" id="spd">' + (left ? 'Kręć i puść na górze, w zielonym polu' : 'Czekamy na resztę') + '</p>';
      if (!left) return;
      var z = el.querySelector('.crank'), arm = z.querySelector('.arm');
      crank(z, function (d, w, a) { arm.style.transform = 'rotate(' + a + 'rad)'; $('spd').textContent = 'Prędkość: ' + Math.round(Math.min(26, w) * 3.5) + ' km/h'; }, function (w, a) {
        if (w < 3) return toast('Za wolno! Rozkręć młot i puść w ruchu.');
        var off = a + Math.PI / 2; if (off > Math.PI) off -= TAU;
        buzz(30); act({ k: 'throw', w: w, off: off });
      });
    }
  };

  /* Wspólny widok zawodów: olimpiada, refleks, przetrwanie i strzelnica. */
  window.ZAW = { DRAW: DRAW, PAD: PAD, W: W, H: H, disc: disc, text: text, head: head, name: name, seg: seg, crank: crank, batch: batch, buzz: buzz, screen: function () { return ''; }, ctx: function () { return c; }, st: function () { return st; }, live: function () { return live; }, sm: function (i) { return sm[i] || 0; }, onStop: function (f) { stopUi = f; }, keep: { luk: 1, mlot: 1 } };
  function meet(icon) { return {
    icon: icon,
    tv: VIEW.tv, pad: VIEW.pad
  }; }
  ZAW.meet = meet;
  var VIEW = {
    icon: '<svg viewBox="0 0 48 48"><path fill="currentColor" d="M14 5h20v6h9c0 11-5 16-11 17-2 3-4 4-5 5v5h8v6H13v-6h8v-5c-1-1-3-2-5-5C10 27 5 22 5 11h9z"/><path d="M24 12l2.5 5 5.5.7-4 3.8 1 5.5-5-2.7-5 2.7 1-5.5-4-3.8 5.5-.7z" fill="#fff3d9"/></svg>',
    tv: {
      start: function (el) {
        g3 = null;
        if (window.G3 && G3.on()) { el.innerHTML = '<div class="oli d3"><div class="oscreen"></div><div class="ocl"></div><div class="ocard"></div></div>'; g3 = G3.olympics(el.firstChild); st = live = null; ev = ''; return; }
        el.innerHTML = '<div class="oli"><canvas width="' + W + '" height="' + H + '"></canvas><div class="oscreen"></div><div class="ocl"></div><div class="ocard"></div></div>';
        cv = el.querySelector('canvas'); c = cv.getContext('2d'); st = live = null; ev = '';
        requestAnimationFrame(frame);
      },
      rt: function (d) { live = d; if (g3) g3.rt(d); },
      render: function (el, v, mid) {
        st = v;
        if (ev !== v.ev) { ev = v.ev; sm = []; pos = 0; spin = [0, 0]; live = null; }
        mid.textContent = 'Konkurencja ' + v.no + ' z ' + v.count + ': ' + v.name;
        el.querySelector('.ocl').innerHTML = v.phase === 'play' ? clockHtml(v.clock) : '';
        var scr = el.querySelector('.oscreen'), sh = v.phase === 'play' ? ZAW.screen(v) : ''; if (scr.was !== sh) { scr.was = sh; scr.innerHTML = sh; }
        var card = el.querySelector('.ocard');
        card.hidden = v.phase === 'play';
        card.className = 'ocard ' + v.phase;
        if (g3) g3.view(v); else cv.style.visibility = v.phase === 'play' ? 'visible' : 'hidden';
        if (v.phase === 'intro') card.innerHTML = '<h2>' + esc(v.name) + '</h2><p>' + esc(v.how) + '</p><div style="width:40rem;margin:2rem auto">' + clockHtml(v.clock) + '</div>' + (v.seats[0] && v.seats[0].team !== undefined ? '<div class="teams">' + [0, 1].map(function (k) { return '<div>' + v.seats.filter(function (s) { return s.team === k; }).map(function (s) { return face(s.id) + ' ' + nameOf(s.id); }).join('<br>') + '</div>'; }).join('<b>kontra</b>') + '</div>' : '');
        else if (v.phase === 'result') card.innerHTML = '<h2>' + esc(v.name) + '</h2><ol>' + v.seats.slice().sort(function (a, b) { return a.place - b.place; }).map(function (s) {
          return '<li><span>' + (s.place < 4 && (s.team === undefined || s.place === 1) ? ['🥇', '🥈', '🥉'][s.place - 1] : s.place + '.') + '</span>' + face(s.id) + '<strong>' + nameOf(s.id) + '</strong><em>' + esc(s.text) + '</em><b class="plus">+' + s.got + '</b><b>' + s.score + '</b></li>';
        }).join('') + '</ol>';
      }
    },
    pad: {
      start: function () { key = ''; },
      stop: function () { if (stopUi) stopUi(); stopUi = null; camOff(); },
      render: function (el, v, act) {
        var m = v.me;
        var k = [v.no, v.ev, v.phase, v.sig, v.try, m && m.end, m && m.hit, m && m.arrows.length, m && m.throws.length, m && m.d && m.d.k].join();
        if (k === key) return;
        key = k;
        if (stopUi) { stopUi(); stopUi = null; }
        el.onclick = null;
        if (v.ev !== 'kamera' || v.phase === 'result') camOff();
        if (!m) return void (el.innerHTML = '<div class="status">Startujesz od następnej konkurencji</div>');
        if (v.phase === 'intro' && v.ev === 'kamera') camIntro(el, v);
        else if (v.phase === 'intro') el.innerHTML = '<div class="grow"></div><div class="center"><h2>' + esc(v.name) + '</h2><p>' + esc(v.how) + '</p></div><div class="grow"></div>' + clockHtml(v.clock);
        else if (v.phase === 'result') el.innerHTML = '<div class="grow"></div><div class="center"><h2>' + (m.place === 1 ? 'Złoto! 🥇' : m.place + '. miejsce') + '</h2><p class="muted">' + esc(m.text) + ' · +' + m.got + ' pkt</p><p class="muted">Razem: ' + m.score + ' pkt</p></div><div class="grow"></div>';
        else if (m.end && !ZAW.keep[v.ev]) el.innerHTML = '<div class="grow"></div><div class="status">' + (m.d && m.d.msg ? esc(m.d.msg) : m.boom ? 'BUM! Balon pękł' : v.ev === 'balon' ? 'Balon bezpieczny!' : 'Meta!') + '</div><div class="grow"></div>';
        else PAD[v.ev](el, v, act);
      }
    }
  };
  GAMES.olimpiada = meet(VIEW.icon);
})();
