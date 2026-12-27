(function () {
  var W = 1600, H = 900, g3 = null, wait = null, tr = null, cc = null, cv = null, cars = [], from = [], at = 0, st = null, drawn = false;
  function path(c, t) { c.beginPath(); c.moveTo(t[0][0], t[0][1]); for (var i = 1; i < t.length; i++) c.lineTo(t[i][0], t[i][1]); c.closePath(); }
  function road(c, v) {
    var t = v.track, h = v.half, i, a;
    c.fillStyle = '#2d6b3f'; c.fillRect(0, 0, W, H);
    for (i = 0; i < 260; i++) { c.fillStyle = i % 2 ? '#286239' : '#337546'; c.beginPath(); c.arc((i * 397) % W, (i * 211) % H, 10 + i % 17, 0, 7); c.fill(); }
    c.lineJoin = c.lineCap = 'round';
    path(c, t); c.strokeStyle = '#fff3d9'; c.lineWidth = h * 2 + 18; c.stroke();
    c.lineCap = 'butt'; c.setLineDash([26, 26]); c.strokeStyle = '#d8351f'; c.stroke(); c.setLineDash([]);
    path(c, t); c.strokeStyle = '#3c474b'; c.lineWidth = h * 2; c.stroke();
    path(c, t); c.setLineDash([22, 26]); c.strokeStyle = 'rgba(255,243,217,.4)'; c.lineWidth = 4; c.stroke(); c.setLineDash([]);
    a = Math.atan2(t[1][1] - t[0][1], t[1][0] - t[0][0]);
    c.save(); c.translate(t[0][0], t[0][1]); c.rotate(a);
    for (i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#10262b' : '#fff3d9'; c.fillRect(Math.floor(i / 8) * 11 - 11, -h + (i % 8) * h / 4 + 0, 11, h / 4); if (i > 7) { c.fillStyle = i % 2 ? '#fff3d9' : '#10262b'; c.fillRect(0, -h + (i % 8) * h / 4, 11, h / 4); } }
    c.restore();
  }
  function box(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.fill(); }
  function car(c, q, col) {
    c.save(); c.translate(q[1], q[2]); c.rotate(q[3]);
    c.fillStyle = 'rgba(0,0,0,.3)'; box(c, -19, -9, 42, 24, 6);
    c.fillStyle = '#10262b';
    [[-13, -14], [-13, 9]].forEach(function (p) { c.fillRect(p[0], p[1], 11, 5); });
    [[13, -11.5], [13, 11.5]].forEach(function (p) { c.save(); c.translate(p[0], p[1]); c.rotate(q[4] * 0.5); c.fillRect(-5, -2.5, 11, 5); c.restore(); });
    c.fillStyle = col; box(c, -21, -11, 42, 22, 7);
    c.fillStyle = '#10262b'; box(c, -7, -8, 15, 16, 4);
    c.fillStyle = '#fff3d9'; c.fillRect(17, -9, 4, 5); c.fillRect(17, 4, 4, 5);
    if (q[5]) { c.fillStyle = '#ff2a12'; c.fillRect(-23, -9, 4, 6); c.fillRect(-23, 3, 4, 6); }
    c.restore();
  }
  function frame(now) {
    if (!cv || !cv.isConnected) return;
    var k = Math.min(1, (now - at) / 40);
    cc.clearRect(0, 0, W, H);
    var list = cars.map(function (q, i) {
      var p = from[i];
      if (!p || p[0] !== q[0] || Math.abs(p[1] - q[1]) > 80) return q;
      var d = q[3] - p[3]; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
      return [q[0], p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k, p[3] + d * k, q[4], q[5]];
    });
    list.forEach(function (q) { car(cc, q, color(q[0])); });
    cc.font = '800 24px Baloo'; cc.textAlign = 'center'; cc.lineWidth = 6; cc.strokeStyle = 'rgba(16,38,43,.85)';
    list.forEach(function (q) { var n = People.get(q[0]).name; cc.strokeText(n, q[1], q[2] - 24); cc.fillStyle = color(q[0]); cc.fillText(n, q[1], q[2] - 24); });
    requestAnimationFrame(frame);
  }

  var stopPad = null;
  GAMES.wyscigi = {
    icon: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="18" fill="none" stroke="currentColor" stroke-width="6"/><path d="M7 21h34M24 26v16" stroke="currentColor" stroke-width="6"/><circle cx="24" cy="24" r="6" fill="#fff3d9"/></svg>',
    tv: {
      start: function (el) {
        g3 = wait = null;
        if (window.G3 && G3.on()) { el.innerHTML = '<div class="race d3"><div class="box"><div class="msg"></div></div><div class="list"></div></div>'; return; }
        el.innerHTML = '<div class="race"><div class="box"><canvas width="1600" height="900"></canvas><canvas width="1600" height="900"></canvas><div class="msg"></div></div><div class="list"></div></div>';
        var q = el.querySelectorAll('canvas');
        tr = q[0].getContext('2d'); cv = q[1]; cc = cv.getContext('2d'); cars = []; from = []; drawn = false;
        requestAnimationFrame(frame);
      },
      rt: function (d) { if (g3) return g3.rt(d.c); wait = d.c; from = cars; cars = d.c; at = performance.now(); },
      render: function (el, v, mid) {
        if (el.querySelector('.d3')) { if (!g3) { g3 = G3.race(el.querySelector('.box'), v); if (wait) g3.rt(wait); } g3.view(v); }
        else if (!drawn) { road(tr, v); drawn = true; }
        mid.textContent = v.closing ? 'Zwycięzca na mecie! Kończymy za chwilę' : v.laps + ' okrążenia';
        el.querySelector('.msg').innerHTML = v.phase === 'ready' ? 'Do startu…' + '<div style="width:30rem;margin:1rem auto">' + clockHtml(v.clock) + '</div>' : '';
        el.querySelector('.list').innerHTML = v.cars.slice().sort(function (a, b) { return a.pos - b.pos; }).map(function (s) {
          return '<div><b>' + s.pos + '</b>' + face(s.id) + '<span>' + nameOf(s.id) + '<small>' + (s.time ? 'meta ' + (s.time / 1000).toFixed(1).replace('.', ',') + ' s' : 'okr. ' + s.lap + '/' + v.laps) + '</small></span></div>';
        }).join('');
      }
    },
    pad: {
      start: function (el, act) {
        if (stopPad) stopPad();
        el.innerHTML = '<div class="info rinfo"><span>Miejsce<b id="rpos">–</b></span><span>Okrążenie<b id="rlap">–</b></span><button class="alt" id="tilt" hidden>Przechylanie</button></div><div class="cockpit"><div class="wheelbox"><svg class="wheel" viewBox="-100 -100 200 200"><circle r="82" fill="none" stroke="#10262b" stroke-width="30"/><circle r="82" fill="none" stroke="#ff6b4a" stroke-width="22"/><path d="M-72 0H72M0 0V74" stroke="#ff6b4a" stroke-width="20"/><circle r="26" fill="#ffc233"/><path d="M0-97v26" stroke="#fff3d9" stroke-width="10"/></svg></div><div class="pedals"><button data-p="b" class="no">Hamulec</button><button data-p="g" class="go">Gaz</button></div></div>';
        var s = 0, g = 0, b = 0, sent = '', deg = 0, on = null, a0 = 0, tilt = null, zero = null, wheel = el.querySelector('.wheel'), z = el.querySelector('.wheelbox');
        var iv = setInterval(function () {
          if (on === null && !tilt && deg) { deg *= 0.72; if (Math.abs(deg) < 1) deg = 0; turn(); } // kierownica sama się prostuje
          var m = { k: 's', s: Math.round(s * 50) / 50, g: g, b: b }, q = JSON.stringify(m);
          if (q !== sent) { sent = q; act(m, true); }
        }, 35);
        function turn() { wheel.style.transform = 'rotate(' + deg + 'deg)'; s = Math.max(-1, Math.min(1, deg / 80)); }
        function ang(e) { var r = z.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; }
        z.onpointerdown = function (e) { e.preventDefault(); if (tilt) return; on = e.pointerId; try { z.setPointerCapture(on); } catch (x) { /* nic */ } a0 = ang(e); };
        z.onpointermove = function (e) { if (e.pointerId !== on) return; var a = ang(e), d = a - a0; if (d > 180) d -= 360; if (d < -180) d += 360; a0 = a; deg = Math.max(-110, Math.min(110, deg + d)); turn(); };
        z.onpointerup = z.onpointercancel = function (e) { if (e.pointerId === on) on = null; };
        [].forEach.call(el.querySelectorAll('.pedals button'), function (q) {
          function set(v) { if (q.dataset.p === 'g') g = v; else b = v; q.style.opacity = v ? 1 : ''; }
          q.onpointerdown = function (e) { e.preventDefault(); try { q.setPointerCapture(e.pointerId); } catch (x) { /* nic */ } set(1); };
          q.onpointerup = q.onpointercancel = q.onlostpointercapture = function () { set(0); };
          q.oncontextmenu = function () { return false; };
        });
        function key(e) { // komputer zamiast telefonu: strzałki
          var v = e.type === 'keydown' ? 1 : 0;
          if (e.key === 'ArrowUp') g = v; else if (e.key === 'ArrowDown') b = v;
          else if (e.key === 'ArrowLeft') { on = v ? 'k' : null; deg = v ? -70 : deg; turn(); } else if (e.key === 'ArrowRight') { on = v ? 'k' : null; deg = v ? 70 : deg; turn(); } else return;
          e.preventDefault();
        }
        addEventListener('keydown', key); addEventListener('keyup', key);
        /* Obrót telefonu względem siły ciężkości; punkt zero to chwila włączenia. */
        function motion(e) {
          var q = e.accelerationIncludingGravity;
          if (!q || q.x === null || Math.abs(q.x) + Math.abs(q.y) < 2) return;
          var a = Math.atan2(q.x, q.y) * 180 / Math.PI;
          if (zero === null) zero = a;
          var d = zero - a; if (d > 180) d -= 360; if (d < -180) d += 360;
          deg += (Math.max(-100, Math.min(100, d * 1.8)) - deg) * 0.4; turn();
        }
        var bt = $('tilt');
        bt.hidden = !(window.isSecureContext && window.DeviceMotionEvent && 'ontouchstart' in window);
        bt.onclick = function () {
          if (tilt) { removeEventListener('devicemotion', motion); tilt = null; bt.textContent = 'Przechylanie'; return; }
          function start() { zero = null; tilt = 1; on = null; addEventListener('devicemotion', motion); bt.textContent = 'Palcem'; toast('Trzymaj telefon jak kierownicę i przechylaj na boki.'); }
          if (DeviceMotionEvent.requestPermission) DeviceMotionEvent.requestPermission().then(function (r) { if (r === 'granted') start(); else toast('Telefon nie zezwolił na czujnik ruchu.'); }).catch(function () { toast('Czujnik ruchu jest niedostępny.'); }); else start();
        };
        var mo = new MutationObserver(function () { if (!z.isConnected) stopPad(); });
        mo.observe(el, { childList: true });
        stopPad = function () { stopPad = null; mo.disconnect(); clearInterval(iv); removeEventListener('keydown', key); removeEventListener('keyup', key); removeEventListener('devicemotion', motion); };
      },
      render: function (el, v) {
        if (!$('rpos')) return;
        var m = v.me;
        $('rpos').textContent = m ? m.pos + ' z ' + v.count : 'widz';
        $('rlap').textContent = m ? (m.time ? 'meta!' : m.lap + '/' + v.laps) : '–';
      }
    }
  };
})();
