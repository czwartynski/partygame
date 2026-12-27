(function () {
  function scores(v) { return '<ul class="scores">' + v.seats.slice().sort(function (a, b) { return b.score - a.score; }).map(function (s) { return '<li>' + face(s.id) + '<span>' + nameOf(s.id) + (s.id === v.hero ? ' (pokazuje)' : '') + '</span><b>' + s.score + '</b></li>'; }).join('') + '</ul>'; }
  GAMES.czolko = {
    icon: '<svg viewBox="0 0 48 48"><circle cx="24" cy="28" r="17" fill="currentColor"/><rect x="9" y="5" width="30" height="15" rx="3" fill="#fff3d9"/><path d="M20 10c0-4 8-4 8 0 0 3-4 2-4 5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="18" cy="28" r="2.6" fill="#fff3d9"/><circle cx="30" cy="28" r="2.6" fill="#fff3d9"/><path d="M17 36q7 6 14 0" fill="none" stroke="#fff3d9" stroke-width="3" stroke-linecap="round"/></svg>',
    tv: {
      render: function (el, v, mid) {
        mid.textContent = 'Osoba ' + v.turn + ' z ' + v.turns;
        var main = v.phase === 'end' ? '<h2>' + (v.count ? 'Zgadnięte: ' + v.count : 'Tym razem nic') + '</h2><ul class="czlist">' + (v.done.length ? v.done.slice(-8).map(function (d) { return '<li class="' + (d.id ? 'ok' : '') + '"><span>' + esc(d.w) + '</span><em>' + (d.id ? nameOf(d.id) : 'pominięte') + '</em></li>'; }).join('') : '<li>Hasło zostaje tajemnicą</li>') + '</ul>'
          : '<div class="czhead"><span class="czcard">?</span>' + face(v.hero) + '</div><h2>' + nameOf(v.hero) + '</h2><p class="czmode">' + esc(v.mode) + '</p><p>' + esc(v.hint) + '</p>' + (v.last ? '<div class="czlast' + (v.last.id ? ' ok' : '') + '">' + esc(v.last.w) + (v.last.id ? ' · zgaduje ' + nameOf(v.last.id) : ' · pominięte') + '</div>' : '') + '<div class="czclock">' + clockHtml(v.clock) + '</div>' + (v.phase === 'ready' ? '<p>Hasło jest na telefonie. Nie zaglądać!</p>' : '');
        el.innerHTML = '<div class="czolko"><div class="czmain">' + main + '</div><div>' + scores(v) + '</div></div>';
      }
    },
    pad: {
      render: function (el, v, act) {
        el.onclick = null;
        if (!v.mine) { el.innerHTML = '<div class="grow"></div><div class="center">' + face(v.hero) + '<h2>' + esc(v.mode) + '</h2><p class="muted">' + nameOf(v.hero) + (v.phase === 'end' ? ' kończy. Zgadnięte: ' + v.count : ' zna hasło. Zgadujcie na głos!') + '</p>' + (v.phase === 'play' ? '<p>' + esc(v.hint) + '</p>' : '') + (v.last && v.last.id ? '<div class="status">' + esc(v.last.w) + ': ' + nameOf(v.last.id) + '</div>' : '') + '</div><div class="grow"></div><p class="muted center">Twoje punkty: ' + (v.me || 0) + '</p>'; return; }
        if (v.phase === 'end') { el.innerHTML = '<div class="grow"></div><div class="status">Zgadnięte: ' + v.count + '</div><p class="muted center">Twoje punkty: ' + v.me + '</p><div class="grow"></div>'; return; }
        el.innerHTML = '<p class="muted center">' + (v.mode === 'Opowieść' ? 'Opowiedz tak, żeby zgadli' : 'Jesteś…') + '</p><div class="czsecret">' + esc(v.secret) + '</div>' + clockHtml(v.clock) + '<p class="center muted">' + esc(v.tip) + '</p>' + (v.phase === 'ready' ? '<div class="grow"></div><button class="big" data-go="1">Zaczynam!</button>' :
          '<h3 class="center">Kto zgadł?</h3><div class="czwho">' + v.seats.filter(function (s) { return s.id !== People.me; }).map(function (s) { return '<button data-h="' + s.id + '">' + face(s.id) + ' ' + nameOf(s.id) + '</button>'; }).join('') + '</div><div class="grow"></div><button class="alt" data-skip="1"' + (v.skips ? '' : ' disabled') + '>Inne hasło (' + v.skips + ')</button>');
        el.onclick = function (e) { var b = e.target.closest('button'); if (!b || b.disabled) return; act(b.dataset.go ? { k: 'go' } : b.dataset.skip ? { k: 'skip' } : { k: 'hit', id: b.dataset.h }); };
      }
    }
  };
})();
