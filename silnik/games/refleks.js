'use strict';
const Zawody = require('./zawody');
const K = require('./konkurencje/klasyczne');
const R = require('./konkurencje/szybkie');

class Refleks extends Zawody {}
Refleks.EVENTS = [K.refleks, R.kolor, R.kura, R.liczby, R.policz];
Refleks.meta = { id: 'refleks', cat: 'Familijne', order: 5.5, name: 'Refleks', tag: 'Kto szybszy, ten zgarnia punkty', min: 2, opts: [Zawody.wybor(Refleks.EVENTS, { 'Szybkie palce': ['refleks', 'kura'], 'Bystre oko': ['kolor', 'liczby', 'policz'] }), Zawody.ile(2, [3, 4, 99])] };
module.exports = Refleks;
