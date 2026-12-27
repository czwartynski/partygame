(function () {
  var hide = false, raise = null, key = '', open = false, picks = [], pickHand = 0;
  GAMES.poker = {
    icon: '<svg viewBox="0 0 48 48"><path fill="currentColor" d="M24 3C17 13 5 19 5 29c0 9 11 12 16 5-0 5-2 8-5 11h16c-3-3-5-6-5-11 5 7 16 4 16-5C43 19 31 13 24 3z"/></svg>',
    tv: {
      render: function (el, v, mid) {
        mid.textContent = 'Rozdanie ' + v.hand + ' · wejściowe ' + v.ante;
        var stage = v.phase === 'draw' ? 'Wymiana kart' : v.phase === 'show' ? 'Sprawdzamy!' : v.street === 1 ? 'Pierwsza licytacja' : 'Druga licytacja';
        var h = '<div class="felt"></div><div class="at" style="left:50%;top:49%"><div class="pot">Pula ' + v.pot + '</div><div class="stage">' + stage + '</div>' + (v.phase === 'draw' ? '<div style="width:22rem;margin:.8rem auto 0">' + clockHtml(v.clock) + '</div>' : '') + '</div>';
        var n = v.seats.length;
        v.seats.forEach(function (s, k) {
          var a = Math.PI / 2 + k * 2 * Math.PI / n, cx = Math.cos(a), sy = Math.sin(a);
          var turn = v.turn === s.id;
          h += '<div class="at seat' + (turn ? ' turn' : '') + (s.folded || s.out ? ' fold' : '') + (s.won ? ' win' : '') + '" style="left:' + (50 + 41 * cx) + '%;top:' + (51 + 38 * sy) + '%">' +
            '<div class="cards">' + (s.folded ? '' : s.cards.map(function (c, j) { return cardHtml(c, 'h' + v.hand + '.' + (s.drew || 0) + s.id + j); }).join('')) + '</div>' +
            '<div class="who">' + face(s.id) + '<div><strong>' + nameOf(s.id) + '</strong>' + (s.out ? 'odpada' : s.chips) + (v.button === s.id ? ' <span class="dealerbtn">D</span>' : '') + '</div></div>' +
            '<div class="last">' + (s.won ? '+' + s.won + (s.hand ? ' · ' + esc(s.hand) : '') : esc(s.hand || s.last)) + '</div>' + (turn ? clockHtml(v.clock) : '') + '</div>';
          if (s.bet) h += '<div class="at" style="left:' + (50 + 24 * cx) + '%;top:' + (50 + 18.5 * sy) + '%"><span class="chip">' + s.bet + '</span></div>';
        });
        el.innerHTML = h;
      }
    },
    pad: {
      render: function (el, v, act) {
        var m = v.me;
        if (!m) return void (el.innerHTML = '<div class="status">Dosiadasz się od następnego rozdania</div>');
        if (m.out) return void (el.innerHTML = '<div class="status">Koniec żetonów. Kibicuj reszcie!</div>');
        var o = m.opts, h = '<div class="info"><span>Żetony<b>' + m.chips + '</b></span><span>Pula<b>' + v.pot + '</b></span><span>Twoja stawka<b>' + m.bet + '</b></span></div>';
        if (pickHand !== v.hand) { pickHand = v.hand; picks = []; }
        h += '<div class="hand five" id="hand">' + m.cards.map(function (c, i) { return '<span class="slotc' + (m.canDraw && picks.indexOf(i) >= 0 ? ' up' : '') + '" data-i="' + i + '">' + cardHtml(hide ? null : c, 'm' + v.hand + i) + '</span>'; }).join('') + '</div><p class="center muted">' + (hide ? 'Dotknij kart, aby je odkryć' : m.canDraw ? esc(m.hand) + ' · zaznacz karty do wymiany' : esc(m.hand) + ' · dotknij, aby zakryć') + '</p><div class="grow"></div>';
        if (v.phase === 'show') h += '<div class="status">' + (m.won ? 'Wygrywasz ' + m.won + '!' : m.folded ? 'Pas w tym rozdaniu' : 'Tym razem nie wyszło') + '</div>';
        else if (m.folded) h += '<div class="status">Pas. Czekaj na nowe rozdanie</div>';
        else if (m.canDraw) h += '<div class="status">Wymiana kart</div>' + clockHtml(v.clock) + '<div class="row"><button class="big" data-w="1">' + (picks.length ? 'Wymień ' + picks.length : 'Zostawiam wszystkie') + '</button></div>';
        else if (v.phase === 'draw') h += '<div class="status">Czekamy, aż reszta wymieni karty</div>';
        else if (!o) h += '<div class="status">' + (v.turn ? 'Gra ' + nameOf(v.turn) : 'Chwileczkę…') + '</div>';
        else {
          var k = v.hand + '|' + v.street + '|' + o.min + '|' + o.max;
          if (k !== key) { key = k; raise = o.min; open = false; if (navigator.vibrate) try { navigator.vibrate([60, 60, 60]); } catch (e) { /* nic */ } }
          h += '<div class="status">Twoja kolej</div>' + clockHtml(v.clock);
          if (o.canRaise && open) {
            h += '<input type="range" id="rng" aria-label="Kwota podbicia" min="' + o.min + '" max="' + o.max + '" step="1" value="' + raise + '">' +
              '<div class="row"><button data-r="' + o.min + '">Min.</button><button data-r="' + Math.round(v.pot / 2 + m.bet + o.call) + '">½ puli</button><button data-r="' + (v.pot + m.bet + 2 * o.call) + '">Pula</button><button data-r="' + o.max + '">Całość</button></div>' +
              '<div class="row"><button class="alt" data-o="0">Wróć</button><button class="yel" id="rbtn"></button></div>';
          } else {
            h += '<div class="row"><button class="no" data-k="fold">Pas</button>' + (o.call ? '<button class="go" data-k="call">Sprawdź ' + o.call + '</button>' : '<button class="go" data-k="check">Czekaj</button>') + '</div>' + (o.canRaise ? '<div class="row"><button class="yel" data-o="1">Podbij…</button></div>' : '');
          }
        }
        el.innerHTML = h;
        var label = function () { var b = $('rbtn'); if (b) b.textContent = raise >= o.max ? 'All-in ' + o.max : 'Podbij do ' + raise; };
        label();
        if ($('rng')) $('rng').oninput = function () { raise = +this.value; if (raise < o.max) raise = Math.max(o.min, Math.round(raise / 5) * 5); label(); };
        el.onclick = function (e) {
          var sl = e.target.closest('.slotc');
          if (sl && m.canDraw && !hide) {
            var i = +sl.dataset.i, at = picks.indexOf(i);
            if (at >= 0) picks.splice(at, 1); else if (picks.length < m.maxDraw) picks.push(i); else return toast('Możesz wymienić najwyżej ' + m.maxDraw + ' karty.');
            return GAMES.poker.pad.render(el, v, act);
          }
          if (e.target.closest('#hand')) { hide = !hide; return GAMES.poker.pad.render(el, v, act); }
          var b = e.target.closest('button');
          if (!b) return;
          if (b.dataset.w) return act({ k: 'draw', cards: picks });
          if (b.dataset.o) { open = b.dataset.o === '1'; return GAMES.poker.pad.render(el, v, act); }
          if (b.id === 'rbtn') act({ k: 'raise', to: raise });
          else if (b.dataset.r) { raise = Math.max(o.min, Math.min(o.max, +b.dataset.r)); $('rng').value = raise; label(); }
          else act({ k: b.dataset.k });
        };
      }
    }
  };
})();
