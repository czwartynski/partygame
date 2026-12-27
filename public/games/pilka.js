/* Piłka podwórkowa: mecz na telewizorze, joystick i przyciski na telefonie. */
(function () {
  var g3 = null, cv = null, c = null, view = null, live = null, TEAM = ['#e8482c', '#2f7fd6'], stopPad = null, set = null;
  function X(x) { return 800 + x * 48; } function Y(y) { return 420 - y * 46; }
  function dot(x, y, r, f, s) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = f; c.fill(); if (s) { c.lineWidth = 6; c.strokeStyle = s; c.stroke(); } }
  function emo(t, x, y, z) { c.font = z + 'px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(t, x, y + z * 0.35); }
  function frame() {
    if (!cv || !cv.isConnected) return; requestAnimationFrame(frame); if (!live || !view) return;
    c.clearRect(0, 0, 1600, 830); c.fillStyle = '#3f7f5c'; c.fillRect(X(-15), Y(8), 30 * 48, 16 * 46); c.strokeStyle = '#fff'; c.lineWidth = 6; c.strokeRect(X(-15), Y(8), 30 * 48, 16 * 46); c.beginPath(); c.moveTo(X(0), Y(8)); c.lineTo(X(0), Y(-8)); c.stroke(); c.beginPath(); c.arc(X(0), Y(0), 110, 0, 7); c.stroke();
    [-1, 1].forEach(function (s, i) { c.fillStyle = '#dfe7ea'; c.fillRect(s < 0 ? X(-15) - 40 : X(15), Y(2.4), 40, 4.8 * 46); emo('🧤', X(s * 14.3), Y(live.k[i][0]), 54); });
    live.u.forEach(function (u, i) { var p = view.units[i]; if (!p) return; var x = X(u[0]), y = Y(u[1]); dot(x, y, 27, TEAM[p.team], p.id ? color(p.id) : '#20262a'); emo(u[3] === 2 ? '💫' : u[3] === 5 ? '💪' : u[3] === 6 ? '🤸' : p.id ? People.get(p.id).avatar : '👟', x, y, 34); if (p.id) { c.font = '800 24px Baloo'; c.fillStyle = '#fff3d9'; c.fillText(p.name, x, y - 36); } });
    emo(['🧑‍⚖️', '🍦', '🦋', '📱'][live.r[2]], X(live.r[0]), Y(live.r[1]), 46); emo(live.b[3] ? '🔥' : '⚽', X(live.b[0]), Y(live.b[1]) - live.b[2] * 24, 34);
  }
  function who(p) { return (p.id ? face(p.id) : '') + '<span>' + esc(p.name) + '</span>'; }
  function cup(v) { return '<h2>Drabinka</h2><div class="cup">' + v.rounds.map(function (r) { return '<div>' + r.map(function (m) { return '<p class="' + (m.now ? 'now' : '') + '"><span class="' + (m.w === 1 ? 'off' : '') + '">' + who(m.a) + '<b>' + (m.s ? m.s[0] : '') + '</b></span><span class="' + (m.w === 0 ? 'off' : '') + '">' + who(m.b) + '<b>' + (m.s ? m.s[1] : '') + '</b></span></p>'; }).join('') + '</div>'; }).join('') + '</div><h3>' + esc(v.say) + '</h3>'; }

  function cupOf(v) { return cup(v); }
  ZAW.cup = cupOf;
  GAMES.pilka = {
    icon: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="currentColor"/><path d="M24 14l9 7-3.500 10h-11L15 21zM24 4v10M43 19l-10 2M36 40l-6.500-9M12 40l6.500-9M5 19l10 2" fill="#fff3d9" stroke="#fff3d9" stroke-width="2.500"/></svg>',
    tv: {
      start: function (el) {
        g3 = cv = view = live = null; var d = window.G3 && G3.on();
        el.innerHTML = '<div class="oli foot' + (d ? ' d3' : '') + '"><div class="fbox">' + (d ? '' : '<canvas width="1600" height="830"></canvas>') + '</div><div class="fsc"></div><div class="fsay"></div><div class="ocard"></div></div>';
        if (d) g3 = G3.football(el.querySelector('.fbox')); else { cv = el.querySelector('canvas'); c = cv.getContext('2d'); requestAnimationFrame(frame); }
      },
      rt: function (d) { live = d; if (g3) g3.rt(d); },
      render: function (el, v, mid) {
        view = v; if (g3) g3.view(v); mid.textContent = v.gold ? 'Złoty gol: kto strzeli, wygrywa!' : v.cup ? 'Turniej' : 'Mecz';
        var t = v.teams, card = el.querySelector('.ocard'), on = v.phase !== 'drabinka';
        el.querySelector('.fsc').innerHTML = t && on ? '<div class="fr"><span style="background:' + TEAM[0] + '">' + esc(t[0].name) + '</span><b>' + v.score[0] + ' : ' + v.score[1] + '</b><span style="background:' + TEAM[1] + '">' + esc(t[1].name) + '</span></div>' + (v.phase === 'gra' ? clockHtml(v.clock) : '') : '';
        var s = el.querySelector('.fsay'); s.className = 'fsay' + (v.phase === 'gol' ? ' big' : ''); s.textContent = on ? v.say : ''; s.hidden = !s.textContent;
        card.hidden = on; if (!on) card.innerHTML = cup(v); if (cv) cv.style.visibility = on ? 'visible' : 'hidden';
      }
    },
    pad: {
      start: function (el, act) {
        if (stopPad) stopPad(); document.body.classList.add('full');
        el.innerHTML = '<div class="kpad fpad"><div class="ftop"><b></b><p></p></div><div class="stickzone"><div class="stick"><i></i></div></div><button class="fb fa"></button><button class="fb fbb"></button><button class="fb fm">Magia</button><div class="fmid"></div></div>';
        var z = el.querySelector('.stickzone'), st = el.querySelector('.stick'), kn = st.firstChild, on = null, x0 = 0, y0 = 0, x = 0, y = 0, last = '', at = 0, keys = {};
        function mv(e) { x = (e.clientX - x0) / 56; y = (e.clientY - y0) / 56; var d = Math.max(1, Math.sqrt(x * x + y * y)); x /= d; y /= d; kn.style.transform = 'translate(' + x * 56 + 'px,' + y * 56 + 'px)'; }
        z.onpointerdown = function (e) { e.preventDefault(); if (on !== null) return; on = e.pointerId; try { z.setPointerCapture(on); } catch (q) { /* nic */ } var r = z.getBoundingClientRect(); x0 = e.clientX; y0 = e.clientY; st.style.left = x0 - r.left + 'px'; st.style.top = y0 - r.top + 'px'; };
        z.onpointermove = function (e) { if (e.pointerId === on) mv(e); };
        z.onpointerup = z.onpointercancel = function (e) { if (e.pointerId === on) { on = null; x = y = 0; kn.style.transform = ''; } };
        var iv = setInterval(function () { var m = { k: 'j', x: Math.round(x * 20) / 20, y: -Math.round(y * 20) / 20 }, s = JSON.stringify(m), n = Date.now(); if (s !== last || n - at > 400) { last = s; at = n; act(m, true); } }, 45);
        function btn(sel, dn, up) { var b = el.querySelector(sel); b.onpointerdown = function (e) { e.preventDefault(); if (b.disabled) return; try { b.setPointerCapture(e.pointerId); } catch (q) { /* nic */ } b.classList.add('down'); if (navigator.vibrate) navigator.vibrate(15); act({ k: dn }); }; b.onpointerup = b.onpointercancel = function () { if (b.classList.contains('down')) { b.classList.remove('down'); if (up) act({ k: up }); } }; b.oncontextmenu = function () { return false; }; }
        btn('.fa', 'a', 'a0'); btn('.fbb', 'b'); btn('.fm', 'm');
        function key(e) { // komputer zamiast telefonu: strzałki, spacja, X i Z
          var d = e.type === 'keydown'; if (e.repeat) return; if (/^Arrow/.test(e.key)) { keys[e.key] = d; x = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0); y = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0); } else if (e.key === ' ') act({ k: d ? 'a' : 'a0' }); else if (d && /^x$/i.test(e.key)) act({ k: 'b' }); else if (d && /^z$/i.test(e.key)) act({ k: 'm' }); else return; e.preventDefault();
        }
        addEventListener('keydown', key); addEventListener('keyup', key);
        var mo = new MutationObserver(function () { if (!z.isConnected && stopPad) stopPad(); }); mo.observe(el, { childList: true });
        stopPad = function () { stopPad = null; document.body.classList.remove('full'); clearInterval(iv); mo.disconnect(); removeEventListener('keydown', key); removeEventListener('keyup', key); };
      },
      stop: function () { if (stopPad) stopPad(); },
      render: function (el, v) {
        var p = el.querySelector('.fpad'), m = v.me; if (!p) return; var play = m && (v.phase === 'gra' || v.phase === 'gol' || v.phase === 'gotowi');
        p.style.background = play ? (m.team ? '#173a63' : '#6b2015') : '';
        p.querySelector('.ftop b').textContent = v.teams && v.phase !== 'drabinka' ? v.score[0] + ' : ' + v.score[1] : ''; p.querySelector('.ftop p').textContent = !play ? '' : m.st === 'out' ? 'Robisz pompki. Sędzia liczy!' : v.phase === 'gol' ? v.say : 'Grasz ' + (m.team ? 'w lewo ◀' : 'w prawo ▶') + (m.has ? ' · masz piłkę!' : '');
        [].forEach.call(p.querySelectorAll('.fb,.stickzone'), function (b) { b.style.display = play ? '' : 'none'; });
        p.querySelector('.fmid').innerHTML = play ? '' : '<h2>' + (v.phase === 'drabinka' ? esc(v.say) : v.phase === 'koniec' ? esc(v.say) : 'Kibicuj na telewizorze!') + '</h2>';
        if (play) { var lb = m.lab || (m.has ? ['Strzał', 'Podaj'] : ['Wślizg', 'Za fraki']); p.querySelector('.fa').textContent = lb[0]; p.querySelector('.fbb').textContent = lb[1]; p.className = 'kpad fpad' + (m.shot ? ' shot' : ''); var g = p.querySelector('.fm'); g.disabled = !m.mag; g.className = 'fb fm' + (m.mag ? ' on' : ''); }
      }
    }
  };
})();
