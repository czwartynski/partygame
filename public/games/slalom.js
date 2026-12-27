/* Slalom na gratach: wspólny zjazd na telewizorze, własny kawałek trasy na telefonie. */
(function () {
  var g3 = null, cv = null, view = null, live = null, stops = [], pcv = null, pv = null, pl = null;
  function stopAll() { stops.forEach(function (f) { f(); }); stops = []; pcv = null; }
  function sec(t) { return t.toFixed(1).replace('.', ',') + ' s'; }
  /* Rysuje trasę z góry. Kierunek jazdy w górę ekranu, S pikseli na metr. */
  function map(c, v, d, x0, S, half, flat) {
    var i, T = v.trk; function X(z) { return z * S; } function Y(x) { return -(x - x0) * S; }
    function emo(t, x, z, r, a) { c.save(); c.translate(X(z), Y(x)); c.rotate((flat ? -Math.PI / 2 : 0) + (a || 0)); c.font = r * S + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(t, 0, 0); c.restore(); }
    c.fillStyle = '#5f9440'; c.fillRect(X(-12.8), Y(x0 + half), 25.6 * S, half * 2 * S); c.fillStyle = 'rgba(255,255,255,.07)'; for (i = Math.floor((x0 - half) / 8); i * 8 < x0 + half; i++) if (i % 2) c.fillRect(X(-12.8), Y(i * 8 + 8), 25.6 * S, 8 * S);
    T.mud.forEach(function (m) { c.fillStyle = '#5b3f26'; c.beginPath(); c.arc(X(m[1]), Y(m[0]), 2.6 * S, 0, 7); c.fill(); });
    T.ramps.forEach(function (m) { c.fillStyle = '#c99d60'; c.fillRect(X(m[1] - 1.8), Y(m[0]), 3.6 * S, 3.4 * S); c.fillStyle = '#e8482c'; c.fillRect(X(m[1] - 1.8), Y(m[0]), 3.6 * S, 0.5 * S); });
    T.bales.forEach(function (m) { c.fillStyle = '#e0bd74'; c.beginPath(); c.arc(X(m[1]), Y(m[0]), 1.1 * S, 0, 7); c.fill(); c.strokeStyle = '#a87f3a'; c.lineWidth = 0.25 * S; c.stroke(); });
    T.gates.forEach(function (g, n) { var k = n % 2 ? '#5bb8ff' : '#ff5a3c'; c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(X(g[1] - 2.7), Y(g[0]) - 0.2 * S, 5.4 * S, 0.4 * S); [-1, 1].forEach(function (s) { c.fillStyle = v.poles.indexOf(n * 2 + (s > 0 ? 1 : 0)) >= 0 ? 'rgba(0,0,0,.3)' : k; c.beginPath(); c.arc(X(g[1] + s * 2.7), Y(g[0]), 0.65 * S, 0, 7); c.fill(); }); });
    [0, T.len].forEach(function (x) { for (var j = 0; j < 26; j++) { c.fillStyle = j % 2 ? '#fff' : '#20262a'; c.fillRect(X(j - 12.8), Y(x), S, S); } });
    T.cows.forEach(function (m, n) { if (d.c[n]) emo('🐄', m[0], d.c[n][0], 3); });
    v.order.forEach(function (o, n) { var u = d.u[n]; if (!u) return; c.fillStyle = color(o.id); c.globalAlpha = 0.85; c.beginPath(); c.arc(X(u[1]), Y(u[0]), 1.15 * S * (1 + u[2] * 0.25), 0, 7); c.fill(); c.globalAlpha = 1; c.save(); c.translate(X(u[1]), Y(u[0])); c.rotate(u[3]); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -2.1 * S); c.lineTo(-0.5 * S, -1.2 * S); c.lineTo(0.5 * S, -1.2 * S); c.fill(); c.restore(); emo(People.get(o.id).avatar, u[0], u[1], 1.7, u[5] === 1 ? Math.PI : 0); });
  }
  function frame() {
    if (!cv || !cv.isConnected) return; requestAnimationFrame(frame); if (!view) return; var c = cv.getContext('2d'), S = 24; c.clearRect(0, 0, 1600, 830);
    if (view.phase === 'buduj' || !live) { view.build.forEach(function (p, i) { var n = view.build.length, x = 1600 * (i + 0.5) / n, z = Math.min(90, 600 / n), at = { glowa: [0, -1.3], lewa: [1, 0], prawa: [-1, 0], plecy: [-0.6, 0.6], dol: [0, 0.95] }; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.font = z + 'px sans-serif'; p.parts.forEach(function (q) { c.fillText(q.e, x + at[q.slot][0] * z, 420 + at[q.slot][1] * z); }); c.fillText(People.get(p.id).avatar, x, 420); c.font = '800 34px Baloo'; c.fillStyle = color(p.id); c.fillText(People.get(p.id).name + (p.ok ? ' ✓' : ''), x, 660); }); return; }
    var lead = 0; live.u.forEach(function (u) { if (u[5] !== 2) lead = Math.max(lead, u[0]); }); c.save(); c.translate(1050, 415); c.rotate(Math.PI / 2); map(c, view, live, lead || view.trk.len, S, 50, true); c.restore();
  }
  function pframe() {
    if (!pcv || !pcv.isConnected) return; requestAnimationFrame(pframe); if (!pl || !pv) return; var w = pcv.clientWidth, h = pcv.clientHeight, k = Math.min(2, window.devicePixelRatio || 1), i = -1, c = pcv.getContext('2d'); if (pcv.width !== Math.round(w * k)) { pcv.width = Math.round(w * k); pcv.height = Math.round(h * k); }
    pv.order.forEach(function (o, n) { if (o.id === People.me) i = n; }); var u = pl.u[i]; if (!u) return; var S = Math.min(w / 26, h / 47), x = pcv.x0 === undefined || Math.abs(pcv.x0 - u[0]) > 12 ? u[0] : pcv.x0 + (u[0] - pcv.x0) * 0.35; pcv.x0 = x; c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = '#3d6a2c'; c.fillRect(0, 0, w, h); c.translate(w / 2, h * 0.68); map(c, pv, pl, x, S, h / S);
  }
  function rank(v) { return v.order.map(function (o, i) { var u = live && live.u[i]; return { o: o, x: o.end !== null ? 9999 - o.end : u ? u[0] : 0 }; }).sort(function (a, b) { return b.x - a.x; }); }
  function side(v) { return rank(v).map(function (q) { return '<li>' + face(q.o.id) + '<span>' + nameOf(q.o.id) + '</span><b>' + (q.o.end !== null ? sec(q.o.end) : q.o.pen ? '+' + q.o.pen * 3 + ' s' : '') + '</b></li>'; }).join(''); }
  function table(v) { return '<h2>' + (v.rounds > 1 ? 'Po zjeździe ' + v.round + ' z ' + v.rounds : 'Wyniki') + '</h2><ul class="scores sktab">' + v.res.map(function (r) { var s = v.sum.filter(function (q) { return q.id === r.id; })[0]; return '<li>' + face(r.id) + '<span>' + nameOf(r.id) + '</span><i>' + (r.t === null ? 'nie dojeżdża' : sec(r.t)) + (r.all ? ', cały pojazd!' : r.lost ? ', zgubione: ' + r.lost : '') + '</i><b>+' + r.p + (v.rounds > 1 && s ? ' (' + s.p + ')' : '') + '</b></li>'; }).join('') + '</ul>'; }

  GAMES.slalom = {
    icon: '<svg viewBox="0 0 48 48"><path d="M10 44V8M38 40V4" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M10 8h13l-4 5 4 5H10z" fill="#e8482c"/><path d="M38 4H25l4 5-4 5h13z" fill="#5bb8ff"/><path d="M15 31h18l-3 7H18z" fill="#ffc233"/><circle cx="19" cy="41" r="3.5" fill="#fff3d9"/><circle cx="29" cy="41" r="3.5" fill="#fff3d9"/><circle cx="24" cy="25" r="5" fill="#fff3d9"/></svg>',
    tv: {
      start: function (el) {
        g3 = cv = view = live = null; var d = window.G3 && G3.on(); el.innerHTML = '<div class="oli foot sk sl' + (d ? ' d3' : '') + '"><div class="fbox">' + (d ? '' : '<canvas width="1600" height="830"></canvas>') + '</div><div class="fsc"></div><ul class="slr"></ul><div class="fsay skm"></div><div class="ocard"></div></div>';
        if (d) g3 = G3.slalom(el.querySelector('.fbox')); else { cv = el.querySelector('canvas'); requestAnimationFrame(frame); }
      },
      rt: function (d) { live = d; if (g3) g3.rt(d); var n = Date.now(), l = document.querySelector('.slr'); if (l && view && view.phase === 'jazda' && n - (l.at || 0) > 500) { l.at = n; l.innerHTML = side(view); } },
      render: function (el, v, mid) {
        if (v.phase === 'buduj') live = null; view = v; if (g3) g3.view(v); mid.textContent = 'Zjazd ' + v.round + ' z ' + v.rounds; var on = v.phase !== 'tabela', s = el.querySelector('.fsay'), k = el.querySelector('.ocard'), t = v.phase === 'gotowi' ? 'Na miejsca! Sprawdźcie, czy taśma trzyma!' : v.msg, l = el.querySelector('.slr');
        el.querySelector('.fsc').innerHTML = v.phase === 'buduj' ? '<div class="fr"><span>Budujcie na telefonach! Gotowe: ' + v.build.filter(function (q) { return q.ok; }).length + ' z ' + v.build.length + '</span></div>' + clockHtml(v.clock) : '';
        s.textContent = t; s.hidden = !t || !on; l.hidden = v.phase !== 'jazda'; if (!l.hidden) l.innerHTML = side(v); k.hidden = on; if (!on) k.innerHTML = table(v); if (cv) cv.style.visibility = on ? 'visible' : 'hidden';
      }
    },
    pad: {
      start: function () { ZAW.unpick(); pl = null; }, stop: stopAll, rt: function (d) { pl = d; },
      render: function (el, v, act) {
        pv = v; var k = v.phase + v.round, run = v.my && (v.phase === 'jazda' || v.phase === 'gotowi') && !v.my.end;
        if (run) {
          if (el.sk !== 'run' + v.round || !pcv || !pcv.isConnected) {
            stopAll(); el.sk = 'run' + v.round; el.onclick = null; ZAW.balance(el, v, act, { title: '', label: v.my.btn, tap: 'h', shake: false, onStop: function (f) { stops.push(f); } });
            el.classList.add('slp'); stops.push(function () { el.classList.remove('slp'); }); pcv = document.createElement('canvas'); var b = el.querySelector('.bal'); b.insertBefore(pcv, b.firstChild); requestAnimationFrame(pframe);
          }
          el.querySelector('.hold').textContent = v.my.btn; var s = el.querySelector('.status'); if (s) s.textContent = v.phase === 'gotowi' ? 'Przesuwaj palcem po trasie, żeby skręcać' : v.my.pen ? 'Kara: +' + v.my.pen * 3 + ' s' : 'Jedź między słupkami!'; return;
        }
        stopAll(); el.sk = k; if (v.phase === 'buduj' && v.me) return ZAW.build(el, v, act); ZAW.unpick();
        var r = v.res.filter(function (q) { return q.id === People.me; })[0]; el.innerHTML = '<div class="grow"></div><div class="center"><h2>' + (v.phase === 'tabela' ? (r ? 'Punkty za zjazd: ' + r.p : 'Wyniki na telewizorze') : v.my && v.my.end ? 'Meta! Można machać do kamery.' : 'Zaraz jazda!') + '</h2></div><div class="grow"></div>';
      }
    }
  };
})();
