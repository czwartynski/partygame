'use strict';
/** Atrapa pokoju ze sztucznym zegarem - cała partia trwa ułamek sekundy. */
module.exports = function fake(n, humans = 0) {
  let now = 0, seq = 0, list = [];
  const players = Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'G' + i, bot: i >= humans }));
  const add = (ms, fn, every) => { const t = { at: now + ms, fn, every, seq: seq++ }; list.push(t); return t; };
  const room = {
    players, result: null, offline: new Set(), onUpdate: () => {},
    leave(id) { players.splice(players.findIndex((p) => p.id === id), 1); room.game.onLeave(id); },
    run(maxSteps = 200000) {
      for (let k = 0; k < maxSteps && list.length && !room.result; k++) {
        const t = list.reduce((a, b) => (b.at < a.at || (b.at === a.at && b.seq < a.seq) ? b : a));
        now = t.at;
        if (t.every) { t.at += t.every; t.seq = seq++; } else list = list.filter((x) => x !== t);
        t.fn();
      }
      return room.result;
    },
  };
  room.ctx = {
    now: () => now, memory: {}, players: () => players.slice(), player: (id) => players.find((p) => p.id === id),
    online: (id) => players.some((p) => p.id === id) && !room.offline.has(id),
    after: (ms, fn) => add(ms, fn), every: (ms, fn) => add(ms, fn, ms), cancel: (t) => { list = list.filter((x) => x !== t); },
    update: () => room.onUpdate(), event() {}, toast() {}, realtime() {}, over: (r) => { room.result = r; list = []; },
  };
  room.start = (G, opts) => { room.ctx.opts = Object.assign(Object.fromEntries((G.meta.opts || []).map((o) => [o.k, o.multi ? o.def : o.values[o.def][0]])), opts); room.game = new G(room.ctx); room.game.begin(); return room.game; };
  return room;
};
