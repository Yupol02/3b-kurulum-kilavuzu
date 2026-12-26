// Basit ürünler: fotoğraf + yazılan ölçü → model. Ölçüler metre, taban y=0, ürünün ortası x=z=0.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const A4 = { en: .21, boy: .297, kalin: .001 };
const torna = (THREE, nokta, dilim) => { const g = new THREE.LatheGeometry(nokta.map(([r, y]) => new THREE.Vector2(r, y)), dilim); g.rotateY(Math.PI); return g; };      // ek yeri arkada kalsın

// profil: [[t, r]…], t tabandan ağza 0-1, r en geniş yere göre 0-1. acik: 'ust' vazo ve kâse, 'iki' abajur, 'kapali' dolu gövde
export function yuvarlak(THREE, profil, { boy, cap, et = .004, taban = .006, acik = 'ust', dis, ic, uv, dilim = 96 }) {
  const n = profil.map(([t, r]) => [r * cap / 2, t * boy]), y0 = acik === 'iki' ? et / 2 : 0, y1 = acik === 'kapali' ? boy : boy - et / 2;
  const yaricap = y => { let i = 1; while (i < n.length - 1 && n[i][1] < y) i++; const [r0, a] = n[i - 1], [r1, b] = n[i]; return b === a ? r1 : r0 + (r1 - r0) * Math.min(1, Math.max(0, (y - a) / (b - a))); };
  // Ağız ve etek yuvarlatılınca en geniş yer kısalabilir (kâse, saksı, abajur); yazılan çap yine tutsun
  const enGenis = Math.max(yaricap(y0), yaricap(y1), ...n.filter(([, y]) => y > y0 && y < y1).map(([r]) => r));
  if (enGenis < cap / 2) for (const q of n) q[0] *= cap / 2 / enGenis;
  const yay = (r, y, a0, a1) => [...Array(9)].map((_, i) => { const a = a0 + (a1 - a0) * i / 8; return [r + et / 2 * Math.cos(a), y + et / 2 * Math.sin(a)]; });
  const govde = [[yaricap(y0), y0], ...n.filter(([, y]) => y > y0 && y < y1), [yaricap(y1), y1]], D = torna(THREE, govde, dilim), icler = [];
  if (acik !== 'iki') icler.push(torna(THREE, [[0, 0], [govde[0][0], 0]], dilim));
  if (acik === 'kapali') icler.push(torna(THREE, [[govde.at(-1)[0], boy], [0, boy]], dilim));
  else {
    const alt = acik === 'iki' ? y0 : taban, ince = y => Math.max(.001, yaricap(y) - et), icte = [...n].reverse().filter(([, y]) => y > alt && y < y1).map(([, y]) => [ince(y), y]);
    icler.push(torna(THREE, yay(yaricap(y1) - et / 2, y1, 0, Math.PI), dilim), torna(THREE, [[ince(y1), y1], ...icte, [ince(alt), alt]], dilim));
    icler.push(acik === 'iki' ? torna(THREE, yay(yaricap(y0) - et / 2, y0, Math.PI, 2 * Math.PI), dilim) : torna(THREE, [[ince(alt), alt], [0, alt]], dilim));
  }
  if (uv) { const p = D.attributes.position, u = D.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, ...uv(p.getX(i) / (cap / 2), p.getY(i) / boy)); }
  const g = new THREE.Group(), a = new THREE.Mesh(D, dis), b = new THREE.Mesh(mergeGeometries(icler), ic || dis); a.name = 'dis'; b.name = 'ic'; g.add(a, b); return g;
}

const govdeli = (THREE, en, boy, derin, on, yan) => {                   // ön yüzü resimli kutu; resim yüzü kutunun içinde titreşmesin diye kutunun ön yüzü çıkarılır
  const k = new THREE.BoxGeometry(en, boy, derin); k.setIndex([...k.index.array].filter((_, i) => Math.floor(i / 6) !== 4)); k.clearGroups();
  const g = new THREE.Group(), a = new THREE.Mesh(new THREE.PlaneGeometry(en, boy).translate(0, 0, derin / 2), on), b = new THREE.Mesh(k, yan); a.name = 'on'; b.name = 'govde'; g.add(a, b); return g;
};
// Tablo, ayna (yer: 'duvar', arkası z=0'da) ve halı (yer: 'yer', resim yüzü yukarıda)
export function duz(THREE, { en, boy, kalin = .02, yer = 'duvar', on, yan }) {
  const g = govdeli(THREE, en, boy, kalin, on, yan); if (yer === 'duvar') for (const m of g.children) m.geometry.translate(0, boy / 2, kalin / 2); else for (const m of g.children) m.geometry.rotateX(-Math.PI / 2).translate(0, kalin / 2, 0); return g;
}
export function kutu(THREE, { en, boy, derin, on, yan }) { const g = govdeli(THREE, en, boy, derin, on, yan); for (const m of g.children) m.geometry.translate(0, boy / 2, 0); return g; }

// Yuvarlak halı: yerde duran ince disk. Resim ya da doku yukarıdan düz iner
export function yuvarlakDuz(THREE, { cap, kalin = .01, on, yan, dilim = 96 }) {
  const R = cap / 2;
  const ust = new THREE.CircleGeometry(R, dilim).rotateX(-Math.PI / 2).translate(0, kalin, 0);
  const alt = new THREE.CircleGeometry(R, dilim).rotateX(Math.PI / 2);
  const kenar = new THREE.CylinderGeometry(R, R, kalin, dilim, 1, true).translate(0, kalin / 2, 0);
  const g = new THREE.Group();
  const a = new THREE.Mesh(ust, on);
  const b = new THREE.Mesh(mergeGeometries([alt, kenar]), yan);
  a.name = 'on';
  b.name = 'govde';
  g.add(a, b);
  return g;
}

// İç içe örgü halkalarından yuvarlak halı. Her halka hafif kabarık; dokunun bir tekrarı "tekrar" [boyu, halkanın eni] metredir
export function halkaliDuz(THREE, { cap, kalin = .01, on, yan, tekrar, dilim = 96 }) {
  const R = cap / 2;
  const sayi = Math.max(2, Math.round(R / tekrar[1]));
  const w = R / sayi;
  const CUKUR = kalin * .35;
  const sirt = [0, .25, .5, .75, 1].map(f => [f, kalin - CUKUR * (1 - Math.sin(Math.PI * f))]);
  const uc = [[0, kalin - CUKUR], [.25, kalin - CUKUR * .3], [.5, kalin], [.78, kalin * .86], [.95, kalin * .55], [1, kalin * .3], [.97, 0]];      // en dıştaki halka yere iner
  const p = [];
  const n = [];
  const u = [];
  const sira = [];
  for (let h = 0; h < sayi; h++) {
    const kesit = (h === sayi - 1 ? uc : sirt).map(([f, y]) => [(h + f) * w, y]);
    const ilk = p.length / 3;
    const tur = Math.max(1, Math.round(2 * Math.PI * (h + .5) * w / tekrar[0]));
    for (let i = 0; i <= dilim; i++) {
      const a = i / dilim * 2 * Math.PI;
      const c = Math.cos(a);
      const s = Math.sin(a);
      kesit.forEach(([r, y], j) => {
        const [r0, y0] = kesit[Math.max(0, j - 1)];
        const [r1, y1] = kesit[Math.min(kesit.length - 1, j + 1)];
        const l = Math.hypot(r1 - r0, y1 - y0);
        const nr = -(y1 - y0) / l;
        p.push(r * c, y, -r * s);
        n.push(nr * c, (r1 - r0) / l, -nr * s);
        u.push(i / dilim * tur + h * .37, j / (kesit.length - 1));
      });
    }
    const m = kesit.length;
    for (let i = 0; i < dilim; i++) {
      for (let j = 0; j < m - 1; j++) {
        const k = ilk + i * m + j;
        if (h > 0 || j > 0) sira.push(k, k + 1, k + m);              // ortadaki halkanın iç kenarı bir noktadır
        sira.push(k + 1, k + m + 1, k + m);
      }
    }
  }
  const ust = new THREE.BufferGeometry();
  ust.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  ust.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  ust.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  ust.setIndex(sira);
  const g = new THREE.Group();
  const a = new THREE.Mesh(ust, on);
  const b = new THREE.Mesh(new THREE.CircleGeometry(R * .99, dilim).rotateX(Math.PI / 2), yan);
  a.name = 'on';
  b.name = 'govde';
  g.add(a, b);
  return g;
}

// Kıyas için A4 kâğıt: herkesin evinde var, yanına gerçeği konabilir
export function a4(THREE) {
  const t = Object.assign(document.createElement('canvas'), { width: 420, height: 594 }), x = t.getContext('2d'); x.fillStyle = '#fdfdfb'; x.fillRect(0, 0, 420, 594); x.strokeStyle = '#1f4e5f'; x.lineWidth = 6; x.strokeRect(3, 3, 414, 588);
  x.fillStyle = '#1f4e5f'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 150px Arial, sans-serif'; x.fillText('A4', 210, 250); x.font = '500 46px Arial, sans-serif'; x.fillText('21 × 29,7 cm', 210, 385);
  const d = new THREE.CanvasTexture(t); d.colorSpace = THREE.SRGBColorSpace; const yuz = new THREE.MeshStandardMaterial({ name: 'a4', map: d, roughness: .9, metalness: 0 }), kenar = new THREE.MeshStandardMaterial({ name: 'a4_kenar', color: '#e9e7e0', roughness: .9, metalness: 0 });
  const k = new THREE.BoxGeometry(A4.en, A4.boy, A4.kalin); k.setIndex([...k.index.array].filter((_, i) => Math.floor(i / 6) < 4)); k.clearGroups();
  const on = new THREE.PlaneGeometry(A4.en, A4.boy).translate(0, 0, A4.kalin / 2), arka = new THREE.PlaneGeometry(A4.en, A4.boy).rotateY(Math.PI).translate(0, 0, -A4.kalin / 2), g = new THREE.Group();
  for (const [ad, geo, mal] of [['a4_yuz', mergeGeometries([on, arka]), yuz], ['a4_kalinlik', k, kenar]]) { geo.translate(0, A4.boy / 2, 0); const m = new THREE.Mesh(geo, mal); m.name = ad; g.add(m); }
  return g;
}

// Android dosyasında ek parça ürünün içinde noktaya büzülmüş bekler: ölçüye, yerleşime ve gölgeye katılmaz. Sayfa onu "yer"e koyup 1'e açar
export const BUZUK = 1e-4;
export function ek(g, ad, yer, { acik = false } = {}) { g.name = ad; g.userData = { yer }; if (acik) g.position.set(...yer); else { g.position.set(0, .01, 0); g.scale.setScalar(BUZUK); } return g; }
