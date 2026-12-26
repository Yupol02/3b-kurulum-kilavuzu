// Kurulmayan ürünlerin sahnesi: vazo, kâse, saksı, abajur, tablo, halı, kutu. Ürün dosyasındaki ölçü mm, sahne metre.
import { yuvarlak, duz, kutu, yuvarlakDuz, halkaliDuz } from './bicim.js';
import { vazoSahnesi } from './vazo.js';
import { dokuluMalzeme } from './doku.js';
import { fotoUV } from './profil.js';

const MM = .001;
const DILIM = 96;

// Birkaç noktadan yumuşak kenar çizgisi. profil: [[yükseklik, yarıçap]...], ikisi de 0-1; oran: boy / çap
export function yumusat(THREE, profil, oran, n = 72) {
  const noktalar = profil.map(([t, r]) => new THREE.Vector3(r, t * oran * 2, 0));
  const egri = new THREE.CatmullRomCurve3(noktalar, false, 'centripetal').getSpacedPoints(n);
  const enGenis = Math.max(...egri.map(p => p.x));
  return egri.map(p => [Math.min(1, Math.max(0, p.y / (oran * 2))), p.x / enGenis]);
}

// Tornadan çıkan yüzeyin dokusu: çevrede tam sayıda tekrar (dikiş görünmesin), boyda gerçek uzunluk kadar
function uvSar(geo, cap, tekrar) {
  const p = geo.attributes.position;
  const u = geo.attributes.uv;
  const satir = p.count / (DILIM + 1);
  const yol = [0];
  for (let j = 1; j < satir; j++) {
    const dr = Math.hypot(p.getX(j), p.getZ(j)) - Math.hypot(p.getX(j - 1), p.getZ(j - 1));
    yol.push(yol[j - 1] + Math.hypot(dr, p.getY(j) - p.getY(j - 1)));
  }
  const nu = tekrar ? Math.max(1, Math.round(Math.PI * cap / tekrar[0])) : 1;
  const nv = tekrar ? yol.at(-1) / tekrar[1] : 1;
  for (let i = 0; i < p.count; i++) u.setXY(i, u.getX(i) * nu, yol[i % satir] / yol.at(-1) * nv);
}

// Düz yüzlerde doku gerçek boyunda: her yüz kendi iki ekseninden okunur
function uvDuz(geo, tekrar) {
  if (!tekrar) return;
  const p = geo.attributes.position;
  const n = geo.attributes.normal;
  const u = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const yatay = Math.abs(n.getY(i)) > .7;
    const yandan = Math.abs(n.getX(i)) > .7;
    u.setXY(i, (yandan ? z : x) / tekrar[0], (yatay ? -z : y) / tekrar[1]);
  }
}

function duzRenk(THREE, name, color, roughness = .8) {
  return new THREE.MeshStandardMaterial({ name, color, roughness, metalness: 0 });
}

function fotoMalzemesi(THREE, tuval, name) {
  const d = new THREE.CanvasTexture(tuval);
  d.colorSpace = THREE.SRGBColorSpace;
  d.userData.mimeType = 'image/jpeg';
  d.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ name, map: d, roughness: .75, metalness: 0 });
}

const fotoRengi = (THREE, rgb, k = 1) => new THREE.Color(...rgb.map(v => v / 255)).convertSRGBToLinear().multiplyScalar(k);

/* ==================== Şablonlar ==================== */

// girdi: profil, yumusak, acik ("ust", "iki", "kapali"), doku, renk, icRenk, et (mm) · fotoğraf varsa kenar ve doku oradan gelir
function yuvarlakUrun(THREE, girdi, o, foto) {
  const olcu = { boy: o.boy * MM, cap: o.cap * MM, et: (girdi.et ?? 4) * MM, acik: girdi.acik || 'ust', dilim: DILIM };
  if (girdi.taban) olcu.taban = girdi.taban * MM;
  if (foto) {
    const { profil, renk, kare } = foto.sekil;
    const ic = duzRenk(THREE, 'ic', fotoRengi(THREE, renk, .85), .75);
    const dis = girdi.duzRenk ? duzRenk(THREE, 'dis', fotoRengi(THREE, renk), .75) : fotoMalzemesi(THREE, foto.tuval, 'dis');
    return yuvarlak(THREE, girdi.profil || profil, { ...olcu, dis, ic, uv: girdi.duzRenk ? null : fotoUV(kare) });
  }
  const profil = girdi.yumusak ? yumusat(THREE, girdi.profil, o.boy / o.cap) : girdi.profil;
  const { mal, tekrar } = dokuluMalzeme(THREE, girdi.doku || 'duz', girdi.renk);
  const g = yuvarlak(THREE, profil, { ...olcu, dis: mal, ic: girdi.icRenk ? duzRenk(THREE, 'ic', girdi.icRenk, mal.roughness) : mal });
  uvSar(g.children[0].geometry, olcu.cap, tekrar);
  return g;
}

const lathe = (THREE, noktalar, dilim) => new THREE.LatheGeometry(noktalar.map(([r, y]) => new THREE.Vector2(r, y)), dilim);

// Masa lambası: seramik gövde ve kumaş şapka. girdi: sapkaPay (şapkanın boydaki payı), doku, renk,
// govde: { profil, yumusak, doku, renk, capPay (şapkanın alt çapına göre) } ya da null (yalnız şapka)
function abajur(THREE, girdi, o) {
  const g = new THREE.Group();
  const boy = o.boy * MM;
  const R = o.cap * MM / 2;
  const r = o.ustCap * MM / 2;
  const sapkaBoy = girdi.govde ? boy * (girdi.sapkaPay ?? .45) : boy;
  const alt = boy - sapkaBoy;
  const SERIT = .0008;                                                  // şapkanın iki ucundaki kumaş şeridin kalınlığı
  const kumas = dokuluMalzeme(THREE, girdi.doku || 'keten', girdi.renk, { emissive: '#2a2114' });      // ışık kumaştan biraz geçer
  const ekle = (ad, geo, mal) => {
    const m = new THREE.Mesh(geo, mal);
    m.name = ad;
    g.add(m);
  };
  // Tornadan çıkan iki yüzü (dış, iç) lambanın düz parça listesine katar; yer köşelere yazılır, iç içe düğüm kalmaz
  const dagit = (ad, parca, y) => {
    for (const m of [...parca.children]) ekle(`${ad}_${m.name}`, m.geometry.translate(0, y, 0), m.material);
  };

  const sapka = yuvarlak(THREE, [[0, 1], [.25, 1 - (1 - r / R) * .25], [.5, 1 - (1 - r / R) * .5], [.75, 1 - (1 - r / R) * .75], [1, r / R]], {
    boy: sapkaBoy, cap: 2 * (R - SERIT), et: .0016, acik: 'iki', dilim: DILIM, dis: kumas.mal, ic: duzRenk(THREE, 'sapka_ici', '#f3ecdf', .9),
  });
  uvSar(sapka.children[0].geometry, 2 * R, kumas.tekrar);
  dagit('sapka', sapka, alt);

  const yaricap = y => R + (r - R) * y / sapkaBoy;
  const serit = kumas.mal.clone();
  serit.name = 'serit';
  serit.color.set('#e9e2d5');
  for (const [ad, y0, y1] of [['serit_alt', 0, .009], ['serit_ust', sapkaBoy - .009, sapkaBoy]]) {
    const s = lathe(THREE, [[yaricap(y0) - SERIT, y0], [yaricap(y0), y0 + .0004], [yaricap(y1), y1 - .0004], [yaricap(y1) - SERIT, y1]], DILIM);
    uvSar(s, 2 * R, kumas.tekrar);
    ekle(ad, s.translate(0, alt, 0), serit);
  }

  const metal = new THREE.MeshStandardMaterial({ name: 'metal', color: '#b79a67', roughness: .35, metalness: 1 });
  const telY = boy - .022;                                              // şapkayı taşıyan halka ve üç tel
  ekle('halka', new THREE.CylinderGeometry(.021, .021, .003, 24).translate(0, telY, 0), metal);
  for (let i = 0; i < 3; i++) {
    const uz = yaricap(sapkaBoy - .022) - .001;
    ekle('tel_' + i, new THREE.CylinderGeometry(.0014, .0014, uz, 6).rotateZ(Math.PI / 2).translate(uz / 2, telY, 0).rotateY(i * 2 * Math.PI / 3 + .4), metal);
  }
  if (!girdi.govde) return g;

  const b = girdi.govde;
  const gCap = R * 2 * (b.capPay ?? .5);
  const gBoy = alt + sapkaBoy * .06;                                    // boynu şapkanın içinde kalır
  const seramik = dokuluMalzeme(THREE, b.doku || 'seramik', b.renk);
  const profil = b.yumusak ? yumusat(THREE, b.profil, gBoy / gCap) : b.profil;
  const govde = yuvarlak(THREE, profil, { boy: gBoy, cap: gCap, acik: 'kapali', dilim: DILIM, dis: seramik.mal });
  uvSar(govde.children[0].geometry, gCap, seramik.tekrar);
  dagit('govde', govde, 0);

  const duy = telY - gBoy - .075;
  ekle('boyun', new THREE.CylinderGeometry(.008, .011, .02, 24).translate(0, gBoy + .01, 0), metal);
  ekle('duy', new THREE.CylinderGeometry(.017, .017, Math.max(.03, duy * .55), 24).translate(0, gBoy + .02 + Math.max(.03, duy * .55) / 2, 0), metal);
  const ampul = lathe(THREE, [[.012, 0], [.014, .014], [.025, .034], [.029, .05], [.025, .067], [.013, .077], [0, .079]], 24);
  ekle('ampul', ampul.translate(0, gBoy + .02 + Math.max(.03, duy * .55), 0), new THREE.MeshStandardMaterial({ name: 'ampul', color: '#fbf7ee', emissive: '#fff1d6', emissiveIntensity: .35, roughness: .3, metalness: 0 }));
  ekle('ayar', new THREE.CylinderGeometry(.0025, .0025, telY - gBoy, 8).translate(0, (telY + gBoy) / 2, 0), metal);
  return g;
}

// Resmi ya da dokusu üst / ön yüzde duran ürünler. girdi: doku, renk, kenarRenk, kalin (mm)
function yuzMalzemeleri(THREE, girdi, foto) {
  if (foto) return { on: fotoMalzemesi(THREE, foto.tuval, 'on'), yan: duzRenk(THREE, 'yan', girdi.kenarRenk || '#8d7a63', .75), tekrar: null };
  const { mal, tekrar } = dokuluMalzeme(THREE, girdi.doku || 'duz', girdi.renk);
  return { on: mal, yan: girdi.kenarRenk ? duzRenk(THREE, 'yan', girdi.kenarRenk) : mal, tekrar };
}

function duzUrun(THREE, girdi, o, foto, yer) {
  const { on, yan, tekrar } = yuzMalzemeleri(THREE, girdi, foto);
  const g = duz(THREE, { en: o.en * MM, boy: o.boy * MM, kalin: (girdi.kalin ?? (yer === 'yer' ? 10 : 20)) * MM, yer, on, yan });
  if (!foto) for (const m of g.children) uvDuz(m.geometry, tekrar);
  return g;
}

function yuvarlakHali(THREE, girdi, o, foto) {
  const { on, yan, tekrar } = yuzMalzemeleri(THREE, girdi, foto);
  const ayar = { cap: o.cap * MM, kalin: (girdi.kalin ?? 10) * MM, on, yan, dilim: DILIM };
  if (!foto && girdi.doku === 'jut') return halkaliDuz(THREE, { ...ayar, tekrar, yan: duzRenk(THREE, 'alt', '#7d6440', .95) });
  const g = yuvarlakDuz(THREE, ayar);
  if (!foto) for (const m of g.children) uvDuz(m.geometry, tekrar);
  return g;
}

function kutuUrun(THREE, girdi, o, foto) {
  const { on, yan, tekrar } = yuzMalzemeleri(THREE, girdi, foto);
  if (foto && !girdi.kenarRenk) {                                       // yanlar fotoğrafın sol kenarının renginde
    const [r, g, b] = foto.tuval.getContext('2d').getImageData(4, foto.tuval.height >> 1, 1, 1).data;
    yan.color.copy(fotoRengi(THREE, [r, g, b]));
  }
  const g = kutu(THREE, { en: o.en * MM, boy: o.boy * MM, derin: o.derin * MM, on, yan });
  if (!foto) for (const m of g.children) uvDuz(m.geometry, tekrar);
  return g;
}

const SABLONLAR = {
  yuvarlak: yuvarlakUrun,
  abajur,
  yuvarlakDuz: yuvarlakHali,
  kutu: kutuUrun,
  duz: (THREE, girdi, o, foto, urun) => duzUrun(THREE, girdi, o, foto, urun.tur === 'hali' ? 'yer' : 'duvar'),
};

// foto: { tuval, sekil } (foto.js) ya da null
export function dekorSahnesi(THREE, urun, { olcu = 0, foto = null } = {}) {
  const { ad, girdi = {} } = urun.sablon;
  if (ad === 'ozel' && girdi.motor === 'vazo') return vazoSahnesi(THREE);
  if (!SABLONLAR[ad]) throw new Error('Bilinmeyen biçim: ' + ad);
  const s = new THREE.Scene();
  const g = SABLONLAR[ad](THREE, girdi, urun.olculer[olcu], foto, urun);
  s.name = urun.kod;
  g.name = 'urun';
  s.add(g);
  s.updateMatrixWorld(true);
  return s;
}
