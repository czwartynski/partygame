'use strict';
/** Wspólna baza gier: zegar tury, który widać na ekranach. */
class Game {
  constructor(ctx) { this.ctx = ctx; this.clock = null; }
  begin() {}
  onAction() {}
  onLeave() {}
  isBot(id) { const p = this.ctx.player(id); return !!p && p.bot; }

  setClock(ms, fn) {
    this.clearClock();
    const c = { end: this.ctx.now() + ms, total: ms };
    c.h = this.ctx.after(ms, () => { if (this.clock === c) { this.clock = null; fn(); } });
    this.clock = c;
  }
  clearClock() { if (this.clock) this.ctx.cancel(this.clock.h); this.clock = null; }
  clockView() { return this.clock ? { left: Math.max(0, this.clock.end - this.ctx.now()), total: this.clock.total } : null; }
}
module.exports = { Game };
