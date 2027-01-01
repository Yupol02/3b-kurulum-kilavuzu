// Satıcının ürün ekleme sayfası. Adresteki # hangi ürünün hangi ekranı olduğunu söyler: #3-olcu. Geri tuşu böyle çalışır.
import { el } from '../ortak/el.js?v=16a20bd0';
import { govdeUret, VARSAYILAN } from '../motor/sablon-govde.js';
import { TURLER } from '../motor/urun.js';
import { basitEkran, turAdi } from './basit.js?v=16a20bd0';
import { baslik, ekranYaz, git, hemenKaydet } from './cerceve.js?v=16a20bd0';
import { govdeCiz } from './cizim.js?v=16a20bd0';
import { farkliEkran } from './farkli.js?v=16a20bd0';
import { dene, mobilyaEkrani, mobilyaTaslagi } from './mobilya.js?v=16a20bd0';
import { SIMGE } from './simgeler.js?v=16a20bd0';
import { baglantiOku, sonEkran, uretici } from './son.js?v=16a20bd0';
import { siraEkrani, siraHazirMi } from './sira.js?v=16a20bd0';
import * as depo from './taslak.js?v=16a20bd0';

const BASITLER = [['vazo'], ['saksi'], ['kase'], ['abajur', 'yuvarlak'], ['tablo'], ['hali'], ['hali', 'yuvarlakDuz'], ['kutu']];
const MOBILYALAR = ['kitaplik', 'tv', 'ayakkabilik', 'dolap'];

/* ==================== Başlangıç ==================== */

async function basla(alanlar, ekran) {
  const t = await depo.yeni(alanlar);
  git(t, ekran);
}
const basitTaslak = (tur, bicim = TURLER[tur].bicim) => ({ yol: 'basit', tur, bicim, foto: null, koseler: null, olculer: [{}] });

function tus(ad, simge, is) {
  const d = el('button', { type: 'button', class: 'tur', onclick: is }, el('b', {}, ad));
  d.insertAdjacentHTML('afterbegin', simge);
  return el('li', {}, d);
}

const tarih = iso => new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
const adi = t => t.ad.trim() || (t.yol === 'farkli' ? 'Adsız ürün' : t.yol === 'mobilya' ? TURLER[t.tur].ad : turAdi(t));
const sonYeri = t => (t.yol === 'farkli' ? 'farkli' : siraHazirMi(t) && t.sira ? 'sira' : t.onay ? 'boy' : t.yol === 'mobilya' ? 'olcu' : 'basit');

function taslakSatiri(t) {
  const resim = t.foto || t.fotolar?.[0];
  const gorsel = resim ? el('img', { src: URL.createObjectURL(resim), alt: '' }) : el('span', { class: 'bos' });
  if (!resim && t.yol === 'mobilya') {
    const { sonuc } = dene(t.girdi);
    if (sonuc) gorsel.innerHTML = govdeCiz(sonuc, { ...sonuc.olcu, renk: t.girdi.renk }, { olculu: false, enCok: 270 });
  }
  return el('li', {},
    el('a', { href: `#${t.no}-${sonYeri(t)}` }, gorsel, el('span', {}, el('b', {}, adi(t)), el('small', {}, t.gonderildi ? `${tarih(t.gonderildi)} günü gönderildi` : 'Daha gönderilmedi'))),
    el('button', { type: 'button', class: 'yazi-dugme', 'aria-label': `${adi(t)}, sil`, onclick: async () => {
      if (!confirm(`“${adi(t)}” silinsin mi? Geri alınamaz.`)) return;
      await depo.sil(t.no);
      baslangic();
    } }, 'Sil'));
}

async function baslangic() {
  const taslaklar = await depo.hepsi();
  const iphone = /iPhone|iPad/.test(navigator.userAgent);
  ekranYaz('baslangic',
    baslik('Ürününüzü ekleyin', 'Alıcı onu kamerayla kendi odasında, yaklaşık gerçek boyunda görür.'),
    el('div', { class: 'uyari dolu baska-tarayici' }, el('p', {}, `Kamerayla denemek için bu sayfayı ${iphone ? 'Safari’de' : 'Chrome’da'} açıp başlayın. Burada kamera açılmıyor.`), el('button', { type: 'button', id: 'adresKopya' }, 'Bağlantıyı kopyala')),
    taslaklar.length ? el('section', {}, el('h2', {}, 'Ürünleriniz'), el('ul', { class: 'taslaklar' }, taslaklar.map(taslakSatiri)),
      iphone ? el('p', { class: 'soluk' }, 'iPhone, bir hafta açılmayan sayfanın kayıtlarını silebilir. Biten ürünü bekletmeden gönderin.') : null) : null,
    el('section', {}, el('h2', {}, 'Bir fotoğraf ve ölçüsü yeter'), el('ul', { class: 'turler' }, BASITLER.map(([tur, bicim]) => {
      const t = basitTaslak(tur, bicim);
      return tus(turAdi(t), SIMGE[bicim === 'yuvarlakDuz' ? 'hali-yuvarlak' : tur], () => basla(t, 'basit'));
    }))),
    el('section', {}, el('h2', {}, 'Fotoğraf gerekmez, ölçülerini yazın'), el('ul', { class: 'turler' }, MOBILYALAR.map(tur => {
      const girdi = VARSAYILAN(tur);
      return tus(TURLER[tur].ad, govdeCiz(govdeUret(girdi), girdi, { olculu: false, enCok: 270 }), () => basla(mobilyaTaslagi(tur), 'olcu'));
    }))),
    el('section', {}, el('button', { type: 'button', class: 'farkli', onclick: () => basla({ yol: 'farkli', tur: '', fotolar: [], olculerYazi: '' }, 'farkli') },
      el('b', {}, 'Benimki farklı'), el('span', {}, 'Masa, koltuk, çekmeceli dolap, camlı ya da kulplu ürün. Fotoğrafını ve ölçülerini gönderin, biz hazırlayalım.'))),
    el('p', { class: 'soluk' }, 'Üyelik yok. Yazdıklarınız ve fotoğraflar bu cihazda durur, siz göndermeden kimseye gitmez.'));
}

/* ==================== Hangi ekran ==================== */

async function yonlendir() {
  await hemenKaydet();
  if (location.hash.startsWith('#m1_')) {
    const gelen = baglantiOku(location.hash);
    history.replaceState(null, '', location.pathname);
    if (gelen) {
      const t = await depo.yeni(gelen);
      history.replaceState(null, '', `#${t.no}-boy`);
    }
  }
  const [, no, ekran] = /^#(\d+)-([a-z]+)$/.exec(location.hash) || [];
  const t = no ? await depo.al(Number(no)) : null;
  document.querySelector('.serit .geri').hidden = !t;
  if (!t) return baslangic();
  setTimeout(() => uretici().catch(() => {}), 1500);      // son ekranda bekletmesin: satıcı yazarken iner
  if (['boy', 'sira'].includes(ekran) && t.yol !== 'farkli') {
    if (t.yol === 'mobilya') {
      const { hata, ekran: nerede } = dene(t.girdi);
      if (hata) return git(t, nerede);
    }
    if (ekran === 'boy') return sonEkran(t);
    return siraHazirMi(t) ? siraEkrani(t) : git(t, 'boy');
  }
  if (t.yol === 'farkli') return farkliEkran(t);
  if (t.yol === 'mobilya') return mobilyaEkrani(t, ['ic', 'gorunus'].includes(ekran) ? ekran : 'olcu');
  return basitEkran(t);
}

addEventListener('hashchange', yonlendir);
yonlendir();
