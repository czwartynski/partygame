'use strict';
const Plansza = require('./plansza');

class Warcaby extends Plansza {
  ending() {
    if (!this.list.length) return [1 - this.who(), this.s.b.some((p) => p !== '.' && this.R.white(p) === this.s.w) ? 'przeciwnik nie ma ruchu' : 'zbite wszystkie pionki'];
    return this.s.h >= 30 ? [null, '15 ruchów samymi damkami'] : null;
  }
}
Warcaby.prototype.R = require('../plansze/warcaby');
Warcaby.meta = { id: 'warcaby', cat: 'Planszowe', order: 11, name: 'Warcaby', tag: 'Bicie jest obowiązkowe', min: 2, opts: Plansza.opts };
module.exports = Warcaby;
