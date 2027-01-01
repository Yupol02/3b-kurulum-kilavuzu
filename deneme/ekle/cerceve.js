// Ekranların ortak parçaları: başlık, ölçü kutusu, ad kutusu, ekrandan ekrana geçiş, kayıt.
import { el } from '../ortak/el.js?v=16a20bd0';
import { cm, cmOku } from '../motor/urun.js';
import * as depo from './taslak.js?v=16a20bd0';

export const govde = document.querySelector('#ekle');
export const git = (t, ekran) => { location.hash = t ? `#${t.no}-${ekran}` : '#'; };

// Yazarken her harfte değil, durunca kaydedilir; ekran değişirken bekleyen kayıt hemen yazılır
let sayac = null;
let bekleyen = null;
export function kaydet(t) {
  bekleyen = t;
  clearTimeout(sayac);
  sayac = setTimeout(hemenKaydet, 300);
}
export async function hemenKaydet() {
  clearTimeout(sayac);
  const t = bekleyen;
  bekleyen = null;
  if (t) await depo.koy(t);
}
addEventListener('pagehide', hemenKaydet);
document.addEventListener('visibilitychange', () => { if (document.hidden) hemenKaydet(); });      // telefon arkadaki sekmeyi habersiz kapatabilir

// Ekrandan çıkarken kapatılacak şey: film gibi, arkada çalışmayı sürdürecek olan
let cikinca = null;
export const ekrandanCikinca = is => { cikinca = is; };

export function ekranYaz(ad, ...icerik) {
  cikinca?.();
  cikinca = null;
  govde.replaceChildren(...icerik.flat(Infinity).filter(Boolean));
  document.body.dataset.ekran = ad;
  document.body.dataset.hazir = '';
  scrollTo(0, 0);
}

export const baslik = (yazi, giris, sira = '') => el('header', { class: 'baslik' }, sira ? el('small', {}, sira) : null, el('h1', {}, yazi), giris ? el('p', { class: 'giris' }, giris) : null);

/* ---------- Ölçü kutusu ---------- */

// Yazılan santimi okur → { mm } ya da { hata }. Milim yazan satıcıya ne yapacağını söyler
export function olcuOku(yazi, { yazi: ad, enAz, enCok }) {
  if (!String(yazi ?? '').trim()) return { hata: `${ad} yazılmamış.` };
  const mm = cmOku(yazi);
  if (Number.isNaN(mm)) return { hata: 'Yalnız sayı yazın, örneğin 28,5.' };
  if (mm > enCok && mm / 10 >= enAz && mm / 10 <= enCok) return { hata: `${cm(mm)} cm çok büyük. Milim yazdıysanız ${cm(mm / 10)} yazın.` };
  if (mm < enAz || mm > enCok) return { hata: `${ad} ${cm(enAz)} ile ${cm(enCok)} cm arasında olmalı.` };
  return { mm };
}

let sira = 0;
export function kutucuk({ yazi, ipucu = '', deger = '', birim = '', odak, ornek = '', enUzun = 70, degisti }) {
  const no = 'k' + ++sira;
  const giris = el('input', {
    type: 'text', id: no, value: deger, placeholder: ornek, maxlength: enUzun, 'data-odak': odak, autocomplete: 'off', inputmode: birim ? 'decimal' : 'text',
    'aria-describedby': no + 'h', oninput: e => { hataYaz(''); degisti(e.target.value); },
  });
  const hata = el('small', { class: 'hata', id: no + 'h', role: 'alert' });
  function hataYaz(metin) {
    hata.textContent = metin;
    giris.toggleAttribute('aria-invalid', !!metin);
  }
  const kap = el('div', { class: 'kutucuk' }, el('label', { for: no }, yazi, ipucu ? el('small', {}, ipucu) : null), birim ? el('span', { class: 'birimli' }, giris, el('i', {}, birim)) : giris, hata);
  return { kap, giris, hataYaz };
}

export const adKutusu = (t, ornek) => kutucuk({ yazi: 'Ürünün adı', deger: t.ad, ornek, odak: 'ad', degisti: v => { t.ad = v; kaydet(t); } });

// Eksiği olan ilk kutuya götürür. Hepsi tamamsa true
export function tamamMi(kutular) {
  const eksik = kutular.filter(([k, hata]) => {
    k.hataYaz(hata || '');
    return hata;
  });
  eksik[0]?.[0].giris.focus();
  return !eksik.length;
}

/* ---------- Seçenek düğmeleri ---------- */

let grupNo = 0;
export function secenekler({ yazi, ipucu = '', secenek, secili, odak, sinif = '', degisti }) {
  const ad = 's' + ++grupNo;
  return el('fieldset', { class: 'sec ' + sinif, onchange: e => degisti(e.target.value) },
    el('legend', {}, yazi, ipucu ? el('small', {}, ipucu) : null),
    el('div', { class: 'secenek' }, secenek.map(([deger, metin, simge]) => {
      const kutu = el('label', {}, el('input', { type: 'radio', name: ad, value: deger, checked: deger === secili, 'data-odak': `${odak}-${deger}` }), el('span', {}, el('b', {}, metin)));
      if (simge) kutu.lastChild.insertAdjacentHTML('afterbegin', simge);
      return kutu;
    })));
}

export function sayac_({ yazi, ipucu = '', deger, enAz, enCok, odak, degisti }) {
  const dugme = (metin, ad, fark) => el('button', { type: 'button', 'aria-label': `${yazi}, ${ad}`, 'data-odak': `${odak}${fark}`, disabled: deger + fark < enAz || deger + fark > enCok, onclick: () => degisti(deger + fark) }, metin);
  return el('div', { class: 'sayac' }, el('span', {}, yazi, ipucu ? el('small', {}, ipucu) : null), el('div', { class: 'adet', role: 'group', 'aria-label': yazi }, dugme('−', 'azalt', -1), el('output', {}, String(deger)), dugme('+', 'artır', 1)));
}

// Bölge yeniden kurulunca parmağın altındaki düğme elden kaçmasın
export function yenidenKur(kap, icerik) {
  const odak = document.activeElement?.closest?.('[data-odak]')?.dataset.odak;
  kap.replaceChildren(...icerik.flat(Infinity).filter(Boolean));
  if (odak) kap.querySelector(`[data-odak="${odak}"]`)?.focus({ preventScroll: true });
}
