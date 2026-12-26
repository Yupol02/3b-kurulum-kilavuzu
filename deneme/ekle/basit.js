// Kurulmayan ürün: fotoğraf, iki ölçü, ad. Yuvarlak üründe kenar, düz üründe dört köşe fotoğrafta gösterilir.
import { el } from '../ortak/el.js?v=a557af4c';
import { kenarBul, kenarCiz } from '../motor/foto.js';
import { duzlestir, koseBul, koseOrani, TAM } from '../motor/duzle.js';
import { basitUrun } from '../motor/gonderi.js';
import { cm, olcuAlanlari, TURLER } from '../motor/urun.js';
import { adKutusu, baslik, ekranYaz, git, hemenKaydet, kaydet, kutucuk, olcuOku, tamamMi } from './cerceve.js?v=a557af4c';
import { fotoAl, fotoSec, jpeg, kucult, noktalar, veriAdresi } from './foto.js?v=a557af4c';
import { koseSecici } from './kose.js?v=a557af4c';

const PAY = .06;                                 // yazılan ölçü fotoğraftan bu kadar ayrılırsa bir kez sorulur
const KENAR_ICIN = 1000;                         // kenar bu boydaki kopyada aranır; telefonda bekletmesin
const YUZEY = 1600;                              // düzleştirilen resmin uzun kenarı, nokta

export const yuvarlakMi = t => t.bicim === 'yuvarlak';
const daire = t => t.bicim === 'yuvarlakDuz';
export const alanlari = t => olcuAlanlari({ tur: t.tur, sablon: { ad: t.bicim } });
export const turAdi = t => (daire(t) ? TURLER[t.tur].diger.ad : TURLER[t.tur].ad);

const ORNEK_AD = { vazo: 'Mat krem vazo', saksi: 'Toprak saksı', kase: 'Meyve kâsesi', abajur: 'Keten abajur', tablo: 'Çerçeveli tablo', hali: 'Jüt halı', kutu: 'Hasır kutu' };
const CEKIM = {
  yuvarlak: ['Arkası düz renk bir duvar olsun, ürünün rengine benzemesin.', 'İki metre geriden, yakınlaştırarak çekin.', 'Ürünün tamamı görünsün, telefon ürünün ortası hizasında dursun.'],
  duvar: ['Tam karşısından çekin.', 'Dört köşesi de görünsün.', 'Üstüne gölge ya da parlama düşmesin.'],
  zemin: ['Ayakta durup yukarıdan çekin.', 'Kenarlarının hepsi görünsün.', 'Üstünde eşya ve gölge olmasın.'],
  kutu: ['Ön yüzünü tam karşısından çekin.', 'Ön yüzün dört köşesi de görünsün.', 'Üstüne gölge ya da parlama düşmesin.'],
};
const cekim = t => (yuvarlakMi(t) ? CEKIM.yuvarlak : t.tur === 'kutu' ? CEKIM.kutu : t.tur === 'hali' ? CEKIM.zemin : CEKIM.duvar);

/* ==================== Hazır ürün ==================== */

// Halıda "boy" uzun kenardır; fotoğraf yan çekildiyse köşeler çeyrek tur çevrilir
function koseSirala(t, [k0, k1, k2, k3], o, W, H) {
  const yan = t.tur === 'hali' && o.boy > o.en && koseOrani([k0, k1, k2, k3], W, H) > 1;
  return yan ? [k1, k2, k3, k0] : [k0, k1, k2, k3];
}

// Taslaktan ürün dosyası; fotoğraf içinde
export async function basitUrunYap(t) {
  const alanlar = alanlari(t);
  const olculer = t.olculer.map(satir => Object.fromEntries(alanlar.map(a => [a.alan, olcuOku(satir[a.alan], a).mm])));
  let foto = t.foto;
  if (!yuvarlakMi(t)) {
    const tuval = await fotoAl(t.foto);
    const o = daire(t) ? { en: 1, boy: 1 } : olculer[0];
    const k = YUZEY / Math.max(o.en, o.boy);
    const [en, boy] = [o.en, o.boy].map(v => Math.max(64, Math.round(v * k)));
    const duz = duzlestir(noktalar(tuval), koseSirala(t, t.koseler, o, tuval.width, tuval.height), en, boy);
    const cikan = el('canvas', { width: en, height: boy });
    cikan.getContext('2d').putImageData(new ImageData(duz.data, en, boy), 0, 0);
    foto = await jpeg(cikan);
  }
  return basitUrun({ ad: t.ad, tur: t.tur, bicim: t.bicim, olculer, foto: await veriAdresi(foto), onay: t.onay });
}

/* ==================== Ekran ==================== */

export async function basitEkran(t) {
  const alanlar = alanlari(t);
  let kenar = null;                              // yuvarlak üründe fotoğraftan okunan biçim
  let sorulan = '';                              // uyuşmazlığı bir kez sorulan ölçü
  let oranFoto = null;                           // fotoğrafın eni ve boyu, nokta

  /* ---------- Fotoğraf ---------- */
  const fotoYeri = el('div', { class: 'foto-yeri' });
  const durum = el('p', { class: 'durum', role: 'status' });
  const baska = () => fotoSec({ yazi: 'Başka fotoğraf', sinif: 'kucuk', secildi: yeniFoto });

  function bosFoto(mesaj = '') {
    fotoYeri.replaceChildren(fotoSec({ yazi: 'Fotoğraf çekin ya da seçin', sinif: 'buyuk', secildi: yeniFoto }), el('ul', { class: 'cekim' }, cekim(t).map(c => el('li', {}, c))));
    durum.textContent = mesaj;
    durum.classList.toggle('hatali', !!mesaj);
  }

  function kenarGoster(tuval) {
    const kopya = kucult(tuval, KENAR_ICIN);
    const boy = olcuOku(t.olculer[0].boy, alanlar[0]).mm || 300;
    durum.classList.remove('hatali');
    try {
      kenar = kenarBul(kopya, boy);
      const cizim = kenarCiz(kopya, kenar);
      cizim.setAttribute('role', 'img');
      cizim.setAttribute('aria-label', 'Fotoğrafınız, ürünün bulunan kenarı kırmızı çizgili');
      fotoYeri.replaceChildren(el('div', { class: 'foto-cerceve' }, cizim), baska());
      durum.textContent = kenar.uyari.length ? `${kenar.uyari.join('. ')}. Yeniden çekerseniz daha iyi olur.` : 'Kırmızı çizgi ürünün kenarından geçmeli. Geçmiyorsa yeniden çekin.';
    } catch {
      kenar = null;
      kopya.setAttribute('role', 'img');
      kopya.setAttribute('aria-label', 'Fotoğrafınız');
      fotoYeri.replaceChildren(el('div', { class: 'foto-cerceve' }, kopya), baska());
      durum.classList.add('hatali');
      durum.replaceChildren('Ürünü arkasındaki duvardan ayıramadık. Başka renk, düz bir duvarın önünde yeniden çekin. Olmuyorsa ', el('button', { type: 'button', class: 'yazi-dugme', 'data-is': 'biz', onclick: bizHazirlayalim }, 'gönderin, biz hazırlayalım'), '.');
    }
  }

  function koseGoster(tuval) {
    fotoYeri.replaceChildren(koseSecici({ tuval, koseler: t.koseler, yuvarlak: daire(t), degisti: k => { t.koseler = k; kaydet(t); } }), baska());
    durum.classList.remove('hatali');
    durum.textContent = daire(t) ? 'Çizgiyi halının kenarına oturtun: dört noktayı parmağınızla çekin.' : 'Dört noktayı ürünün köşelerine çekin.';
  }

  async function yeniFoto(dosya) {
    durum.classList.remove('hatali');
    durum.textContent = 'Fotoğraf okunuyor…';
    try {
      const tuval = await fotoAl(dosya);
      t.foto = await jpeg(tuval);
      t.koseler = yuvarlakMi(t) ? null : koseBul(noktalar(kucult(tuval, 400)), { yuvarlak: daire(t) }) || TAM.map(([x, y]) => [.12 + x * .76, .12 + y * .76]);
      kaydet(t);
      fotoGoster(tuval);
    } catch (h) {
      bosFoto(h.message);
    }
  }
  function fotoGoster(tuval) {
    oranFoto = [tuval.width, tuval.height];
    if (yuvarlakMi(t)) kenarGoster(tuval);
    else koseGoster(tuval);
  }

  async function bizHazirlayalim() {
    const yazili = alanlar.filter(a => t.olculer[0][a.alan]).map(a => `${a.yazi.toLocaleLowerCase('tr')} ${t.olculer[0][a.alan]}`).join(', ');
    Object.assign(t, { yol: 'farkli', fotolar: [t.foto], olculerYazi: yazili && yazili + ' cm' });
    kaydet(t);
    await hemenKaydet();
    git(t, 'farkli');
  }

  /* ---------- Ölçüler ---------- */
  const olculerYeri = el('div', { class: 'olculer-yeri' });
  let kutular = [];
  function olculeriKur() {
    kutular = t.olculer.map((satir, i) => alanlar.map(a => kutucuk({
      yazi: a.yazi, ipucu: i ? '' : a.ipucu, deger: satir[a.alan] ?? '', birim: 'cm', enUzun: 9, odak: `${a.alan}-${i}`, degisti: v => { satir[a.alan] = v; kaydet(t); },
    })));
    olculerYeri.replaceChildren(
      ...kutular.map((satir, i) => el('div', { class: 'olcu-ucu', 'data-n': alanlar.length }, satir.map(k => k.kap),
        i ? el('button', { type: 'button', class: 'yazi-dugme cikar', 'aria-label': `${i + 1}. ölçüyü çıkar`, onclick: () => { t.olculer.splice(i, 1); kaydet(t); olculeriKur(); } }, 'Çıkar') : null)),
      t.olculer.length < 12 ? el('button', { type: 'button', class: 'yazi-dugme', 'data-is': 'baska-olcu', onclick: () => { t.olculer.push({}); kaydet(t); olculeriKur(); kutular.at(-1)[0].giris.focus(); } }, 'Aynı ürünün başka ölçüsü de var') : '');
  }
  olculeriKur();

  /* ---------- Devam ---------- */
  // Fotoğraftaki oran yazılan ölçüyü tutmuyorsa satıcıya bir kez sorulur; "devam" derse kendi ölçüsü geçer
  function uyusmazlik(mm) {
    const [a, b] = alanlar;
    if (kenar) {
      const gorunen = kenar.oran * mm.boy;
      return Math.abs(gorunen / mm.cap - 1) > PAY ? `Fotoğrafta çap yaklaşık ${cm(Math.round(gorunen / 10) * 10)} cm görünüyor, siz ${cm(mm.cap)} yazdınız. Ölçüyü bir daha bakın. Doğruysa yeniden Devam deyin.` : '';
    }
    if (daire(t) || t.tur === 'hali' || !oranFoto) return '';
    const yazilan = mm.en / mm.boy;
    const foto = koseOrani(t.koseler, ...oranFoto);
    return (foto > 1.15 && yazilan < .87) || (foto < .87 && yazilan > 1.15) ? `Fotoğrafta ürün ${foto > 1 ? 'enine' : 'boyuna'} uzun, yazdığınız ölçüde tersi. ${a.yazi} ile ${b.yazi.toLocaleLowerCase('tr')} yer değişmiş olabilir. Doğruysa yeniden Devam deyin.` : '';
  }
  const ad = adKutusu(t, ORNEK_AD[t.tur]);

  async function devam() {
    if (!t.foto) {
      bosFoto('Önce ürünün fotoğrafını ekleyin.');
      fotoYeri.scrollIntoView({ block: 'center' });
      return;
    }
    const okunan = t.olculer.map(satir => alanlar.map(a => olcuOku(satir[a.alan], a)));
    const hatalar = kutular.flatMap((satir, i) => satir.map((k, j) => [k, okunan[i][j].hata]));
    if (!tamamMi([...hatalar, [ad, t.ad.trim() ? '' : 'Ürünün adını yazın.']])) return;
    if (yuvarlakMi(t) && !kenar) {
      fotoYeri.scrollIntoView({ block: 'start' });
      return;
    }
    const mm = Object.fromEntries(alanlar.map((a, j) => [a.alan, okunan[0][j].mm]));
    const soru = uyusmazlik(mm);
    if (soru && sorulan !== JSON.stringify(mm)) {
      sorulan = JSON.stringify(mm);
      kutular[0].at(-1).hataYaz(soru);
      kutular[0].at(-1).giris.focus();
      return;
    }
    await hemenKaydet();
    git(t, 'boy');
  }

  ekranYaz('basit', baslik(turAdi(t)), fotoYeri, durum, olculerYeri, ad.kap, el('button', { type: 'button', class: 'ana genis', 'data-is': 'devam', onclick: devam }, 'Devam'));
  if (!t.foto) return bosFoto();
  fotoGoster(await fotoAl(t.foto));
}
