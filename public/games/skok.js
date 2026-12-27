/* Skok na byle czym: budowanie na telefonie, warsztat i skocznia na telewizorze. */
(function () {
  var g3 = null, cv = null, c = null, view = null, live = null, stops = [], pick = null, SL = { glowa: 'Głowa', lewa: 'Lewa ręka', plecy: 'Plecy', prawa: 'Prawa ręka', dol: 'Pod nogami' };
  function num(n) { return String(Math.round(n * 10) / 10).replace('.', ','); }
  function stopAll() { stops.forEach(function (f) { f(); }); stops = []; }
  function emo(t, x, y, z) { c.font = z + 'px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(t, x, y + z * 0.35); }
  function kit(p, x, y, z, off) { // rozbierana lalka z emotek
    var at = { glowa: [0, -1.1], lewa: [0.95, -0.1], prawa: [-0.95, -0.1], plecy: [-0.4, 0.05], dol: [0, 0.85] }; p.parts.forEach(function (q, i) { if (!off || !off[i]) emo(q.e, x + at[q.slot][0] * z, y + at[q.slot][1] * z, z * 0.8); }); emo(People.get(p.id).avatar, x, y, z);
  }
  function frame() {
    if (!cv || !cv.isConnected) return; requestAnimationFrame(frame); if (!view) return; c.clearRect(0, 0, 1600, 830); var v = view, S = 5;
    if (v.phase === 'buduj' || v.phase === 'gotowi') { v.build.forEach(function (p, i) { var n = v.build.length, x = 1600 * (i + 0.5) / n; kit(p, x, 420, Math.min(110, 700 / n)); c.font = '800 34px Baloo'; c.fillStyle = color(p.id); c.fillText(People.get(p.id).name + (p.ok ? ' ✓' : ''), x, 640); }); return; }
    if (!live || !v.cur) return; function X(x) { return 420 + x * S; } function Y(y) { return 290 - y * S; }
    c.fillStyle = '#e8f1f7'; c.beginPath(); v.hill.run.forEach(function (p, i) { if (i) c.lineTo(X(p[0]), Y(p[1])); else c.moveTo(X(p[0]), Y(p[1])); }); c.lineTo(X(0), Y(-2.2)); v.hill.hill.forEach(function (h, i) { c.lineTo(X(i * 4), Y(h)); }); c.lineTo(1600, 830); c.lineTo(X(v.hill.run[0][0]), 830); c.fill();
    v.hill.marks.forEach(function (m) { var i = m[1] / 4, h = v.hill.hill[Math.round(i)]; c.fillStyle = '#d8351f'; c.fillRect(X(m[1]) - 2, Y(h), 4, 16); c.font = '700 20px Nunito'; c.fillText(m[0], X(m[1]), Y(h) + 38); });
    var p = v.build.filter(function (q) { return q.id === v.cur; })[0]; if (!p) return; c.save(); c.translate(X(live.x), Y(live.y) - 34); c.rotate(-live.a); kit(p, 0, 0, 46, live.off); c.restore();
  }
  function table(v) { return '<h2>' + (v.rounds > 1 ? 'Po serii ' + v.round + ' z ' + v.rounds : 'Wyniki') + '</h2><ul class="scores sktab">' + v.sum.slice().sort(function (a, b) { return b.p - a.p; }).map(function (s) { var r = v.res.filter(function (q) { return q.id === s.id; })[0]; return '<li>' + face(s.id) + '<span>' + nameOf(s.id) + '</span><i>' + (r ? num(r.m) + ' m' + (r.ok ? '' : ' 💥') : '') + '</i><b>' + num(s.p) + '</b></li>'; }).join('') + '</ul>' + (v.best ? '<p>Rekord skoczni: ' + nameOf(v.best.id) + ', ' + num(v.best.m) + ' m</p>' : ''); }

  GAMES.skok = {
    icon: '<svg viewBox="0 0 48 48"><path d="M3 12l16 14c6 5 14 7 26 17H3z" fill="currentColor"/><circle cx="31" cy="9" r="5" fill="#fff3d9"/><path d="M20 23l18-6M27 13l3 7" stroke="#ffc233" stroke-width="4" stroke-linecap="round"/></svg>',
    tv: {
      start: function (el) {
        g3 = cv = view = live = null; var d = window.G3 && G3.on();
        el.innerHTML = '<div class="oli foot sk' + (d ? ' d3' : '') + '"><div class="fbox">' + (d ? '' : '<canvas width="1600" height="830"></canvas>') + '</div><div class="fsc"></div><div class="skn"></div><div class="fsay"></div><div class="ocard"></div></div>';
        if (d) g3 = G3.jump(el.querySelector('.fbox')); else { cv = el.querySelector('canvas'); c = cv.getContext('2d'); requestAnimationFrame(frame); }
      },
      rt: function (d) {
        live = d; if (g3) g3.rt(d); var n = document.querySelector('.skn'); if (!n || !view || view.phase !== 'skok') return;
        n.innerHTML = '<b>' + (d.m ? num(d.m) + ' m' : d.v + ' km/h') + '</b>' + (Math.abs(d.w) > 0.15 ? '<span>' + (d.w > 0 ? 'Widownia niesie! 💨' : 'Widownia dmucha w twarz! 🌬️') + '</span>' : '');
      },
      render: function (el, v, mid) {
        view = v; if (g3) g3.view(v); mid.textContent = 'Seria ' + v.round + ' z ' + v.rounds; var on = v.phase !== 'tabela', bld = v.phase === 'buduj' || v.phase === 'gotowi', s = el.querySelector('.fsay'), p = v.build.filter(function (q) { return q.id === v.cur; })[0], r = v.res[v.res.length - 1], txt = '';
        el.querySelector('.fsc').innerHTML = v.phase === 'buduj' ? '<div class="fr"><span style="background:var(--raised)">Budujcie na telefonach! Gotowe: ' + v.build.filter(function (q) { return q.ok; }).length + ' z ' + v.build.length + '</span></div>' + clockHtml(v.clock) : v.cur && on ? '<div class="fr">' + face(v.cur) + '<span>' + nameOf(v.cur) + '</span></div>' : '';
        if (v.phase === 'gora' && p) txt = p.parts.length ? 'Wyposażenie: ' + p.parts.map(function (q) { return q.name; }).join(', ') : 'Skacze w samych butach!'; else if (v.phase === 'skok') txt = v.msg; else if (v.phase === 'wynik' && r) txt = num(r.m) + ' m' + (r.ok ? ' + 10 za lądowanie' : '') + (r.rec ? '. Rekord skoczni!' : '') + ' ' + v.msg;
        s.className = 'fsay skm'; s.textContent = txt; s.hidden = !txt; if (v.phase !== 'skok') el.querySelector('.skn').innerHTML = ''; var k = el.querySelector('.ocard'); k.hidden = on; if (!on) k.innerHTML = table(v); if (cv) cv.style.visibility = on ? 'visible' : 'hidden'; if (bld) live = null;
      }
    },
    pad: {
      start: function () { pick = null; },
      stop: stopAll,
      render: function (el, v, act, me) {
        var mine = v.cur === People.me, k = v.phase + (mine ? 'm' : '') + v.cur;
        if (v.phase === 'skok' && el.sk === k && el.querySelector(mine ? '.bal' : '.skw')) { var st = el.querySelector('.status'); if (st && mine) st.textContent = title(v); var hb = el.querySelector('.hold'); if (hb && mine && v.hop) hb.disabled = true; return; }
        stopAll(); el.sk = k;
        if (v.phase === 'buduj' && v.me) return build(el, v, act);
        pick = null;
        if (v.phase === 'skok' && mine) return ZAW.balance(el, v, act, { title: title(v), label: 'Hop!', tap: 'h', shake: false, ends: ['do tyłu', 'do przodu'], onStop: function (f) { stops.push(f); } });
        if (v.phase === 'skok') { el.innerHTML = '<div class="status">Leci ' + nameOf(v.cur) + '</div><div class="skw"><button class="big" data-w="1">💨<br>Dmuchaj, niech niesie!</button><button class="big alt" data-w="-1">🌬️<br>Dmuchaj w twarz!</button></div>'; [].forEach.call(el.querySelectorAll('[data-w]'), function (b) { b.onpointerdown = function (e) { e.preventDefault(); if (navigator.vibrate) navigator.vibrate(12); act({ k: 'w', d: +b.dataset.w }); }; }); return; }
        var r = v.res[v.res.length - 1]; el.innerHTML = '<div class="grow"></div><div class="center">' + (v.cur ? face(v.cur) : '') + '<h2>' + (v.phase === 'gora' ? (mine ? 'Zaraz jedziesz! Trzymaj telefon obiema rękami.' : 'Zaraz jedzie ' + nameOf(v.cur)) : v.phase === 'wynik' && r ? num(r.m) + ' m' + (r.ok ? ' i ustane!' : ' i gleba!') : v.phase === 'tabela' ? 'Wyniki na telewizorze' : 'Wszyscy gotowi!') + '</h2></div><div class="grow"></div>';
      }
    }
  };
  ZAW.build = build; ZAW.unpick = function () { pick = null; };
  function title(v) { return v.st === 'run' ? (v.hop ? 'Teraz łap równowagę!' : 'Stuknij Hop! tuż przed progiem') : v.st === 'air' ? 'Trzymaj równowagę!' : 'Lądowanie!'; }
  function bar(n, x) { return '<div class="skb"><span>' + n + '</span><i><u style="width:' + Math.round(x * 100) + '%"></u></i></div>'; }
  var SKI = SL, CAR = { glowa: 'Dach', lewa: 'Lewy bok', plecy: 'Tył', prawa: 'Prawy bok', dol: 'Podwozie' };
  function build(el, v, act) {
    SL = v.car ? CAR : SKI;
    var m = v.me, h = m.hints, used = {}; Object.keys(m.on).forEach(function (s) { used[m.on[s]] = s; }); if (m.ok) pick = null;
    function slot(s) { var i = m.on[s], p = i === undefined ? null : m.kit[i]; return '<div class="sks s-' + s + (p ? ' full' : '') + (pick !== null ? ' hot' : '') + '"><button data-s="' + s + '"' + (m.ok ? ' disabled' : '') + '>' + (p ? '<b>' + p.e + '</b>' : '') + '<small>' + (p ? esc(p.name) : SL[s]) + '</small></button>' + (p ? '<button class="skt' + (m.tape.indexOf(s) >= 0 ? ' on' : '') + '" data-t="' + s + '"' + (m.ok ? ' disabled' : '') + ' aria-label="Taśma">🩹</button>' : '') + '</div>'; }
    el.innerHTML = clockHtml(v.clock) + '<div class="skd">' + slot('glowa') + '<div>' + slot('prawa') + slot('plecy') + slot('lewa') + '</div>' + slot('dol') + '</div><p class="center muted skh">' + (m.ok ? 'Czekamy na resztę' : pick !== null ? v.car ? 'Dotknij miejsca na pojeździe' : 'Dotknij miejsca na ciele' : 'Wybierz grat. Taśmy: ' + m.left + ' (🩹 mocniej trzyma)') + '</p>' +
      '<div class="skk">' + m.kit.map(function (p, i) { return '<button data-p="' + i + '" class="' + (pick === i ? 'on' : '') + (used[i] ? ' used' : '') + '"' + (m.ok ? ' disabled' : '') + '><b>' + p.e + '</b><small>' + esc(p.name) + '</small><em>' + p.m + ' kg, ' + esc(p.tag) + '</em></button>'; }).join('') + '</div>' + h.map(function (b) { return bar(b[0], b[1]); }).join('') + '<button class="big" data-ok="1">' + (m.ok ? 'Jeszcze poprawię' : 'Gotowe!') + '</button>';
    el.onclick = function (e) {
      var b = e.target.closest('button'); if (!b || b.disabled || !el.querySelector('.skd')) return; var d = b.dataset;
      if (d.ok) act({ k: 'ok' }); else if (d.t) act({ k: 'tape', s: d.t }); else if (d.p !== undefined) { pick = pick === +d.p ? null : +d.p; build(el, v, act); } else if (d.s) { if (pick !== null) { act({ k: 'put', s: d.s, p: pick }); pick = null; } else if (m.on[d.s] !== undefined) act({ k: 'off', s: d.s }); }
    };
  }
})();
