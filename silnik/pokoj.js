'use strict';
const { int: rnd, token } = require('./los');

const GAMES = {};
for (const G of require('./games')) GAMES[G.meta.id] = G;
const ZASADY = require('./data/zasady');
const CATS = ['Familijne', 'Sport', 'Karciane', 'Planszowe'];
const GAME_LIST = Object.values(GAMES).map((G) => G.meta).sort((a, b) => CATS.indexOf(a.cat) - CATS.indexOf(b.cat) || a.order - b.order)
  .map((m) => ({ id: m.id, cat: m.cat, name: m.name, tag: m.tag }));

const MAX_PLAYERS = 8;
const AVATARS = ['🦊', '🐼', '🐸', '🦁', '🐙', '🦄', '🐧', '🐯', '🐨', '🐷', '🦉', '🐢'];
// Sylwetka komputerowych graczy w 3D.
const BOT_SEX = { 'Bot Grażyna': 'k', 'Mecha Halina': 'k', 'Bot Krysia': 'k', 'Mega Bożena': 'k' };
const BOT_NAMES = ['Robo Zenek', 'Bot Grażyna', 'Cyber Janusz', 'Mecha Halina', 'Turbo Wiesiek', 'Bot Krysia', 'Robo Staszek', 'Mega Bożena'];
const LETTERS = 'ABCDEFGHJKLMNPRSTUWXYZ';

const newCode = () => Array.from({ length: 4 }, () => LETTERS[rnd(LETTERS.length)]).join('');
const send = (ws, m) => { if (ws && ws.readyState === 1) ws.send(typeof m === 'string' ? m : JSON.stringify(m)); };

class Room {
  constructor(code) {
    this.code = code;
    this.players = [];
    this.tvs = new Set();
    this.host = null;
    this.game = null;
    this.gameId = null;
    this.over = null;
    this.setup = null; // wybrana gra czeka na ustawienia i Start
    this.picked = {}; // ostatnio wybrane ustawienia każdej gry
    this.timers = new Set();
    this.memory = {}; // co już było w tym pokoju, np. zadane pytania
    this.dirty = false;
    this.onChange = () => {};
  }

  // ---------- połączenia ----------
  attachTv(ws) {
    ws.room = this;
    ws.isTv = true;
    this.tvs.add(ws);
    this.sendTo(ws);
    if (this.game && this.game.onTv) this.game.onTv((d) => send(ws, { t: 'rt', d }));
  }

  /** Gracze do zapamiętania: po odświeżeniu telewizora telefony wracają na swoje miejsca. */
  save() { return { host: this.host, players: this.players.map((p) => ({ id: p.id, token: p.token, name: p.name, avatar: p.avatar, color: p.color, sex: p.sex, bot: p.bot, trophies: p.trophies })) }; }
  restore(d) {
    this.players = d.players.map((p) => Object.assign({}, p, { ws: null, lostAt: Date.now() }));
    this.host = d.host;
    setTimeout(() => this.dropStale(), 91000);
  }

  join(ws, m) {
    let p = m.token && this.players.find((x) => !x.bot && x.token === m.token);
    const fresh = !p;
    const name = String(m.name || '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202f]/g, '').trim().slice(0, 14);
    if (fresh) {
      if (m.resume) return send(ws, { t: 'err', code: 'gone', m: 'Dołącz jeszcze raz.' });
      if (!name) return send(ws, { t: 'err', m: 'Wpisz swoje imię.' });
      if (this.players.length >= MAX_PLAYERS) {
        const bot = !this.game && this.players.find((x) => x.bot);
        if (!bot) return send(ws, { t: 'err', m: 'Pokój jest pełny (najwyżej 8 graczy).' });
        this.players.splice(this.players.indexOf(bot), 1);
      }
      p = this.addPlayer(name, AVATARS.includes(m.avatar) ? m.avatar : AVATARS[rnd(AVATARS.length)], false);
    }
    if (m.sex === 'k' || m.sex === 'm') p.sex = m.sex;
    if (p.ws && p.ws !== ws) { p.ws.room = null; send(p.ws, { t: 'err', code: 'moved', m: 'Grasz teraz na innej karcie lub telefonie.' }); p.ws.close(); }
    p.ws = ws;
    p.lostAt = 0;
    ws.room = this;
    ws.player = p;
    if (!this.host) this.host = p.id;
    send(ws, { t: 'me', id: p.id, token: p.token, code: this.code });
    if (fresh) this.event('join');
    if (this.game && this.game.onPad) this.game.onPad(p.id, (d) => send(ws, { t: 'rt', d }));
    this.update();
  }

  addPlayer(name, avatar, bot) {
    let final = name;
    for (let i = 2; this.players.some((x) => x.name.toLowerCase() === final.toLowerCase()); i++) final = `${name.slice(0, 11)} ${i}`;
    let color = 0;
    while (this.players.some((x) => x.color === color)) color++;
    const p = { id: token().slice(0, 8), token: token(), name: final, avatar, color, sex: rnd(2) ? 'k' : 'm', bot, ws: null, trophies: 0, lostAt: 0 };
    this.players.push(p);
    return p;
  }

  addBot() {
    if (this.players.length >= MAX_PLAYERS) return;
    const free = BOT_NAMES.filter((n) => !this.players.some((p) => p.name === n));
    const p = this.addPlayer(free[rnd(free.length)], '🤖', true);
    p.sex = BOT_SEX[p.name] || 'm';
  }

  remove(p) {
    const i = this.players.indexOf(p);
    if (i < 0) return;
    this.players.splice(i, 1);
    if (p.ws) { p.ws.room = null; p.ws.player = null; send(p.ws, { t: 'err', code: 'gone', m: 'Opuszczasz pokój.' }); p.ws.close(); p.ws = null; }
    if (this.host === p.id) this.passHost();
    if (this.game && !this.over) {
      if (!this.players.some((x) => !x.bot)) this.stop();
      else this.game.onLeave(p.id);
    }
    this.update();
  }

  disconnect(ws) {
    if (ws.isTv) return void this.tvs.delete(ws);
    const p = ws.player;
    if (!p || p.ws !== ws) return;
    p.ws = null;
    p.lostAt = Date.now();
    if (this.game && this.game.onDrop) this.game.onDrop(p.id);
    this.update();
    // Wygaszony ekran telefonu to nie wyjście z gry - dajemy czas na powrót.
    setTimeout(() => { if (!p.ws && this.host === p.id) { this.passHost(); this.update(); } }, 12000);
    setTimeout(() => this.dropStale(), 91000);
  }

  passHost() {
    const next = this.players.find((x) => x.ws);
    this.host = next ? next.id : null;
  }

  dropStale() {
    if (this.game) return;
    for (const p of this.players.filter((x) => !x.bot && !x.ws && Date.now() - x.lostAt > 90000)) this.remove(p);
  }

  // ---------- sterowanie ----------
  message(ws, m) {
    if (m.t === 'act' && ws.player) {
      if (this.game && !this.over && m.a && typeof m.a === 'object') this.game.onAction(ws.player.id, m.a);
      return;
    }
    if (m.t !== 'cmd') return;
    if (m.c === 'leave' && ws.player) return this.remove(ws.player);
    if (!ws.isTv && (!ws.player || ws.player.id !== this.host)) return;
    switch (m.c) {
      case 'addbot': if (!this.game) this.addBot(); break;
      case 'delbot': {
        const bots = this.players.filter((p) => p.bot);
        if (!this.game && bots.length) this.remove(bots[bots.length - 1]);
        break;
      }
      case 'kick': { const p = this.players.find((x) => x.id === m.id); if (p) this.remove(p); break; }
      case 'start': if (!this.game && Object.prototype.hasOwnProperty.call(GAMES, m.game)) this.setup = m.game; break;
      case 'opt': {
        const o = this.setup && (GAMES[this.setup].meta.opts || []).find((x) => x.k === m.k);
        if (!o || !Number.isInteger(m.i)) break;
        const c = this.choice(this.setup);
        if (o.multi) { if (m.i === -1) c[o.k] = []; else if (o.values[m.i]) c[o.k] = c[o.k].includes(m.i) ? c[o.k].filter((i) => i !== m.i) : c[o.k].concat(m.i); } else if (o.values[m.i]) c[o.k] = m.i;
        break;
      }
      case 'go': if (this.setup && !this.game) this.start(this.setup); break;
      case 'back': this.setup = null; break;
      case 'again': if (this.over) { const id = this.gameId; this.stop(); this.start(id); } break;
      case 'setup': if (this.over) { const id = this.gameId; this.stop(); this.setup = id; } break;
      case 'stop': if (this.game) { this.stop(); this.dropStale(); } break;
      default: return;
    }
    this.update();
  }

  choice(id) { return this.picked[id] || (this.picked[id] = Object.fromEntries((GAMES[id].meta.opts || []).map((o) => [o.k, o.multi ? o.def.slice() : o.def]))); }

  start(id) {
    this.dropStale();
    if (!this.players.some((p) => !p.bot && p.ws)) {
      for (const tv of this.tvs) send(tv, { t: 'toast', m: 'Najpierw zeskanujcie kod QR telefonem.' });
      return;
    }
    if (this.players.filter((p) => !p.bot).length < (GAMES[id].meta.people || 1)) {
      const s = { t: 'toast', m: 'Do tej gry potrzebne są co najmniej dwa telefony.' };
      for (const w of this.tvs) send(w, s);
      for (const p of this.players) if (p.ws) send(p.ws, s);
      return;
    }
    // Sam w domu? Komputer dosiada się automatycznie.
    const pick = this.choice(id);
    this.opts = Object.fromEntries((GAMES[id].meta.opts || []).map((o) => [o.k, o.multi ? pick[o.k].map((i) => o.values[i][0]) : o.values[pick[o.k]][0]]));
    const need = GAMES[id].fill ? GAMES[id].fill(this.players.length, this.opts, this.players.some((p) => p.bot)) : GAMES[id].meta.min;
    while (this.players.length < Math.min(MAX_PLAYERS, need)) this.addBot();
    this.setup = null;
    this.gameId = id;
    this.over = null;
    this.game = new GAMES[id](this.context());
    this.game.begin();
  }

  stop() {
    for (const t of this.timers) { clearTimeout(t); clearInterval(t); }
    this.timers.clear();
    this.game = null;
    this.gameId = null;
    this.over = null;
  }

  /** Wszystko, czego gra potrzebuje od pokoju. */
  context() {
    const guard = (fn) => () => { try { fn(); } catch (e) { console.error('Błąd w grze', this.gameId, e); this.stop(); this.update(); } };
    return {
      now: () => Date.now(),
      memory: this.memory,
      opts: this.opts,
      players: () => this.players.slice(),
      player: (id) => this.players.find((p) => p.id === id),
      online: (id) => { const p = this.players.find((x) => x.id === id); return !!p && (p.bot || !!p.ws); },
      after: (ms, fn) => { const t = setTimeout(() => { this.timers.delete(t); guard(fn)(); }, ms); this.timers.add(t); return t; },
      every: (ms, fn) => { const t = setInterval(guard(fn), ms); this.timers.add(t); return t; },
      cancel: (t) => { clearTimeout(t); clearInterval(t); this.timers.delete(t); },
      update: () => this.update(),
      event: (n) => this.event(n),
      toast: (id, m) => { const p = this.players.find((x) => x.id === id); if (p) send(p.ws, { t: 'toast', m }); },
      /** Dane na żywo: na telewizor, a z `all` także na telefony. */
      realtime: (d, all) => { const s = JSON.stringify({ t: 'rt', d }); for (const tv of this.tvs) send(tv, s); if (all) for (const p of this.players) if (p.ws) send(p.ws, s); },
      /** Koniec gry: ranking [{id, text}] od najlepszego; pierwszy (albo każdy z `win`) dostaje puchar. */
      over: (ranking, title) => {
        for (const t of this.timers) { clearTimeout(t); clearInterval(t); }
        this.timers.clear();
        this.over = { ranking, title };
        const won = ranking.some((r) => r.win) ? ranking.filter((r) => r.win) : ranking.slice(0, 1);
        for (const r of won) { const w = this.players.find((p) => p.id === r.id); if (w) w.trophies++; }
        this.event('win');
        this.update();
      },
    };
  }

  // ---------- rozsyłanie stanu ----------
  event(n) { for (const tv of this.tvs) send(tv, { t: 'ev', n }); }

  update() {
    if (this.dirty) return;
    this.dirty = true;
    setTimeout(() => {
      this.dirty = false;
      this.onChange();
      try {
        for (const tv of this.tvs) this.sendTo(tv);
        for (const p of this.players) if (p.ws) this.sendTo(p.ws);
      } catch (e) { console.error('Błąd rozsyłania stanu:', e); }
    }, 0);
  }

  sendTo(ws) {
    send(ws, {
      t: 'state',
      code: this.code,
      host: this.host,
      dark: !!this.dark,
      players: this.players.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, color: p.color, sex: p.sex, bot: p.bot, on: p.bot || !!p.ws, trophies: p.trophies })),
      games: GAME_LIST,
      game: this.gameId,
      over: this.over,
      setup: this.setup && !this.game ? { game: this.setup, rules: ZASADY[this.setup], pick: this.choice(this.setup), opts: (GAMES[this.setup].meta.opts || []).map((o) => ({ k: o.k, name: o.name, values: o.values.map((v) => v[1]), multi: o.multi, unless: o.unless, cats: o.multi && o.values.map((v) => v[2]) })) } : null,
      view: this.game ? (ws.isTv ? this.game.tvView() : this.game.padView(ws.player.id)) : null,
    });
  }
}

module.exports = { Room, GAMES, newCode };
