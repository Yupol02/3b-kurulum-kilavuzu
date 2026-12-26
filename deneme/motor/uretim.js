// Ürün dosyasından telefon dosyaları. Tarayıcıda çalışır; satıcının ekranı da üretim hattı da bunu kullanır, sunucu gerekmez.
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { USDZExporter } from '../ucuncu/three/USDZExporter.js';
import { ayakkabilik } from './ayakkabilik.js';
import { kurulum } from './kurulum.js';
import { parcaSahnesi } from './sahne.js';
import { filmPlaniyla, ornekle, klip, KARE } from './film.js';
import { dekorSahnesi } from './dekor.js';
import { a4, ek, A4 } from './bicim.js';
import { fotoOku, kenarBul, fotoRaporu } from './foto.js';
import { glbKucult } from './glb.js';
import { vitrinResmi } from './resim.js';
import { TURLER, mobilyaMi } from './urun.js';

const DOKU = 2048;                               // en büyük doku kenarı, piksel
const A4_ARA = .05;                              // kâğıt ürünün 5 cm sağında durur

// Mobilyanın kurulum hareketini veren işlevler: (THREE, urun, olcu) → U. Anahtar: sablon.ad, "ozel" ise "ozel:" + girdi.motor
export const KURULUMLAR = {
  govde: (THREE, urun) => kurulum(THREE, urun),
  'ozel:ayakkabilik': (THREE, urun) => ayakkabilik(THREE, { renk: urun.renk }),
};

export function kurulumBul(urun) {
  const { ad, girdi } = urun.sablon;
  const anahtar = ad === 'ozel' ? 'ozel:' + girdi.motor : ad;
  if (!KURULUMLAR[anahtar]) throw new Error('Bu ürünün kurulumu hazırlanamıyor: ' + anahtar);
  return KURULUMLAR[anahtar];
}

/* ==================== Dosya yazma ==================== */

export async function glbYaz(sahne, klipler = []) {
  const veri = await new GLTFExporter().parseAsync(sahne, { binary: true, animations: klipler, onlyVisible: false, maxTextureSize: DOKU });
  return new Blob([glbKucult(veri)], { type: 'model/gltf-binary' });
}

export async function usdzYaz(sahne, klipler = []) {
  const veri = await new USDZExporter().parseAsync(sahne, { animations: klipler, animationFrameRate: KARE, onlyVisible: false, maxTextureSize: DOKU });
  return new Blob([veri], { type: 'model/vnd.usdz+zip' });
}

// Ürünün yanına A4 kâğıt koyar. acik: iPhone dosyası, kâğıt görünür; kapalı: Android dosyası, sayfa düğmeyle açar
export function kagitli(sahne, acik) {
  const kutu = new THREE.Box3().setFromObject(sahne);
  const s = sahne.clone(true);
  s.add(ek(a4(THREE), 'kiyas_a4', [kutu.max.x + A4_ARA + A4.en / 2, 0, 0], { acik }));
  s.updateMatrixWorld(true);
  s.traverse(o => o.updateMatrix());
  return s;
}

/* ==================== Kurulum ==================== */

const adimNumaralari = U => [...Array(U.BITIS)].map((_, i) => i + 1);

// iPhone: bütün adımlar tek filmde, hızlandırılmış. bekle: film bitince ürünün durduğu saniye
export function filmKlibi(U, bekle = 2) {
  return filmPlaniyla(U, () => {
    const o = ornekle(U, adimNumaralari(U), { giris: true });
    return { klip: klip(THREE, U, 'kurulum', o, { bekle }), bolum: o.bolum, sure: o.sure };
  });
}

// Android ve uygulama: her adım ayrı klip, gerçek hız ve gerçek tur sayısı
export function adimKlipleri(U) {
  return adimNumaralari(U).map(s => klip(THREE, U, s === U.BITIS ? 'bitis' : `adim-${s}`, ornekle(U, [s]), { hepsi: true }));
}

/* ==================== Ürün ==================== */

// Yuvarlak üründe kenar fotoğraftan okunur; öbürlerinde fotoğraf yalnız yüzeye konur
async function fotoHazirla(urun, kaynak, olcu) {
  if (!kaynak) return null;
  const tuval = await fotoOku(kaynak);
  const sekil = urun.sablon.ad === 'yuvarlak' ? kenarBul(tuval, urun.olculer[olcu].boy) : null;
  return { tuval, sekil };
}

// Ürünün sahnesi. U yalnız mobilyada; rapor yalnız fotoğraflı yuvarlak üründe dolu
export async function urunKur(urun, { foto, olcu = 0 } = {}) {
  if (mobilyaMi(urun)) {
    const U = kurulumBul(urun)(THREE, urun, olcu);
    return { U, sahne: parcaSahnesi(THREE, U, { yalnizGorunen: true }), foto: null, rapor: null };
  }
  const f = await fotoHazirla(urun, foto || urun.foto, olcu);
  const rapor = f?.sekil ? fotoRaporu(f.sekil, urun.olculer[olcu]) : null;
  return { U: null, sahne: dekorSahnesi(THREE, urun, { olcu, foto: f }), foto: f, rapor };
}

export const HEPSI = ['resim', 'glb', 'usdz', 'usdzA4', 'adimlar', 'kurulum'];

// foto: dosya, "data:" adresi ya da sayfa adresi · olcu: urun.olculer içindeki sıra · istenen: yalnız bunlar üretilsin
// → { resim, glb, usdz, usdzA4, adimlar?, kurulum? } hepsi Blob; son ikisi yalnız mobilyada
export async function uret(urun, { foto, olcu = 0, istenen = HEPSI } = {}) {
  const { U, sahne } = await urunKur(urun, { foto, olcu });
  const ister = ad => istenen.includes(ad);
  const cikan = {};
  if (ister('resim')) cikan.resim = await vitrinResmi(sahne, { aile: TURLER[urun.tur].aile, yer: TURLER[urun.tur].yer });
  if (ister('glb')) cikan.glb = await glbYaz(kagitli(sahne, false));
  if (ister('usdz')) cikan.usdz = await usdzYaz(sahne);
  if (ister('usdzA4')) cikan.usdzA4 = await usdzYaz(kagitli(sahne, true));
  if (!U || !(ister('adimlar') || ister('kurulum'))) return cikan;
  const film = parcaSahnesi(THREE, U);
  if (ister('adimlar')) cikan.adimlar = await glbYaz(film, adimKlipleri(U));
  if (ister('kurulum')) cikan.kurulum = await usdzYaz(film, [filmKlibi(U).klip]);
  return cikan;
}
