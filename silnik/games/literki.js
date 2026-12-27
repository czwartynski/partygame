'use strict';
const { Game } = require('../base');
const { shuffle } = require('../cards');
const S = require('../slownik');
const R = () => Math.random(), pick = (a) => a[Math.floor(R() * a.length)];

const N = 13, MID = (N * N - 1) / 2, HAND = 7, BONUS = 50;
// litera: [ile sztuk, punkty]; '*' to dżoker
const SET = { a: [9, 1], e: [7, 1], i: [8, 1], n: [5, 1], o: [6, 1], r: [4, 1], s: [4, 1], w: [4, 1], z: [5, 1], c: [3, 2], d: [3, 2], k: [3, 2], l: [3, 2], m: [3, 2], p: [3, 2], t: [3, 2], y: [4, 2], b: [2, 3], g: [2, 3], h: [2, 3], j: [2, 3], 'ł': [2, 3], u: [2, 3], 'ą': [1, 5], 'ę': [1, 5], f: [1, 5], 'ó': [1, 5], 'ś': [1, 5], 'ż': [1, 5], 'ć': [1, 6], 'ń': [1, 7], 'ź': [1, 9], '*': [2, 0] };
const val = (c) => (SET[c] ? SET[c][1] : 0); // wielka litera (dżoker) nic nie daje
const VAL = {}; for (const c in SET) if (SET[c][1]) VAL[c] = SET[c][1];
// Pola premii: 1 = litera ×2, 2 = litera ×3, 3 = słowo ×2, 4 = słowo ×3. Ćwiartka planszy, reszta to odbicia.
const Q = ['4001000', '0300020', '0030001', '1003000', '0000100', '0200020', '0010003'], PREM = Array.from({ length: N * N }, (_, i) => { const f = (v) => (v > 6 ? 12 - v : v); return +Q[f(Math.floor(i / N))][f(i % N)]; });
// Tego komputer nie ułoży ani nie podpowie. Graczom nikt nie zabrania.
const RUDE = /kurw|chuj|huj|pizd|jeb|pierdol|pierdal|cip[aąeęko]|dziwk|kutas|fiut|sra[ćłjn]|gówn|szmat|cwel|pedał|pedal/;

const SHORT = ['Krótko, ale treściwie!', 'Małe słowo, wielka satysfakcja.', 'Liczy się! Nawet jeśli ledwo.'], MED = ['Ładnie! Polonistka się uśmiecha.', 'Słowo godne krzyżówki u cioci!', 'Literki aż podskoczyły z radości!', 'Zapisać i oprawić w ramkę!'], BIG = ['Profesor Miodek bije brawo na stojąco!', 'Ktoś tu zjadł słownik na śniadanie!', 'Potężne! Reszta stołu udaje, że to szczęście.'], ALL = ['Wszystkie siedem liter! Plus 50 punktów!'];
const NOPE = ['Takiego słowa nie zna nawet babcia!', 'Słownik sprawdził dwa razy i płacze.', 'Brzmi ładnie, ale nie istnieje!', 'To chyba po marsjańsku.'], PASS = ['pasuje i udaje, że to taktyka', 'woli popatrzeć', 'strategicznie nie robi nic'], SWAP = ['wymienia literki. Podobno tamte były zepsute', 'oddaje literki do reklamacji'];

class Literki extends Game {
  begin() {
    const o = this.ctx.opts; this.dup = o.tryb === 'razem'; this.b = Array(N * N).fill(''); this.seq = 0; this.ply = 0; this.last = null; this.news = ''; this.idle = 0; this.i = -1; this.round = 0; this.pre = new Map(); this.sent = new Map(); this.phase = 'laduje';
    this.seats = shuffle(this.ctx.players().map((p) => p.id)).map((id) => ({ id, score: 0, rack: [], hints: 2, best: null })); this.bag = [];
    for (let k = this.seats.length > 4 && !this.dup ? 2 : 1; k; k--) for (const c in SET) for (let j = 0; j < SET[c][0]; j++) this.bag.push({ id: ++this.seq, l: c }); this.bag = shuffle(this.bag); this.common = [];
    S.load(); this.ctx.update(); const t0 = this.ctx.now(), h = this.ctx.every(150, () => { const s = S.status(); if (s === 'ok') { this.ctx.cancel(h); if (!this.dup) for (const q of this.seats) this.draw(q.rack); this.next(); } else if (this.phase === 'laduje' && (s === 'brak' || this.ctx.now() - t0 > 40000)) { this.phase = 'blad'; this.ctx.update(); } });
  }
  draw(r, n = HAND) { while (r.length < n && this.bag.length) r.push(this.bag.pop()); return r; }
  seat(id) { return this.seats.find((s) => s.id === id); }
  hand(s) { return this.dup ? this.common : s.rack; }
  now() { return this.dup ? null : this.seats[this.i]; }

  /* ---------- kolejki ---------- */
  next() {
    this.pre.clear(); this.sent.clear(); this.ply++; const o = this.ctx.opts;
    if (!this.seats.length) return this.ctx.over([]);
    if (this.dup) {
      if (this.round >= (o.rundy || 99)) return this.end(); this.round++; this.draw(this.common);
      // Sam zlepek spółgłosek byłby karą dla wszystkich naraz: dosypujemy samogłoskę.
      const V = 'aeioyuąęó*'; if (!this.common.some((t) => V.includes(t.l))) { const j = this.bag.findIndex((t) => V.includes(t.l)); if (j >= 0) { const v = this.bag.splice(j, 1)[0]; this.bag.unshift(this.common.pop()); this.common.push(v); } }
      this.list = this.find(this.common); if (!this.list.length) { if (this.bag.length < 2) return this.end(); this.bag = shuffle(this.bag.concat(this.common)); this.common = this.draw([]); this.list = this.find(this.common); if (!this.list.length) return this.end(); }
    } else { this.i = (this.i + 1) % this.seats.length; if (!this.i && this.round++ >= (o.rundy || 99)) { this.round--; return this.end(); } }
    this.phase = 'gra'; const ply = this.ply; if (o.czas) this.setClock(o.czas * 1000, () => this.timeout()); else this.clearClock();
    const bots = this.dup ? this.seats : [this.now()]; for (const s of bots) if (this.isBot(s.id)) this.ctx.after(this.dup ? 6000 + R() * 14000 : 2600 + R() * 2600, () => { if (this.ply === ply && this.phase === 'gra' && this.seat(s.id)) this.bot(s, ply); });
    this.ctx.event('ready'); this.ctx.update();
  }
  timeout() { if (this.dup) return this.reveal(); const s = this.now(), p = this.pre.get(s.id); if (p && p.ok && !p.bad.length) return this.play(s, p); this.skip(s, 'nie zdążył' + (this.sex(s) === 'k' ? 'a' : '') + '. Zegar był szybszy'); }
  sex(s) { const p = this.ctx.player(s.id); return p && p.sex; }
  name(s) { const p = this.ctx.player(s.id); return p ? p.name : '?'; }
  find(rack) { return S.moves(this.b, N, rack.map((t) => t.l)).map((m) => this.judge(m.t)).filter((m) => m.words.every((w) => S.sure(w) && !RUDE.test(w))).sort((a, b) => b.pts - a.pts); }
  /** Komputer: łatwy układa krótkie słowa, trudny bierze najlepsze. */
  choose(list, lvl) { if (!list.length) return null; if (lvl === 3) return list[Math.floor(R() * Math.min(3, list.length))]; let l = list.filter((m) => m.words[0].length <= (lvl === 1 ? 5 : 7)); if (!l.length) l = list; const a = lvl === 1 ? 0.35 : 0.08, w = lvl === 1 ? 0.4 : 0.17; return l[Math.min(l.length - 1, Math.floor(l.length * (a + R() * w)))]; }
  /** Dobiera płytki z ręki do ruchu, żeby wiedzieć, które zniknęły. */
  take(rack, t) { const left = rack.slice(), ids = []; for (const [, l] of t) { const j = left.findIndex((q) => q.l === (l === l.toLowerCase() ? l : '*')); if (j < 0) return null; ids.push(left.splice(j, 1)[0].id); } return ids; }
  bot(s) {
    const list = this.dup ? this.list : this.find(s.rack), m = this.choose(list, this.ctx.opts.poziom);
    if (this.dup) { this.submit(s, m); return; } if (!m) return this.bag.length >= HAND ? this.swap(s, s.rack.map((t) => t.id)) : this.skip(s, pick(PASS));
    this.pre.set(s.id, m); this.ctx.update(); const ply = this.ply; this.ctx.after(1500, () => { if (this.ply === ply && this.phase === 'gra') this.play(s, m); });
  }

  /* ---------- ocena ruchu ---------- */
  /** t = [[pole, litera]]. ok mówi, czy ułożenie jest zgodne z zasadami, bad to słowa spoza słownika. */
  judge(t) {
    const no = (why) => ({ ok: false, why, pts: 0, words: [], bad: [], t }), b = this.b; if (!t.length) return no(''); const at = new Map(t), g = (q) => b[q] || at.get(q) || '', row = (q) => Math.floor(q / N);
    if (at.size !== t.length || t.some(([q]) => b[q])) return no('To pole jest zajęte.'); const qs = t.map((x) => x[0]).sort((x, y) => x - y), H = qs.every((q) => row(q) === row(qs[0])), V = qs.every((q) => q % N === qs[0] % N);
    if (!H && !V) return no('Literki muszą leżeć w jednej linii.'); let d = H ? 1 : N; for (let q = qs[0]; q < qs[qs.length - 1]; q += d) if (!g(q)) return no('W słowie jest dziura.');
    const near = (q) => [[-1, q % N > 0], [1, q % N < N - 1], [-N, q >= N], [N, q < N * N - N]].some(([k, in_]) => in_ && b[q + k]);
    if (b.every((c) => !c)) { if (!at.has(MID)) return no('Pierwsze słowo musi przejść przez środek.'); if (t.length < 2) return no('Potrzebne są co najmniej dwie litery.'); } else if (!qs.some(near)) return no('Słowo musi dotykać liter na planszy.');
    let pts = 0; const words = [], cells = [], read = (q, k) => { const inn = (x, y) => y >= 0 && y < N * N && (k === N || row(x) === row(y)); while (inn(q, q - k) && g(q - k)) q -= k; let w = '', p = 0, mul = 1; const c = []; for (; ; q += k) { const l = g(q), pr = at.has(q) ? PREM[q] : 0; w += l.toLowerCase(); c.push(q); p += val(l) * (pr === 1 ? 2 : pr === 2 ? 3 : 1); if (pr > 2) mul *= pr - 1; if (!inn(q, q + k) || !g(q + k)) break; } if (w.length > 1) { words.push(w); cells.push(c); pts += p * mul; } };
    if (t.length === 1) { read(qs[0], 1); read(qs[0], N); if (words.length > 1 && words[1].length > words[0].length) { words.reverse(); cells.reverse(); } } else { read(qs[0], d); for (const q of qs) read(q, H ? N : 1); } if (t.length === HAND) pts += BONUS;
    return { ok: true, why: '', pts, words, cells, bad: words.filter((w) => !S.has(w)), t };
  }
  /** Ruch z telefonu: [[id płytki, pole, litera dżokera]] zamieniony na sprawdzony ruch albo null. */
  parse(s, t) {
    if (!Array.isArray(t) || t.length > HAND) return null; const h = this.hand(s), out = [], ids = [];
    for (const x of t) { const p = Array.isArray(x) && h.find((q) => q.id === x[0]); if (!p || ids.includes(p.id) || !Number.isInteger(x[1]) || x[1] < 0 || x[1] >= N * N) return null; if (p.l === '*' && (typeof x[2] !== 'string' || x[2].length !== 1 || !S.ABC.includes(x[2]))) return null; ids.push(p.id); out.push([x[1], p.l === '*' ? x[2].toUpperCase() : p.l]); }
    return Object.assign(this.judge(out), { ids });
  }
  put(s, m, rack) { const ids = m.ids || this.take(rack, m.t) || []; for (const [q, l] of m.t) this.b[q] = l; for (const id of ids) { const j = rack.findIndex((t) => t.id === id); if (j >= 0) rack.splice(j, 1); } this.last = { n: this.ply, id: s ? s.id : null, t: m.t, c: m.cells[0], w: m.words[0], pts: m.pts }; }
  praise(m) { return m.t.length === HAND ? pick(ALL) : pick(m.pts >= 28 || m.words[0].length > 7 ? BIG : m.pts < 9 ? SHORT : MED); }

  /* ---------- ruchy ---------- */
  play(s, m) { this.put(s, m, s.rack); s.score += m.pts; if (!s.best || m.pts > s.best.pts) s.best = { w: m.words[0], pts: m.pts }; this.idle = 0; this.draw(s.rack); this.show(this.praise(m), m.pts >= 28 ? 'win' : 'coins', s.rack.length ? 4200 : 4200, !s.rack.length); }
  show(text, ev, ms, end) { this.phase = 'pokaz'; this.news = text; this.pre.clear(); this.ctx.event(ev); this.setClock(ms, () => (end ? this.end() : this.next())); this.ctx.update(); }
  skip(s, why, fake) { this.last = { n: this.ply, id: s.id, t: [], c: [], w: '', pts: 0, fake: fake || null }; this.idle++; this.show(`${this.name(s)} ${why}.`, 'fold', 2600, this.idle >= this.seats.length * 2); }
  swap(s, ids) { const back = s.rack.filter((t) => ids.includes(t.id)); if (!back.length || this.bag.length < back.length) return false; s.rack = s.rack.filter((t) => !back.includes(t)); this.draw(s.rack); this.bag = shuffle(this.bag.concat(back)); this.skip(s, pick(SWAP)); return true; }
  submit(s, m) { this.sent.set(s.id, m); this.ctx.event('chip'); if (this.seats.every((q) => this.sent.has(q.id) || !this.ctx.online(q.id))) return this.reveal(); this.ctx.update(); }
  /** Wszyscy naraz: każdy dostaje punkty za swoje słowo, a najlepsze ląduje na planszy. */
  reveal() {
    for (const s of this.seats) if (!this.sent.has(s.id)) { const p = this.pre.get(s.id); if (p && p.ok && !p.bad.length) this.sent.set(s.id, p); }
    const rows = this.seats.map((s) => ({ s, m: this.sent.get(s.id) || null })).sort((a, b) => (b.m ? b.m.pts : -1) - (a.m ? a.m.pts : -1)); for (const { s, m } of rows) if (m) { s.score += m.pts; if (!s.best || m.pts > s.best.pts) s.best = { w: m.words[0], pts: m.pts }; }
    const top = rows[0] && rows[0].m, m = top || this.choose(this.list, 2), text = top ? this.praise(m) : `Nikt nic nie ułożył! Komputer dokłada „${m.words[0]}”.`; this.all = rows.map(({ s, m: q }) => ({ id: s.id, w: q ? q.words[0] : '', pts: q ? q.pts : 0 })); this.put(top ? rows[0].s : null, m, this.common); this.show(text, top ? 'win' : 'bust', 7000);
  }
  onAction(id, a) {
    const s = this.seat(id); if (!s) return;
    if (this.phase === 'blad' || this.phase === 'laduje') return; if (this.phase !== 'gra') return; const mine = this.dup ? !this.sent.has(id) : this.now() === s; if (a.n !== this.ply || !mine) return;
    if (a.k === 'try') { const m = this.parse(s, a.t); if (m) { this.pre.set(id, m); this.ctx.update(); } return; }
    if (a.k === 'ok') {
      const m = this.parse(s, a.t); if (!m) return; if (!m.ok) return this.ctx.toast(id, m.why || 'Najpierw połóż literki na planszy.');
      if (m.bad.length) { if (this.ctx.opts.pomoc || this.dup) { this.ctx.event('check'); return this.ctx.toast(id, `Nie ma słowa „${m.bad[0]}”. Spróbuj inaczej.`); } return this.skip(s, `układa „${m.bad[0]}”. ${pick(NOPE).replace(/[.!]$/, '')}`, m.t); }
      return this.dup ? this.submit(s, m) : this.play(s, m);
    }
    if (a.k === 'pass') return this.dup ? this.submit(s, null) : this.skip(s, pick(PASS));
    if (a.k === 'swap' && !this.dup && Array.isArray(a.ids)) { if (!this.swap(s, a.ids)) this.ctx.toast(id, 'W woreczku jest za mało literek.'); return; }
    if (a.k === 'hint' && s.hints > 0) { const l = this.dup ? this.list : this.find(s.rack), m = this.choose(l, 1); if (!m) return this.ctx.toast(id, 'Tu nawet komputer nic nie widzi. Wymień literki.'); s.hints--; s.tip = { n: ++this.seq, t: this.take(this.hand(s), m.t).map((x, i) => [x, m.t[i][0], m.t[i][1].toLowerCase()]) }; this.ctx.update(); }
  }
  onLeave(id) {
    const i = this.seats.findIndex((s) => s.id === id); if (i < 0) return; const was = !this.dup && i === this.i; this.bag = shuffle(this.bag.concat(this.seats[i].rack)); this.seats.splice(i, 1); this.pre.delete(id); this.sent.delete(id); if (!this.seats.length || this.phase === 'laduje' || this.phase === 'blad' || this.phase === 'koniec') return;
    if (!this.dup && i <= this.i) this.i--; if (was && this.phase === 'gra') return this.next(); if (this.dup && this.phase === 'gra' && this.seats.every((q) => this.sent.has(q.id))) return this.reveal(); this.ctx.update();
  }
  onDrop() { if (this.dup && this.phase === 'gra' && this.sent.size && this.seats.every((q) => this.sent.has(q.id) || !this.ctx.online(q.id))) this.reveal(); }
  end() {
    this.phase = 'koniec'; if (!this.dup) { let sum = 0; const out = this.seats.find((s) => !s.rack.length); if (out) { for (const s of this.seats) { const k = s.rack.reduce((a, t) => a + val(t.l), 0); s.score = Math.max(0, s.score - k); sum += k; } out.score += sum; } }
    const l = this.seats.slice().sort((a, b) => b.score - a.score), top = l[0].score; this.news = 'Koniec! Literki idą spać.'; this.ctx.event('win'); this.setClock(4500, () => this.ctx.over(l.map((s) => ({ id: s.id, text: `${s.score} pkt${s.best ? `, najlepsze: ${s.best.w} (${s.best.pts})` : ''}`, win: s.score === top })))); this.ctx.update();
  }

  /* ---------- widoki ---------- */
  /** Punkty liter dla ekranów. */
  common_() { return { phase: this.phase, dup: this.dup, N, val: VAL, b: this.b, prem: PREM, ply: this.ply, turn: this.now() && this.phase !== 'laduje' ? this.now().id : null, bag: this.bag.length, round: this.round, rounds: this.ctx.opts.rundy, last: this.last, news: this.news, clock: this.clockView(), all: this.dup && this.phase === 'pokaz' ? this.all : null, seats: this.seats.map((s) => ({ id: s.id, score: s.score, sent: this.sent.has(s.id) })) }; }
  tvView() { const s = this.now(), p = s && this.phase === 'gra' && this.pre.get(s.id); return Object.assign(this.common_(), { ghost: p ? p.t : [], rack: this.dup && this.phase === 'gra' ? this.common.map((t) => t.l) : null }); }
  padView(id) {
    const v = this.common_(), s = this.seat(id); if (!s) return v; const p = this.pre.get(id), can = this.phase === 'gra' && (this.dup ? !this.sent.has(id) : this.now() === s), help = this.ctx.opts.pomoc || this.dup;
    v.me = { rack: this.hand(s).map((t) => ({ id: t.id, l: t.l, v: val(t.l) })), can, score: s.score, hints: s.hints, tip: s.tip || null, swap: !this.dup && this.bag.length > 0, pre: p && can ? { ok: p.ok, why: p.why, pts: p.pts, bad: help ? p.bad : null, w: p.words[0] || '' } : null }; return v;
  }
}
Literki.meta = { id: 'literki', cat: 'Planszowe', order: 9, name: 'Słowotwory', tag: 'Układanie słów z trójwymiarowych literek', min: 2, opts: [{ k: 'tryb', name: 'Jak gramy', def: 0, values: [['kolejka', 'po kolei, każdy ma swoje literki'], ['razem', 'wszyscy naraz z tych samych literek']] }, { k: 'rundy', name: 'Ile rund', def: 1, values: [[4, '4'], [8, '8'], [0, 'do końca literek']] }, { k: 'czas', name: 'Czas na słowo', def: 1, values: [[45, '45 s'], [90, '90 s'], [180, '3 min'], [0, 'bez limitu']] }, { k: 'pomoc', name: 'Słownik', def: 0, values: [[1, 'podpowiada od razu'], [0, 'zły wyraz to strata kolejki']] }, { k: 'poziom', name: 'Komputer', def: 0, values: [[1, 'łatwy'], [2, 'średni'], [3, 'mistrz']] }] };
module.exports = Literki;
