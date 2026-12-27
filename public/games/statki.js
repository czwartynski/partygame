(function () {
  var CLS = { '.': '', o: 'o', x: 'x', '#': 'k' };
  var sel = -1, target = null, prevTurn = null;
  function shipMap(ships, size) {
    var m = {};
    (ships || []).forEach(function (s, i) { for (var k = 0; k < s.len; k++) m[(s.y + (s.v ? k : 0)) * size + s.x + (s.v ? 0 : k)] = i; });
    return m;
  }
  /* opts: ships, last, tap (czy pola są przyciskami), sel, style */
  function sea(size, shots, o) {
    var m = shipMap(o.ships, size), h = '<div class="sea ' + (o.cls || '') + '" style="grid-template-columns:repeat(' + size + ',1fr);' + (o.style || '') + '">', tag = o.tap ? 'button' : 'i';
    for (var i = 0; i < size * size; i++) {
      var c = CLS[shots[i]];
      if (!c && m[i] !== undefined) c = m[i] === o.sel ? 'sel' : 's';
      if (o.last && o.last.y * size + o.last.x === i) c += ' last';
      h += '<' + tag + ' class="' + c + '"' + (o.tap ? ' data-i="' + i + '" aria-label="' + 'ABCDEFGHIJ'[i % size] + (Math.floor(i / size) + 1) + '"' : '') + '></' + tag + '>';
    }
    return h + '</div>';
  }
  function left(b) { return b.dead ? 'zatopiona' : b.left + ' ' + plural(b.left, 'statek', 'statki', 'statków'); }
  function lastText(l) {
    if (!l) return 'Bitwa rozpoczęta';
    return nameOf(l.by) + ' → ' + nameOf(l.to) + ' ' + 'ABCDEFGHIJ'[l.x] + (l.y + 1) + ': ' + (l.dead ? 'flota zatopiona!' : l.r === 'o' ? 'pudło' : l.r === 'x' ? 'trafiony!' : 'trafiony, zatopiony!');
  }
  GAMES.statki = {
    icon: '<svg viewBox="0 0 48 48"><path fill="currentColor" d="M4 29h40l-6 11H10zM12 20h24v7H12zM20 10h8v8h-8zM23 3h3v7h-3z"/><path d="M3 44q5-4 10 0t10 0 10 0 12 0" fill="none" stroke="#fff3d9" stroke-width="3"/></svg>',
    tv: {
      render: function (el, v, mid) {
        mid.innerHTML = v.phase === 'place' ? 'Ustawcie statki na telefonach' : lastText(v.last);
        var n = v.boards.length, cols = n <= 4 ? n : Math.ceil(n / 2), rows = Math.ceil(n / cols);
        var side = Math.min(94 / cols - 2.4, 46 / rows - 5);
        el.innerHTML = '<div class="seas" style="grid-template-columns:repeat(' + cols + ',' + side + 'rem)">' + v.boards.map(function (b) {
          var t = v.turn === b.id;
          return '<div class="fleet' + (t ? ' turn' : '') + (b.dead ? ' dead' : '') + '"><h3>' + face(b.id) + '<span>' + nameOf(b.id) + '</span><small>' + (v.phase === 'place' ? (b.ready ? 'gotowe' : 'ustawia…') : t ? 'strzela' : left(b)) + '</small></h3>' +
            sea(v.size, b.shots, { ships: b.ships, last: v.last && v.last.to === b.id ? v.last : null, style: 'width:' + side + 'rem;height:' + side + 'rem;grid-template-rows:repeat(' + v.size + ',1fr);border-color:' + color(b.id) }) + '<div style="height:.7rem;padding-top:.3rem">' + (t ? clockHtml(v.clock) : '') + '</div></div>';
        }).join('') + '</div>';
      }
    },
    pad: {
      start: function () { sel = -1; target = null; prevTurn = null; },
      render: function (el, v, act, me) {
        if (!v.fleet) return void (el.innerHTML = '<div class="status">Bitwa trwa. Dołączysz do następnej</div>');
        var redraw = function () { GAMES.statki.pad.render(el, v, act, me); };
        var mine = v.boards.filter(function (b) { return b.id === me; })[0];
        if (v.phase === 'place') {
          if (mine.ready) { el.innerHTML = '<div class="status">Flota gotowa. Czekamy na resztę</div>' + sea(v.size, mine.shots, { ships: v.fleet }); el.onclick = null; return; }
          el.innerHTML = '<h2>Ustaw flotę</h2><p class="muted">Dotknij statku, potem miejsca na planszy. Drugie dotknięcie statku go obraca.</p>' + sea(v.size, mine.shots, { ships: v.fleet, tap: 1, sel: sel }) + '<div class="grow"></div><div class="row"><button data-k="rand">Wylosuj</button><button class="go" data-k="ready">Gotowe</button></div>';
          el.onclick = function (e) {
            var b = e.target.closest('button');
            if (!b) return;
            if (b.dataset.k) { sel = -1; return act({ k: b.dataset.k }); }
            var i = +b.dataset.i, hit = shipMap(v.fleet, v.size)[i], x = i % v.size, y = Math.floor(i / v.size), s = v.fleet[sel];
            if (hit !== undefined && hit !== sel) { sel = hit; return redraw(); }
            if (hit === sel && s) return act({ k: 'move', i: sel, x: s.x, y: s.y, v: !s.v });
            if (s) act({ k: 'move', i: sel, x: x, y: y, v: s.v });
          };
          return;
        }
        var foes = v.boards.filter(function (b) { return b.id !== me && !b.dead; }), my = v.turn === me;
        if (my && prevTurn !== me && navigator.vibrate) try { navigator.vibrate([60, 60, 60]); } catch (e) { /* nic */ }
        prevTurn = v.turn;
        if (!foes.some(function (b) { return b.id === target; })) target = foes.length ? foes[0].id : null;
        var t = v.boards.filter(function (b) { return b.id === target; })[0];
        var h = '<div class="status">' + (v.phase === 'end' ? 'Koniec bitwy' : mine.dead ? 'Twoja flota zatonęła' : my ? 'Twój strzał!' : 'Strzela ' + nameOf(v.turn)) + '</div>' + (my ? clockHtml(v.clock) : '<p class="center muted">' + lastText(v.last) + '</p>');
        if (t && !mine.dead) {
          if (foes.length > 1) h += '<div class="tabs" style="margin-top:8px">' + foes.map(function (b) { return '<button data-t="' + b.id + '" class="' + (b.id === target ? 'on' : '') + '">' + nameOf(b.id) + ' (' + b.left + ')</button>'; }).join('') + '</div>';
          h += '<div style="' + (my ? '' : 'opacity:.6') + '">' + sea(v.size, t.shots, { tap: 1, last: v.last && v.last.to === target ? v.last : null }) + '</div>';
        }
        h += '<p class="center muted">Twoja flota: ' + left(mine) + '</p>' + sea(v.size, mine.shots, { ships: v.fleet, cls: mine.dead ? '' : 'mini', last: v.last && v.last.to === me ? v.last : null });
        el.innerHTML = h;
        el.onclick = function (e) {
          var b = e.target.closest('button');
          if (!b) return;
          if (b.dataset.t) { target = b.dataset.t; return redraw(); }
          if (!my) return toast('Poczekaj na swoją kolej.');
          var i = +b.dataset.i;
          if (t.shots[i] !== '.') return toast('To pole jest już sprawdzone.');
          act({ k: 'fire', to: target, x: i % v.size, y: Math.floor(i / v.size) });
        };
      }
    }
  };
})();
