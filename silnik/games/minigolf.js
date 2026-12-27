'use strict';
const Zawody = require('./zawody');
const { holes } = require('./konkurencje/golf');

/** Każdy dołek to osobna konkurencja: mniej uderzeń, lepsze miejsce. */
class Minigolf extends Zawody {}
Minigolf.EVENTS = holes;
Minigolf.meta = { id: 'minigolf', cat: 'Sport', order: 7.2, name: 'Dziwny minigolf', tag: 'Krowa, babcia z wałkiem i tor na suficie', min: 2, opts: [Object.assign(Zawody.ile(1, [2, 4, 99]), { name: 'Liczba dołków' })] };
module.exports = Minigolf;
