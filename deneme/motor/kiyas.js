// "Boyu doğru mu?" resmi: ürün, boyunu herkesin bildiği bir şeyin yanında durur. Küçük ürünün yanında A4 kâğıt, büyüğün yanında kapı.
import * as THREE from 'three';
import { a4, A4 } from './bicim.js';
import { resimCek } from './resim.js';

const KAPI = { en: .9, boy: 2.1, kalin: .04 };   // Türkiye'deki oda kapısının yaygın dış ölçüsü, metre
const KUCUK = .6;                                // en uzun kenarı bundan kısaysa yanına kâğıt konur
const DUVAR = '#c9cfc6';
const DIKEY_ACI = 30;                            // resimCek'in kamerası, derece

export const KIYASLAR = {
  a4: { ad: 'A4 kâğıt', boy: '29,7 cm' },
  kapi: { ad: 'oda kapısı', boy: '210 cm' },
};
export const kiyasSec = olcu => (Math.max(olcu.en || olcu.cap || 0, olcu.boy || 0, olcu.derin || 0) / 1000 < KUCUK ? 'a4' : 'kapi');

function kapi() {
  const g = new THREE.Group();
  const mal = (color, roughness = .8) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
  const kutu = (en, boy, derin, x, y, z, m) => {
    const k = new THREE.Mesh(new THREE.BoxGeometry(en, boy, derin), m);
    k.position.set(x, y, z);
    g.add(k);
  };
  const kasa = mal('#d9d4ca');
  const kanat = mal('#f4f1ea');
  const pervaz = .06;
  for (const yon of [-1, 1]) kutu(pervaz, KAPI.boy, KAPI.kalin + .02, yon * (KAPI.en - pervaz) / 2, KAPI.boy / 2, 0, kasa);
  kutu(KAPI.en - 2 * pervaz, pervaz, KAPI.kalin + .02, 0, KAPI.boy - pervaz / 2, 0, kasa);
  kutu(KAPI.en - 2 * pervaz, KAPI.boy - pervaz, KAPI.kalin, 0, (KAPI.boy - pervaz) / 2, 0, kanat);
  const metal = mal('#8c8a84', .4);
  kutu(.03, .16, .012, -.31, 1.03, KAPI.kalin / 2 + .006, metal);
  kutu(.12, .02, .02, -.265, 1.06, KAPI.kalin / 2 + .045, metal);
  return g;
}

// sahne: metre ölçülü ürün · yer: zemin, masa, duvar · olcu: ürün dosyasındaki satır, mm
export function kiyasSahnesi(sahne, { yer, olcu }) {
  const tur = kiyasSec(olcu);
  const s = new THREE.Scene();
  const urun = sahne.clone(true);
  s.add(urun);
  const k = new THREE.Box3().setFromObject(urun);
  const yanda = tur === 'a4' ? a4(THREE) : kapi();
  const [en, ara] = tur === 'a4' ? [A4.en, .07] : [KAPI.en, .25];
  if (tur === 'kapi' && yer === 'duvar') urun.position.y = Math.max(.1, 1.45 - (k.max.y - k.min.y) / 2);      // tablo duvarda, göz hizasında
  yanda.position.set(k.max.x + ara + en / 2, 0, tur === 'a4' ? 0 : k.min.z);
  s.add(yanda);
  s.updateMatrixWorld(true);
  return { sahne: s, tur, arka: k.min.z };
}

export async function kiyasResmi(icerik, { en = 960, boy = 720, ...ayar }) {
  const { sahne, tur, arka } = kiyasSahnesi(icerik, ayar);
  const k = new THREE.Box3().setFromObject(sahne);
  const b = k.getSize(new THREE.Vector3());
  const yatik = new THREE.Box3().setFromObject(icerik).getSize(new THREE.Vector3());
  const el = yatik.y < .05 ? .42 : .1;                               // halıya biraz yukarıdan bakılır
  const tan = Math.tan(DIKEY_ACI * Math.PI / 360);
  const uzak = Math.max((b.y * Math.cos(el) + b.z * Math.sin(el)) / 2 / tan, (b.x + b.z * .3) / 2 / tan / (en / boy)) * 1.16 + b.z / 2;
  const hedef = k.getCenter(new THREE.Vector3()).toArray();
  if (tur === 'kapi') {                                              // kapı ve tablo duvarda durur. Kadraja katılmasın diye en son eklenir
    const duvar = new THREE.Mesh(new THREE.PlaneGeometry(30, 12), new THREE.MeshStandardMaterial({ color: '#97a598', roughness: 1 }));
    duvar.position.set(0, 6, arka - .005);
    sahne.add(duvar);
  }
  const resim = await resimCek(sahne, {
    hedef, uzak, az: -.22, el, en, boy, yakin: tur === 'a4', arka: DUVAR, zemin: '#b3a68f',
  });
  return { resim, tur };
}
