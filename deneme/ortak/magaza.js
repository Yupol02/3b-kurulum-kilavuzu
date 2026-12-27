// Mağaza sayfalarının girişi. Hangi sayfada olduğumuzu gövdedeki data-sayfa söyler.
import { salonOku } from './depo.js?v=495c86e3';
import { urunSayisi } from './liste.js?v=495c86e3';

const { sayfa } = document.body.dataset;

function salonSayisi() {
  const sayi = urunSayisi(salonOku());
  for (const b of document.querySelectorAll('[data-salon]')) {
    b.textContent = sayi;
    b.hidden = sayi === 0;
  }
}

salonSayisi();
addEventListener('storage', salonSayisi);
addEventListener('pageshow', salonSayisi);              // geri tuşuyla dönünce sayı eski kalmasın
addEventListener('kurbak-salon', salonSayisi);

if (sayfa !== 'vitrin' && sayfa !== 'urun') import('./listeler.js?v=495c86e3');
