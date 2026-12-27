(function () {
  /* Prowadzący: wąsy, mucha i mikrofon. */
  var HOST = '<svg class="host" viewBox="0 0 120 130"><path d="M10 130c0-34 20-46 50-46s50 12 50 46z" fill="#7a2fb5"/><path d="M46 86l14 16 14-16v44H46z" fill="#fff"/><path d="M48 92l12 7-12 7zM72 92l-12 7 12 7z" fill="#ff6b4a"/><circle cx="60" cy="50" r="31" fill="#f1c9a5"/><path d="M28 46c-2-34 66-34 64 0-6-14-14-17-32-17s-26 3-32 17z" fill="#5b3a22"/><g class="eyes"><circle cx="49" cy="48" r="4" fill="#10262b"/><circle cx="71" cy="48" r="4" fill="#10262b"/></g><path d="M42 39l12-3M78 39l-12-3" stroke="#5b3a22" stroke-width="4" stroke-linecap="round"/><path d="M60 50c-5 8-3 11 2 11" fill="none" stroke="#c9946a" stroke-width="3" stroke-linecap="round"/><path d="M60 64c-8-6-20 0-21 6 8 1 15 1 21-3 6 4 13 4 21 3-1-6-13-12-21-6z" fill="#5b3a22"/><path class="mouth" d="M50 72q10 9 20 0z" fill="#8a1c1c"/></svg>';
  var SHROOM = '<svg viewBox="0 0 200 190"><path d="M72 104c4 34-8 50-12 74h80c-4-24-16-40-12-74z" fill="#fff3d9"/><path d="M8 104C8 44 52 10 100 10s92 34 92 94c0 16-184 16-184 0z" fill="#e8331c"/><g fill="#fff"><circle cx="62" cy="58" r="15"/><circle cx="116" cy="38" r="12"/><circle cx="150" cy="76" r="16"/><circle cx="96" cy="82" r="11"/><circle cx="32" cy="88" r="9"/></g><g fill="#10262b"><circle cx="86" cy="130" r="6"/><circle cx="114" cy="130" r="6"/></g><path d="M88 150q12 10 24 0" fill="none" stroke="#10262b" stroke-width="5" stroke-linecap="round"/></svg>';
  function stage(v) { return v.phase === 'show' || v.phase === 'reveal' ? '' : v.who ? '<div class="bnow">Teraz odpowiada: <b>' + nameOf(v.who) + '</b>' + (v.phase === 'steal' ? ' (przejęcie za ' + v.bank + ' pkt)' : '') + '</div>' : ''; }
  function family(v, i) {
    var f = v.fam[i], x = '';
    for (var k = 0; k < v.x[i]; k++) x += '<i>✗</i>';
    return '<div class="bfam f' + i + (v.own === i ? ' own' : '') + (v.won === i ? ' won' : '') + '"><h3>' + esc(f.name) + '</h3><strong>' + f.score + '</strong><ul>' + f.ids.map(function (id) { return '<li class="' + (v.who === id ? 'now' : v.phase === 'grzyb' && v.duel.indexOf(id) >= 0 ? 'duel' : '') + '">' + face(id) + '<span>' + nameOf(id) + '</span></li>'; }).join('') + '</ul><div class="bx">' + x + '</div></div>';
  }
  var key = '', said = '';
  GAMES.bitwa = {
    icon: '<svg viewBox="0 0 48 48"><path d="M17 27c1 8-2 12-3 17h20c-1-5-4-9-3-17z" fill="#fff3d9"/><path d="M3 27C3 12 13 4 24 4s21 8 21 23c0 4-42 4-42 0z" fill="currentColor"/><g fill="#fff3d9"><circle cx="16" cy="15" r="4"/><circle cx="29" cy="11" r="3"/><circle cx="35" cy="20" r="4"/></g></svg>',
    tv: {
      start: function (el) { said = ''; el.innerHTML = '<div class="bitwa"><div class="bl"></div><div class="bmid"><div class="bq"></div><div class="bbody"></div></div><div class="br"></div><div class="bsay">' + HOST + '<p></p></div></div>'; },
      render: function (el, v, mid) {
        mid.textContent = v.round ? 'Pytanie ' + v.round + ' z ' + v.rounds + (v.mult > 1 ? ' · punkty ×' + v.mult : '') : 'Skład rodzin';
        el.querySelector('.bl').innerHTML = family(v, 0); el.querySelector('.br').innerHTML = family(v, 1);
        el.querySelector('.bq').innerHTML = v.phase === 'teams' ? '<h2>Wybierzcie rodziny na telefonach</h2>' : v.text ? '<small>' + esc(v.cat) + '</small><h2>' + esc(v.text) + '</h2>' : '<small>' + esc(v.cat) + '</small><h2>Uwaga, pytanie…</h2>';
        var h = '';
        if (v.phase === 'teams') h = '<div class="bshroom">' + SHROOM + '</div>' + clockHtml(v.clock);
        else if (v.phase === 'read' || v.phase === 'grzyb') h = '<div class="bshroom' + (v.phase === 'grzyb' ? ' go' : '') + '">' + SHROOM + '</div><div class="bduel">' + v.duel.map(function (id) { return id ? '<span>' + face(id) + ' ' + nameOf(id) + '</span>' : ''; }).join('<em>kontra</em>') + '</div>';
        else {
          h = '<ol class="bboard">' + v.board.map(function (a, i) { return '<li class="' + (a ? (a.late ? 'late' : 'open') + (v.last && v.last.ok && v.last.i === i && v.phase === 'show' ? ' fresh' : '') : '') + '"><b>' + (i + 1) + '</b><span>' + (a ? esc(a.t) : '') + '</span><em>' + (a ? a.p : '') + '</em></li>'; }).join('') + '</ol><div class="bbank">Pula: <b>' + v.bank + '</b></div>';
          if (v.phase === 'show') h += '<div class="bans' + (v.last.ok === null ? '' : v.last.ok ? ' ok' : ' no') + '">' + face(v.last.id) + ' „' + esc(v.last.text) + '”' + (v.last.ok === null ? ' …' : v.last.ok ? ' ✓' : ' ✗') + '</div>';
          else if (v.phase === 'reveal') h += '<div class="bans ok">Punkty bierze rodzina ' + esc(v.fam[v.won].name) + '</div>';
          else h += stage(v) + clockHtml(v.clock);
        }
        el.querySelector('.bbody').innerHTML = h;
        if (v.say !== said) { said = v.say; var p = el.querySelector('.bsay p'); p.textContent = v.say; p.parentNode.className = 'bsay'; void p.offsetWidth; p.parentNode.className = 'bsay talk'; }
      }
    },
    pad: {
      start: function () { key = ''; },
      render: function (el, v, act) {
        var k = [v.phase, v.round, v.who, v.mine, v.hit].join(), my = v.fam[v.side];
        if (v.phase !== 'teams' && k === key && v.mine) return; // nie kasujemy wpisywanego tekstu
        key = k; el.onclick = null;
        if (!my) return void (el.innerHTML = '<div class="grow"></div><div class="status">Oglądasz tę bitwę. Podpowiadanie zabronione!</div><div class="grow"></div>');
        if (v.phase === 'teams') {
          el.innerHTML = '<h2>Wybierz rodzinę</h2>' + clockHtml(v.clock) + v.fam.map(function (f, i) { return '<button class="bpick f' + i + (v.side === i ? ' on' : '') + '" data-i="' + i + '"><b>' + esc(f.name) + '</b>' + f.ids.map(function (id) { return '<span>' + face(id) + ' ' + nameOf(id) + '</span>'; }).join('') + '</button>'; }).join('') + '<div class="row"><button class="big" data-ok="1"' + (v.ready.indexOf(People.me) >= 0 ? ' disabled>Czekamy na resztę' : '>Gotowe') + '</button></div>';
          el.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; act(b.dataset.ok ? { k: 'ok' } : { k: 'side', i: +b.dataset.i }); };
          return;
        }
        var top = '<p class="muted center">Rodzina ' + esc(my.name) + ': ' + my.score + ' pkt</p>';
        if (v.hit) {
          el.innerHTML = top + '<h2 class="qtext center">' + esc(v.text) + '</h2><button class="shroom" aria-label="Wal w grzyba">' + SHROOM + '<b>WAL W GRZYBA!</b></button>';
          el.querySelector('.shroom').onpointerdown = function (e) { e.preventDefault(); this.className = 'shroom flat'; if (navigator.vibrate) try { navigator.vibrate(120); } catch (x) { /* nic */ } act({ k: 'bum' }); };
        } else if (v.mine) {
          el.innerHTML = top + '<h2 class="qtext">' + esc(v.text) + '</h2>' + clockHtml(v.clock) + '<form id="bf" autocomplete="off"><input id="bg" maxlength="40" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="Twoja odpowiedź" placeholder="Twoja odpowiedź"><div class="row"><button class="big">' + (v.phase === 'steal' ? 'Przejmujemy!' : 'Odpowiadam') + '</button></div></form><p class="muted center">' + (v.phase === 'steal' ? 'Naradź się z rodziną. Masz jedną próbę.' : 'Jedna odpowiedź. Literówki nie szkodzą.') + '</p>';
          $('bf').onsubmit = function (e) { e.preventDefault(); var t = $('bg').value.trim(); if (t) act({ k: 'odp', s: t }); $('bg').value = ''; };
          $('bg').focus();
          if (navigator.vibrate) try { navigator.vibrate([60, 60, 60]); } catch (e) { /* nic */ }
        } else {
          var m = v.phase === 'read' ? (v.duel.indexOf(People.me) >= 0 ? 'Zaraz walisz w grzyba! Przygotuj rękę' : 'Za chwilę pytanie') : v.phase === 'grzyb' ? 'Walka o grzyba! ' + v.duel.map(function (d) { return d ? nameOf(d) : ''; }).join(' kontra ') : v.phase === 'reveal' ? 'Punkty bierze rodzina ' + esc(v.fam[v.won].name) : v.who ? 'Teraz odpowiada: ' + nameOf(v.who) : v.last ? nameOf(v.last.id) + ': „' + esc(v.last.text) + '”' : '';
          el.innerHTML = top + '<div class="grow"></div>' + (v.text ? '<h2 class="qtext center">' + esc(v.text) + '</h2>' : '') + '<div class="status">' + m + '</div>' + (v.phase === 'steal' && v.who && v.fam[v.side].ids.indexOf(v.who) >= 0 ? '<p class="muted center">Podpowiedz na głos!</p>' : '') + '<div class="grow"></div>';
        }
      }
    }
  };
})();
