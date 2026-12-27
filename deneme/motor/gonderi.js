// Satıcının "Gönder" dediğinde yolladığı dosya: yazılır (sayfa) ve okunur (araclar/gelen.mjs). three gerekmez.
// İki tür vardır: "urun" hazır üründür, bakılıp yayınlanır; "farkli" fotoğraf ve ölçüdür, ürünü biz hazırlarız.
import { TURLER, SURUM, cm, dogrula, kodYap, olcuAlanlari } from './urun.js';
import { denetle } from './denetim.js';
import { govdeUrunu } from './sablon-govde.js';
import { EN_COK_CUMLE, EN_COK_NOT } from './sira.js';

export const EN_COK_FOTO = 6;
const EN_COK_ADIM = 30;
const EN_BUYUK_FOTO = 6e6;                       // harf; 1600 noktalık fotoğraf bunun onda biri kadardır
const FOTO = /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/]+=*$/;

/* ==================== Hazırlama ==================== */

const OLCU_ADLARI = { 2: ['Küçük', 'Büyük'], 3: ['Küçük', 'Orta', 'Büyük'] };
const hacim = o => (o.en || o.cap) * (o.boy || o.cap) * (o.derin || 1);

// Satıcı ölçülere ad vermez: küçükten büyüğe sıralanır, üçten çoksa adı kendi ölçüsüdür
export function olculeriAdla(olculer, alanlar) {
  const sirali = [...olculer].sort((a, b) => hacim(a) - hacim(b));
  if (sirali.length === 1) return [{ ad: 'Standart', ...sirali[0] }];
  const adlar = OLCU_ADLARI[sirali.length] || sirali.map(o => alanlar.map(a => cm(o[a.alan])).join(' × '));
  return sirali.map((o, i) => ({ ad: adlar[i], ...o }));
}

// Fotoğraflı, kurulmayan ürün. olculer: mm · foto: "data:" adresi
export function basitUrun({ ad, tur, bicim, olculer, foto, onay = null }) {
  const sablon = { ad: bicim, surum: 1, girdi: {} };
  return {
    surum: SURUM, kod: kodYap(ad), ad: ad.trim(), tur, grup: TURLER[tur].grup,
    olculer: olculeriAdla(olculer, olcuAlanlari({ tur, sablon })), sablon, foto, parcalar: [], baglar: [], adimlar: [], onay,
  };
}

// onay: satıcının "Evet, boyu doğru" dediği an · tarih: dosyanın hazırlandığı an
// inceleme: satıcının "Bizde böyle takılıyor" dediği, bizim denetimin kabul etmediği adımlar: { adim, yon: -1 önce / 1 sonra, komsu, not }
export const urunGonderisi = (urun, { onay, tarih, inceleme = [] }) => JSON.stringify({ kurbak: 1, tip: 'urun', tarih, boyOnayi: onay, inceleme, urun });
export const farkliGonderisi = ({ ad, tur = '', olculer, not = '', fotolar }, { tarih }) =>
  JSON.stringify({ kurbak: 1, tip: 'farkli', tarih, farkli: { ad: ad.trim(), tur, olculer, not: not.trim(), fotolar } });

// WhatsApp ve Android'in paylaşım penceresi .json kabul etmiyor, .txt kabul ediyor
export const gonderiAdi = ad => `kurbak-${kodYap(ad)}.txt`;

/* ==================== Okuma ==================== */

// Dosya dışarıdan gelir: bilinen alanlar tek tek alınır, gerisi atılır; mobilyanın parçaları gelen dosyadan değil şablondan yeniden hesaplanır
const yazi = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n) : '');
const tarihi = v => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null);

function fotoAl(v) {
  if (typeof v !== 'string' || v.length > EN_BUYUK_FOTO || !FOTO.test(v)) throw new Error('Dosyadaki fotoğraf okunamadı.');
  return v;
}

function urunAl(u) {
  if (!u || typeof u !== 'object' || !TURLER[u.tur]) throw new Error('Dosyadaki ürünün türü bilinmiyor.');
  const ad = yazi(u.ad, 70);
  const onay = tarihi(u.onay);
  if (TURLER[u.tur].aile === 'mobilya') {
    if (u.sablon?.ad !== 'govde') throw new Error('Mobilyanın biçimi bilinmiyor.');
    const urun = govdeUrunu({ kod: kodYap(ad), ad, girdi: { ...u.sablon.girdi, tur: u.tur }, onay });
    // Satıcı sırayı ve cümleleri değiştirebilir; parçalar aynı kalmalı
    if (Array.isArray(u.adimlar) && JSON.stringify(u.adimlar) !== JSON.stringify(urun.adimlar)) {
      const kodlar = d => (Array.isArray(d) ? d.map(k => yazi(k, 40)) : []);
      urun.adimlar = u.adimlar.map(a => ({ id: yazi(a.id, 40), ad: yazi(a.ad, 60), durus: yazi(a.durus, 10), getir: kodlar(a.getir), tak: kodlar(a.tak), bag: kodlar(a.bag), cumle: yazi(a.cumle, EN_COK_CUMLE) }));
    }
    return urun;
  }
  const alanlar = olcuAlanlari(u);
  const olculer = (Array.isArray(u.olculer) ? u.olculer : []).slice(0, 20).map(o => ({ ad: yazi(o.ad, 40), ...Object.fromEntries(alanlar.map(a => [a.alan, Number(o[a.alan])])) }));
  return { ...basitUrun({ ad, tur: u.tur, bicim: yazi(u.sablon?.ad, 20), olculer, foto: fotoAl(u.foto), onay }), olculer };
}

const incelemeAl = l => (Array.isArray(l) ? l : []).slice(0, EN_COK_ADIM).map(i => ({ adim: yazi(i?.adim, 60), yon: i?.yon < 0 ? -1 : 1, komsu: yazi(i?.komsu, 60), not: yazi(i?.not, EN_COK_NOT) })).filter(i => i.adim && i.komsu);

// metin → { tip, tarih, boyOnayi, inceleme, urun } ya da { tip, tarih, farkli } · okunamazsa Error (cümlesi gösterilir)
export function gonderiOku(metin) {
  let g;
  try {
    g = JSON.parse(metin);
  } catch {
    throw new Error('Bu bir Kurbak dosyası değil ya da yolda bozulmuş.');
  }
  if (g?.kurbak !== 1) throw new Error('Bu dosya Kurbak\'ın bu sürümüyle hazırlanmamış.');
  const tarih = tarihi(g.tarih);
  if (g.tip === 'urun') {
    const urun = urunAl(g.urun);
    const hatalar = [...dogrula(urun), ...(urun.parcalar.length ? denetle(urun).hatalar.map(h => `${h.adim}. adım: ${h.mesaj}`) : [])];
    if (hatalar.length) throw new Error(hatalar.join('\n'));
    const inceleme = urun.parcalar.length ? incelemeAl(g.inceleme) : [];
    if (inceleme.length) urun.onay = null;       // incelenecek adımı olan ürünün sırası onaylanmış sayılmaz
    return { tip: 'urun', tarih, boyOnayi: tarihi(g.boyOnayi), inceleme, urun };
  }
  if (g.tip === 'farkli' && g.farkli) {
    const f = g.farkli;
    const ad = yazi(f.ad, 70);
    const fotolar = (Array.isArray(f.fotolar) ? f.fotolar : []).slice(0, EN_COK_FOTO).map(fotoAl);
    if (!ad || !fotolar.length) throw new Error('Dosyada ürünün adı ya da fotoğrafı yok.');
    return { tip: 'farkli', tarih, farkli: { kod: kodYap(ad), ad, tur: TURLER[f.tur] ? f.tur : '', olculer: yazi(f.olculer, 200), not: yazi(f.not, 500), fotolar } };
  }
  throw new Error('Dosyanın türü bilinmiyor.');
}
