'use strict';
const Zawody = require('./zawody');
const S = require('./konkurencje/strzelnica');

class Strzelnica extends Zawody {
  choose() { const c = this.ctx.opts.co; return c === 'all' ? Strzelnica.EVENTS : c === 'kaczki' ? [S.kaczki, S.kaczki] : [S[c]]; }
}
Strzelnica.EVENTS = [S.tarcze, S.puszki, S.kaczki];
Strzelnica.meta = { id: 'strzelnica', cat: 'Sport', order: 7.5, name: 'Strzelnica', tag: 'Tarcze, puszki i bezczelne kaczki', min: 2, opts: [{ k: 'co', name: 'Konkurencje', def: 0, values: [['all', 'wszystkie'], ['tarcze', 'tarcze'], ['puszki', 'puszki'], ['kaczki', 'same kaczki']] }] };
module.exports = Strzelnica;
