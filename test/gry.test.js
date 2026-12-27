'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fake = require('./pomoc');
const { score, handName } = require('../silnik/cards');
const Poker = require('../silnik/games/poker');
const Blackjack = require('../silnik/games/blackjack');
const Statki = require('../silnik/games/statki');

const Quiz = require('../silnik/games/quiz');
const Kalambury = require('../silnik/games/kalambury');

const Panstwa = require('../silnik/games/panstwa');
const Olimpiada = require('../silnik/games/olimpiada');
const Wyscigi = require('../silnik/games/wyscigi');
const Silowanie = require('../silnik/games/silowanie');

const C = (s) => s.split(' ').map((c) => ['23456789TJQKA'.indexOf(c[0]) + 2, 'skdc'.indexOf(c[1])]);

test('układy pokerowe: nazwy i kolejność', () => {
  const hands = [
    ['Ks Qd 9c 7k 4s 3d 2c', 'Wysoka karta'], ['Ks Kd 9c 7k 4s 3d 2c', 'Para'], ['Ks Kd 9c 9k 4s 3d 2c', 'Dwie pary'], ['Ks Kd Kc 9k 4s 3d 2c', 'Trójka'],
    ['As 2d 3c 4k 5s Kd Qc', 'Strit'], ['As 9s 7s 4s 2s Kd Qc', 'Kolor'], ['Ks Kd Kc 9k 9s 3d 2c', 'Full'], ['Ks Kd Kc Kk 9s 9d 2c', 'Kareta'], ['5s 6s 7s 8s 9s Ad Ac', 'Poker'], ['Ts Js Qs Ks As 2d 3c', 'Poker królewski'],
  ];
  let prev = -1;
  for (const [h, n] of hands) { const v = score(C(h)); assert.equal(handName(v), n); assert.ok(v > prev, n); prev = v; }
  assert.ok(score(C('6s 2d 3c 4k 5s')) > score(C('As 2d 3c 4k 5s')), 'strit od asa jest najniższy');
  assert.equal(score(C('As Kd Qc Jk 9s 3d 2c')), score(C('Ad Ks Qk Jc 9d 4d 3k')), 'liczy się tylko 5 kart');
  assert.equal(handName(score(C('Ks Kd Kc 9k 9s 9d 2c'))), 'Full');
});

test('pule boczne', () => {
  const s = (id, total, folded) => ({ id, total, folded });
  assert.deepEqual(Poker.sidePots([s('a', 50), s('b', 200), s('c', 200), s('d', 30, true)]), [{ amount: 180, ids: ['a', 'b', 'c'] }, { amount: 300, ids: ['b', 'c'] }]);
  assert.deepEqual(Poker.sidePots([s('a', 50), s('b', 80)]), [{ amount: 100, ids: ['a', 'b'] }, { amount: 30, ids: ['b'] }]);
});

test('poker: żetony się zgadzają, a obce karty nie wyciekają', () => {
  for (let k = 0; k < 12; k++) {
    const n = 2 + (k % 7), r = fake(n, 1);
    r.onUpdate = () => {
      const g = r.game;
      if (!g) return;
      const sum = g.seats.reduce((a, s) => a + s.chips + s.total, 0);
      assert.equal(sum, n * 1000);
      assert.ok(g.seats.every((s) => s.chips >= 0));
      if (g.phase === 'play' || g.phase === 'draw') assert.ok(g.tvView().seats.every((s) => s.cards.every((c) => c === null)));
      const v = g.padView('p0');
      if (v.me && v.me.canDraw) r.ctx.after(10, () => g.onAction('p0', { k: 'draw', cards: [0, 1, 2, 3].slice(0, k % 5) }));
      if (g.phase !== 'show') { const all = g.seats.flatMap((s) => s.cards).concat(g.deck, g.trash).map(String); assert.equal(new Set(all).size, 52); assert.equal(all.length, 52); }
      if (v.me && v.me.opts) setCall(g, v.me.opts, k);
    };
    const setCall = (g, o, i) => r.ctx.after(10, () => g.onAction('p0', i % 3 === 0 && o.canRaise ? { k: 'raise', to: o.max } : o.call ? { k: 'call' } : { k: 'check' }));
    r.start(Poker);
    const res = r.run();
    assert.ok(res, 'partia się kończy');
    assert.equal(res.length, n);
  }
});

test('poker: akcje poza kolejką i złe dane są odrzucane', () => {
  const r = fake(3, 3), g = r.start(Poker);
  const cur = g.seats[g.turn], other = g.seats.find((s) => s !== cur);
  g.onAction(other.id, { k: 'fold' });
  assert.equal(other.folded, false);
  g.onAction(cur.id, { k: 'raise', to: 'abc' });
  g.onAction(cur.id, { k: 'call' });
  assert.equal(g.seats[g.turn], cur);
  g.onAction(cur.id, { k: 'raise', to: 1e9 });
  assert.equal(cur.chips, 0);
});

test('poker: wymiana kart', () => {
  const D = (h) => Poker.discards(C(h)).sort();
  assert.deepEqual(D('Ks Kd 9c 7k 4s'), [2, 3, 4]);
  assert.deepEqual(D('Ks Kd Kc 7k 4s'), [3, 4]);
  assert.deepEqual(D('Ks 9s 7s 4s Kd'), [4], 'cztery do koloru');
  assert.deepEqual(D('9s 8d 7c 6k 2s'), [4], 'cztery do strita');
  assert.deepEqual(D('9s 8d 7c 6k 5s'), []);
  const r = fake(3, 3), g = r.start(Poker);
  while (g.phase === 'play') { if (g.turn >= 0) g.onAction(g.seats[g.turn].id, { k: 'check' }); else r.run(1); }
  assert.equal(g.phase, 'draw');
  const s = g.seats[0], before = s.cards.map(String);
  for (const bad of [[0, 1, 2, 3, 4], [7], [-1], 'x', null]) g.onAction('p0', { k: 'draw', cards: bad });
  assert.equal(s.drew, null, 'złe dane odrzucone');
  g.onAction('p0', { k: 'draw', cards: [1, 3] });
  assert.equal(s.drew, 2);
  assert.equal(s.cards.filter((c) => before.includes(String(c))).length, 3);
  g.onAction('p0', { k: 'draw', cards: [0] });
  assert.equal(s.drew, 2, 'wymiana tylko raz');
  g.onAction('p1', { k: 'draw', cards: [] });
  r.leave('p2');
  r.run(1);
  assert.equal(g.street, 2);
});

test('poker: partia kończy się, gdy wszyscy odeszli od telefonów', () => {
  const r = fake(2, 2);
  r.offline.add('p0').add('p1');
  r.start(Poker);
  assert.ok(r.run(500));
});

for (const [name, G] of Object.entries({ Poker, Blackjack, Statki, Quiz, Kalambury, Panstwa, Olimpiada, Refleks: require('../silnik/games/refleks'), Przetrwanie: require('../silnik/games/przetrwanie'), Strzelnica: require('../silnik/games/strzelnica'),  Wykreslanka: require('../silnik/games/wykreslanka'), Skok: require('../silnik/games/skok'), Kosz: require('../silnik/games/kosz'), Tenis: require('../silnik/games/tenis'), Slalom: require('../silnik/games/slalom'), Minigolf: require('../silnik/games/minigolf'), Pilka: require('../silnik/games/pilka'), Wyscigi, Silowanie, Bitwa: require('../silnik/games/bitwa'), Czolko: require('../silnik/games/czolko'), Szachy: require('../silnik/games/szachy'), Warcaby: require('../silnik/games/warcaby'), Chinczyk: require('../silnik/games/chinczyk') })) {
  test(`${name}: gra trwa po wyjściu gracza i przy rozłączonym telefonie`, () => {
    for (let k = 0; k < 40; k++) {
      const r = fake(4, 3);
      r.start(G);
      if (G === Blackjack) r.onUpdate = () => { if (r.game.phase === 'bet') r.ctx.after(5, () => r.game.onAction('p2', { k: 'bet', n: 50 })); };
      if (G === Blackjack) r.onUpdate();
      if (G === Statki && k % 2) for (const p of ['p0', 'p1', 'p2']) r.game.onAction(p, { k: 'ready' });
      r.offline.add('p1');
      r.run(k * 3);
      if (r.result) continue;
      r.leave('p0');
      const res = r.run();
      assert.ok(res, `próba ${k}`);
      assert.ok(res.every((x) => x.id !== 'p0'));
    }
  });
}

test('blackjack: liczenie asów i wypłaty', () => {
  assert.equal(Blackjack.total(C('As Kd')).t, 21);
  assert.equal(Blackjack.total(C('As Ad 9c')).t, 21);
  assert.equal(Blackjack.total(C('As Kd 5c')).t, 16);
  const pay = (mine, dealer, status) => {
    const r = fake(1, 1), g = r.start(Blackjack);
    g.onAction('p0', { k: 'bet', n: 100 });
    Object.assign(g.seats[0], { cards: C(mine), status }); g.dealer = C(dealer);
    g.settle();
    return g.money.get('p0');
  };
  assert.equal(pay('As Kd', 'Ks 9d', 'bj'), 1150);
  assert.equal(pay('As Kd', 'Ad Ks', 'bj'), 1000);
  assert.equal(pay('Ts 9d', 'Ks 9c', 'stand'), 1000);
  assert.equal(pay('Ts 9d', 'Ks 8c', 'stand'), 1100);
  assert.equal(pay('Ts 9d 5c', 'Ks 6c 9d', 'bust'), 900);
  assert.equal(pay('Ts 9d 2c', 'Ad Ks', 'stand'), 900);
});

test('blackjack: druga karta krupiera jest ukryta', () => {
  const r = fake(1, 1), g = r.start(Blackjack);
  g.onAction('p0', { k: 'bet', n: 100 });
  assert.equal(g.tvView().dealer[1], null);
  assert.equal(g.padView('p0').dealer[1], null);
});

test('statki: flota jest poprawna, a przeciwnik jej nie widzi', () => {
  for (let k = 0; k < 200; k++) {
    const f = Statki.randomFleet(10, [4, 3, 3, 2, 2, 2, 1, 1, 1, 1]);
    f.forEach((s, i) => assert.ok(Statki.fits(s, f.filter((_, j) => j !== i), 10)));
  }
  const r = fake(2, 1), g = r.start(Statki);
  g.onAction('p0', { k: 'ready' });
  const { fleet, ...pub } = g.padView('p0');
  assert.equal(fleet.length, 10);
  assert.ok(pub.boards.every((b) => b.ships === null));
});

test('statki: trafienie daje kolejny strzał, pudło oddaje turę', () => {
  const r = fake(2, 2), g = r.start(Statki);
  g.boards[1].ships = [{ len: 2, x: 0, y: 0, v: false }, { len: 1, x: 5, y: 5, v: false }];
  g.phase = 'play'; g.turn = 0;
  const shoot = (x, y) => g.onAction('p0', { k: 'fire', to: 'p1', x, y });
  shoot(0, 0); assert.equal(g.turn, 0);
  shoot(1, 0); assert.equal(g.last.r, '#'); assert.equal(g.boards[1].shots[12], 'o');
  shoot(9, 9); assert.equal(g.turn, 1);
  shoot(5, 5); assert.equal(g.boards[1].dead, false, 'strzał poza kolejką');
  g.onAction('p1', { k: 'fire', to: 'p0', x: -1, y: 0.5 }); assert.equal(g.turn, 1);
});

test('quiz: baza pytań jest poprawna', () => {
  const all = require('../silnik/data/pytania');
  assert.ok(all.length >= 100);
  assert.equal(new Set(all.map((q) => q[1])).size, all.length);
  for (const q of all) { assert.equal(q.length, 6, q[1]); assert.equal(new Set(q.slice(2)).size, 4, q[1]); }
});

test('quiz: odpowiedź jest tajna, liczy się raz, a szybkość daje premię', () => {
  const r = fake(2, 2), g = r.start(Quiz);
  assert.equal(g.tvView().good, null);
  assert.equal(g.padView('p0').good, null);
  g.onAction('p0', { k: 'pick', i: 9 });
  g.onAction('p0', { k: 'pick', i: g.good });
  g.onAction('p0', { k: 'pick', i: (g.good + 1) % 4 });
  assert.equal(g.tvView().seats[0].pick, null);
  assert.equal(g.padView('p0').me.got, null);
  g.onAction('p1', { k: 'pick', i: (g.good + 1) % 4 });
  assert.equal(g.phase, 'show');
  assert.equal(g.scores.get('p0'), 1000);
  assert.equal(g.scores.get('p1'), 0);
});

test('kalambury: hasło zna tylko rysujący', () => {
  const r = fake(3, 3), g = r.start(Kalambury), me = g.artist, other = r.players.find((p) => p.id !== me).id;
  assert.equal(g.padView(other).choices, null);
  g.onAction(other, { k: 'word', i: 0 });
  assert.equal(g.phase, 'pick');
  g.onAction(me, { k: 'word', i: 1 });
  g.word = 'żółw';
  assert.equal(g.padView(me).secret, 'żółw');
  assert.ok(!JSON.stringify([g.padView(other), g.tvView()]).includes('żółw'));
  g.onAction(me, { k: 'guess', s: 'żółw' });
  assert.equal(g.guessed.length, 0, 'rysujący nie zgaduje');
  g.onAction(other, { k: 'guess', s: 'żółt' });
  assert.equal(g.tvView().feed[0].text, null, 'prawie trafione nie zdradza hasła');
  g.onAction(other, { k: 'guess', s: ' ZOLW ' });
  assert.deepEqual(g.guessed, [other]);
  assert.equal(g.scores.get(other), 5);
  assert.equal(g.scores.get(me), 2);
});

test('kalambury: rysunek przyjmuje tylko poprawne kreski rysującego', () => {
  const r = fake(3, 3), g = r.start(Kalambury), me = g.artist, other = r.players.find((p) => p.id !== me).id;
  g.onAction(me, { k: 'word', i: 0 });
  const line = (id, a) => g.onAction(id, Object.assign({ k: 'line', n: true, c: 0, w: 0, p: [1, 1, 5000, -5] }, a));
  line(other); line(me, { p: 'x' }); line(me, { p: [1] }); line(me, { p: [1, null] }); line(me, { c: 99 });
  assert.equal(g.strokes.length, 0);
  line(me);
  assert.deepEqual(g.strokes[0].p, [1, 1, 1000, 0]);
  line(me); g.onAction(me, { k: 'undo' });
  assert.equal(g.strokes.length, 1);
});

test('kalambury: rysunki komputera mają hasła i mieszczą się na kartce', () => {
  const words = Object.values(require('../silnik/data/hasla')).flat(), pics = require('../silnik/data/rysunki');
  assert.equal(new Set(words).size, words.length);
  for (const [w, st] of Object.entries(pics)) {
    assert.ok(words.includes(w), w);
    for (const s of st) s.p.forEach((v, i) => assert.ok(Number.isFinite(v) && v >= 0 && v <= (i % 2 ? 750 : 1000), w));
  }
});

test('państwa-miasta: punkty 15, 10, 5 i 0, a głosowanie odrzuca wpis', () => {
  const r = fake(3, 3), g = r.start(Panstwa);
  g.letter = 'K';
  const w = (id, a) => g.onAction(id, { k: 'w', w: a });
  w('p0', ['Kanada', 'Kraków', 'kot', '', 'Kasia', 'xyz']);
  w('p1', ['kanada', 'Kielce', '', '', 'Kuba', '']);
  w('p2', ['Kuba', 'Berlin', '', '', 'Klops', '']);
  assert.ok(!JSON.stringify([g.tvView(), g.padView('p1')]).includes('Kraków'), 'w trakcie pisania nikt nie podgląda');
  g.review();
  const pts = (i) => g.seats[i].pts;
  assert.deepEqual(pts(0), [5, 10, 15, 0, 10, 0]);
  assert.deepEqual(pts(2), [10, 0, 0, 0, 10, 0]);
  g.onAction('p2', { k: 'vote', id: 'p2', i: 4 });
  g.onAction('p0', { k: 'vote', id: 'p2', i: 4 });
  assert.equal(pts(2)[4], 10, 'jeden z dwóch to za mało');
  g.onAction('p1', { k: 'vote', id: 'p2', i: 4 });
  assert.equal(pts(2)[4], 0);
  for (const p of ['p0', 'p1', 'p2']) g.onAction(p, { k: 'ok' });
  assert.equal(g.phase, 'score');
  assert.equal(g.scores.get('p0'), 40);
});

test('olimpiada: złe dane i zbyt szybkie stukanie nie dają przewagi', () => {
  const r = fake(2, 2), g = r.start(Olimpiada, { ile: 99 });
  g.play();
  for (let i = 0; i < 50; i++) g.onAction('p0', { k: 'n', n: 1e9 });
  for (const n of ['x', null, NaN, -5]) g.onAction('p0', { k: 'n', n });
  assert.ok(g.seats[0].v <= 8, String(g.seats[0].v));
});

test('wyścigi: na każdym torze boty dojeżdżają do mety, a trasa mieści się na ekranie', () => {
  for (const { t } of Wyscigi.TRACKS) for (const [x, y] of t) assert.ok(x > 60 && x < 2540 && y > 60 && y < 1400, `${x},${y}`);
  for (let k = 0; k < 3; k++) {
    const r = fake(4, 1), g = r.start(Wyscigi, { tor: k });
    r.run(30 * 100);
    const bots = g.cars.filter((c) => c.bot);
    assert.ok(bots.every((c) => c.time), `tor ${k}: ${bots.map((c) => c.prog)}`);
    console.log('tor', k, 'czasy botów', bots.map((c) => (c.time / 1000).toFixed(1)).join(' '));
  }
});

test('gokarty: banan wykręca, bańka chroni, piorun zmniejsza tych z przodu', () => {
  const r = fake(3, 3), g = r.start(Wyscigi, { tor: 0 }), [a, b, c] = g.cars;
  g.phase = 'run';
  g.hit(a, 'slip', b.id); assert.ok(a.spin > 0);
  b.item = 'banka'; g.onAction(b.id, { k: 'i' }); g.hit(b, 'cake', a.id); assert.equal(b.spin, 0); assert.equal(b.shield, 0);
  a.prog = b.prog = 100; c.prog = 10; c.item = 'piorun'; g.onAction(c.id, { k: 'i' });
  assert.ok(a.small > 0 && b.small > 0 && c.small === 0 && c.item === null);
});

test('siłowanie: każdy walczy z każdym dokładnie raz, a szybszy wygrywa', () => {
  for (let n = 3; n <= 8; n++) {
    const ids = Array.from({ length: n }, (_, i) => 'p' + i), seen = new Set();
    for (const round of Silowanie.schedule(ids)) {
      assert.equal(new Set(round.flat()).size, round.length * 2, 'nikt nie walczy dwa razy naraz');
      for (const p of round) seen.add(p.slice().sort().join());
    }
    assert.equal(seen.size, (n * (n - 1)) / 2);
  }
  const r = fake(2, 2), g = r.start(Silowanie);
  g.play();
  g.onAction('p0', { k: 'n', n: 1e9 });
  assert.ok(Math.abs(g.pairs[0].pos) < 0.5, 'jedna wiadomość nie wygrywa walki');
  for (let i = 0; i < 40 && g.phase === 'play'; i++) { g.onAction('p0', { k: 'n', n: 1 }); g.tick(0.1); }
  assert.equal(g.table.get('p0').won, 1);
  assert.equal(g.table.get('p1').lost, 1);
});

test('kalambury: „Odgadli!” daje punkty wskazanej osobie, przysłowie nie wymaga każdej litery', () => {
  const r = fake(3, 3), g = r.start(Kalambury, { hasla: 'Przysłowia i powiedzenia', czas: 60 }), me = g.artist, other = r.players.find((p) => p.id !== me).id;
  g.onAction(me, { k: 'word', i: 0 });
  assert.equal(g.clockView().left, 60000);
  g.onAction(other, { k: 'hit', id: other });
  g.onAction(me, { k: 'hit', id: me });
  assert.equal(g.phase, 'draw');
  g.word = 'Gdzie kucharek sześć, tam nie ma co jeść';
  assert.ok(g.enough('gdzie kucharek szesc tam nie ma'));
  assert.ok(!g.enough('nie ma co'));
  g.onAction(me, { k: 'hit', id: other });
  assert.equal(g.phase, 'reveal');
  assert.equal(g.scores.get(other), 5);
  assert.equal(g.scores.get(me), 2);
});

test('zasady ma każda gra', () => {
  const Z = require('../silnik/data/zasady');
  for (const G of require('../silnik/games')) assert.equal((Z[G.meta.id] || []).length, 3, G.meta.id);
});

test('szachy: liczba ruchów zgadza się ze znanymi wartościami, mat i roszada działają', () => {
  const S = require('../silnik/plansze/szachy'), perft = (s, d) => (d ? S.moves(s).reduce((n, m) => n + perft(S.play(s, m), d - 1), 0) : 1);
  assert.equal(perft(S.start(), 3), 8902);
  assert.equal(perft(S.fen('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -'), 2), 2039);
  assert.equal(perft(S.fen('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -'), 3), 2812);
  assert.equal(perft(S.fen('r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq -'), 2), 264);
  const m = S.fen('6k1/5ppp/8/8/8/8/8/K3R3 w - -');
  assert.equal(S.think(m, 3).t, 4, 'komputer widzi mata w jednym ruchu');
});

test('warcaby: bicie jest obowiązkowe i najdłuższe, damka bije z daleka', () => {
  const S = require('../silnik/plansze/warcaby'), perft = (s, d) => (d ? S.moves(s).reduce((n, m) => n + perft(S.play(s, m), d - 1), 0) : 1);
  assert.equal(perft(S.start(), 1), 7);
  assert.equal(perft(S.start(), 4), 1469);
  const s = { b: Array(64).fill('.'), w: true, h: 0 };
  s.b[56] = 'w'; s.b[49] = 'b'; s.b[35] = 'b'; s.b[24] = 'w'; s.b[17] = 'b';
  const l = S.moves(s);
  assert.deepEqual(l.map((m) => [m.f, m.t, m.x.length]), [[56, 28, 2]]);
});

test('chińczyk: pionek wychodzi po szóstce, zbija i nie staje na swoim', () => {
  const Chinczyk = require('../silnik/games/chinczyk'), r = fake(2, 2), g = r.start(Chinczyk, { osoby: 2 });
  g.cur = 0;
  const s = g.seats[0], o = g.seats[1];
  g.dice = 5; assert.equal(g.can(s, 0), -9);
  g.dice = 6; assert.equal(g.can(s, 0), 0);
  s.p[0] = 0; assert.equal(g.can(s, 1), -9);
  s.p[0] = 14; o.p[0] = (20 + 40 - 20) % 40; g.dice = 6;
  assert.equal(g.field(s, 20), g.field(o, 0));
  o.p[0] = 0; g.move(0);
  assert.equal(o.p[0], -1);
  s.p = [38, 40, -1, -1]; g.dice = 2; assert.equal(g.can(s, 0), -9);
  g.dice = 6; assert.equal(g.can(s, 0), -9);
});

test('bitwa na wiedzę: rozpoznaje odmianę i literówki, a bzdur nie zalicza', () => {
  const { match } = require('../silnik/games/bitwa'), { QUESTIONS, BZDURY } = require('../silnik/data/bitwa');
  const q = (t) => QUESTIONS.find((x) => x.text.includes(t)), top = (t, s) => { const i = match(q(t), s); return i < 0 ? null : q(t).a[i].t; };
  assert.ok(QUESTIONS.length >= 100);
  for (const x of QUESTIONS) x.a.forEach((a, i) => a.all.forEach((w) => assert.equal(match(x, w), i, `${x.text}: ${w}`)));
  assert.equal(top('grilla', 'Kielbasa'), 'kiełbasę'); assert.equal(top('grilla', 'karkufka'), 'karkówkę');
  assert.equal(top('teściowa zapowiada', 'szybko sprzątam mieszkanie'), 'sprzątam');
  assert.equal(top('nie lubią haseł', '99999'), null); assert.equal(top('Włochy', 'szafa'), null); assert.equal(top('Paryż', 'xyz'), null);
  let bad = 0; for (const x of QUESTIONS) for (const b of BZDURY) if (match(x, b) >= 0) bad++;
  assert.ok(bad < 25, String(bad));
});

test('bitwa na wiedzę: grzyb, trzy pudła i przejęcie puli', () => {
  const r = fake(4, 4), g = r.start(require('../silnik/games/bitwa'), { rundy: 3, czas: 15, kat: 'mix' });
  r.players.forEach((p) => g.onAction(p.id, { k: 'ok' }));
  while (g.phase !== 'grzyb') r.run(1);
  const a = g.duel[0], f = g.side(a);
  g.onAction('obcy', { k: 'bum' }); assert.equal(g.phase, 'grzyb');
  g.onAction(a, { k: 'bum' }); g.onAction(g.duel[1], { k: 'bum' }); assert.equal(g.who, a);
  g.onAction(a, { k: 'odp', s: g.q.a[0].t });
  while (g.phase === 'show') r.run(1);
  assert.equal(g.phase, 'play'); assert.equal(g.own, f); assert.equal(g.bank, g.q.a[0].p);
  for (let i = 0; i < 3; i++) { assert.equal(g.side(g.who), f); g.onAction(g.who, { k: 'odp', s: 'qwxzqwxz' }); while (g.phase === 'show') r.run(1); }
  assert.equal(g.phase, 'steal'); assert.equal(g.side(g.who), 1 - f);
  assert.equal(g.padView(a).board[1], null, 'telefon nie zna ukrytych odpowiedzi');
  g.onAction(g.who, { k: 'odp', s: g.q.a[1].t }); while (g.phase === 'show') r.run(1);
  assert.equal(g.phase, 'reveal'); assert.equal(g.fam[1 - f].score, g.q.a[0].p + g.q.a[1].p); assert.equal(g.fam[f].score, 0);
});

test('czółko: hasło widzi tylko pokazująca osoba', () => {
  const r = fake(3, 3), g = r.start(require('../silnik/games/czolko')), h = g.hero, o = r.players.find((p) => p.id !== h).id, w = g.secret;
  assert.equal(g.padView(h).secret, w); assert.ok(!JSON.stringify([g.tvView(), g.padView(o)]).includes(w));
  g.onAction(h, { k: 'go' }); g.onAction(o, { k: 'hit', id: o }); assert.equal(g.score.get(o), 0);
  g.onAction(h, { k: 'hit', id: o }); assert.equal(g.score.get(o), 3); assert.equal(g.score.get(h), 2); assert.notEqual(g.secret, w);
});

test('minigolf: tylko nieruchomą piłkę można uderzyć, na suficie góra to dół', () => {
  const r = fake(2, 2), M = require('../silnik/games/minigolf'), g = r.start(M, { ile: 99 });
  g.list = M.EVENTS.filter((e) => e.id === 'golf-sufit'); g.evNo = -1; g.nextEvent(); while (g.phase !== 'play') r.run(1);
  const s = g.seats[0]; r.run(4); s.still = true;
  g.onAction(s.id, { k: 'sling', a: 0.5, p: 0.5 }); assert.equal(s.n, 1); assert.ok(s.vy > 0);
  g.onAction(s.id, { k: 'sling', a: 0.5, p: 0.5 }); assert.equal(s.n, 1);
  Object.assign(s, { x: 12, y: 3, still: true }); g.onAction(s.id, { k: 'sling', a: 0.5, p: 0.5 }); assert.ok(s.vy < 0);
  g.onAction(s.id, { k: 'sling', a: 'x', p: NaN }); assert.equal(s.n, 2);
});

test('piłka: strzał, gol, faul widziany przez sędziego i drabinka', () => {
  const P = require('../silnik/games/pilka'), r = fake(4, 4), g = r.start(P, { tryb: 'mecz', czas: 90 });
  while (g.phase !== 'gra') r.run(1);
  const u = g.units.find((x) => x.id === 'p0'), dir = u.team ? -1 : 1, foe = g.units.find((x) => x.team !== u.team);
  g.units.forEach((x) => { x.y = 7; x.x = -13 * dir; x.st = 'run'; }); Object.assign(u, { x: 13 * dir, y: 0, f: dir > 0 ? 0 : Math.PI }); g.keep[1 - u.team].y = 2.2; g.ball.own = u; g.ball.shot = null;
  g.shoot(u, 0.9); g.ball.shot.save = false; while (g.phase === 'gra') r.run(1);
  assert.equal(g.score[u.team], 1); assert.equal(g.phase, 'gol');
  g.phase = 'gra'; g.ref.busy = 0; g.ref.x = u.x; g.ref.y = u.y; const R = Math.random; Math.random = () => 0.1; g.foul(u, foe); Math.random = R; assert.equal(u.st, 'out'); assert.equal(g.ball.own, foe);
  for (const n of [2, 3, 5, 8]) { const q = fake(n), h = q.start(P, { tryb: 'turniej', czas: 90 }), res = q.run(); assert.equal(res.length, n); assert.ok(h.rounds.length >= 1); }
});

test('wykreślanka: słowo dostaje pierwsza osoba, tajne nie wycieka', () => {
  const W = require('../silnik/games/wykreslanka'), r = fake(2, 2), g = r.start(W, { czas: 60, poziom: 'trudne' }), sec = g.words.find((w) => w.secret), w = g.words.find((x) => !x.secret);
  for (const x of g.words) assert.equal(g.read(x.a, x.b), x.w);
  assert.ok(!g.padView('p0').words.some((x) => x.w === sec.w)); assert.ok(g.padView('p0').words.every((x) => !x.a));
  g.onAction('p0', { k: 'w', a: w.b, b: w.a }); assert.equal(g.score.get('p0'), w.w.length); assert.equal(w.by, 'p0');
  g.onAction('p1', { k: 'w', a: w.a, b: w.b }); g.onAction('p1', { k: 'w', a: [0, 99], b: null }); assert.equal(g.score.get('p1'), 0);
  g.onAction('p1', { k: 'w', a: sec.a, b: sec.b }); assert.equal(g.score.get('p1'), 0); g.wait.clear(); g.onAction('p1', { k: 'w', a: sec.a, b: sec.b }); assert.equal(g.score.get('p1'), sec.w.length * 2);
  for (const t of require('../silnik/data/wykreslanka')) { const l = t[1].split(' '); assert.ok(l.filter((x) => x.length <= 11).length >= 11, t[0]); assert.ok(!l.includes(t[2])); assert.ok(t[2].length <= 11, t[2]); }
});

test('ciężary: siła, utrzymanie i trzy upuszczenia', () => {
  const O = require('../silnik/games/olimpiada'), r = fake(2, 2), g = r.start(O, { ile: 99 }); g.list = O.EVENTS.filter((e) => e.id === 'sztanga'); g.evNo = -1; g.nextEvent(); while (g.phase !== 'play') r.run(1);
  const s = g.seats[0]; s.p = 0.95; r.run(12); g.onAction(s.id, { k: 'hop', q: 1 }); assert.equal(s.st, 1); s.h = 9; s.b = 0; r.run(2); assert.equal(s.v, 60);
  for (let i = 0; i < 3; i++) { s.st = 1; s.h = 0; s.b = 2; while (s.st !== 0) r.run(1); } assert.ok(s.end);
});

test('skok: skrzydła niosą, jednostronny ciężar przewraca, słabe mocowanie puszcza', () => {
  const S = require('../silnik/games/skok'), all = Object.values(require('../silnik/data/graty')).flat(), by = (id) => all.find((p) => p.id === id);
  const fly = (o, tape = []) => { const l = new S.Lot(Object.entries(o).map(([slot, id]) => Object.assign({ slot, tape: tape.includes(slot) }, by(id)))); for (let i = 0; i < 4000 && l.st !== 'end'; i++) { if (l.st === 'run' && l.s > 78) l.tap(); if (l.st === 'air') l.u = Math.max(-1, Math.min(1, (l.th - (l.y - S.ground(l.x) < 5 ? -S.tilt(l.x) + 0.12 : Math.atan2(l.vy, l.vx) + 0.42)) * 2.4 + l.w * 1.5)); l.step(1 / 60); } assert.equal(l.st, 'end'); return l; };
  const ski = fly({ dol: 'narty' }), sofa = fly({ dol: 'fotel' }), wing = fly({ dol: 'narty', lewa: 'zaluzje', prawa: 'zaluzje' }, ['lewa', 'prawa']);
  assert.ok(ski.ok && ski.m2 > sofa.m2 + 20); assert.ok(wing.m2 > ski.m2 + 10); assert.equal(fly({ dol: 'narty', lewa: 'kowadlo' }).ok, false);
  let lost = 0; for (let i = 0; i < 20; i++) lost += fly({ dol: 'narty', plecy: 'skrzydla' }).lost.length > 0; assert.ok(lost > 10);
  const r = fake(3, 3), g = r.start(S, { ile: 1, czas: 60 }); g.onAction('p0', { k: 'put', s: 'dol', p: 0 }); g.onAction('p0', { k: 'put', s: 'plecy', p: 0 }); assert.deepEqual(g.b.get('p0').on, { plecy: 0 });
  g.onAction('p0', { k: 'put', s: 'nos', p: 1 }); g.onAction('p0', { k: 'put', s: 'dol', p: 99 }); g.onAction('p0', { k: 'tape', s: 'dol' }); assert.deepEqual(g.b.get('p0').tape, []);
  const res = r.run(); assert.equal(res.length, 3);
});

test('skok: dmuchanie działa tylko z widowni, a wyjście skaczącego nie zatrzymuje gry', () => {
  const S = require('../silnik/games/skok'), r = fake(4, 4), g = r.start(S, { ile: 1, czas: 40 });
  for (const id of [...g.b.keys()]) g.onAction(id, { k: 'ok' }); g.clearClock(); g.start(); g.clearClock(); g.phase = 'skok'; g.last = g.ctx.now();
  const cur = g.cur, other = [...g.b.keys()].find((id) => id !== cur); g.onAction(cur, { k: 'w', d: 1 }); assert.equal(g.blow.size, 0);
  for (let i = 0; i < 50; i++) g.onAction(other, { k: 'w', d: 1 }); g.onAction(other, { k: 'w', d: 99 }); assert.equal(g.blow.get(other), 1);
  g.onAction(other, { k: 't', x: 1 }); assert.equal(g.lot.u, 0); g.onAction(cur, { k: 't', x: 'abc' }); assert.equal(g.lot.u, 0); g.onAction(cur, { k: 't', x: 5 }); assert.equal(g.lot.u, 1);
  r.leave(cur); assert.notEqual(g.cur, cur); assert.equal(g.phase, 'gora'); assert.equal(r.run().length, 3);
});

test('slalom: ciężar i wysokość zmieniają jazdę, kara za bramkę, części odpadają od uderzeń', () => {
  const S = require('../silnik/games/slalom'), all = Object.values(require('../silnik/data/graty')).flat(), P = (id, slot) => Object.assign({ slot, off: false }, all.find((p) => p.id === id));
  const low = S.specs([P('wanna', 'dol')]), high = S.specs([P('wanna', 'dol'), P('kowadlo', 'glowa')]); assert.ok(high.h > low.h + 0.2 && high.m > low.m); assert.ok(S.specs([P('wanna', 'dol'), P('kowadlo', 'prawa')]).side > 0.1);
  const r = fake(3, 1), g = r.start(S, { ile: 1, czas: 40 }); g.b.get('p0').on = { dol: 0, glowa: 2 }; for (const b of g.b.values()) b.ok = true; g.clearClock(); g.start(); g.clearClock(); g.phase = 'jazda'; g.last = g.ctx.now();
  const c = g.cars.find((q) => q.id === 'p0'); g.onAction('p0', { k: 't', x: 'x' }); assert.equal(c.u, 0); g.onAction('p0', { k: 't', x: -7 }); assert.equal(c.u, -1);
  c.gate = 0; c.x = g.trk.gates[0][0] + 0.1; c.z = g.trk.gates[0][1] > 0 ? -9 : 9; g.gate(c); assert.equal(c.pen, 1); assert.equal(c.gate, 1);
  c.parts.forEach((p) => { p.tape = false; }); g.hit(c, 60); assert.equal(c.parts.filter((p) => p.off).length, 1); assert.ok((g.pack().u[g.cars.indexOf(c)][8]) > 0);
  c.u = 0; const res = r.run(); assert.equal(res.length, 3);
  const r2 = fake(3), h = r2.start(S, { ile: 1, czas: 40 }); for (let i = 0; i < 400 && h.phase !== 'jazda'; i++) r2.run(1); assert.equal(h.phase, 'jazda'); r2.leave(h.cars[0].id); r2.leave(h.cars[0].id); assert.equal(r2.run().length, 1);
});

test('koszykówka: punkty za 2 i 3, uciekający kosz, blok i turniej do końca', () => {
  const S = require('../silnik/games/kosz'), r = fake(2, 2), g = r.start(S, { tryb: 'mecz', czas: 60 }); for (let i = 0; i < 300 && g.phase !== 'gra'; i++) r.run(1); assert.equal(g.phase, 'gra');
  const u = g.units.find((x) => x.id), d = u.team ? -1 : 1, o = g.units.find((x) => x.team !== u.team), set = (x) => { g.phase = 'gra'; for (const q of g.units) { q.st = 'run'; q.z = 0; q.cd = 99; q.x = -d * 12; q.y = -5; q.jx = q.jy = 0; } u.x = d * x; u.y = 0; g.give(u); }, fly = () => { for (let i = 0; i < 60 && g.ball.fly; i++) g.moveBall(0.05, 0); };
  const real = Math.random; Math.random = () => 0.01; try {
    set(9); g.shoot(u, 0.6); fly(); assert.equal(g.score[u.team], 2); set(2); g.shoot(u, 0.6); fly(); assert.equal(g.score[u.team], 5);
    set(8); g.shoot(u, 0.6); g.hoop[1 - u.team].y = 3; fly(); assert.equal(g.score[u.team], 5); assert.equal(g.phase, 'gra');
    set(8); g.shoot(u, 0.6); o.x = u.x + d * 0.5; o.y = 0; o.z = 0.6; o.did = false; fly(); assert.equal(g.score[u.team], 5); assert.ok(o.did);
  } finally { Math.random = real; }
  set(9); g.onAction(o.id || 'brak', { k: 'a' }); g.onAction(u.id, { k: 'a' }); assert.equal(u.st, 'run'); assert.ok(g.padView(u.id).me.shot);
  for (const n of [3, 5]) { const c = fake(n); c.start(S, { tryb: 'turniej', czas: 60 }); const w = c.run(); assert.equal(w.length, n); assert.equal(w.filter((x) => x.win).length <= 1, true); }
});

test('tenis: as, aut, siatka, banan na korcie i mecz dokładnie do limitu', () => {
  const S = require('../silnik/games/tenis'), r = fake(3, 3), g = r.start(S, { tryb: 'turniej', pkt: 5 }); for (let i = 0; i < 3000 && g.phase !== 'gra'; i++) r.run(1); assert.equal(g.phase, 'gra'); g.clearClock();
  const srv = g.units.find((u) => g.has(u)), t = srv.team, d = t ? -1 : 1, play = (tx, ty, T, low) => { g.phase = 'gra'; g.clearClock(); g.place(t); const u = g.ball.own; g.ball.z = 1.5; g.send(u, d * tx, ty, T, low); for (let i = 0; i < 400 && g.phase === 'gra'; i++) g.fly(1 / 60, true); g.clearClock(); };
  play(6, 0, 1); assert.equal(g.score[t], 1); play(14, 0, 1.4); assert.equal(g.score[1 - t], 1); play(6, 0, 0.7, true); assert.equal(g.score[1 - t], 2); play(6, 5, 1); assert.equal(g.score[1 - t], 3);
  const fan = r.ctx.players().find((p) => !g.units.some((u) => u.id === p.id)); if (fan) { g.phase = 'gra'; g.onAction(fan.id, { k: 'r' }); g.onAction(fan.id, { k: 'r' }); assert.equal(g.items.length, 1); assert.ok(g.padView(fan.id).fan); g.onAction(srv.id, { k: 'r' }); assert.equal(g.items.length, 1); g.place(t); const o = g.units.find((u) => !g.has(u)); g.items[0].x = o.x; g.items[0].y = o.y; g.tick(1 / 30); assert.equal(o.st, 'down'); }
  for (const [tryb, n] of [['turniej', 5], ['mecz', 7], ['mecz', 2]]) { const c = fake(n), h = c.start(S, { tryb, pkt: 5 }), end = h.end.bind(h); h.end = () => { assert.equal(Math.max(...h.score), 5); assert.ok(Math.min(...h.score) < 5); end(); }; assert.equal(c.run().length, n); }
});

test('słowotwory: słownik, zasady układania, punkty i całe partie', () => {
  const fs = require('fs'), D = require('../silnik/slownik'), S = require('../silnik/games/literki'), f = fs.readFileSync(require('path').join(__dirname, '../public/slowa.bin')); D.use(f.buffer.slice(f.byteOffset, f.byteOffset + f.length));
  for (const w of ['kot', 'żółw', 'psami', 'niedobry', 'gżegżółka']) assert.ok(D.has(w), w); for (const w of ['xyz', 'kott', 'warszawa', 'k', '']) assert.ok(!D.has(w), w); assert.ok(!D.sure('podst'));
  const r = fake(2, 2), g = r.start(S, { pomoc: 0 }); r.run(1); assert.equal(g.phase, 'gra'); const s = g.now(), o = g.seats.find((q) => q !== s); s.rack = [...'kotaxz*'].map((l, i) => ({ id: 900 + i, l })); const go = (q, k, t) => g.onAction(q.id, { k, n: g.ply, t });
  go(s, 'ok', [[900, 0, ''], [901, 1, '']]); assert.equal(g.phase, 'gra'); assert.ok(!g.parse(s, [[900, 0], [901, 1]]).ok); assert.equal(g.parse(s, [[900, 84], [900, 85]]), null); assert.equal(g.parse(s, [[555, 84]]), null); assert.equal(g.parse(s, [[906, 84, 'xx']]), null); assert.ok(!g.parse(s, [[900, 83], [901, 85]]).ok);
  go(o, 'ok', [[900, 83], [901, 84], [902, 85]]); assert.equal(s.score, 0); go(s, 'ok', [[900, 83], [901, 84], [902, 85]]); assert.equal(s.score, 10); assert.equal(g.b[84], 'o'); assert.equal(s.rack.length, 7);
  r.run(1); assert.equal(g.now(), o); o.rack = [...'ywaebcd'].map((l, i) => ({ id: 800 + i, l })); assert.deepEqual(g.parse(o, [[800, 86]]).words, ['koty']); assert.ok(!('rack' in g.tvView()) || g.tvView().rack === null); assert.ok(!JSON.stringify(g.padView(s.id)).includes('"id":800')); go(o, 'ok', [[804, 86]]); assert.equal(o.score, 0); assert.equal(g.phase, 'pokaz'); assert.equal(g.b[86], '');
  for (const [tryb, n, poziom, rundy] of [['kolejka', 2, 3, 0], ['kolejka', 7, 1, 4], ['razem', 5, 2, 8]]) { const c = fake(n), h = c.start(S, { tryb, poziom, rundy }); assert.equal(c.run().length, n); for (let d = 0; d < 2; d++) for (let y = 0; y < 13; y++) { let w = ''; for (let x = 0; x <= 13; x++) { const l = x < 13 ? h.b[d ? x * 13 + y : y * 13 + x] : ''; if (l) w += l.toLowerCase(); else { assert.ok(w.length < 2 || D.has(w), w); w = ''; } } } }
  const q = fake(4, 2), z = q.start(S, { tryb: 'razem', rundy: 4, czas: 45 }); q.run(3); assert.equal(q.result, null); q.leave('p0'); assert.equal(q.run().length, 3);
});

test('wybór konkurencji: kategorie obejmują wszystko, wybrane grają same, a powrót pamięta wybór', () => {
  for (const g of ['olimpiada', 'refleks', 'przetrwanie']) { const G = require('../silnik/games/' + g), o = G.meta.opts.find((x) => x.multi), e = G.EVENTS.map((x) => x.id); assert.deepEqual(o.values.map((v) => v[0]).sort(), e.slice().sort()); const r = fake(3), x = r.start(G, { wybor: [e[1]] }); assert.deepEqual(x.list.map((q) => q.id), [e[1]]); assert.equal(r.run().length, 3); }
  const { Room } = require('../silnik/pokoj'), room = new Room('ABCD'), tv = { readyState: 1, send() {}, close() {} }, ws = { readyState: 1, send() {}, close() {} }; room.attachTv(tv); room.join(ws, { name: 'Ola' }); const c = (m) => room.message(tv, { t: 'cmd', ...m });
  c({ c: 'start', game: 'olimpiada' }); for (const i of [0, 3, 0, 99, -5]) c({ c: 'opt', k: 'wybor', i }); assert.deepEqual(room.choice('olimpiada').wybor, [3]); c({ c: 'go' }); assert.deepEqual(room.game.list.map((e) => e.id), ['lina']);
  room.over = { ranking: [] }; c({ c: 'setup' }); assert.equal(room.setup, 'olimpiada'); assert.equal(room.game, null); assert.deepEqual(room.choice('olimpiada').wybor, [3]); c({ c: 'opt', k: 'wybor', i: -1 }); assert.deepEqual(room.choice('olimpiada').wybor, []); room.stop();
});
