(function () {
  var W = 2600, H = 1462, g3 = null, wait = null, cv = null, cc = null, bg = null, cars = [], from = [], things = [], gone = [], at = 0, view = null;
  var IT = { turbo: ['🚀', 'Turbo'], banan: ['🍌', 'Banan'], tort: ['🎂', 'Tort'], banka: ['🫧', 'Bańka'], piorun: ['⚡', 'Piorun'] };
  var SOIL = { ogrod: ['#3f7a3a', '#a58d60', '#474b4e'], plaza: ['#dcc391', '#b28e5e', '#4b4d4f'], zima: ['#e6eef5', '#c4d0dc', '#7d8a96'] };
  function path(c, t, open) { c.beginPath(); c.moveTo(t[0][0], t[0][1]); for (var i = 1; i < t.length; i++) c.lineTo(t[i][0], t[i][1]); if (!open) c.closePath(); }
  /* Rzut całej trasy z góry. */
  function road(v) {
    var m = v.map, t = m.t, h = v.half, S = SOIL[m.theme], b = document.createElement('canvas'), c = b.getContext('2d'), i;
    b.width = 1300; b.height = 731; c.scale(0.5, 0.5);
    c.fillStyle = S[0]; c.fillRect(0, 0, W, H);
    c.lineJoin = 'round';
    if (m.cut) { path(c, m.cut.p, true); c.strokeStyle = S[1]; c.lineWidth = 74; c.stroke(); }
    path(c, t); c.strokeStyle = '#fff'; c.lineWidth = h * 2 + 26; c.stroke();
    c.setLineDash([40, 40]); c.strokeStyle = '#d8351f'; c.stroke(); c.setLineDash([]);
    path(c, t); c.strokeStyle = S[2]; c.lineWidth = h * 2; c.stroke();
    function across(k, w, col) { var p = t[k], q = t[(k + 1) % t.length]; c.save(); c.translate(p[0], p[1]); c.rotate(Math.atan2(q[1] - p[1], q[0] - p[0])); c.fillStyle = col; c.fillRect(-w / 2, -h, w, h * 2); c.restore(); }
    m.ramps.forEach(function (k) { across(k, 46, '#f4c430'); });
    m.boosts.forEach(function (k) { across(k, 40, '#2f8cff'); });
    across(0, 30, '#fff'); for (i = 0; i < 3; i++) across(0, 10, '#111');
    return b;
  }
  function frame(now) {
    if (!cv || !cv.isConnected || !view) return;
    requestAnimationFrame(frame);
    var c = cc, k = Math.min(1, (now - at) / 45), s = cv.width / W;
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bg, 0, 0, cv.width, cv.height); c.setTransform(s, 0, 0, s, 0, 0);
    view.map.boxes.forEach(function (b, i) { if (gone.indexOf(i) < 0) { c.fillStyle = '#ff5aa8'; c.fillRect(b[0] - 13, b[1] - 13, 26, 26); } });
    things.forEach(function (o) { c.fillStyle = o[1] === 'b' ? '#ffd42a' : '#ff9ac0'; c.beginPath(); c.arc(o[2], o[3], 20, 0, 7); c.fill(); });
    var star = g3 && (g3.replay || g3.star);
    cars.forEach(function (q, i) {
      var p = from[i]; if (!p || p[0] !== q[0] || Math.abs(p[1] - q[1]) > 120) p = q;
      var x = p[1] + (q[1] - p[1]) * k, y = p[2] + (q[2] - p[2]) * k, row = view.cars.filter(function (e) { return e.id === q[0]; })[0], r = q[5] & 32 ? 26 : 42;
      if (star === q[0]) { c.strokeStyle = '#fff'; c.lineWidth = 12; c.beginPath(); c.arc(x, y, r + 16, 0, 7); c.stroke(); }
      c.fillStyle = color(q[0]); c.strokeStyle = '#10262b'; c.lineWidth = 8;
      c.beginPath(); c.moveTo(x + Math.cos(q[3]) * (r + 26), y + Math.sin(q[3]) * (r + 26)); c.arc(x, y, r, q[3] + 0.6, q[3] - 0.6 + 6.283); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#10262b'; c.font = '800 58px Baloo, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; if (row) c.fillText(row.pos, x, y + 5);
    });
  }

  var stopPad = null, pg = null, sendIt = null;
  GAMES.wyscigi = {
    icon: '<svg viewBox="0 0 48 48"><path d="M5 31l4-9 12-2 6-8h9l3 9 5 2v9z" fill="currentColor"/><circle cx="14" cy="34" r="7" fill="#fff3d9" stroke="currentColor" stroke-width="4"/><circle cx="36" cy="34" r="7" fill="#fff3d9" stroke="currentColor" stroke-width="4"/><circle cx="27" cy="9" r="5" fill="#fff3d9"/></svg>',
    tv: {
      start: function (el) {
        g3 = wait = view = bg = null; cars = []; from = [];
        var d = window.G3 && G3.on();
        el.innerHTML = '<div class="race kart' + (d ? ' d3' : '') + '"><div class="box">' + (d ? '<div class="map"><canvas width="780" height="439"></canvas></div>' : '<canvas width="1560" height="877"></canvas>') + '<div class="live"></div><div class="msg"></div></div><div class="list"></div></div>';
        cv = el.querySelector('canvas'); cc = cv.getContext('2d');
      },
      rt: function (d) { if (g3) g3.rt(d); else if (!wait || d.e) wait = d; from = cars; cars = d.c; things = d.o; gone = d.b; at = performance.now(); },
      render: function (el, v, mid) {
        view = v;
        if (!bg) { bg = road(v); requestAnimationFrame(frame); }
        if (el.querySelector('.d3')) { if (!g3) { g3 = G3.race(el.querySelector('.box'), v); if (wait) g3.rt(wait); } g3.view(v); }
        mid.textContent = v.closing ? 'Zwycięzca na mecie! Kończymy za chwilę' : v.map.name + ' · ' + v.laps + (v.laps > 4 ? ' okrążeń' : ' okrążenia');
        el.querySelector('.msg').innerHTML = v.phase === 'ready' ? 'Do startu…' + '<div style="width:30rem;margin:1rem auto">' + clockHtml(v.clock) + '</div>' : '';
        el.querySelector('.list').innerHTML = v.cars.slice().sort(function (a, b) { return a.pos - b.pos; }).map(function (s) {
          return '<div><b>' + s.pos + '</b>' + face(s.id) + '<span>' + nameOf(s.id) + '<small>' + (s.time ? 'meta ' + (s.time / 1000).toFixed(1).replace('.', ',') + ' s' : 'okr. ' + s.lap + '/' + v.laps) + '</small></span>' + (s.item ? '<em>' + IT[s.item][0] + '</em>' : '') + '</div>';
        }).join('');
        clearInterval(this.iv);
        if (g3) this.iv = setInterval(function () { var e = el.querySelector('.live'); if (!e) return; var r = g3 && g3.replay, id = r || (g3 && g3.star); e.className = 'live' + (r ? ' rep' : ''); e.innerHTML = v.phase === 'ready' || !id ? '' : r ? 'Powtórka: ' + nameOf(id) : '<i></i>' + nameOf(id); }, 200);
      }
    },
    pad: {
      start: function (el, act) {
        if (stopPad) stopPad();
        pg = wait = null;
        el.innerHTML = '<div class="kpad"><div class="kview"></div><div class="khud"><span id="rpos">–</span><small id="rlap"></small></div><div class="kmsg"></div><div class="stickzone"><div class="stick"><i></i></div></div><button class="kitem" id="kit" disabled>?</button></div>';
        document.body.classList.add('full');
        var s = 0, g = 0, b = 0, sent = '', on = null, keys = {}, zone = el.querySelector('.stickzone'), st = el.querySelector('.stick'), knob = st.firstChild, x0 = 0, y0 = 0, R = 58;
        var iv = setInterval(function () { var m = { k: 's', s: Math.round(s * 25) / 25, g: g, b: b }, q = JSON.stringify(m); if (q !== sent) { sent = q; act(m, true); } }, 35);
        function set(x, y) { var d = Math.sqrt(x * x + y * y), k = d > R ? R / d : 1; knob.style.transform = 'translate(' + x * k + 'px,' + y * k + 'px)'; var v = Math.max(-1, Math.min(1, x / R)); s = Math.abs(v) < 0.08 ? 0 : v * Math.abs(v) * 0.45 + v * 0.55; b = y > R * 0.72 && Math.abs(x) < R * 0.8 ? 1 : 0; g = b ? 0 : 1; }
        zone.onpointerdown = function (e) { e.preventDefault(); on = e.pointerId; try { zone.setPointerCapture(on); } catch (z) { /* nic */ } var r = zone.getBoundingClientRect(); x0 = e.clientX; y0 = e.clientY; st.style.left = x0 - r.left + 'px'; st.style.top = y0 - r.top + 'px'; st.style.bottom = 'auto'; set(0, 0); };
        zone.onpointermove = function (e) { if (e.pointerId === on) set(e.clientX - x0, e.clientY - y0); };
        zone.onpointerup = zone.onpointercancel = function (e) { if (e.pointerId !== on) return; on = null; knob.style.transform = ''; s = g = b = 0; };
        sendIt = function () { act({ k: 'i' }); };
        $('kit').onpointerdown = function (e) { e.preventDefault(); if (!$('kit').disabled) sendIt(); };
        function key(e) { // komputer zamiast telefonu: strzałki i spacja
          if (e.key === ' ') { if (e.type === 'keydown' && !e.repeat) sendIt(); return e.preventDefault(); }
          if (!/^Arrow/.test(e.key)) return; keys[e.key] = e.type === 'keydown'; e.preventDefault();
          s = (keys.ArrowRight ? 0.85 : 0) - (keys.ArrowLeft ? 0.85 : 0); g = keys.ArrowUp ? 1 : 0; b = keys.ArrowDown ? 1 : 0;
        }
        addEventListener('keydown', key); addEventListener('keyup', key);
        var mo = new MutationObserver(function () { if (!zone.isConnected && stopPad) stopPad(); });
        mo.observe(el, { childList: true });
        stopPad = function () { stopPad = null; pg = null; document.body.classList.remove('full'); mo.disconnect(); clearInterval(iv); removeEventListener('keydown', key); removeEventListener('keyup', key); };
        with3d(function () { if (view && zone.isConnected && !pg && G3.on()) { pg = G3.race(el.querySelector('.kview'), view, view.me ? People.me : null); if (wait) pg.rt(wait); } });
      },
      stop: function () { if (stopPad) stopPad(); },
      rt: function (d) { if (pg) pg.rt(d); else wait = d; },
      render: function (el, v) {
        var m = v.me, first = !view || !pg; view = v;
        if (!$('rpos')) return;
        if (pg) pg.view(v); else if (first && window.G3 && G3.on()) { pg = G3.race(el.querySelector('.kview'), v, m ? People.me : null); if (wait) pg.rt(wait); }
        $('rpos').textContent = m ? m.pos + '.' : 'widz';
        $('rlap').textContent = m ? (m.time ? 'Meta! ' + (m.time / 1000).toFixed(1).replace('.', ',') + ' s' : 'okrążenie ' + m.lap + '/' + v.laps) : '';
        el.querySelector('.kmsg').textContent = v.phase === 'ready' ? 'Palec na dole ekranu to gaz i skręcanie' : '';
        var k = $('kit'), it = m && m.item; k.disabled = !it; k.className = 'kitem' + (it ? ' on' : ''); k.innerHTML = it ? '<b>' + IT[it][0] + '</b>' + IT[it][1] : '<b>?</b>';
      }
    }
  };
})();
