/* Kosmiczna koszykówka: mecz na telewizorze, pad wspólny z piłką podwórkową. */
(function () {
  var g3 = null, cv = null, c = null, view = null, live = null, TEAM = ['#e8482c', '#2f7fd6'];
  function X(x) { return 800 + x * 52; } function Y(y) { return 440 - y * 48; }
  function emo(t, x, y, z) { c.font = z + 'px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(t, x, y + z * 0.35); }
  function dot(x, y, r, f, s) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = f; c.fill(); if (s) { c.lineWidth = 6; c.strokeStyle = s; c.stroke(); } }
  function frame() {
    if (!cv || !cv.isConnected) return; requestAnimationFrame(frame); if (!live || !view || !view.units.length) return;
    c.fillStyle = '#1a1236'; c.fillRect(0, 0, 1600, 830); c.fillStyle = '#c18645'; c.fillRect(X(-14), Y(7), 28 * 52, 14 * 48); c.strokeStyle = '#fff'; c.lineWidth = 5; c.strokeRect(X(-14), Y(7), 28 * 52, 14 * 48); c.beginPath(); c.moveTo(X(0), Y(7)); c.lineTo(X(0), Y(-7)); c.stroke(); c.beginPath(); c.arc(X(0), Y(0), 90, 0, 7); c.stroke();
    [-1, 1].forEach(function (s, i) { c.beginPath(); c.ellipse(X(s * 12.2), Y(0), 6.4 * 52, 6.4 * 48, 0, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2); c.lineWidth = 5; c.strokeStyle = '#fff'; c.stroke(); var y = Y(live.h[i][0]); c.fillStyle = '#fff'; c.fillRect(X(s * 12.9) - 5, y - 50, 10, 100); dot(X(s * 12.2), y, 22, 'rgba(0,0,0,.25)', '#ff7a2a'); if (live.h[i][1]) emo('👟', X(s * 12.9), y + 66, 40); });
    live.u.forEach(function (u, i) { var p = view.units[i]; if (!p) return; var x = X(u[0]), y = Y(u[1]), h = u[7] * 34; if (u[3] === 4 || u[3] === 5) { var ex = x + (X(u[9]) - x) * u[8], ey = y + (Y(u[10]) - y) * u[8]; c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.lineWidth = 14; c.strokeStyle = '#ffb27a'; c.stroke(); emo('🧤', ex, ey, 40); } dot(x, y, 20, 'rgba(0,0,0,.3)'); dot(x, y - h, 27, TEAM[p.team], p.id ? color(p.id) : '#20262a'); emo(u[3] === 2 ? '💫' : u[3] === 6 ? '🚀' : p.id ? People.get(p.id).avatar : '👽', x, y - h, 34); if (p.id) { c.font = '800 24px Baloo'; c.fillStyle = '#fff3d9'; c.fillText(p.name, x, y - h - 36); } });
    emo(live.b[3] ? '🔥' : '🏀', X(live.b[0]), Y(live.b[1]) - live.b[2] * 34, 38);
  }
  GAMES.kosz = {
    icon: '<svg viewBox="0 0 48 48"><circle cx="18" cy="19" r="15" fill="#ff8a3a"/><path d="M18 4v30M3 19h30M8 8c7 6 7 16 0 22M28 8c-7 6-7 16 0 22" stroke="#20262a" stroke-width="2" fill="none"/><path d="M26 32h20l-4 13H30z" fill="none" stroke="currentColor" stroke-width="3"/><path d="M24 32h24" stroke="#e8482c" stroke-width="4"/></svg>',
    tv: {
      start: function (el) {
        g3 = cv = view = live = null; var d = window.G3 && G3.on(); el.innerHTML = '<div class="oli foot' + (d ? ' d3' : '') + '"><div class="fbox">' + (d ? '' : '<canvas width="1600" height="830"></canvas>') + '</div><div class="fsc"></div><div class="fsay"></div><div class="ocard"></div></div>';
        if (d) g3 = G3.hoops(el.querySelector('.fbox')); else { cv = el.querySelector('canvas'); c = cv.getContext('2d'); requestAnimationFrame(frame); }
      },
      rt: function (d) { live = d; if (g3) g3.rt(d); },
      render: function (el, v, mid) {
        view = v; if (g3) g3.view(v); mid.textContent = v.gold ? 'Złoty kosz: kto trafi, wygrywa!' : v.cup ? 'Turniej' : 'Mecz'; var t = v.teams, card = el.querySelector('.ocard'), on = v.phase !== 'drabinka', s = el.querySelector('.fsay');
        el.querySelector('.fsc').innerHTML = t && on ? '<div class="fr"><span style="background:' + TEAM[0] + '">' + esc(t[0].name) + '</span><b>' + v.score[0] + ' : ' + v.score[1] + '</b><span style="background:' + TEAM[1] + '">' + esc(t[1].name) + '</span></div>' + (v.phase === 'gra' ? clockHtml(v.clock) : '') : '';
        s.className = 'fsay' + (v.phase === 'gol' ? ' big' : ''); s.textContent = on ? v.say : ''; s.hidden = !s.textContent; card.hidden = on; if (!on) card.innerHTML = ZAW.cup(v); if (cv) cv.style.visibility = on ? 'visible' : 'hidden';
      }
    },
    pad: GAMES.pilka.pad
  };
})();
