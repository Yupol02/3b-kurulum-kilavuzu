// Ürün dosyasının kuralları: türler, ölçü alanları, denetim ve mağaza dizini. three kullanmaz.
// Dosyadaki ölçüler mm, ekrana yazılanlar cm.
import { RENKLER } from './cekirdek.js';

export const SURUM = 1;
export const ROLLER = ['yan', 'dikme', 'raf', 'alt', 'ust', 'arkalik', 'baza', 'kapak', 'minder'];
export const BAG_TIPLERI = ['kavela', 'mil', 'kilit', 'vida', 'civi', 'pim', 'mentese', 'kulp', 'ayak', 'ayakVidasi'];
export const DURUSLAR = ['yatik', 'sirt', 'yuz', 'arka', 'dik'];
export const KODLAR = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/* ==================== Türler ==================== */

// alan: ürün dosyasındaki ad · yazi: kutunun üstünde yazan · ipucu: nereden ölçülür · enAz, enCok: mm
const alan = (ad, yazi, enAz, enCok, ipucu = '') => ({ alan: ad, yazi, ipucu, enAz, enCok });

const EN_IPUCU = 'Soldan sağa, en dıştan';
const BOY_IPUCU = 'Yerden en üste, ayak dahil';
const DERIN_IPUCU = 'Kapak dahil, kulp hariç';
const CAP_IPUCU = 'En geniş yerinden';

// aile: "mobilya" kurulur, "basit" kurulmaz · bicim: sablon.ad için ilk seçenek · yer: ürün nereye konur (zemin, masa, duvar)
export const TURLER = {
  kitaplik: {
    ad: 'Kitaplık', aile: 'mobilya', bicim: 'govde', grup: 'Mobilya', yer: 'zemin',
    alanlar: [alan('en', 'Genişlik', 200, 2800, EN_IPUCU), alan('boy', 'Yükseklik', 300, 2600, BOY_IPUCU), alan('derin', 'Derinlik', 150, 700, DERIN_IPUCU)],
  },
  tv: {
    ad: 'TV ünitesi', aile: 'mobilya', bicim: 'govde', grup: 'Mobilya', yer: 'zemin',
    alanlar: [alan('en', 'Genişlik', 600, 2800, EN_IPUCU), alan('boy', 'Yükseklik', 200, 2200, BOY_IPUCU), alan('derin', 'Derinlik', 200, 700, DERIN_IPUCU)],
  },
  ayakkabilik: {
    ad: 'Ayakkabılık', aile: 'mobilya', bicim: 'govde', grup: 'Mobilya', yer: 'zemin',
    alanlar: [alan('en', 'Genişlik', 300, 2400, EN_IPUCU), alan('boy', 'Yükseklik', 300, 2400, BOY_IPUCU), alan('derin', 'Derinlik', 150, 600, DERIN_IPUCU)],
  },
  dolap: {
    ad: 'Dolap', aile: 'mobilya', bicim: 'govde', grup: 'Mobilya', yer: 'zemin',
    alanlar: [alan('en', 'Genişlik', 300, 2800, EN_IPUCU), alan('boy', 'Yükseklik', 400, 2600, BOY_IPUCU), alan('derin', 'Derinlik', 250, 800, DERIN_IPUCU)],
  },
  vazo: {
    ad: 'Vazo', aile: 'basit', bicim: 'yuvarlak', grup: 'Vazo ve saksı', yer: 'masa',
    alanlar: [alan('boy', 'Yükseklik', 50, 1500), alan('cap', 'Çap', 30, 800, CAP_IPUCU)],
  },
  kase: {
    ad: 'Kâse', aile: 'basit', bicim: 'yuvarlak', grup: 'Mutfak ve sofra', yer: 'masa',
    alanlar: [alan('boy', 'Yükseklik', 20, 500), alan('cap', 'Çap', 50, 800, CAP_IPUCU)],
  },
  saksi: {
    ad: 'Saksı', aile: 'basit', bicim: 'yuvarlak', grup: 'Vazo ve saksı', yer: 'zemin',
    alanlar: [alan('boy', 'Yükseklik', 50, 1500), alan('cap', 'Çap', 50, 1200, CAP_IPUCU)],
  },
  abajur: {
    ad: 'Abajur', aile: 'basit', bicim: 'abajur', grup: 'Aydınlatma', yer: 'masa',
    alanlar: [alan('boy', 'Toplam yükseklik', 100, 2000, 'Ayağın altından şapkanın üstüne'), alan('cap', 'Şapkanın alt çapı', 80, 1000), alan('ustCap', 'Şapkanın üst çapı', 40, 1000)],
  },
  tablo: {
    ad: 'Tablo', aile: 'basit', bicim: 'duz', grup: 'Duvar', yer: 'duvar',
    alanlar: [alan('en', 'Genişlik', 50, 3000, 'Çerçeve dahil'), alan('boy', 'Yükseklik', 50, 3000, 'Çerçeve dahil')],
  },
  hali: {
    ad: 'Halı', aile: 'basit', bicim: 'duz', grup: 'Halı', yer: 'zemin',
    alanlar: [alan('en', 'En', 300, 5000, 'Kısa kenar'), alan('boy', 'Boy', 300, 6000, 'Uzun kenar')],
    // Aynı türün ikinci biçimi: başka ölçü sorulur
    diger: { ad: 'Yuvarlak halı', bicim: 'yuvarlakDuz', alanlar: [alan('cap', 'Çap', 300, 5000)] },
  },
  kutu: {
    ad: 'Kutu biçimli ürün', aile: 'basit', bicim: 'kutu', grup: 'Düzenleme', yer: 'zemin',
    alanlar: [alan('en', 'Genişlik', 20, 3000), alan('boy', 'Yükseklik', 20, 3000), alan('derin', 'Derinlik', 20, 3000)],
  },
};

// Hangi türde hangi şablon kullanılabilir. "ozel": elle hazırlanmış örnekler
const BASIT_SABLONLAR = {
  vazo: ['yuvarlak', 'ozel'],
  kase: ['yuvarlak'],
  saksi: ['yuvarlak'],
  abajur: ['abajur', 'yuvarlak'],
  tablo: ['duz'],
  hali: ['duz', 'yuvarlakDuz'],
  kutu: ['kutu'],
};
export const sablonlar = tur => BASIT_SABLONLAR[tur] || ['govde', 'ozel'];
export const mobilyaMi = urun => TURLER[urun.tur]?.aile === 'mobilya';

// Ürünün sorulan ölçüleri: yuvarlak halıda çap, düz halıda en ve boy. Fotoğraflı abajurda şapkanın üst çapı fotoğraftan okunur, sorulmaz
export function olcuAlanlari(urun) {
  const t = TURLER[urun.tur];
  if (urun.tur === 'abajur' && urun.sablon?.ad === 'yuvarlak') return [t.alanlar[0], alan('cap', 'Çap', 80, 1000, CAP_IPUCU)];
  return t.diger && urun.sablon?.ad === t.diger.bicim ? t.diger.alanlar : t.alanlar;
}

/* ==================== Ölçü yazısı ==================== */

export const cm = mm => String(Math.round(mm) / 10).replace('.', ',');

// Kutuya yazılan santim → mm. "28,5", "28.5" ve "28,5 cm" aynıdır; okunamazsa NaN
export function cmOku(yazi) {
  const m = /^\s*(\d{1,4})(?:[.,](\d{1,2}))?\s*(?:cm|santim)?\.?\s*$/i.exec(yazi ?? '');
  return m ? Math.round(Number(`${m[1]}.${m[2] || 0}`) * 10) : NaN;
}

/* ==================== Kısa ad ==================== */

const HARF = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

// "İki Kapaklı TV Ünitesi" → "iki-kapakli-tv-unitesi". Adreste ve dosya adında kullanılır
export function kodYap(ad) {
  const sade = String(ad).toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g, h => HARF[h]).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return sade.replace(/[^a-z0-9]+/g, '-').slice(0, 40).replace(/^-+|-+$/g, '') || 'urun';
}

export function olcuYazisi(urun, i = 0) {
  const o = urun.olculer[i];
  if (urun.tur === 'hali' && o.cap) return `Çap ${cm(o.cap)} cm`;
  if (o.cap) return `Boy ${cm(o.boy)} cm, çap ${cm(o.cap)} cm`;
  const sira = [o.en, o.boy, o.derin].filter(v => v !== undefined);
  return sira.map(cm).join(' × ') + ' cm';
}

/* ==================== Denetim ==================== */

const sayiMi = v => typeof v === 'number' && Number.isFinite(v);
const ucluMu = v => Array.isArray(v) && v.length === 3 && v.every(sayiMi);
const eksenMi = v => ucluMu(v) && v.filter(k => k === 0).length === 2 && v.some(k => Math.abs(k) === 1);
const PAY = 2;                                   // mm: parçaların toplamı ile yazılan ölçü arasında kabul edilen fark

// Satıcıya gösterilecek hata metinleri. Boş dizi: dosya kullanılabilir. Kurulum sırasının doğruluğuna denetim.js bakar
export function dogrula(urun) {
  const h = [];
  if (!urun || typeof urun !== 'object') return ['Ürün dosyası okunamadı.'];
  if (urun.surum !== SURUM) h.push('Ürün dosyası başka bir sürümle hazırlanmış.');
  if (!KODLAR.test(urun.kod || '') || urun.kod.length > 40) h.push('Ürünün kısa adı yalnız küçük harf, rakam ve tire içerebilir.');
  if (typeof urun.ad !== 'string' || !urun.ad.trim()) h.push('Ürünün adını yazın.');
  else if (urun.ad.length > 70) h.push('Ürünün adı en çok 70 harf olabilir.');
  if (typeof urun.grup !== 'string' || !urun.grup.trim()) h.push('Ürünün hangi grupta duracağını seçin.');
  if (!TURLER[urun.tur]) return [...h, 'Ürünün türünü seçin.'];

  if (!urun.sablon || !sablonlar(urun.tur).includes(urun.sablon.ad)) h.push('Ürünün biçimi türüne uymuyor.');
  if (urun.olcuNotu !== undefined && (typeof urun.olcuNotu !== 'string' || urun.olcuNotu.length > 80)) h.push('Ölçünün yanındaki not en çok 80 harf olabilir.');
  if (urun.renk !== undefined && !RENKLER[urun.renk]) h.push('Bu renk listede yok.');
  if (urun.onay !== null && urun.onay !== undefined && Number.isNaN(Date.parse(urun.onay))) h.push('Onay tarihi okunamadı.');
  h.push(...olculeriDenetle(urun));

  const diziler = ['parcalar', 'baglar', 'adimlar'].filter(k => !Array.isArray(urun[k]));
  if (diziler.length) return [...h, 'Ürün dosyası eksik: ' + diziler.join(', ')];
  if (mobilyaMi(urun)) h.push(...mobilyayiDenetle(urun));
  else if (urun.parcalar.length || urun.baglar.length || urun.adimlar.length) h.push('Bu tür ürünün kurulumu olmaz.');
  return h;
}

function olculeriDenetle(urun) {
  const h = [];
  if (!Array.isArray(urun.olculer) || !urun.olculer.length) return ['En az bir ölçü yazın.'];
  const alanlar = olcuAlanlari(urun);
  const adlar = new Set();
  for (const o of urun.olculer) {
    const cok = urun.olculer.length > 1;
    const on = cok ? `${o.ad || 'Adsız ölçü'}: ` : '';
    if (cok && !o.ad) h.push('Birden çok ölçü varsa her birine ad verin.');
    if (o.ad && adlar.has(o.ad)) h.push(`${on}aynı adda iki ölçü var.`);
    adlar.add(o.ad);
    for (const a of alanlar) {
      const v = o[a.alan];
      if (!sayiMi(v)) h.push(`${on}${a.yazi} yazılmamış.`);
      else if (v < a.enAz || v > a.enCok) h.push(`${on}${a.yazi} ${cm(v)} cm yazılmış; ${cm(a.enAz)} ile ${cm(a.enCok)} cm arasında olmalı.`);
    }
    if (o.ustCap > o.cap) h.push(`${on}Şapkanın üst çapı alt çapından büyük olamaz.`);
  }
  return h;
}

function mobilyayiDenetle(urun) {
  const h = [];
  const { parcalar, baglar, adimlar } = urun;
  if (!parcalar.length) return ['Ürünün parçaları yazılmamış.'];
  if (!adimlar.length) h.push('Kurulum adımları yazılmamış.');

  const tekrar = dizi => [...new Set(dizi.filter((v, i) => dizi.indexOf(v) !== i))];
  for (const id of tekrar([...parcalar, ...baglar].map(p => p.id))) h.push(`Aynı kodla iki parça var: ${id}`);

  const paneller = new Map(parcalar.map(p => [p.id, p]));
  const baglantilar = new Map(baglar.map(b => [b.id, b]));
  const adi = id => paneller.get(id)?.ad || id;

  for (const p of parcalar) {
    const ad = p.ad || p.id;
    if (!p.ad) h.push(`${p.id}: parçanın adı yok.`);
    if (!ROLLER.includes(p.rol)) h.push(`${ad}: parçanın görevi bilinmiyor.`);
    if (!ucluMu(p.b) || p.b.some(v => v <= 0)) h.push(`${ad}: ölçüsü eksik.`);
    if (!ucluMu(p.c)) h.push(`${ad}: yeri yazılmamış.`);
    if (p.rol !== 'minder' && ![0, 1, 2].includes(p.damar)) h.push(`${ad}: damar yönü yazılmamış.`);
  }

  for (const b of baglar) {
    if (!BAG_TIPLERI.includes(b.tip)) h.push(`${b.id}: bilinmeyen bağlantı parçası.`);
    if (!paneller.has(b.a)) h.push(`${b.id}: takılacağı parça yok.`);
    if (b.b !== null && !paneller.has(b.b)) h.push(`${b.id}: bağlayacağı parça yok.`);
    if (b.a === b.b) h.push(`${b.id}: ${adi(b.a)} kendisine bağlanamaz.`);
    if (!ucluMu(b.n)) h.push(`${b.id}: yeri yazılmamış.`);
    if (!eksenMi(b.yon)) h.push(`${b.id}: yönü yazılmamış.`);
    if (b.tip === 'kavela' && !(b.gomme > 0 && b.gomme < 30)) h.push(`${b.id}: kavelanın ne kadar gömüleceği yazılmamış.`);
    if (['kilit', 'mentese'].includes(b.tip) && !eksenMi(b.kenar)) h.push(`${b.id}: hangi kenara bakacağı yazılmamış.`);
  }

  adimlar.forEach((a, i) => {
    const on = `${i + 1}. adım: `;
    if (typeof a.cumle !== 'string' || !a.cumle.trim()) h.push(on + 'ne yapılacağını yazın.');
    if (!DURUSLAR.includes(a.durus)) h.push(on + 'ürünün nasıl duracağı seçilmemiş.');
    for (const id of [...(a.getir || []), ...(a.tak || [])]) if (!paneller.has(id)) h.push(`${on}${id} adında bir parça yok.`);
    for (const id of a.bag || []) if (!baglantilar.has(id)) h.push(`${on}${id} adında bir bağlantı parçası yok.`);
  });
  if (!urun.bitis) h.push('Kurulum bitince okunacak cümleyi yazın.');
  if (!h.length) h.push(...disOlcuyuDenetle(urun));
  return h;
}

// Parçaların dıştan dışa ölçüsü ilk ölçüyle aynı olmalı. Minder sayılmaz; ayak ve baza yüzünden alttan boşluk olabilir
function disOlcuyuDenetle({ parcalar, olculer }) {
  const govde = parcalar.filter(p => p.rol !== 'minder');
  const kenar = (i, yon) => Math.max(...govde.map(p => yon * p.c[i] + p.b[i] / 2));
  const bulunan = { en: kenar(0, 1) + kenar(0, -1), boy: kenar(1, 1), derin: kenar(2, 1) + kenar(2, -1) };
  const adlar = { en: 'genişliği', boy: 'yüksekliği', derin: 'derinliği' };
  return Object.keys(bulunan)
    .filter(k => Math.abs(bulunan[k] - olculer[0][k]) > PAY)
    .map(k => `Parçaların toplam ${adlar[k]} ${cm(bulunan[k])} cm çıkıyor, ${cm(olculer[0][k])} cm yazılmış.`);
}

/* ==================== Mağaza dizini ==================== */

// Bir ürün için üretilen dosyaların adları. Üretim, sınama ve sayfalar aynı adları buradan alır
export function dosyaAdlari(urun) {
  const olculer = urun.olculer.map((_, i) => ({ glb: `urun-${i}.glb`, usdz: `urun-${i}.usdz`, usdzA4: `urun-${i}-a4.usdz` }));
  const adlar = { resim: 'resim.jpg', olculer };
  if (mobilyaMi(urun)) adlar.kurulum = { glb: 'adimlar.glb', usdz: 'kurulum.usdz' };
  return adlar;
}

// Sitenin ve uygulamanın okuduğu urunler.json. Yollar dosyanın kendi yerine göredir
export function dizin(magaza, urunler) {
  const gruplar = [];
  for (const u of urunler) {
    const g = gruplar.find(x => x.ad === u.grup);
    if (g) g.urunler.push(u.kod);
    else gruplar.push({ ad: u.grup, urunler: [u.kod] });
  }
  const satir = u => {
    const adlar = dosyaAdlari(u);
    const yol = ad => `${u.kod}/${ad}`;
    const s = { ad: u.ad, tur: u.tur, yer: TURLER[u.tur].yer, resim: yol(adlar.resim) };
    s.olculer = u.olculer.map((o, i) => ({
      ad: o.ad || 'Standart',
      yazi: olcuYazisi(u, i),
      glb: yol(adlar.olculer[i].glb),
      usdz: yol(adlar.olculer[i].usdz),
      usdzA4: yol(adlar.olculer[i].usdzA4),
    }));
    if (u.olcuNotu) s.olcuNotu = u.olcuNotu;
    if (adlar.kurulum) {
      s.kurulum = { adimlar: u.adimlar.map(a => a.cumle), bitis: u.bitis, glb: yol(adlar.kurulum.glb), usdz: yol(adlar.kurulum.usdz) };
    }
    return s;
  };
  return {
    surum: SURUM,
    magaza: { kod: magaza.kod, ad: magaza.ad, not: magaza.not || '' },
    gruplar,
    urunler: Object.fromEntries(urunler.map(u => [u.kod, satir(u)])),
  };
}
