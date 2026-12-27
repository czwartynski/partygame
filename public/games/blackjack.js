(function () {
  function result(s) {
    if (s.delta > 0) return '<span class="plus">+' + s.delta + '</span>';
    if (s.delta < 0) return '<span class="minus">' + s.delta + '</span>';
    return 'remis';
  }
  function label(s, v) {
    if (s.status === 'out') return 'pauzuje';
    if (s.status === 'left') return 'wychodzi';
    if (v.phase === 'done') return result(s);
    return { bet: 'obstawia…', ready: 'gotowe', wait: '', play: 'gra', stand: 'stoi', bust: 'za dużo!', bj: 'Blackjack!' }[s.status];
  }
  GAMES.blackjack = {
    icon: '<svg viewBox="0 0 48 48"><rect x="4" y="9" width="24" height="34" rx="4" fill="currentColor" transform="rotate(-9 16 26)"/><rect x="19" y="6" width="25" height="35" rx="4" fill="#fff3d9" stroke="currentColor" stroke-width="3" transform="rotate(8 31 24)"/><path fill="currentColor" d="M32 33c-9-7-9-15-4-15 2 0 4 2 4 4 0-2 3-4 5-3 5 1 3 8-5 14z"/></svg>',
    tv: {
      render: function (el, v, mid) {
        mid.textContent = 'Runda ' + v.round + ' z ' + v.rounds;
        var h = '<div class="bj"><div class="dealer"><h2>' + (v.phase === 'bet' ? 'Obstawiajcie na telefonach' : 'Krupier' + (v.dealerTotal ? ': ' + v.dealerTotal : '')) + '</h2>';
        h += v.phase === 'bet' ? '<div style="width:40rem;margin:2rem auto">' + clockHtml(v.clock) + '</div>' : v.dealer.map(function (c, i) { return cardHtml(c, 'd' + v.round + i); }).join('');
        h += '</div><div class="bjrow">' + v.seats.map(function (s) {
          var t = v.turn === s.id;
          return '<div class="bjs' + (t ? ' turn' : '') + (s.status === 'out' || s.status === 'bust' || s.status === 'left' ? ' dim' : '') + '"><div class="cards">' + s.cards.map(function (c, i) { return cardHtml(c, 'p' + v.round + s.id + i); }).join('') + '</div>' +
            '<div class="disp" style="font-size:2.4rem;height:3rem">' + (s.total || '') + '</div><div class="res">' + label(s, v) + '</div>' + face(s.id) + '<strong>' + nameOf(s.id) + '</strong>' +
            '<div>' + s.money + (s.bet ? ' <span class="chip">' + s.bet + '</span>' : '') + '</div>' + (t ? clockHtml(v.clock) : '') + '</div>';
        }).join('') + '</div></div>';
        el.innerHTML = h;
      }
    },
    pad: {
      render: function (el, v, act) {
        var m = v.me;
        if (!m) return void (el.innerHTML = '<div class="status">Dosiadasz się od następnej rundy</div>');
        var h = '<div class="info"><span>Żetony<b>' + m.money + '</b></span><span>Stawka<b>' + (m.bet || '–') + '</b></span><span>Runda<b>' + v.round + '/' + v.rounds + '</b></span></div>';
        if (m.loans) h += '<p class="muted center">Pożyczki do oddania na koniec: ' + m.loans * 500 + '</p>';
        if (v.phase === 'bet') {
          h += '<div class="grow"></div>';
          if (m.bet) h += '<div class="status">Obstawione. Czekamy na resztę</div>';
          else {
            h += '<div class="status">Ile stawiasz?</div>' + clockHtml(v.clock);
            var opts = [10, 20, 50, 100, 200].filter(function (n) { return n < m.money; }), rows = '';
            opts.push(m.money);
            opts.forEach(function (n, i) { rows += (i % 3 === 0 ? (i ? '</div>' : '') + '<div class="row">' : '') + '<button class="yel" data-n="' + n + '">' + (n === m.money ? 'Wszystko' : n) + '</button>'; });
            h += rows + '</div>';
          }
        } else if (m.status === 'out') h += '<div class="grow"></div><div class="status">Pauza w tej rundzie</div>';
        else {
          h += '<div class="hand' + (m.cards.length > 3 ? ' many' : '') + '">' + m.cards.map(function (c, i) { return cardHtml(c, 'm' + v.round + i); }).join('') + '</div><div class="status">Masz ' + m.total + '</div>';
          h += '<p class="center muted">Krupier: ' + v.dealerTotal + '</p><div class="grow"></div>';
          if (v.phase === 'done') h += '<div class="status">' + (m.delta > 0 ? 'Wygrywasz ' + m.delta + '!' : m.delta < 0 ? 'Przegrana: ' + m.delta : 'Remis, stawka wraca') + '</div>';
          else if (m.status === 'play') h += clockHtml(v.clock) + '<div class="row"><button class="go big" data-k="hit">Dobierz</button><button class="no big" data-k="stand">Stój</button></div><div class="row"><button data-k="double"' + (m.canDouble ? '' : ' disabled') + '>Podwój stawkę i weź jedną kartę</button></div>';
          else h += '<div class="status">' + (m.status === 'bust' ? 'Ponad 21. Pudło!' : m.status === 'bj' ? 'Blackjack!' : v.turn ? 'Gra ' + nameOf(v.turn) : 'Czekamy na krupiera') + '</div>';
        }
        el.innerHTML = h;
        el.onclick = function (e) {
          var b = e.target.closest('button');
          if (!b) return;
          if (b.dataset.n) act({ k: 'bet', n: +b.dataset.n }); else act({ k: b.dataset.k });
        };
      }
    }
  };
})();
