// Sipariş, alıcı listesi ve proje adresin # işaretinden sonrasında durur; sunucuya gitmez, kişi bilgisi taşımaz.
// Biçim: #<tip><sürüm>_<oda>.<ürün>~<ölçü>~<adet>.<ürün>_<oda>…   Örnek: #s1_-.vazo.saksi~2~3
// Yalnız harf, rakam ve - _ . ~ kullanılır: mesaj uygulamaları bağlantıyı ortasından kesmesin.

export const ODALAR = ['Salon', 'Yatak odası', 'Mutfak', 'Antre', 'Çocuk odası', 'Çalışma odası', 'Banyo', 'Balkon', 'Toplantı odası', 'Bekleme alanı', 'Ofis', 'Lobi'];
export const SINIR = { oda: 12, urun: 60, adet: 99, ad: 24 };

const TIP = { siparis: 's', liste: 'l', proje: 'p' };
const TIP_ADI = Object.fromEntries(Object.entries(TIP).map(([ad, harf]) => [harf, ad]));
const KOD = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const tamSayi = (v, en, encok, yoksa) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= en && n <= encok ? n : yoksa;
};

function adYaz(ad) {
  if (!ad) return '-';
  const hazir = ODALAR.indexOf(ad);
  if (hazir >= 0) return String(hazir);
  const baytlar = new TextEncoder().encode([...ad.trim()].slice(0, SINIR.ad).join(''));
  return 'x' + btoa(String.fromCharCode(...baytlar)).replaceAll('+', '-').replaceAll('/', '~').replaceAll('=', '');
}

function adOku(yazi) {
  if (yazi === '-') return '';
  if (/^\d+$/.test(yazi)) return ODALAR[Number(yazi)] ?? '';
  if (!yazi.startsWith('x')) return '';
  try {
    const ham = atob(yazi.slice(1).replaceAll('-', '+').replaceAll('~', '/'));
    const ad = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(ham, h => h.charCodeAt(0)));
    return [...ad].slice(0, SINIR.ad).join('');
  } catch {
    return '';
  }
}

function urunYaz({ kod, olcu = 0, adet = 1 }) {
  if (adet > 1) return `${kod}~${olcu}~${adet}`;
  return olcu > 0 ? `${kod}~${olcu}` : kod;
}

function urunOku(yazi) {
  const [kod, olcu, adet] = yazi.split('~');
  if (!KOD.test(kod)) return null;
  return { kod, olcu: tamSayi(olcu ?? 0, 0, 99, 0), adet: tamSayi(adet ?? 1, 1, SINIR.adet, 1) };
}

export function listeYaz({ tip, odalar }) {
  if (!TIP[tip]) throw new Error('Bilinmeyen liste türü: ' + tip);
  const bolumler = odalar.filter(o => o.urunler.length || tip === 'proje').map(o => [adYaz(o.ad), ...o.urunler.map(urunYaz)].join('.'));
  return `#${TIP[tip]}1_${bolumler.join('_')}`;
}

/* Bozuk ya da yarım bağlantı null döner; içindeki tek bozuk ürün bütün listeyi düşürmez. */
export function listeOku(hash) {
  const m = /^#?([slp])1_(.*)$/.exec(hash || '');
  if (!m) return null;
  let kalan = SINIR.urun;
  const odalar = m[2].split('_').filter(Boolean).slice(0, SINIR.oda).map(bolum => {
    const [ad, ...urunler] = bolum.split('.');
    const okunan = urunler.map(urunOku).filter(Boolean).slice(0, kalan);
    kalan -= okunan.length;
    return { ad: adOku(ad), urunler: okunan };
  });
  return odalar.length ? { tip: TIP_ADI[m[1]], odalar } : null;
}

export const bosListe = (tip, ad = '') => ({ tip, odalar: [{ ad, urunler: [] }] });
export const urunSayisi = liste => liste.odalar.reduce((t, o) => t + o.urunler.reduce((s, u) => s + u.adet, 0), 0);

/* Aynı ürünün aynı ölçüsü ikinci kez eklenince adedi artar. Yeni liste döner, eskisi değişmez. */
export function urunEkle(liste, kod, olcu = 0, oda = 0) {
  if (!KOD.test(kod)) throw new Error('Ürün kodu uygun değil: ' + kod);
  const yeni = structuredClone(liste);
  const yer = yeni.odalar[oda].urunler;
  const var_ = yer.find(u => u.kod === kod && u.olcu === olcu);
  if (var_) var_.adet = Math.min(SINIR.adet, var_.adet + 1);
  else if (yeni.odalar.reduce((t, o) => t + o.urunler.length, 0) < SINIR.urun) yer.push({ kod, olcu, adet: 1 });
  return yeni;
}

export function urunCikar(liste, kod, olcu = 0, oda = 0) {
  const yeni = structuredClone(liste);
  yeni.odalar[oda].urunler = yeni.odalar[oda].urunler.filter(u => !(u.kod === kod && u.olcu === olcu));
  return yeni;
}
