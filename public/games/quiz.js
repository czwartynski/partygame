(function () {
  var L = 'ABCD';
  GAMES.quiz = {
    icon: '<svg viewBox="0 0 48 48"><path fill="currentColor" d="M5 6h38v28H26L15 44V34H5z"/><path d="M19 17c0-7 11-7 11 0 0 4-5 4-5 8" fill="none" stroke="#fff3d9" stroke-width="3.5" stroke-linecap="round"/><circle cx="25" cy="29.5" r="2.2" fill="#fff3d9"/></svg>',
    tv: {
      render: function (el, v, mid) {
        mid.textContent = 'Pytanie ' + v.no + ' z ' + v.count;
        el.innerHTML = '<div class="quiz"><div class="cat">' + esc(v.cat) + '</div><h2>' + esc(v.text) + '</h2><div>' + (v.phase === 'ask' ? clockHtml(v.clock) : '') + '</div><div class="answers">' + v.options.map(function (o, i) {
          var who = v.good === null ? '' : v.seats.filter(function (s) { return s.pick === i; }).map(function (s) { return face(s.id); }).join('');
          return '<div class="ans a' + i + (v.good === null ? '' : v.good === i ? ' good' : ' bad') + '"><b>' + L[i] + '</b><span>' + esc(o) + '</span><em>' + who + '</em></div>';
        }).join('') + '</div><div class="crew">' + v.seats.map(function (s) {
          return '<div class="' + (s.done ? 'done' : '') + '">' + face(s.id) + '<strong>' + nameOf(s.id) + '</strong><small>' + (v.phase === 'ask' ? (s.done ? 'gotowe' : 'myśli…') : s.score + (s.got ? ' <span class="plus">+' + s.got + '</span>' : '')) + '</small></div>';
        }).join('') + '</div></div>';
      }
    },
    pad: {
      render: function (el, v, act) {
        var m = v.me;
        if (!m) return void (el.innerHTML = '<div class="status">Dołączasz od następnego pytania</div>');
        var st = v.phase === 'ask' ? (m.pick === null ? '' : 'Zapisane. Czekamy na resztę') : m.got ? 'Dobrze! +' + m.got : m.pick === null ? 'Zabrakło czasu' : 'Tym razem pudło';
        el.innerHTML = '<p class="muted">Pytanie ' + v.no + ' z ' + v.count + ' · ' + m.score + ' pkt</p><h2 class="qtext">' + esc(v.text) + '</h2>' + (v.phase === 'ask' ? clockHtml(v.clock) : '') + '<div class="status">' + st + '</div><div class="picks">' + v.options.map(function (o, i) {
          return '<button class="a' + i + (v.good === null ? (m.pick !== null && m.pick !== i ? ' bad' : '') : v.good === i ? ' good' : ' bad') + (m.pick === i ? ' mine' : '') + '" data-i="' + i + '"' + (m.pick === null && v.phase === 'ask' ? '' : ' disabled') + '><b>' + L[i] + '</b><span>' + esc(o) + '</span></button>';
        }).join('') + '</div>';
        el.onclick = function (e) { var b = e.target.closest('button'); if (b && !b.disabled) act({ k: 'pick', i: +b.dataset.i }); };
      }
    }
  };
})();
