/* Tenis: kort na telewizorze, pad wspólny z piłką podwórkową, a dla widowni przycisk do rzucania. */
(function () {
  var g3 = null, cv = null, c = null, view = null, live = null, TEAM = ['#e8482c', '#2f7fd6'], B = GAMES.pilka.pad;
  function X(x) { return 800 + x * 46; } function Y(y) { return 440 - y * 52; }
  function emo(t, x, y, z) { c.font = z + 'px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(t, x, y + z * 0.35); }
  function dot(x, y, r, f, s) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = f; c.fill(); if (s) { c.lineWidth = 6; c.strokeStyle = s; c.stroke(); } }
  function frame() {
    if (!cv || !cv.isConnected) return; requestAnimationFrame(frame); if (!live || !view || !view.units.length) return; var W = view.wide || 4.4;
    c.fillStyle = '#4f7a3a'; c.fillRect(0, 0, 1600, 830); c.fillStyle = '#b9583a'; c.fillRect(X(-16.5), Y(7.6), 33 * 46, 15.2 * 52); c.strokeStyle = '#fff8ee'; c.lineWidth = 5; c.strokeRect(X(-11.9), Y(W), 23.8 * 46, W * 2 * 52); [-6.4, 6.4].forEach(function (x) { c.beginPath(); c.moveTo(X(x), Y(4.4)); c.lineTo(X(x), Y(-4.4)); c.stroke(); }); c.beginPath(); c.moveTo(X(-6.4), Y(0)); c.lineTo(X(6.4), Y(0)); c.stroke(); c.fillStyle = '#20262a'; c.fillRect(X(0) - 4, Y(W + 0.7), 8, (W + 0.7) * 2 * 52);
    if (live.m) { c.beginPath(); c.arc(X(live.m[0]), Y(live.m[1]), 20, 0, 7); c.strokeStyle = '#d8f03a'; c.stroke(); } live.i.forEach(function (o) { emo(['🍌', '🩴', '🦆'][o[2]], X(o[0]), Y(o[1]), 40); });
    live.u.forEach(function (u, i) { var p = view.units[i]; if (!p) return; var x = X(u[0]), y = Y(u[1]); dot(x, y, 27, TEAM[p.team], p.id ? color(p.id) : '#20262a'); emo(u[3] === 2 ? '💫' : p.id ? People.get(p.id).avatar : '🙂', x, y, 34); c.font = '800 24px Baloo'; c.fillStyle = '#fff3d9'; c.fillText(p.name, x, y - 38); });
    var b = live.b; dot(X(b[0]), Y(b[1]), 9, 'rgba(0,0,0,.3)'); if (b[3] === 'duch') c.globalAlpha = 0.25; emo(b[3] === 'kura' ? '🐔' : b[3] === 'ogien' ? '🔥' : b[3] === 'banan' ? '🍌' : '🎾', X(b[0]), Y(b[1]) - b[2] * 30, 34); c.globalAlpha = 1;
  }
  GAMES.tenis = {
    icon: '<svg viewBox="0 0 48 48"><ellipse cx="19" cy="17" rx="13" ry="15" fill="none" stroke="currentColor" stroke-width="4" transform="rotate(-30 19 17)"/><path d="M11 9l17 17M20 5l10 13M7 17l13 12M9 24L27 7M16 30L31 15" stroke="currentColor" stroke-width="1.500"/><path d="M27 29l13 15" stroke="#ffc233" stroke-width="5" stroke-linecap="round"/><circle cx="38" cy="13" r="7" fill="#d8f03a"/></svg>',
    tv: {
      start: function (el) {
        g3 = cv = view = live = null; var d = window.G3 && G3.on(); el.innerHTML = '<div class="oli foot' + (d ? ' d3' : '') + '"><div class="fbox">' + (d ? '' : '<canvas width="1600" height="830"></canvas>') + '</div><div class="fsc"></div><div class="fsay"></div><div class="ocard"></div></div>';
        if (d) g3 = G3.tennis(el.querySelector('.fbox')); else { cv = el.querySelector('canvas'); c = cv.getContext('2d'); requestAnimationFrame(frame); }
      },
      rt: function (d) { live = d; if (g3) g3.rt(d); },
      render: function (el, v, mid) {
        view = v; if (g3) g3.view(v); mid.textContent = (v.cup ? 'Turniej' : 'Mecz') + ', do ' + v.goal + ' punktów'; var t = v.teams, card = el.querySelector('.ocard'), on = v.phase !== 'drabinka', s = el.querySelector('.fsay');
        el.querySelector('.fsc').innerHTML = t && on ? '<div class="fr"><span style="background:' + TEAM[0] + '">' + esc(t[0].name) + '</span><b>' + v.score[0] + ' : ' + v.score[1] + '</b><span style="background:' + TEAM[1] + '">' + esc(t[1].name) + '</span></div>' : '';
        s.className = 'fsay'; s.textContent = on ? v.say : ''; s.hidden = !s.textContent; card.hidden = on; if (!on) card.innerHTML = ZAW.cup(v); if (cv) cv.style.visibility = on ? 'visible' : 'hidden';
      }
    },
    pad: {
      start: B.start, stop: B.stop,
      render: function (el, v, act) {
        var f = el.querySelector('.fmid'), had = f && f.querySelector('button'); if (v.fan && had) return; B.render(el, v, act); if (!v.fan || !f) return;
        f.innerHTML = '<h2>Kibicuj albo przeszkadzaj!</h2><button class="big">🍌 Rzuć coś na kort</button><p>Raz na 7 sekund</p>'; var b = f.querySelector('button'); b.onpointerdown = function (e) { e.preventDefault(); if (b.disabled) return; b.disabled = true; if (navigator.vibrate) navigator.vibrate(15); act({ k: 'r' }); setTimeout(function () { b.disabled = false; }, 7200); };
      }
    }
  };
})();
