// Kurulum sırası: üstte film, altta numaralı adımlar. Satıcı adımı yukarı ya da aşağı alır, cümleyi değiştirir, sonunda sırayı onaylar.
// Kurulamayacak sıra kabul edilmez: nedeni ve yapılabilecek olan yazar. Satıcı "Bizde böyle takılıyor" derse adımı biz inceleriz.
import { el } from '../ortak/el.js?v=16a20bd0';
import { gonderiAdi, urunGonderisi } from '../motor/gonderi.js';
import { govdeUrunu } from '../motor/sablon-govde.js';
import { EN_COK_CUMLE, EN_COK_NOT, siraDefteri } from '../motor/sira.js';
import { kodYap, TURLER } from '../motor/urun.js';
import { baslik, ekrandanCikinca, ekranYaz, git, hemenKaydet, kaydet, yenidenKur } from './cerceve.js?v=16a20bd0';
import { gonder } from './gonder.js?v=16a20bd0';

const BEKLE = 350;                               // arka arkaya basılırken film her basışta yeniden hesaplanmasın, ms
const BIRLIKTE = { 2: 'İkisini', 3: 'Üçünü' };
const YON = { '-1': 'yukarı', 1: 'aşağı' };
const gunu = iso => new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
const azHareket = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const yeniSira = defter => ({ imza: defter.imza, dizi: [...defter.kodlar], cumle: {}, inceleme: [], onay: null });

// Taslaktaki sırayı ürünün bugünkü ölçülerine göre okur. sifirlandi: satıcının dizdiği sıra yeni ölçülere uymadı
export function sirasi(t) {
  const defter = siraDefteri(t.girdi);
  const eski = t.sira;
  if (eski?.imza === defter.imza && defter.gecerli(eski.dizi)) return { defter, sifirlandi: false };
  t.sira = yeniSira(defter);
  return { defter, sifirlandi: !!eski && (degisti(eski) || !!eski.onay) };
}
const degisti = s => Object.keys(s.cumle).length > 0 || s.inceleme.length > 0 || s.dizi.some((k, i, l) => i && Number(k.slice(1)) < Number(l[i - 1].slice(1)));

// Gönderilecek ürün: satıcının sırası ve cümleleriyle. onay yalnız sıra da onaylanınca dolar
function siraliUrun(t, defter) {
  const urun = govdeUrunu({ kod: kodYap(t.ad), ad: t.ad.trim(), girdi: t.girdi, onay: t.sira.onay });
  urun.adimlar = defter.adimlar(t.sira.dizi).map(a => ({ ...a, cumle: t.sira.cumle[a.id]?.metin || a.cumle }));
  return urun;
}

export function siraEkrani(t) {
  const { defter, sifirlandi } = sirasi(t);
  const sira = t.sira;
  let adimlar = defter.adimlar(sira.dizi);
  let acik = null;                               // araçları görünen adımın kodu
  let yazilan = null;                            // cümlesi düzeltilen adımın kodu
  let engel = null;                              // geri çevrilen taşıma: { kod, yon, sonuc, … }
  let film = null;
  let gonderiAcik = false;                       // "Şimdi bakamam, böyle gönder"
  let izliyor = false;                           // "Baştan izle"ye bastı: liste filmle birlikte kayar, dokununca durur

  const tuval = el('canvas', { role: 'img', 'aria-label': 'Kurulum filmi' });
  const filmYeri = el('div', { class: 'film-yeri', 'data-durum': 'hazirlaniyor' }, tuval, el('p', { role: 'status' }, 'Film hazırlanıyor…'));
  const sayi = el('span', { class: 'sayi', 'aria-live': 'off' });
  const oynat = el('button', { type: 'button', 'data-is': 'oynat', onclick: () => (film?.oynuyor ? film.dur() : bastan()) }, 'Baştan izle');
  const geri = el('button', { type: 'button', 'aria-label': 'Önceki adım', 'data-is': 'onceki', onclick: () => adimaGit(film.adim - 1) }, '‹');
  const ileri = el('button', { type: 'button', 'aria-label': 'Sonraki adım', 'data-is': 'sonraki', onclick: () => adimaGit(film.adim + 1) }, '›');
  const kumanda = el('div', { class: 'kumanda' }, geri, oynat, sayi, ileri);
  const duyuru = el('p', { class: 'gizli-duyuru', role: 'status' });
  const liste = el('ol', { class: 'adimlar' });
  const altta = el('div', { class: 'altta' });

  /* ==================== Film ==================== */

  function filmDurumu(olan) {
    const adim = olan?.adim || 1;
    const bitti = adim > adimlar.length;
    sayi.textContent = bitti ? 'Bitti' : `${adim} / ${adimlar.length}`;
    oynat.textContent = olan?.oynuyor ? 'Durdur' : 'Baştan izle';
    for (const d of [oynat, geri, ileri]) d.disabled = !film;
    if (film) {
      geri.disabled = adim <= 1;
      ileri.disabled = bitti;
    }
    [...liste.children].forEach((li, i) => li.toggleAttribute('data-oynuyor', i + 1 === adim));
    if (izliyor) (bitti ? altta : liste.children[adim - 1])?.scrollIntoView({ block: 'start', behavior: azHareket() ? 'auto' : 'smooth' });
    if (!olan?.oynuyor) izliyor = false;
  }
  function bastan() {
    ac(null);
    izliyor = true;
    film.oyna(1, { hep: true });
  }
  for (const olay of ['wheel', 'touchmove']) liste.addEventListener(olay, () => { izliyor = false; }, { passive: true });
  function adimaGit(no) {
    engeliKapat();
    film.oyna(no);
    const a = adimlar[no - 1];
    if (acik && a) ac(a.id, { oynat: false });
  }

  let bekleyen = 0;
  // Sıra değişince hareket yeniden hesaplanır; satıcı arka arkaya basarken beklenir
  function filmiYenile(kod) {
    if (!film) return;
    clearTimeout(bekleyen);
    film.dur();
    bekleyen = setTimeout(() => {
      try {
        film.kur({ ...siraliUrun(t, defter) }, sira.dizi.join());
        const no = adimlar.findIndex(a => a.id === kod) + 1;
        film.oyna(no || 1);
      } catch (h) {
        filmOlmadi(h);
      }
    }, BEKLE);
  }
  function filmOlmadi(h) {
    console.warn(h);
    film?.kapat();
    film = null;
    filmYeri.dataset.durum = 'yok';
    filmYeri.querySelector('p').textContent = 'Film bu cihazda açılmadı. Adımları okuyup yine düzeltebilirsiniz.';
    filmDurumu();
  }
  async function filmiAc() {
    try {
      const { izleyici } = await import('../motor/izle.js');
      if (!tuval.isConnected) return;
      await new Promise(r => setTimeout(r, 30));  // liste ekrana çıksın, sonra ağır iş başlasın
      if (!tuval.isConnected) return;
      film = izleyici(tuval, { olay: filmDurumu, azalt: azHareket() });
      film.kur(siraliUrun(t, defter), sira.dizi.join());
      filmYeri.dataset.durum = 'hazir';
      const no = adimlar.findIndex(a => a.id === acik) + 1;
      if (no) film.oyna(no);
      else if (azHareket()) film.goster(1);
      else film.oyna(1, { hep: true });
    } catch (h) {
      if (tuval.isConnected) filmOlmadi(h);
    }
  }
  tuval.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    filmOlmadi(new Error('Çizim alanı kapandı'));
  });

  /* ==================== Adımlar ==================== */

  const adi = kod => adimlar.find(a => a.id === kod)?.ad || '';
  const yeri = kod => adimlar.findIndex(a => a.id === kod) + 1;

  function ac(kod, { oynat: oynasin = true } = {}) {
    engeliKapat();
    acik = kod;
    yazilan = null;
    listele();
    if (oynasin && kod) film?.oyna(yeri(kod));
  }
  function engeliKapat() {
    if (!engel) return;
    engel = null;
    film?.vurgula([]);
    listele();
  }
  // Satıcının yaptığı her değişiklik eski onayı düşürür
  function degistir(is) {
    is();
    sira.onay = null;
    gonderiAcik = false;
    kaydet(t);
    alttakiler();
  }
  function uygula(yeni, kod, soz) {
    degistir(() => { sira.dizi = yeni; });
    engel = null;
    film?.vurgula([]);
    adimlar = defter.adimlar(sira.dizi);
    listele();
    duyuru.textContent = soz || `${adi(kod)} ${yeri(kod)}. sıraya alındı.`;
    filmiYenile(kod);
  }
  function tasi(kod, yon) {
    const r = defter.tasi(sira.dizi, kod, yon);
    if (!r) return;
    if (r.sonuc === 'oldu') return uygula(r.sira, kod);
    engel = { kod, yon, ...r };
    listele();
    film?.parcalariGoster(r.engel, [yeri(kod), yeri(r.komsu)]);
  }

  function engelKutusu() {
    const { kod, yon, sonuc, neden, cozum, komsu, sira: istenen } = engel;
    const coz = cozum && (cozum.tur === 'uzak' ? `${cozum.yer}. sıraya al` : `${BIRLIKTE[cozum.adet]} birlikte ${YON[yon]} al`);
    return el('div', { class: 'engel', role: 'alert' },
      el('p', {}, neden),
      cozum ? el('button', { type: 'button', class: 'ana', 'data-is': 'cozum', 'data-odak': 'cozum', onclick: () => uygula(cozum.sira, kod) }, coz) : null,
      el('button', { type: 'button', 'data-is': 'bizde', 'data-odak': 'bizde', onclick: () => {
        if (sonuc === 'riskli') return uygula(istenen, kod);
        incele({ adim: kod, yon, komsu });
      } }, 'Bizde böyle takılıyor'),
      el('button', { type: 'button', class: 'yazi-dugme', 'data-is': 'kalsin', 'data-odak': 'kalsin', onclick: engeliKapat }, 'Kalsın'));
  }

  /* ---------- Bizim inceleyeceğimiz adım ---------- */

  function incele(olan) {
    degistir(() => {
      sira.inceleme = sira.inceleme.filter(i => i.adim !== olan.adim);
      sira.inceleme.push({ ...olan, not: '' });
    });
    engeliKapat();
    duyuru.textContent = `${adi(olan.adim)} adımını inceleyeceğiz.`;
  }
  function incelemeKutusu(i) {
    const no = 'not-' + i.adim;
    return el('div', { class: 'incele' },
      el('p', {}, el('b', {}, 'Bunu biz inceleyeceğiz. '), `Sizde “${adi(i.komsu)}” adımından ${i.yon < 0 ? 'önce' : 'sonra'} takılıyor.`),
      el('label', { for: no }, 'Nasıl takıyorsunuz?', el('small', {}, 'İsterseniz yazın')),
      el('textarea', { id: no, rows: 2, maxlength: EN_COK_NOT, 'data-odak': no, oninput: e => { i.not = e.target.value; kaydet(t); } }, i.not),
      el('button', { type: 'button', class: 'yazi-dugme', 'data-is': 'vazgec', onclick: () => { degistir(() => { sira.inceleme = sira.inceleme.filter(x => x !== i); }); listele(); } }, 'Vazgeç'));
  }

  /* ---------- Cümle ---------- */

  // Boş bırakılan cümle ilk hâline döner. ilk: satıcı yazarken bizim cümlemiz neydi; sıra değişip o değişirse söylenir
  function cumleYaz(a, metin) {
    degistir(() => {
      const temiz = metin.replace(/\s+/g, ' ').trim();
      if (temiz && temiz !== a.cumle) sira.cumle[a.id] = { metin: temiz, ilk: a.cumle };
      else delete sira.cumle[a.id];
    });
  }
  function cumleKutusu(a) {
    const no = 'cumle-' + a.id;
    const kutu = el('textarea', { id: no, rows: 3, maxlength: EN_COK_CUMLE, 'data-odak': no, oninput: e => cumleYaz(a, e.target.value) }, sira.cumle[a.id]?.metin || a.cumle);
    return el('div', { class: 'cumle-yaz' }, el('label', { for: no }, 'Alıcı bunu kurarken okur'), kutu,
      el('button', { type: 'button', 'data-is': 'cumle-tamam', onclick: () => { yazilan = null; listele(); liste.querySelector(`[data-odak="ac-${a.id}"]`)?.focus({ preventScroll: true }); } }, 'Tamam'));
  }
  function eskiyenCumle(a) {
    const c = sira.cumle[a.id];
    if (!c || c.ilk === a.cumle) return null;
    return el('div', { class: 'incele' }, el('p', {}, 'Sıra değişti, yazdığınız cümle uymayabilir. Bizim önerimiz: ', el('q', {}, a.cumle)),
      el('div', { class: 'araclar' },
        el('button', { type: 'button', 'data-is': 'oneri', onclick: () => { degistir(() => { delete sira.cumle[a.id]; }); listele(); } }, 'Öneriyi kullan'),
        el('button', { type: 'button', class: 'yazi-dugme', 'data-is': 'benimki', onclick: () => { degistir(() => { c.ilk = a.cumle; }); listele(); } }, 'Benimki doğru')));
  }

  function adimSatiri(a, i) {
    const buAcik = acik === a.id;
    const inceleme = sira.inceleme.find(x => x.adim === a.id);
    const tasinir = sira.dizi.includes(a.id);    // "Ayağa kaldırma" sıranın değil, sonun parçası
    const dugme = (yon, metin) => el('button', { type: 'button', 'data-is': yon < 0 ? 'yukari' : 'asagi', 'data-odak': `${yon}-${a.id}`, disabled: !sira.dizi[sira.dizi.indexOf(a.id) + yon], onclick: () => tasi(a.id, yon) }, metin);
    return el('li', { 'data-kod': a.id, 'data-acik': buAcik, 'data-oynuyor': film?.adim === i + 1 },
      el('button', { type: 'button', class: 'adim', 'aria-expanded': String(buAcik), 'data-odak': 'ac-' + a.id, onclick: () => ac(buAcik ? null : a.id) },
        el('i', {}, String(i + 1)), el('span', {}, el('b', {}, a.ad), el('span', {}, sira.cumle[a.id]?.metin || a.cumle), inceleme && !buAcik ? el('small', {}, 'Bunu biz inceleyeceğiz') : null)),
      buAcik ? el('div', { class: 'adim-ici' },
        yazilan === a.id ? cumleKutusu(a) : el('div', { class: 'araclar' },
          tasinir ? [dugme(-1, 'Yukarı al'), dugme(1, 'Aşağı al')] : null,
          el('button', { type: 'button', class: 'yazi-dugme', 'data-is': 'cumle', 'data-odak': 'yaz-' + a.id, onclick: () => { engeliKapat(); yazilan = a.id; listele(); liste.querySelector('textarea')?.focus(); } }, 'Cümleyi düzelt')),
        engel?.kod === a.id ? engelKutusu() : null,
        inceleme ? incelemeKutusu(inceleme) : null) : null,
      yazilan === a.id ? null : eskiyenCumle(a));
  }
  function listele() {
    yenidenKur(liste, adimlar.map(adimSatiri));
  }

  /* ==================== Onay ve gönderme ==================== */

  const dosya = () => {
    const urun = siraliUrun(t, defter);
    const inceleme = sira.inceleme.map(i => ({ adim: adi(i.adim), yon: i.yon, komsu: adi(i.komsu), not: i.not }));
    return new File([urunGonderisi(urun, { onay: t.onay, tarih: new Date().toISOString(), inceleme })], gonderiAdi(t.ad), { type: 'text/plain' });
  };
  function alttakiler() {
    const n = sira.inceleme.length;
    const ilkHali = degisti(sira) && !sira.onay ? el('button', { type: 'button', class: 'yazi-dugme', 'data-is': 'ilk-hali', onclick: () => {
      if (!confirm('Sıra ve cümleler bizim hazırladığımız hâle dönsün mü?')) return;
      Object.assign(sira, yeniSira(defter));
      kaydet(t);
      adimlar = defter.adimlar(sira.dizi);
      acik = null;
      yazilan = null;
      engeliKapat();
      listele();
      alttakiler();
      filmiYenile();
    } }, 'İlk hâline dön') : null;
    const icerik = n
      ? [el('p', { class: 'uyari dolu' }, `${n === 1 ? 'Bir adımı' : `${n} adımı`} biz inceleyeceğiz. Ürünü şimdi gönderin, düzeltip size geri yollayacağız.`), gonder(t, dosya)]
      : sira.onay
        ? [el('p', { class: 'onaylandi', role: 'status' }, `Bu sırayı ${gunu(sira.onay)} günü onayladınız.`), gonder(t, dosya)]
        : gonderiAcik
          ? [el('p', { class: 'soluk' }, 'Sırayı onaylamadınız. Ürünü size geri yollarken yeniden soracağız.'), gonder(t, dosya)]
          : [el('button', { type: 'button', class: 'ana genis', 'data-is': 'sira-dogru', onclick: () => {
            engeliKapat();
            sira.onay = new Date().toISOString();
            acik = null;
            yazilan = null;
            kaydet(t);
            hemenKaydet();
            listele();
            alttakiler();
          } }, 'Bu sıra doğru'),
          el('button', { type: 'button', class: 'yazi-dugme', 'data-is': 'bakamam', onclick: () => { gonderiAcik = true; alttakiler(); } }, 'Şimdi bakamam, böyle gönder')];
    altta.replaceChildren(...icerik, ...[ilkHali].filter(Boolean));
  }

  ekranYaz('sira', el('div', { class: 'mobilya sira' },
    el('div', { class: 'tutan' }, filmYeri, kumanda),
    el('div', { class: 'yazan' },
      baslik('Sizde de böyle mi kuruluyor?', 'Başkaysa adıma dokunup yerini ya da cümlesini değiştirin.', t.ad.trim() || TURLER[t.tur].ad),
      sifirlandi ? el('p', { class: 'uyari dolu' }, 'Ürünü değiştirdiğiniz için adımlar yeniden dizildi.') : null,
      duyuru, liste, altta)));
  ekrandanCikinca(() => {
    clearTimeout(bekleyen);
    film?.kapat();
    film = null;
  });
  if (sifirlandi) kaydet(t);
  listele();
  alttakiler();
  filmDurumu();
  filmiAc();
}

export const siraHazirMi = t => t.yol === 'mobilya' && !!t.onay;
export const sirayaGit = t => git(t, 'sira');
