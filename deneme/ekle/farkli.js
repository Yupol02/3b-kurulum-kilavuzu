// "Benimki farklı": şemanın ya da ürünün fotoğrafları, ölçüler, ad. Ürünü biz hazırlarız.
import { el } from '../ortak/el.js?v=a557af4c';
import { EN_COK_FOTO, farkliGonderisi, gonderiAdi } from '../motor/gonderi.js';
import { adKutusu, baslik, ekranYaz, kaydet, kutucuk, tamamMi } from './cerceve.js?v=a557af4c';
import { fotoAl, fotoSec, jpeg, veriAdresi } from './foto.js?v=a557af4c';
import { gonder } from './gonder.js?v=a557af4c';

export function farkliEkran(t) {
  const yer = el('div', { class: 'fotolar' });
  const durum = el('p', { class: 'durum hatali', role: 'status' });
  const adresler = [];

  function ciz() {
    for (const a of adresler.splice(0)) URL.revokeObjectURL(a);
    yer.replaceChildren(...t.fotolar.map((f, i) => {
      adresler.push(URL.createObjectURL(f));
      return el('figure', {}, el('img', { src: adresler.at(-1), alt: `${i + 1}. fotoğraf` }), el('button', { type: 'button', 'aria-label': `${i + 1}. fotoğrafı çıkar`, onclick: () => { t.fotolar.splice(i, 1); kaydet(t); ciz(); } }, '×'));
    }), ...(t.fotolar.length < EN_COK_FOTO ? [fotoSec({ yazi: t.fotolar.length ? 'Fotoğraf ekleyin' : 'Fotoğraf çekin ya da seçin', sinif: t.fotolar.length ? 'kare' : 'buyuk', coklu: true, secildi: ekle })] : []));
  }

  async function ekle(dosyalar) {
    durum.textContent = '';
    for (const d of dosyalar.slice(0, EN_COK_FOTO - t.fotolar.length)) {
      try {
        t.fotolar.push(await jpeg(await fotoAl(d), .85));
      } catch (h) {
        durum.textContent = h.message;
      }
    }
    kaydet(t);
    ciz();
  }

  const olculer = kutucuk({ yazi: 'Ölçüleri', ipucu: 'Genişlik, yükseklik, derinlik', deger: t.olculerYazi || '', ornek: '120 × 75 × 60 cm', enUzun: 200, odak: 'olculer', degisti: v => { t.olculerYazi = v; kaydet(t); } });
  const ad = adKutusu(t, 'Metal ayaklı çalışma masası');

  async function dosya() {
    durum.textContent = t.fotolar.length ? '' : 'Önce en az bir fotoğraf ekleyin.';
    const tamam = tamamMi([[olculer, olculer.giris.value.trim() ? '' : 'Ölçülerini yazın.'], [ad, t.ad.trim() ? '' : 'Ürünün adını yazın.']]);
    if (!t.fotolar.length) durum.scrollIntoView({ block: 'center' });
    if (!tamam || !t.fotolar.length) return null;
    const metin = farkliGonderisi({ ad: t.ad, tur: t.tur, olculer: t.olculerYazi, fotolar: await Promise.all(t.fotolar.map(veriAdresi)) }, { tarih: new Date().toISOString() });
    return new File([metin], gonderiAdi(t.ad), { type: 'text/plain' });
  }

  ekranYaz('farkli', baslik('Siz gönderin, biz hazırlayalım', 'Ürünün fotoğrafını, varsa kurulum şemasının her sayfasını ekleyin.'), yer, durum, olculer.kap, ad.kap, gonder(t, dosya));
  ciz();
}
