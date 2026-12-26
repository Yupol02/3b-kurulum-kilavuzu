// Mobilya: üç kısa ekran, üstte yazdıkça değişen çizim. Fotoğraf gerekmez; parça listesi ve kurulum sırası şablondan çıkar.
import { el } from '../ortak/el.js?v=a557af4c';
import { RENKLER } from '../motor/cekirdek.js';
import { govdeUret, VARSAYILAN } from '../motor/sablon-govde.js';
import { cm, TURLER } from '../motor/urun.js';
import { adKutusu, baslik, ekranYaz, git, hemenKaydet, kaydet, kutucuk, olcuOku, sayac_, secenekler, tamamMi, yenidenKur } from './cerceve.js?v=a557af4c';
import { bolmeler, govdeCiz } from './cizim.js?v=a557af4c';
import { KAPAK, TABAN } from './simgeler.js?v=a557af4c';

const EKRANLAR = ['olcu', 'ic', 'gorunus'];
const HATA_YERI = { gozler: 'ic', raflar: 'ic', kapak: 'ic', taban: 'gorunus', ust: 'gorunus' };      // yazılmayanlar ilk ekranda
const ORNEK_AD = { kitaplik: 'Beş raflı kitaplık', tv: 'İki kapaklı TV ünitesi', ayakkabilik: 'Kapaklı ayakkabılık', dolap: 'Çift kapaklı dolap' };
const TABAN_BOY = { ayak: 100, baza: 60, yok: 0 };

export const mobilyaTaslagi = tur => {
  const girdi = VARSAYILAN(tur);
  return { yol: 'mobilya', tur, girdi, yazilan: { en: '', boy: '', derin: '' } };
};

// Girdiden ürün → { sonuc } ya da { hata, ekran }
export function dene(girdi) {
  try {
    return { sonuc: govdeUret(girdi) };
  } catch (h) {
    if (h.name !== 'GirdiHatasi') throw h;
    return { hata: h.message, ekran: HATA_YERI[h.alan] || 'olcu' };
  }
}

let seciliGoz = 0;

export function mobilyaEkrani(t, ekran) {
  const { girdi } = t;
  const sira = EKRANLAR.indexOf(ekran);
  const cizimYeri = el('div', { class: 'cizim-yeri' });
  const mesaj = el('p', { class: 'durum hatali', role: 'status' });
  const form = el('div', { class: 'form' });
  const devamDugmesi = el('button', { type: 'button', class: 'ana genis', 'data-is': 'devam', onclick: devam }, 'Devam');
  let son = null;                                // en son çizilebilen hâl

  function ciz() {
    const d = dene(girdi);
    if (d.sonuc) son = d.sonuc;
    if (son) {
      const odak = document.activeElement?.dataset?.odak;
      cizimYeri.innerHTML = govdeCiz(son, { ...son.olcu, renk: girdi.renk }, { secili: ekran === 'ic' ? seciliGoz : null, dokunulur: ekran === 'ic' });
      if (odak?.startsWith('goz-')) cizimYeri.querySelector(`[data-odak="${odak}"]`)?.focus({ preventScroll: true });
    }
    cizimYeri.classList.toggle('eski', !!d.hata);
    mesaj.replaceChildren(d.hata || '');
    if (d.hata && d.ekran !== ekran) mesaj.append(' ', el('a', { href: `#${t.no}-${d.ekran}` }, 'Düzeltin'));
    return d;
  }
  const degis = is => deger => {
    is(deger);
    kaydet(t);
    if (ekran === 'ic') icKur();
    ciz();
  };

  async function devam() {
    if (ekran === 'olcu' && !tamamMi(olcuKutulari.map(([k, a]) => [k, olcuOku(t.yazilan[a.alan], a).hata]))) return;
    if (ekran === 'gorunus' && !tamamMi([[ad, t.ad.trim() ? '' : 'Ürünün adını yazın.']])) return;
    if (ciz().hata) {
      mesaj.scrollIntoView({ block: 'center' });
      return;
    }
    await hemenKaydet();
    git(t, EKRANLAR[sira + 1] || 'boy');
  }

  /* ---------- 1. Ölçüler ---------- */
  const olcuKutulari = TURLER[t.tur].alanlar.map(a => [kutucuk({
    yazi: a.yazi, ipucu: a.ipucu, deger: t.yazilan[a.alan], birim: 'cm', enUzun: 9, odak: a.alan, ornek: cm(VARSAYILAN(t.tur)[a.alan]),
    degisti: v => {
      t.yazilan[a.alan] = v;
      const { mm } = olcuOku(v, a);
      girdi[a.alan] = mm || VARSAYILAN(t.tur)[a.alan];
      kaydet(t);
      ciz();
    },
  }), a]);

  /* ---------- 2. Bölmeler ---------- */
  function icKur() {
    seciliGoz = Math.min(seciliGoz, girdi.gozler.length - 1);
    const goz = girdi.gozler[seciliGoz];
    const cok = girdi.gozler.length > 1;
    const en = son && bolmeler(son.parcalar)[seciliGoz];
    yenidenKur(form, [
      sayac_({ yazi: 'Yan yana bölme', deger: girdi.gozler.length, enAz: 1, enCok: 5, odak: 'bolme', degisti: degis(n => {
        girdi.gozler = girdi.gozler.map(g => ({ ...g, en: null }));
        while (girdi.gozler.length < n) girdi.gozler.push({ ...girdi.gozler.at(-1), kapak: 'yok' });
        girdi.gozler.length = n;
      }) }),
      el('section', { class: 'goz-kutu' },
        cok ? el('h2', {}, `${seciliGoz + 1}. bölme`) : null,
        cok ? el('p', { class: 'soluk' }, 'Başka bölmeyi düzenlemek için çizimde ona dokunun.') : null,
        sayac_({ yazi: 'Raf', deger: goz.raflar, enAz: 0, enCok: 10, odak: 'raf', degisti: degis(n => { goz.raflar = n; }) }),
        secenekler({ yazi: 'Kapak', secenek: [['yok', 'Yok', KAPAK.yok], ['sol', 'Sola açılan', KAPAK.sol], ['sag', 'Sağa açılan', KAPAK.sag], ['cift', 'Çift', KAPAK.cift]], secili: goz.kapak, odak: 'kapak', sinif: 'simgeli', degisti: degis(v => { goz.kapak = v; }) }),
        cok ? genislik(goz, en) : null),
    ]);
  }
  // Boş bırakılan bölmeler kalan yeri eşit paylaşır; en az biri boş kalmalı
  function genislik(goz, en) {
    const k = kutucuk({ yazi: 'İç genişliği', ipucu: 'Boşsa eşit bölünür', deger: goz.en ? cm(goz.en) : '', ornek: en ? cm(en.x1 - en.x0) : '', birim: 'cm', enUzun: 9, odak: 'goz-en', degisti: v => {
      const { mm } = olcuOku(v, { yazi: 'İç genişlik', enAz: 150, enCok: 2800 });
      const oteki = girdi.gozler.filter(g => g !== goz);
      if (mm && oteki.every(g => g.en)) oteki.at(-1).en = null;
      goz.en = mm || null;
      kaydet(t);
      ciz();
    } });
    return k.kap;
  }
  cizimYeri.addEventListener('click', e => gozSec(e.target.closest('[data-goz]')));
  cizimYeri.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const g = e.target.closest('[data-goz]');
    if (g) e.preventDefault();
    gozSec(g);
  });
  function gozSec(g) {
    if (!g) return;
    seciliGoz = Number(g.dataset.goz);
    icKur();
    ciz();
  }

  /* ---------- 3. Görünüş ---------- */
  const ad = adKutusu(t, ORNEK_AD[t.tur]);
  function gorunusKur() {
    const kapakli = girdi.gozler.some(g => g.kapak !== 'yok');
    const tabanBoy = girdi.taban.tip === 'yok' ? null : kutucuk({
      yazi: girdi.taban.tip === 'ayak' ? 'Ayağın boyu' : 'Bazanın boyu', deger: cm(girdi.taban.boy), birim: 'cm', enUzun: 9, odak: 'taban-boy',
      degisti: v => { girdi.taban.boy = olcuOku(v, { yazi: 'Boy', enAz: 1, enCok: 2600 }).mm || 0; kaydet(t); ciz(); },
    });
    const yeniden = is => v => { is(v); kaydet(t); gorunusKur(); ciz(); };
    const ikili = (yazi, odak, deger, evet, hayir, yaz) => secenekler({ yazi, odak, secili: deger, secenek: [evet, hayir], degisti: yeniden(yaz) });
    yenidenKur(form, [
      secenekler({ yazi: 'Yere nasıl oturuyor?', odak: 'taban', sinif: 'simgeli', secili: girdi.taban.tip, secenek: [['yok', 'Düz', TABAN.yok], ['ayak', 'Ayaklı', TABAN.ayak], ['baza', 'Bazalı', TABAN.baza]], degisti: yeniden(v => { girdi.taban = { tip: v, boy: TABAN_BOY[v] }; }) }),
      tabanBoy?.kap,
      renkler(yeniden),
      secenekler({ yazi: 'Parçalar neyle birleşiyor?', ipucu: 'Kurulum adımları buna göre çıkar.', odak: 'bag', secili: girdi.baglanti, secenek: [['minifiks', 'Kilit ve mil (minifiks)'], ['vida', 'Vida']], degisti: yeniden(v => { girdi.baglanti = v; }) }),
      ad.kap,
      el('details', { open: ayrintiAcik, ontoggle: e => { ayrintiAcik = e.target.open; } }, el('summary', {}, 'Ayrıntılar'), el('div', { class: 'form' },
        ikili('Arkalık', 'arkalik', girdi.arkalik, ['tam', 'Var'], ['yok', 'Yok'], v => { girdi.arkalik = v; }),
        kapakli ? ikili('Kulp', 'kulp', girdi.kulp, ['dugme', 'Düğme kulp'], ['yok', 'Yok'], v => { girdi.kulp = v; }) : null,
        ikili('Üst panel', 'ust', girdi.ust, ['ustte', 'Yanların üstünde'], ['arada', 'Yanların arasında'], v => { girdi.ust = v; }))),
    ]);
  }
  const renkler = yeniden => el('fieldset', { class: 'sec renk', onchange: e => yeniden(v => { girdi.renk = v; })(e.target.value) },
    el('legend', {}, 'Renk', el('small', {}, 'En yakınını seçin.')),
    el('div', { class: 'secenek' }, Object.entries(RENKLER).map(([kod, r]) => el('label', {}, el('input', { type: 'radio', name: 'renk', value: kod, checked: kod === girdi.renk, 'data-odak': 'renk-' + kod }), el('span', {}, el('i', { style: `background:${r.renk}` }), el('b', {}, r.ad))))));

  const BASLIK = { olcu: ['Dıştan dışa ölçüleri', ''], ic: ['İçi nasıl?', ''], gorunus: ['Son birkaç şey', ''] };
  ekranYaz(ekran, el('div', { class: 'mobilya' }, el('div', { class: 'tutan' }, cizimYeri, mesaj), el('div', { class: 'yazan' }, baslik(BASLIK[ekran][0], BASLIK[ekran][1], `${TURLER[t.tur].ad} · ${sira + 1} / 3`), form, devamDugmesi)));
  ciz();
  if (ekran === 'olcu') form.append(el('div', { class: 'uclu' }, olcuKutulari.map(([k]) => k.kap)));
  if (ekran === 'ic') icKur();
  if (ekran === 'gorunus') gorunusKur();
}
let ayrintiAcik = false;
