'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Każdy plik w server/games to jedna gra - nowe wykrywają się same.
const GAMES = {};
for (const f of fs.readdirSync(path.join(__dirname, 'games'))) {
  if (!f.endsWith('.js')) continue;
  const G = require(path.join(__dirname, 'games', f));
  GAMES[G.meta.id] = G;
}
const GAME_LIST = Object.values(GAMES).map((G) => G.meta).sort((a, b) => a.order - b.order);

const MAX_PLAYERS = 8;
const MAX_ROOMS = 500;
const AVATARS = ['🦊', '🐼', '🐸', '🦁', '🐙', '🦄', '🐧', '🐯', '🐨', '🐷', '🦉', '🐢'];
const BOT_NAMES = ['Robo Zenek', 'Bot Grażyna', 'Cyber Janusz', 'Mecha Halina', 'Turbo Wiesiek', 'Bot Krysia', 'Robo Staszek', 'Mega Bożena'];
const LETTERS = 'ABCDEFGHJKLMNPRSTUWXYZ';

const rnd = (n) => crypto.randomInt(n);
const token = () => crypto.randomBytes(12).toString('hex');
const send = (ws, m) => { if (ws && ws.readyState === 1) ws.send(typeof m === 'string' ? m : JSON.stringify(m)); };

class Lobby {
  constructor() {
    this.rooms = new Map();
    setInterval(() => this.sweep(), 60000).unref();
  }

  handle(ws, m) {
    if (m.t === 'tv') return this.openTv(ws, m);
    if (m.t === 'join') return this.join(ws, m);
    if (ws.room) ws.room.message(ws, m);
  }

  openTv(ws, m) {
    if (ws.room) return;
    let room = this.rooms.get(String(m.code || ''));
    if (!room || room.secret !== m.secret) {
      if (this.rooms.size >= MAX_ROOMS) return send(ws, { t: 'err', m: 'Serwer jest pełny. Spróbuj później.' });
      let code;
      do { code = Array.from({ length: 4 }, () => LETTERS[rnd(LETTERS.length)]).join(''); } while (this.rooms.has(code));
      room = new Room(code);
      this.rooms.set(code, room);
    }
    room.attachTv(ws);
  }

  join(ws, m) {
    if (ws.room) return;
    const room = this.rooms.get(String(m.code || '').toUpperCase());
    if (!room) return send(ws, { t: 'err', code: 'noroom', m: 'Nie ma takiego pokoju. Sprawdź kod na telewizorze.' });
    room.join(ws, m);
  }

  sweep() {
    for (const [code, r] of this.rooms) {
      if (!r.tvs.size && !r.players.some((p) => p.ws) && Date.now() - r.lastSeen > 30 * 60000) {
        r.close();
        this.rooms.delete(code);
      }
    }
  }
}

class Room {
  constructor(code) {
    this.code = code;
    this.secret = token();
    this.players = [];
    this.tvs = new Set();
    this.host = null;
    this.game = null;
    this.gameId = null;
    this.over = null;
    this.timers = new Set();
    this.memory = {}; // co już było w tym pokoju, np. zadane pytania
    this.lastSeen = Date.now();
    this.dirty = false;
  }

  // ---------- połączenia ----------
  attachTv(ws) {
    ws.room = this;
    ws.isTv = true;
    this.tvs.add(ws);
    ws.joinLinks(this.code).then((links) => {
      send(ws, { t: 'tv', code: this.code, secret: this.secret, links });
      this.sendTo(ws);
      if (this.game && this.game.onTv) this.game.onTv((d) => send(ws, { t: 'rt', d }));
    }).catch((e) => console.error(e));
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
    const p = { id: token().slice(0, 8), token: token(), name: final, avatar, color, bot, ws: null, trophies: 0, lostAt: 0 };
    this.players.push(p);
    return p;
  }

  addBot() {
    if (this.players.length >= MAX_PLAYERS) return;
    const free = BOT_NAMES.filter((n) => !this.players.some((p) => p.name === n));
    this.addPlayer(free[rnd(free.length)], '🤖', true);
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
    this.lastSeen = Date.now();
    if (ws.isTv) return void this.tvs.delete(ws);
    const p = ws.player;
    if (!p || p.ws !== ws) return;
    p.ws = null;
    p.lostAt = Date.now();
    if (this.game && this.game.onDrop) this.game.onDrop(p.id);
    this.update();
    // Wygaszony ekran telefonu to nie wyjście z gry - dajemy czas na powrót.
    setTimeout(() => { if (!p.ws && this.host === p.id) { this.passHost(); this.update(); } }, 12000).unref();
    setTimeout(() => this.dropStale(), 91000).unref();
  }

  passHost() {
    const next = this.players.find((x) => x.ws);
    this.host = next ? next.id : null;
  }

  dropStale() {
    if (this.game) return;
    for (const p of this.players.filter((x) => !x.bot && !x.ws && Date.now() - x.lostAt > 90000)) this.remove(p);
  }

  close() {
    this.stop();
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
      case 'start': if (!this.game && Object.prototype.hasOwnProperty.call(GAMES, m.game)) this.start(m.game); break;
      case 'again': if (this.over) { const id = this.gameId; this.stop(); this.start(id); } break;
      case 'stop': if (this.game) { this.stop(); this.dropStale(); } break;
      default: return;
    }
    this.update();
  }

  start(id) {
    this.dropStale();
    if (!this.players.some((p) => !p.bot && p.ws)) {
      for (const tv of this.tvs) send(tv, { t: 'toast', m: 'Najpierw zeskanujcie kod QR telefonem.' });
      return;
    }
    // Sam w domu? Komputer dosiada się automatycznie.
    while (this.players.length < GAMES[id].meta.min) this.addBot();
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
      players: () => this.players.slice(),
      player: (id) => this.players.find((p) => p.id === id),
      online: (id) => { const p = this.players.find((x) => x.id === id); return !!p && (p.bot || !!p.ws); },
      after: (ms, fn) => { const t = setTimeout(() => { this.timers.delete(t); guard(fn)(); }, ms); this.timers.add(t); return t; },
      every: (ms, fn) => { const t = setInterval(guard(fn), ms); this.timers.add(t); return t; },
      cancel: (t) => { clearTimeout(t); clearInterval(t); this.timers.delete(t); },
      update: () => this.update(),
      event: (n) => this.event(n),
      toast: (id, m) => { const p = this.players.find((x) => x.id === id); if (p) send(p.ws, { t: 'toast', m }); },
      realtime: (d) => { const s = JSON.stringify({ t: 'rt', d }); for (const tv of this.tvs) send(tv, s); },
      /** Koniec gry: ranking [{id, text}] od najlepszego; pierwszy dostaje puchar. */
      over: (ranking) => {
        for (const t of this.timers) { clearTimeout(t); clearInterval(t); }
        this.timers.clear();
        this.over = { ranking };
        const w = ranking[0] && this.players.find((p) => p.id === ranking[0].id);
        if (w) w.trophies++;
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
    setImmediate(() => {
      this.dirty = false;
      try {
        for (const tv of this.tvs) this.sendTo(tv);
        for (const p of this.players) if (p.ws) this.sendTo(p.ws);
      } catch (e) { console.error('Błąd rozsyłania stanu:', e); }
    });
  }

  sendTo(ws) {
    send(ws, {
      t: 'state',
      code: this.code,
      host: this.host,
      players: this.players.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, color: p.color, bot: p.bot, on: p.bot || !!p.ws, trophies: p.trophies })),
      games: GAME_LIST,
      game: this.gameId,
      over: this.over,
      view: this.game ? (ws.isTv ? this.game.tvView() : this.game.padView(ws.player.id)) : null,
    });
  }
}

module.exports = { Lobby, Room, GAMES };
