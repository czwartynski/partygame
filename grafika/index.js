import { available, setting, hi, crowdMakers } from './swiat.js';
import { people, bake } from './czlowiek.js';
import { race } from './tor.js';
import { olympics, arms } from './stadion.js';
import './konkurencje.js';
import { football } from './boisko.js';
import { jump } from './skocznia.js';
import { slalom } from './stok.js';
import { hoops } from './orbita.js';
import { tennis } from './kort.js';
import { letters } from './litery.js';
import { preview } from './podglad.js';

/* Widownia: kilka zapieczonych póz obu sylwetek, liczone raz. */
let folk = null;
crowdMakers(() => {
  if (!folk) folk = people(0).then(() => {
    const P = [[-0.1, 0.1, 0.4, -0.1, 0.1, 0.4], [-2.6, 0.25, 0.5, -2.8, 0.2, 0.3], [-1.0, -0.1, 1.5, -1.0, -0.1, 1.5]], L = [];
    for (const s of ['m', 'k']) for (const a of P) L.push(bake(s, (h) => { const t = h.to; t[9] = a[0]; t[11] = -a[1]; t[12] = -a[2]; t[16] = a[3]; t[18] = a[4]; t[19] = -a[5]; t[25] = -0.06; t[29] = 0.06; t[24] = -0.1; t[28] = 0.1; }));
    return L;
  });
  return folk;
});
/** Wcześniejsze pobranie postaci, żeby gra ruszyła od razu. */
const load = () => (available() ? Promise.all([people(hi() ? 2 : 1), people(0)]).catch(() => {}) : Promise.resolve());

self.G3 = { on: available, setting, hi, load, race, olympics, arms, football, jump, slalom, hoops, tennis, letters, preview };
