'use strict';
const Zawody = require('./zawody');
const K = require('./konkurencje/klasyczne');
const S = require('./konkurencje/sport');
const Z = require('./konkurencje/zongler');

class Olimpiada extends Zawody {}
const W = require('./konkurencje/sztanga');
Olimpiada.EVENTS = [K.sprint, S.curling, K.lina, S.armata, K.balon, S.linoskok, K.refleks, S.sumo, K.luk, S.windsurfing, S.karate, S.sztafeta, Z.zongler, W.sztanga, K.mlot, S.poduszki, K.kamera];
Olimpiada.meta = { id: 'olimpiada', cat: 'Sport', order: 7, name: 'Olimpiada', tag: 'Szalone konkurencje: od sumo po armatę', min: 2, opts: [Zawody.wybor(Olimpiada.EVENTS, { 'Siła i walka': ['sumo', 'poduszki', 'karate', 'lina', 'sztanga'], Celność: ['curling', 'armata', 'luk', 'mlot'], Równowaga: ['linoskok', 'windsurfing', 'zongler'], 'Bieg i refleks': ['sprint', 'sztafeta', 'refleks', 'balon', 'kamera'] }), Zawody.ile(1, [5, 7, 10, 99])] };
module.exports = Olimpiada;
