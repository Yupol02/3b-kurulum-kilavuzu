// Ürün sayfası: ölçü seçimi, çevirerek bakma, kurulumu adım adım izleme, Salonuma ekleme.
import { salonOku, yaz } from './depo.js?v=36bb0107';
import { urunCikar, urunEkle } from './liste.js?v=36bb0107';

const oda = window.__oda;
const $ = s => document.querySelector(s);
const { urun: kod, kok } = document.body.dataset;
const magazaKoku = new URL(kok, location.href);
const yer = yol => new URL(yol, magazaKoku).href;

// Ürünün bilgisi sayfanın içinde gelir: kamera düğmesi ayrı bir dosyanın inmesini beklemesin
const urun = JSON.parse($('#urunBilgisi').textContent);
let olcu = 0;

/* ---------- Kamera: düğmelerin açacağı dosyalar ---------- */
for (const [i, o] of urun.olculer.entries()) {
  const yazi = yer(`${kod}/boy-${i}.html`);
  oda.tanit(`${kod}-${i}`, { glb: yer(o.glb), usdz: yer(o.usdz), yazi });
  oda.tanit(`${kod}-${i}-a4`, { usdz: yer(o.usdzA4), yazi });
}
if (urun.kurulum) {
  const { glb, usdz, adimlar, bitis } = urun.kurulum;
  oda.tanit(`${kod}-kurulum`, { glb: yer(glb), usdz: yer(usdz), yazi: yer(`${kod}/boy-0.html`), adimlar, bitis });
}

/* ---------- Ölçü ---------- */
function olcuSec(i) {
  olcu = urun.olculer[i] ? i : 0;
  const { yazi } = urun.olculer[olcu];
  const secim = $(`[name=olcu][value="${olcu}"]`);
  if (secim) secim.checked = true;
  $('#olcu').textContent = yazi;
  $('#koy').dataset.model = `${kod}-${olcu}`;
  $('#koy').dataset.baslik = yazi;
  $('#koyA4').dataset.model = `${kod}-${olcu}-a4`;
  if (cevrilen) cevrilen.src = oda.adres(yer(urun.olculer[olcu].glb));
  salonDugmesi();
  oda.yenile();
}
$('.secenek')?.addEventListener('change', e => {
  olcuSec(Number(e.target.value));
  history.replaceState(null, '', olcu ? `#olcu-${olcu + 1}` : location.pathname);
});

/* ---------- Salonum ---------- */
const salonda = () => salonOku().odalar[0].urunler.some(u => u.kod === kod && u.olcu === olcu);
function salonDugmesi() {
  const var_ = salonda();
  $('#salonaEkle').textContent = var_ ? 'Salonumda, çıkar' : 'Salonuma ekle';
  $('#salonaEkle').setAttribute('aria-pressed', var_);
}
$('#salonaEkle').addEventListener('click', () => {
  const liste = salonOku();
  yaz(salonda() ? urunCikar(liste, kod, olcu) : urunEkle(liste, kod, olcu));
  salonDugmesi();
});
addEventListener('pageshow', salonDugmesi);

/* ---------- Sayfanın içinde 3 boyut ---------- */
async function goruntu(ozellikler) {
  await oda.kitaplik();
  const mv = document.createElement('model-viewer');
  const hepsi = { 'camera-controls': '', 'touch-action': 'pan-y', 'interaction-prompt': 'none', 'disable-tap': '', 'shadow-intensity': '1', 'shadow-softness': '1', loading: 'eager', ...ozellikler };
  for (const [k, v] of Object.entries(hepsi)) mv.setAttribute(k, v);
  return mv;
}

let cevrilen = null;
$('#cevir').addEventListener('click', async e => {
  const dugme = e.currentTarget;
  dugme.disabled = true;
  dugme.textContent = 'Hazırlanıyor…';
  try {
    const mv = await goruntu({ src: oda.adres(yer(urun.olculer[olcu].glb)), alt: urun.ad, 'camera-orbit': '-28deg 74deg auto', 'min-camera-orbit': 'auto 20deg auto', 'max-camera-orbit': 'auto 92deg auto' });
    mv.addEventListener('load', () => {
      $('#sahne').classList.add('canli');
      dugme.remove();
    }, { once: true });
    mv.addEventListener('error', () => {
      mv.remove();
      cevrilen = null;
      dugme.textContent = 'Açılmadı, yeniden deneyin';
      dugme.disabled = false;
    }, { once: true });
    cevrilen = mv;
    $('#sahne').append(mv);
  } catch {
    dugme.textContent = 'Açılmadı, yeniden deneyin';
    dugme.disabled = false;
  }
});

/* ---------- Kurulum ---------- */
const cumleler = urun.kurulum?.adimlar ?? [];
const SON = cumleler.length + 1;                        // son durak: bitmiş ürün
const azHareket = matchMedia('(prefers-reduced-motion: reduce)');
let film = null;
let adim = 1;

/* Kamera bütün parçaları alacak uzaklıkta durur; adımdan adıma oynamaz, izleyen yerini kaybetmesin. */
function kadraj() {
  const [x0, y0, z0, x1, y1, z1] = JSON.parse($('#film').dataset.alan);
  // Gövde ortada kalsın: bekleyen parçalar önde durur, tam ortaya bakınca gövde kenara kayıyor
  const orta = [(x0 + x1) / 2, (y0 + y1) / 2 * .7, (z0 + z1) / 2 * .4];
  const yaricap = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2;
  return { 'camera-target': orta.map(v => v.toFixed(3) + 'm').join(' '), 'camera-orbit': `-24deg 62deg ${(yaricap / Math.sin(15 * Math.PI / 180) * .9).toFixed(2)}m`, 'field-of-view': '30deg', 'min-camera-orbit': 'auto 10deg 0.6m', 'max-camera-orbit': 'auto 95deg 9m' };
}

async function filmiKur() {
  const kutu = $('#film');
  if (film || kutu.dataset.durum === 'iniyor') return;
  kutu.dataset.durum = 'iniyor';
  try {
    const mv = await goruntu({ src: oda.adres(yer(urun.kurulum.glb)), alt: `${urun.ad}, kurulum`, 'animation-crossfade-duration': '0', ...kadraj() });
    await new Promise((tamam, ret) => {
      mv.addEventListener('load', tamam, { once: true });
      mv.addEventListener('error', () => ret(new Error('kurulum inmedi')), { once: true });
      kutu.append(mv);
    });
    film = mv;
    kutu.dataset.durum = 'hazir';
    adimaGit(adim);
  } catch {
    kutu.dataset.durum = 'hata';
    kutu.querySelector('model-viewer')?.remove();
    kutu.querySelector('p').textContent = 'Kurulum açılmadı. Bağlantınızı denetleyip sayfayı yenileyin. Adımları aşağıdan okuyabilirsiniz.';
    $('#kurulum details').open = true;
  }
}

async function adimaGit(n) {
  adim = Math.min(SON, Math.max(1, n));
  const bitti = adim === SON;
  $('#adimNo').textContent = bitti ? 'Bitti' : `Adım ${adim} / ${cumleler.length}`;
  $('#adimYazi').textContent = bitti ? urun.kurulum.bitis : cumleler[adim - 1];
  $('[data-adim="-1"]').disabled = adim === 1;
  $('[data-adim="1"]').disabled = bitti;
  for (const d of document.querySelectorAll('[data-git]')) d.setAttribute('aria-current', Number(d.dataset.git) === adim ? 'step' : 'false');
  if (!film) return;
  await oda.oynat(film, bitti ? 'bitis' : `adim-${adim}`);
  if (azHareket.matches) {
    film.pause();
    film.currentTime = film.duration;
  }
}

function kurulumAc(ac) {
  $('#kurulum').hidden = !ac;
  $('#kur').setAttribute('aria-expanded', ac);
  oda.yenile();
  if (!ac) return;
  $('#kurulum').scrollIntoView({ block: 'start', behavior: azHareket.matches ? 'auto' : 'smooth' });
  filmiKur();
}

if (urun.kurulum) {
  $('#kur').addEventListener('click', () => kurulumAc($('#kurulum').hidden));
  $('#kurulum').addEventListener('click', e => {
    const dugme = e.target.closest('[data-adim],[data-git]');
    if (!dugme) return;
    if (dugme.dataset.git) {
      adimaGit(Number(dugme.dataset.git));
      $('#film').scrollIntoView({ block: 'nearest' });
    } else adimaGit(adim + Number(dugme.dataset.adim));
  });
  adimaGit(1);
}

/* ---------- Bağlantıdaki istek: #olcu-2, #kur ---------- */
function istek() {
  const m = /olcu-(\d+)/.exec(location.hash);
  olcuSec(m ? Number(m[1]) - 1 : 0);
  if (urun.kurulum && /\bkur\b/.test(location.hash)) kurulumAc(true);
}
addEventListener('hashchange', istek);
istek();
document.body.dataset.hazir = '';
