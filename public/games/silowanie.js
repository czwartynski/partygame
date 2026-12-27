(function () {
  var W = 1600, H = 800, TAU = Math.PI * 2, cv = null, c = null, st = null, live = null, sm = [], last = 0, g3 = null;
  function text(s, x, y, size, col) { c.font = '800 ' + size + 'px Baloo'; c.textAlign = 'center'; c.fillStyle = col; c.fillText(s, x, y); }
  function head(id, x, y, r) { c.fillStyle = color(id); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.font = r * 1.15 + 'px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#10262b'; c.fillText(People.get(id).avatar, x, y + r * 0.4); }
  function limb(a, col, w) { c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#10262b'; c.lineWidth = w + 8; c.beginPath(); c.moveTo(a[0], a[1]); for (var i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]); c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
  /* Jeden stół: przedramiona spotykają się w dłoniach, które przechylają się w stronę zwycięzcy. */
  function table(p, i, cx, cy, k, t) {
    var pos = sm[i] || 0, L = p.ids[0], R = p.ids[1], fight = st.phase === 'play' && !p.done;
    c.save(); c.translate(cx, cy); c.scale(k, k);
    var a = pos * 1.25, sh = fight ? Math.sin(t * 40 + i) * 3 : 0, hx = Math.sin(a) * 150 + sh, hy = 60 - Math.cos(a) * 170;
    head(L, -270, -110, 66); head(R, 270, -110, 66);
    limb([-250, -30, -150, 62, hx - 10, hy], color(L), 40);
    limb([250, -30, 150, 62, hx + 10, hy], color(R), 40);
    c.fillStyle = '#10262b'; c.beginPath(); c.arc(hx, hy, 42, 0, TAU); c.fill();
    c.fillStyle = color(L); c.beginPath(); c.arc(hx, hy, 36, Math.PI / 2 + a, -Math.PI / 2 + a); c.fill();
    c.fillStyle = color(R); c.beginPath(); c.arc(hx, hy, 36, -Math.PI / 2 + a, Math.PI / 2 + a); c.fill();
    c.fillStyle = '#8a5a2b'; c.fillRect(-330, 84, 660, 34); c.fillStyle = '#6b4422'; c.fillRect(-290, 118, 30, 90); c.fillRect(260, 118, 30, 90);
    c.fillStyle = '#d8351f'; c.fillRect(-215, 74, 100, 12); c.fillRect(115, 74, 100, 12);
    text(People.get(L).name, -190, 170, 34, '#fff3d9'); text(People.get(R).name, 190, 170, 34, '#fff3d9');
    if (live && live.p[i] && st.phase !== 'ready') { text(live.p[i][1], -190, 212, 32, '#ffc233'); text(live.p[i][2], 190, 212, 32, '#ffc233'); }
    if (p.done) text(p.win === null ? 'Remis!' : 'Wygrywa ' + People.get(p.ids[p.win]).name + '!', 0, -210, 46, '#5fd38d');
    else if (st.phase === 'ready') text('kontra', 0, -190, 40, '#a9cdc9');
    c.restore();
  }
  function frame(now) {
    if (!cv || !cv.isConnected) return;
    var dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
    if (st && st.phase !== 'table') {
      c.clearRect(0, 0, W, H);
      var n = st.pairs.length, cols = n > 1 ? 2 : 1, rows = Math.ceil(n / cols), k = Math.min(W / cols / 780, H / rows / 500);
      st.pairs.forEach(function (p, i) {
        var to = live && live.p[i] ? live.p[i][0] : 0;
        sm[i] = (sm[i] || 0) + (to - (sm[i] || 0)) * Math.min(1, dt * 10);
        table(p, i, n === 3 && i === 2 ? W / 2 : W * (i % cols + 0.5) / cols, H * (Math.floor(i / cols) + 0.52) / rows, k, now / 1000);
      });
    }
    requestAnimationFrame(frame);
  }
  var key = '', stop = null;
  function halt() { if (stop) stop(); stop = null; }
  GAMES.silowanie = {
    icon: '<svg viewBox="0 0 48 48"><path fill="currentColor" d="M4 38l3-15c1-5 4-6 7-13l4-5 7 1 1 6-6 2c-2 4-1 7 1 9 4-4 12-5 17-1 6 5 6 12 2 16z"/><path d="M22 23c2 2 4 3 7 3" fill="none" stroke="#fff3d9" stroke-width="3" stroke-linecap="round"/></svg>',
    tv: {
      start: function (el) { g3 = null; if (window.G3 && G3.on()) { el.innerHTML = '<div class="oli d3"><div class="ocl"></div><div class="ocard"></div></div>'; g3 = G3.arms(el.firstChild); return; } el.innerHTML = '<div class="oli"><canvas width="1600" height="780"></canvas><div class="ocl"></div><div class="ocard"></div></div>'; cv = el.querySelector('canvas'); c = cv.getContext('2d'); H = 780; st = live = null; sm = []; requestAnimationFrame(frame); },
      rt: function (d) { live = d; if (g3) g3.rt(d); },
      render: function (el, v, mid) {
        if (v.phase === 'ready' && (!st || st.no !== v.no)) { sm = []; live = null; }
        st = v;
        mid.textContent = 'Runda ' + v.no + ' z ' + v.total;
        el.querySelector('.ocl').innerHTML = v.phase === 'table' ? '' : clockHtml(v.clock);
        var card = el.querySelector('.ocard');
        card.hidden = v.phase !== 'table';
        if (g3) g3.view(v); else cv.style.visibility = v.phase === 'table' ? 'hidden' : 'visible';
        if (v.table) card.innerHTML = '<h2>Tabela wygranych</h2><ol class="wins"><li class="hd"><span></span><strong>Gracz</strong><b>wygr.</b><b>rem.</b><b>przegr.</b><b>stuknięcia</b></li>' + v.table.map(function (t, i) {
          return '<li><span>' + (i + 1) + '.</span>' + face(t.id) + '<strong>' + nameOf(t.id) + '</strong><b class="plus">' + t.won + '</b><b>' + t.drawn + '</b><b>' + t.lost + '</b><b>' + t.taps + '</b></li>';
        }).join('') + '</ol>';
      }
    },
    pad: {
      start: function () { key = ''; halt(); },
      stop: halt,
      render: function (el, v, act) {
        var m = v.me, k = [v.no, v.phase, m && m.done].join();
        if (k === key) return;
        key = k; halt();
        var mid = function (a, b) { el.innerHTML = '<div class="grow"></div><div class="center"><h2>' + a + '</h2><p class="muted">' + b + '</p></div><div class="grow"></div>'; };
        if (v.phase === 'table') return mid(!m ? 'Tabela' : m.won === null ? 'Remis' : m.won ? 'Wygrana walka! 💪' : 'Tym razem górą: ' + nameOf(m.foe), v.mine ? 'Wygrane: ' + v.mine.won + ' · przegrane: ' + v.mine.lost : '');
        if (!m) return mid('Teraz pauza', 'Kibicuj reszcie na telewizorze');
        if (v.phase === 'ready') return mid('Walczysz z: ' + nameOf(m.foe), 'Za chwilę stukaj jak najszybciej!');
        if (m.done) return mid(m.won === null ? 'Remis' : m.won ? 'Wygrana walka! 💪' : 'Koniec walki', 'Czekamy na pozostałe pary');
        el.innerHTML = '<div class="status">Stukaj! Kontra ' + nameOf(m.foe) + '</div>' + clockHtml(v.clock) + '<button class="tap" style="background:' + color(People.me) + '">STUKAJ</button>';
        var n = 0, b = el.querySelector('.tap'), iv = setInterval(function () { if (n) { act({ k: 'n', n: n }, true); n = 0; } }, 100);
        b.onpointerdown = function (e) { e.preventDefault(); n++; b.style.transform = 'scale(' + (n % 2 ? 0.96 : 1) + ')'; };
        b.oncontextmenu = function () { return false; };
        stop = function () { clearInterval(iv); };
      }
    }
  };
})();
