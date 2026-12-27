'use strict';
const Zawody = require('./zawody');
const K = require('./konkurencje/klasyczne');
const P = require('./konkurencje/przetrwanie');

class Przetrwanie extends Zawody {}
Przetrwanie.EVENTS = [P.babajaga, P.ciastko, K.lina, P.krzesla, P.most];
Przetrwanie.meta = { id: 'przetrwanie', cat: 'Familijne', order: 5.7, name: 'Przetrwanie', tag: 'Baba Jaga patrzy, a most jest ze szkła', min: 2, opts: [Zawody.wybor(Przetrwanie.EVENTS, { Podwórko: ['babajaga', 'krzesla', 'lina'], 'Tylko ostrożnie': ['ciastko', 'most'] }), Zawody.ile(2, [3, 4, 99])] };
module.exports = Przetrwanie;
