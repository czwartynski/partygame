'use strict';
const { Game } = require('../base');
const { shuffle } = require('../cards');
const HASLA = require('../data/hasla');
const RYSUNKI = require('../data/rysunki');

const W = 1000, H = 750, MAX_POINTS = 30000;

const EASY = 'Łatwe (dla dzieci)';
const norm = (s) => String(s).toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[^a-z0-9]/g, '');
function distance(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

class Kalambury extends Game {
  begin() {
    this.scores = new Map();
    this.turnNo = 0;
    this.seen = this.ctx.memory.kalambury || (this.ctx.memory.kalambury = new Set());
    this.time = this.ctx.opts.czas * 1000;
    const ids = this.ctx.players().map((p) => p.id);
    this.queue = [];
    for (let i = 0; i < this.ctx.opts.rundy; i++) this.queue.push(...ids);
    this.total = this.queue.length;
    this.nextTurn();
  }

  words(list, n) {
    let free = list.filter((w) => !this.seen.has(w));
    if (free.length < n) { for (const w of list) this.seen.delete(w); free = list.slice(); }
    return shuffle(free).slice(0, n);
  }

  nextTurn() {
    const ps = this.ctx.players();
    for (const p of ps) {
      if (this.scores.has(p.id)) continue;
      this.scores.set(p.id, 0);
      if (this.turnNo && !this.queue.includes(p.id)) { this.queue.push(p.id); this.total++; } // kto dołączył w trakcie, też rysuje
    }
    let artist;
    while (this.queue.length && !artist) {
      const id = this.queue.shift();
      if (this.ctx.online(id)) artist = id; else this.total--;
    }
    if (!artist || ps.length < 2 || !ps.some((p) => !p.bot && this.ctx.online(p.id))) return this.finish();
    this.turnNo++;
    this.artist = artist;
    this.word = null;
    this.strokes = [];
    this.points = 0;
    this.feed = [];
    this.guessed = [];
    this.gain = {};
    this.ctx.realtime({ k: 's', s: [] });
    if (this.isBot(artist)) {
      this.choices = this.words(Object.keys(RYSUNKI), 1);
      this.kinds = [EASY];
      this.phase = 'pick';
      this.setClock(2500, () => this.startDrawing(this.choices[0]));
    } else {
      const want = this.ctx.opts.hasla;
      this.kinds = want === 'mix' ? shuffle(Object.keys(HASLA).filter((k) => k !== EASY)).slice(0, 3) : [want, want, want];
      this.choices = want === 'mix' ? this.kinds.map((k) => this.words(HASLA[k], 1)[0]) : this.words(HASLA[want], 3);
      this.phase = 'pick';
      this.setClock(15000, () => this.startDrawing(this.choices[0]));
    }
    this.ctx.update();
  }

  /** Uruchamia fn później, ale tylko jeśli wciąż trwa ta sama runda rysowania. */
  later(ms, fn) { const t = this.turnNo; this.ctx.after(ms, () => { if (this.turnNo === t && this.phase === 'draw') fn(); }); }

  startDrawing(word) {
    this.word = word;
    this.kind = this.kinds[this.choices.indexOf(word)];
    this.seen.add(word);
    this.phase = 'draw';
    this.mask = [...word].map((c) => (/[\p{L}\p{N}]/u.test(c) ? '_' : c));
    this.setClock(this.time, () => this.reveal());
    // Dłuższe hasła odsłaniają więcej liter.
    const letters = this.mask.filter((c) => c === '_').length, step = Math.ceil(letters / 14);
    if (letters > 3) this.later(this.time * 0.5, () => { for (let i = 0; i < step; i++) this.hint(); });
    if (letters > 5) this.later(this.time * 0.75, () => { for (let i = 0; i < step; i++) this.hint(); });
    if (this.isBot(this.artist)) this.botDraw(RYSUNKI[word]);
    for (const p of this.ctx.players()) if (p.bot && p.id !== this.artist) this.botGuess(p.id);
    this.ctx.event('join');
    this.ctx.update();
  }

  hint() {
    const free = this.mask.map((c, i) => (c === '_' ? i : -1)).filter((i) => i >= 0);
    const i = free[Math.floor(Math.random() * free.length)];
    this.mask[i] = [...this.word][i];
    this.ctx.update();
  }

  // ---------- boty ----------
  botDraw(strokes) {
    const steps = [];
    for (const s of strokes) for (let i = 0; i < s.p.length; i += 4) steps.push({ n: i === 0, c: s.c, w: s.w, p: s.p.slice(i, i + 4) });
    const gap = this.time * 0.4 / steps.length;
    steps.forEach((s, i) => this.later(600 + i * gap, () => this.addLine(s)));
  }
  /** Bot nie widzi rysunku: strzela, a z czasem rośnie szansa, że trafi. */
  botGuess(id) {
    const step = (k) => this.later(9000 + Math.random() * 9000, () => {
      if (this.guessed.includes(id)) return;
      this.guess(id, Math.random() < 0.06 + k * 0.07 ? this.word : HASLA[this.kind][Math.floor(Math.random() * HASLA[this.kind].length)]);
      step(k + 1);
    });
    step(0);
  }

  // ---------- rysowanie ----------
  addLine(a) {
    const p = a.p;
    if (!Array.isArray(p) || p.length < 2 || p.length > 400 || p.length % 2 || !p.every((v) => Number.isFinite(v))) return;
    if (![0, 1, 2, 3, 4, 5, 6].includes(a.c) || ![0, 1, 2].includes(a.w)) return;
    if (this.points + p.length / 2 > MAX_POINTS) return;
    const q = p.map((v, i) => Math.max(0, Math.min(i % 2 ? H : W, Math.round(v))));
    this.points += q.length / 2;
    const fresh = !!a.n || !this.strokes.length;
    if (fresh) this.strokes.push({ c: a.c, w: a.w, p: q });
    else this.strokes[this.strokes.length - 1].p.push(...q);
    this.ctx.realtime({ k: 'l', n: fresh, c: a.c, w: a.w, p: q });
  }
  resend() { this.points = this.strokes.reduce((n, s) => n + s.p.length / 2, 0); this.ctx.realtime(this.snapshot()); }
  snapshot() { return { k: 's', s: this.strokes }; }

  // ---------- zgadywanie ----------
  guess(id, text) {
    if (this.phase !== 'draw' || id === this.artist || this.guessed.includes(id) || !this.scores.has(id)) return;
    text = String(text).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202f]/g, '').trim().slice(0, 60);
    const g = norm(text), w = norm(this.word);
    if (!g) return;
    if (g === w || this.enough(text)) {
      const pts = Math.max(2, 5 - this.guessed.length);
      this.guessed.push(id);
      this.add(id, pts);
      this.add(this.artist, 2);
      this.feed.push({ id, ok: true });
      this.ctx.event('coins');
      this.ctx.update();
      return this.maybeReveal();
    }
    const close = w.length > 3 && distance(g, w) <= (w.length > 7 ? 2 : 1);
    if (close) this.ctx.toast(id, 'Bardzo blisko!');
    this.feed.push({ id, text: close ? null : text }); // prawie trafione hasło nie może zdradzić odpowiedzi na TV
    this.feed = this.feed.slice(-7);
    this.ctx.update();
  }
  /** W przysłowiu wystarczy większość ważnych słów, a przy osobie samo nazwisko. */
  enough(text) {
    const cut = (s) => s.split(/[\s,-]+/).map(norm).filter((x) => x.length > 3), said = cut(text), want = cut(this.word);
    const has = (x) => said.some((y) => distance(x, y) <= (x.length > 6 ? 2 : 1));
    if (this.kind === 'Znane osoby') return want.length > 1 && has(want[want.length - 1]);
    return want.length > 2 && want.filter(has).length / want.length >= 0.6;
  }
  /** Ktoś zgadł na głos: rysujący wskazuje kto. Hasło już padło, więc runda się kończy. */
  hit(id) {
    if (id === this.artist || this.guessed.includes(id) || !this.scores.has(id) || this.isBot(id)) return;
    this.guessed.push(id);
    this.add(id, 5);
    this.add(this.artist, 2);
    this.feed.push({ id, ok: true });
    this.reveal();
  }
  add(id, n) { this.scores.set(id, (this.scores.get(id) || 0) + n); this.gain[id] = (this.gain[id] || 0) + n; }

  maybeReveal() {
    if (this.phase !== 'draw') return;
    const left = this.ctx.players().filter((p) => p.id !== this.artist && this.scores.has(p.id) && !this.guessed.includes(p.id) && this.ctx.online(p.id));
    // Na same boty nie czekamy, gdy wszyscy ludzie już zgadli.
    const wait = this.isBot(this.artist) || this.ctx.players().some((p) => !p.bot && p.id !== this.artist) ? left.filter((p) => !p.bot) : left;
    if (!wait.length) this.reveal();
  }

  reveal() {
    this.phase = 'reveal';
    this.ctx.event(this.guessed.length ? 'win' : 'bust');
    this.setClock(6500, () => this.nextTurn());
    this.ctx.update();
  }

  finish() {
    this.ctx.over(this.ctx.players().filter((p) => this.scores.has(p.id))
      .sort((a, b) => this.scores.get(b.id) - this.scores.get(a.id))
      .map((p) => ({ id: p.id, text: `${this.scores.get(p.id)} pkt` })));
  }

  onAction(id, a) {
    if (a.k === 'guess') return this.guess(id, a.s);
    if (id !== this.artist) return;
    if (this.phase === 'pick' && a.k === 'word' && this.choices[a.i]) return this.startDrawing(this.choices[a.i]);
    if (this.phase !== 'draw') return;
    if (a.k === 'line') this.addLine(a);
    else if (a.k === 'hit') this.hit(a.id);
    else if (a.k === 'undo') { this.strokes.pop(); this.resend(); }
    else if (a.k === 'clear') { this.strokes = []; this.resend(); }
  }

  skipArtist() { if (this.phase === 'draw') this.reveal(); else if (this.phase === 'pick') this.nextTurn(); }
  onDrop(id) {
    if (id !== this.artist) return this.maybeReveal();
    const t = this.turnNo;
    this.ctx.after(12000, () => { if (this.turnNo === t && !this.ctx.online(id)) this.skipArtist(); });
  }
  onLeave(id) {
    const n = this.queue.length;
    this.queue = this.queue.filter((q) => q !== id);
    this.total -= n - this.queue.length;
    if (id === this.artist) this.skipArtist(); else this.maybeReveal();
  }

  onTv(send) { send(this.snapshot()); }
  onPad(id, send) { if (id === this.artist) send(this.snapshot()); }

  common() {
    return {
      phase: this.phase, turn: this.turnNo, turns: this.total, artist: this.artist, kind: this.phase === 'pick' ? null : this.kind, clock: this.clockView(),
      mask: this.phase === 'draw' ? this.mask.join('') : null, word: this.phase === 'reveal' ? this.word : null,
    };
  }
  tvView() {
    return Object.assign(this.common(), { feed: this.feed, seats: this.ctx.players().filter((p) => this.scores.has(p.id)).map((p) => ({ id: p.id, score: this.scores.get(p.id), ok: this.guessed.includes(p.id), gain: this.phase === 'reveal' ? this.gain[p.id] || 0 : 0 })) });
  }
  padView(id) {
    const mine = id === this.artist;
    return Object.assign(this.common(), {
      mine, playing: this.scores.has(id), choices: mine && this.phase === 'pick' ? this.choices : null, kinds: mine && this.phase === 'pick' ? this.kinds : null,
      others: mine && this.phase === 'draw' ? this.ctx.players().filter((p) => p.id !== id && !p.bot && this.scores.has(p.id) && !this.guessed.includes(p.id)).map((p) => p.id) : null, secret: mine && this.phase === 'draw' ? this.word : null,
      ok: this.guessed.includes(id), gain: this.gain[id] || 0, score: this.scores.get(id) || 0,
    });
  }
}
Kalambury.meta = { id: 'kalambury', cat: 'Familijne', order: 4, name: 'Kalambury', tag: 'Rysujesz na telefonie, reszta zgaduje', min: 2,
  opts: [
    { k: 'czas', name: 'Czas na rysowanie', def: 2, values: [[45, '45 s'], [60, '60 s'], [90, '90 s'], [120, '2 min'], [180, '3 min']] },
    { k: 'hasla', name: 'Hasła', def: 0, values: [['mix', 'Mieszane'], ['Znane osoby', 'Osoby'], ['Znane miejsca', 'Miejsca'], ['Filmy i bajki', 'Filmy'], ['Przysłowia i powiedzenia', 'Przysłowia'], ['Trudniejsze rzeczy', 'Trudne'], [EASY, 'Dla dzieci']] },
    { k: 'rundy', name: 'Każdy rysuje', def: 0, values: [[1, 'raz'], [2, 'dwa razy'], [3, 'trzy razy']] },
  ] };
Object.assign(Kalambury, { norm, distance });
module.exports = Kalambury;
