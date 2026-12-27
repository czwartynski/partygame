'use strict';
const Plansza = require('./plansza');

class Szachy extends Plansza {
  ending() {
    const k = this.R.key(this.s);
    this.seen[k] = (this.seen[k] || 0) + 1;
    if (!this.list.length) return this.R.check(this.s, this.s.w) ? [1 - this.who(), 'szach-mat'] : [null, 'pat'];
    if (this.seen[k] > 2) return [null, 'trzykrotne powtórzenie'];
    if (this.s.h >= 100) return [null, '50 ruchów bez bicia'];
    return this.R.bare(this.s) ? [null, 'za mało figur na mata'] : null;
  }
}
Szachy.prototype.R = require('../plansze/szachy');
Szachy.meta = { id: 'szachy', cat: 'Planszowe', order: 10, name: 'Szachy', tag: 'We dwoje albo z komputerem', min: 2, opts: Plansza.opts };
module.exports = Szachy;
