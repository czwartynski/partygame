'use strict';
/* Graty do budowania. m: masa [kg], cd: opór [m²], cl: nośność [m²], mu: tarcie, gdy na tym jedziesz, s: ile niutonów wytrzyma mocowanie.
   Dodatki: th [siła N, czas s, od progu], up: wyporność [N], hop: wybicie [m/s], soft: miękkie lądowanie. sit: jedzie się na siedząco. */
const G = (id, name, e, m, cd, cl, mu, s, o) => Object.assign({ id, name, e, m, cd, cl, mu, s }, o);
module.exports = {
  // Na tym się jedzie (rodzaj 1)
  jazda: [
    G('narty', 'narty po dziadku', '🎿', 5, 0.05, 0.28, 0.03, 900), G('wanna', 'wanna', '🛁', 32, 0.45, 0.12, 0.05, 1200, { sit: 1 }), G('sanki', 'sanki', '🛷', 6, 0.12, 0.1, 0.035, 800, { sit: 1 }),
    G('taca', 'taca z baru mlecznego', '🍽️', 1, 0.04, 0.06, 0.05, 350), G('deska', 'deska do prasowania', '👔', 6, 0.1, 0.42, 0.06, 420), G('wozek', 'wózek sklepowy', '🛒', 17, 0.4, 0.05, 0.05, 700, { sit: 1 }),
    G('drzwi', 'drzwi od stodoły', '🚪', 24, 0.3, 0.75, 0.08, 700), G('fotel', 'fotel wujka', '🛋️', 26, 0.55, 0.1, 0.12, 900, { sit: 1, soft: 1 }), G('dywan', 'latający dywan', '🧞', 6, 0.15, 0.6, 0.11, 380), G('opona', 'opona', '🛞', 9, 0.2, 0.05, 0.09, 1000, { hop: 1.6, sit: 1 }),
  ],
  // Tylko do slalomu
  podwozia: [
    G('lozko', 'łóżko babci', '🛏️', 30, 0.4, 0.05, 0.05, 1100), G('taczka', 'taczka', '🚧', 14, 0.25, 0, 0.05, 900), G('kosiarka', 'kosiarka', '🚜', 26, 0.3, 0, 0.09, 1000, { th: [170, 5, 0] }), G('beczka', 'beczka po kapuście', '🛢️', 16, 0.3, 0, 0.04, 950),
  ],
  // To niesie (rodzaj 2)
  skrzydla: [
    G('przescieradlo', 'prześcieradło', '🛏️', 1, 0.4, 0.85, 0.2, 260), G('parasol', 'parasol plażowy', '⛱️', 4, 0.6, 0.6, 0.2, 300), G('latawiec', 'latawiec', '🪁', 1, 0.15, 0.6, 0.2, 240), G('karton', 'karton po lodówce', '📦', 3, 0.45, 0.45, 0.15, 210),
    G('skrzydla', 'skrzydła z gazet', '🗞️', 1, 0.2, 0.9, 0.25, 190), G('gesie', 'dwie gęsi', '🪿', 9, 0.25, 0.35, 0.3, 420, { th: [55, 9, 0] }), G('balony', 'balony', '🎈', 0.5, 0.55, 0, 0.3, 260, { up: 130 }), G('zaluzje', 'żaluzje', '🪟', 4, 0.2, 0.6, 0.15, 330),
  ],
  // To pcha albo pomaga (rodzaj 3)
  naped: [
    G('gasnica', 'gaśnica', '🧯', 7, 0.08, 0, 0.15, 900, { th: [260, 1.8, 0] }), G('cola', 'cola z cukierkami', '🥤', 3, 0.05, 0, 0.2, 600, { th: [520, 0.7, 0] }), G('wentylator', 'wentylator', '🌀', 6, 0.15, 0, 0.2, 500, { th: [75, 12, 0] }), G('sprezyna', 'sprężyna z kanapy', '➰', 2, 0.05, 0, 0.2, 700, { hop: 3.2 }),
    G('poduszka', 'poduszka babci', '🛌', 1, 0.2, 0.05, 0.15, 350, { soft: 1 }), G('silnik', 'dmuchawa do liści', '🍂', 8, 0.12, 0, 0.2, 700, { th: [130, 5, 0] }),
  ],
  // Tego nikt nie chciał (rodzaj 4)
  graty: [
    G('kowadlo', 'kowadło', '⚒️', 38, 0.05, 0, 0.12, 2000), G('kaktus', 'kaktus', '🌵', 5, 0.15, 0, 0.4, 300), G('akordeon', 'akordeon', '🪗', 9, 0.15, 0.05, 0.2, 400), G('garnek', 'garnek', '🍲', 2, 0.04, 0, 0.08, 500), G('ryba', 'karp', '🐟', 4, 0.06, 0.08, 0.05, 300), G('telewizor', 'stary telewizor', '📺', 22, 0.35, 0, 0.12, 900),
    G('kapelusz', 'kapelusz teściowej', '👒', 1, 0.3, 0.25, 0.2, 150), G('kaczka', 'gumowa kaczka', '🦆', 1, 0.08, 0.02, 0.07, 400), G('choinka', 'choinka', '🎄', 11, 0.6, 0.05, 0.2, 500), G('miotla', 'miotła', '🧹', 1, 0.05, 0.08, 0.15, 400),
  ],
};
