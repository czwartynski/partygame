(function () {
  var key = '', timer = null;
  GAMES.panstwa = {
    icon: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="currentColor"/><path d="M4 24h40M24 4c-13 12-13 28 0 40M24 4c13 12 13 28 0 40" fill="none" stroke="#fff3d9" stroke-width="2.6"/></svg>',
    tv: {
      render: function (el, v, mid) {
        mid.textContent = 'Runda ' + v.round + ' z ' + v.rounds;
        if (v.phase === 'write') {
          el.innerHTML = '<div class="pm"><div class="letter disp">' + v.letter + '</div><div class="pmw"><h2>' + (v.stopper ? nameOf(v.stopper) + ' mówi stop! Kończcie!' : 'Wpisujcie słowa na telefonach') + '</h2>' + clockHtml(v.clock) + '<ul>' + v.seats.map(function (s) {
            return '<li>' + face(s.id) + '<span>' + nameOf(s.id) + '</span><em>' + v.cats.map(function (c, i) { return '<i class="' + (i < s.filled ? 'on' : '') + '"></i>'; }).join('') + '</em><b>' + s.score + '</b></li>';
          }).join('') + '</ul></div></div>';
          return;
        }
        var rows = v.seats.slice().sort(function (a, b) { return v.phase === 'score' ? b.score - a.score : 0; });
        el.innerHTML = '<div class="pmt"><h2><b>' + v.letter + '</b> ' + (v.phase === 'review' ? 'Sprawdźcie odpowiedzi. Fałszywe odrzućcie na telefonach' : 'Ranking po rundzie ' + v.round) + '</h2>' + (v.phase === 'review' ? clockHtml(v.clock) : '') + '<table><tr><th></th>' + v.cats.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '<th>Runda</th><th>Razem</th></tr>' + rows.map(function (s) {
          return '<tr><td class="who">' + face(s.id) + ' ' + nameOf(s.id) + (v.phase === 'review' && s.done ? ' ✓' : '') + '</td>' + s.words.map(function (w, i) {
            return '<td class="' + (s.pts[i] ? '' : 'no') + '">' + (w ? '<span>' + esc(w) + '</span>' : '–') + '<small>' + (s.votes[i] ? '✗' + s.votes[i] + ' ' : '') + (w ? s.pts[i] : '') + '</small></td>';
          }).join('') + '<td class="sum">' + s.sum + '</td><td class="sum all">' + s.score + '</td></tr>';
        }).join('') + '</table></div>';
      }
    },
    pad: {
      start: function () { key = ''; },
      render: function (el, v, act) {
        var m = v.me;
        if (!m) { key = ''; return void (el.innerHTML = '<div class="status">Dołączasz od następnej rundy</div>'); }
        var k = v.phase + v.round + m.done;
        if (v.phase === 'write') {
          if (k === key) { $('pmst').textContent = v.stopper ? 'Ostatnie sekundy!' : 'Litera ' + v.letter; return; }
          key = k;
          if (m.done) { el.innerHTML = '<div class="grow"></div><div class="status">Wysłane. Czekamy na resztę</div><div class="grow"></div>'; return; }
          el.innerHTML = '<div class="status" id="pmst">Litera ' + v.letter + '</div>' + clockHtml(v.clock) + '<form id="pmf" autocomplete="off">' + v.cats.map(function (c, i) {
            return '<label class="pmi"><span>' + c + '</span><input maxlength="22" data-i="' + i + '" value="' + esc(m.words[i]) + '" autocapitalize="sentences" autocorrect="off" spellcheck="false" enterkeyhint="next" placeholder="' + v.letter + '…"></label>';
          }).join('') + '<button class="big">Stop!</button></form>';
          var inputs = [].slice.call(el.querySelectorAll('input'));
          var push = function () { clearTimeout(timer); act({ k: 'w', w: inputs.map(function (x) { return x.value; }) }, true); };
          el.oninput = function () { clearTimeout(timer); timer = setTimeout(push, 250); };
          $('pmf').onsubmit = function (e) {
            e.preventDefault();
            var i = inputs.indexOf(document.activeElement);
            if (i >= 0 && i < inputs.length - 1 && !inputs.every(function (x) { return x.value; })) return inputs[i + 1].focus();
            push();
            if (!inputs.every(function (x) { return x.value.trim(); }) && !el.dataset.sure) { el.dataset.sure = 1; return toast('Masz puste pola. Stuknij Stop jeszcze raz, żeby zakończyć.'); }
            el.dataset.sure = '';
            act({ k: 'stop' });
          };
          return;
        }
        key = k; el.oninput = null; el.dataset.sure = '';
        if (v.phase === 'score') return void (el.innerHTML = '<div class="grow"></div><div class="center"><p class="muted">Ta runda</p><h2>+' + m.sum + ' pkt</h2><p class="muted">Razem: ' + m.score + ' pkt</p></div><div class="grow"></div>');
        var top = el.scrollTop, h = '<h2>Litera ' + v.letter + ': ' + m.sum + ' pkt</h2>' + clockHtml(v.clock);
        if (m.done) h += '<div class="status">Czekamy, aż reszta sprawdzi</div>';
        else {
          h += '<p class="muted" style="margin:8px 0">Dotknij odpowiedzi, której nie uznajesz. Odpada, gdy przeciw jest większość.</p>';
          h += v.others.map(function (o) {
            return '<div class="pmo"><p>' + face(o.id) + ' ' + nameOf(o.id) + '</p>' + o.words.map(function (w, i) {
              return w ? '<button data-p="' + o.id + '" data-i="' + i + '" class="' + (o.mine[i] ? 'no' : '') + (o.pts[i] ? '' : ' zero') + '"' + (o.ok[i] ? '' : ' disabled') + '><small>' + v.cats[i] + '</small>' + esc(w) + '</button>' : '';
            }).join('') + '</div>';
          }).join('') + '<div class="row"><button class="big" data-ok="1">Sprawdzone</button></div>';
        }
        el.innerHTML = h;
        el.scrollTop = top;
        el.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.ok) act({ k: 'ok' }); else act({ k: 'vote', id: b.dataset.p, i: +b.dataset.i }); };
      }
    }
  };
})();
