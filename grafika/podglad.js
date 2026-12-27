import { T, Stage, grass, stand, oak, pine, many, matte, blades } from './swiat.js';
import { Hero } from './postac.js';

/** Wszystkie ruchy obok siebie; do sprawdzania wyglądu przy pracy nad grą. */
export function preview(host, ids) {
  const st = new Stage(host, { fov: 30, area: 14 });
  st.add(grass()); blades(st.scene, 3000, 14, 8, () => true); stand(st.scene, 0, -9, 0, 22);
  st.add(many(oak(), matte, [[-12, 0, -5, 1.4], [12, 0, -4, 1.2]]), many(pine(), matte, [[-14.5, 0, -3, 1.3], [14.5, 0, -6, 1.6]]));
  const moves = [(h, t) => h.stand(t), (h, t) => h.run(t * 9, 1), (h, t) => h.run(t * 7, 0.4), (h, t) => h.cheer(t), (h, t) => h.sad(t), (h, t) => h.flop(t), (h, t) => h.stand(t).reach(0, new T.Vector3(-0.1, 1.7, 0.55)).reach(1, new T.Vector3(0.1, 1.6, 0.55))];
  const hs = ids.map((id, i) => { const h = new Hero(id); h.o.position.set((i - (ids.length - 1) / 2) * 1.9, 0, 0); h.o.rotation.y = [0.3, 1.2, -1, 0, -0.3, 1.2, 0.8][i % 7]; st.add(h.o); return h; });
  st.frame = (dt, t) => { hs.forEach((h, i) => moves[i % 7](h, t)); const c = self.podglad || [0, 2.2, 15, 0, 1.2, 0]; st.camera(new T.Vector3(c[0], c[1], c[2]), new T.Vector3(c[3], c[4], c[5]), dt, 99); };
  return st;
}
