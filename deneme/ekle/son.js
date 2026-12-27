// Son ekran: "Boyu doğru mu?" → Telefonumda dene → Gönder. Ürün bu telefonda hazırlanır, sunucuya gitmez.
import { el } from '../ortak/el.js?v=495c86e3';
import { gonderiAdi, urunGonderisi } from '../motor/gonderi.js';
import { govdeUret, govdeUrunu, VARSAYILAN } from '../motor/sablon-govde.js';
import { cm, kodYap, olcuYazisi, TURLER } from '../motor/urun.js';
import { basitUrunYap } from './basit.js?v=495c86e3';
import { baslik, ekranYaz, git, govde, hemenKaydet, kaydet } from './cerceve.js?v=495c86e3';
import { gonder } from './gonder.js?v=495c86e3';
import { sirayaGit } from './sira.js?v=495c86e3';

const oda = window.__oda;
export const uretici = () => Promise.all([import('../motor/uretim.js'), import('../motor/kiyas.js'), import('../motor/izle.js')]);
const urunYap = t => (t.yol === 'mobilya' ? govdeUrunu({ kod: kodYap(t.ad), ad: t.ad.trim(), girdi: t.girdi, onay: null }) : basitUrunYap(t));

const adresler = [];                             // önceki denemenin dosyaları bellekte birikmesin
function adresYap(blob) {
  const a = URL.createObjectURL(blob);
  adresler.push(a);
  return a;
}

const KUCUK_AD = { kavela: 'kavela', mil: 'mil', kilit: 'kilit', vida: 'vida', civi: 'çivi', pim: 'raf pimi', mentese: 'menteşe', kulp: 'kulp', ayak: 'ayak', ayakVidasi: 'ayak vidası' };
function parcalar(urun) {
  const say = new Map();
  for (const b of urun.baglar) say.set(b.tip, (say.get(b.tip) || 0) + 1);
  const panel = new Map();
  for (const p of urun.parcalar) {
    const olcu = [...p.b].sort((a, b) => b - a).slice(0, 2).map(cm).join(' × ');
    const k = `${p.etiket}|${olcu}`;
    panel.set(k, { ad: panel.has(k) ? panel.get(k).ad : p.ad, olcu, adet: (panel.get(k)?.adet || 0) + 1 });
  }
  return [...[...panel.values()].map(p => [p.adet, `${p.ad}, ${p.olcu} cm`]), ...[...say].map(([tip, n]) => [n, KUCUK_AD[tip] || tip])];
}

let sayac = 0;

export async function sonEkran(t) {
  const no = ++sayac;
  const gecerli = () => no === sayac && location.hash === `#${t.no}-boy`;
  for (const a of adresler.splice(0)) URL.revokeObjectURL(a);
  const duzelt = () => git(t, t.yol === 'mobilya' ? 'olcu' : 'basit');
  const resimYeri = el('div', { class: 'kiyas' }, el('p', {}, 'Hazırlanıyor…'));
  const aciklama = el('p', { class: 'giris' });
  const altta = el('div', { class: 'altta' });
  ekranYaz('boy', baslik('Boyu doğru mu?'), resimYeri, aciklama, altta);
  document.body.dataset.uretim = 'suruyor';

  let urun;
  let motor;
  let kamera = null;                             // kameraya hazır dosya: { ad, baslik }
  let soruldu = false;
  let secilen = 0;                               // ekranda seçili ölçü; geç biten eskisi öne geçmesin
  try {
    await new Promise(r => setTimeout(r, 30));   // "Hazırlanıyor" yazısı ekrana çıksın, sonra ağır iş başlasın
    urun = await urunYap(t);
    motor = await uretici();
    await olcuGoster(0);
  } catch (h) {
    if (!gecerli()) return;
    console.warn(h);
    document.body.dataset.uretim = 'hata';
    resimYeri.replaceChildren(el('p', {}, motor === undefined && !navigator.onLine ? 'İnternet yok. Bağlanınca sayfayı yenileyin.' : 'Ürün hazırlanamadı.'));
    altta.replaceChildren(el('button', { type: 'button', class: 'genis', onclick: duzelt }, 'Geri dönüp düzeltin'));
    return;
  }

  // Bir ölçünün resmi, sonra kamera için dosyası
  async function olcuGoster(i) {
    const [{ uret, urunKur }, { kiyasResmi, KIYASLAR }] = motor;
    const yer = TURLER[urun.tur].yer;
    const guncel = () => gecerli() && secilen === i;
    const { sahne } = await urunKur(urun, { olcu: i });
    const { resim, tur } = await kiyasResmi(sahne, { yer, olcu: urun.olculer[i] });
    if (!guncel()) return;
    const kiyas = KIYASLAR[tur];
    resimYeri.replaceChildren(el('img', { src: adresYap(resim), width: 960, height: 720, alt: `${urun.ad}, yanında ${kiyas.ad}` }));
    aciklama.replaceChildren(el('b', {}, olcuYazisi(urun, i)), el('br'), `Yanındaki ${kiyas.ad} ${kiyas.boy} boyunda.`);
    if (!soruldu) sor();                         // resim yeter, telefon dosyası o cevap verirken hazırlanır
    soruldu = true;
    if (oda.tur === 'bilgisayar') return bitti();
    const ad = `deneme-${no}-${i}`;
    const iphone = oda.tur.startsWith('iphone');
    const c = await uret(urun, { olcu: i, istenen: [iphone ? 'usdz' : 'glb'] });
    if (!guncel()) return;
    const adres = adresYap(c.usdz || c.glb);
    oda.tanit(ad, { glb: adres, usdz: adres, yazi: '' });
    kamera = { ad, baslik: olcuYazisi(urun, i) };
    kamerayiBagla();
    bitti();
  }
  function bitti() {
    document.body.dataset.uretim = 'hazir';
  }

  function kamerayiBagla() {
    const d = altta.querySelector('#dene');
    if (!d || !kamera) return;
    d.dataset.model = kamera.ad;
    d.dataset.baslik = kamera.baslik;
    d.querySelector('.yazi').textContent = 'Kamera açılır, ürünü odanıza koyarsınız.';
    d.disabled = false;
    oda.yenile();
  }

  function olcuSecimi() {
    if (urun.olculer.length < 2) return null;
    return el('div', { class: 'secenek', role: 'radiogroup', 'aria-label': 'Ölçü', onchange: async e => {
      document.body.dataset.uretim = 'suruyor';
      secilen = Number(e.target.value);
      kamera = null;
      const d = altta.querySelector('#dene');
      if (d) {
        d.disabled = true;
        d.querySelector('.yazi').textContent = 'Hazırlanıyor…';
      }
      await olcuGoster(secilen);
    } }, urun.olculer.map((o, i) => el('label', {}, el('input', { type: 'radio', name: 'olcu', value: i, checked: i === 0 }), el('span', {}, o.ad))));
  }

  function sor() {
    aciklama.after(...[olcuSecimi()].filter(Boolean));
    if (t.onay) return onaylandi();
    altta.replaceChildren(el('div', { class: 'yan-yana' },
      el('button', { type: 'button', class: 'ana', 'data-is': 'dogru', onclick: () => { t.onay = new Date().toISOString(); kaydet(t); hemenKaydet(); onaylandi(); } }, 'Evet, doğru'),
      el('button', { type: 'button', 'data-is': 'duzelt', onclick: duzelt }, 'Hayır, düzelteyim')));
  }

  function onaylandi() {
    const mobilya = t.yol === 'mobilya';
    govde.querySelector('h1').textContent = mobilya ? 'Boyu tamam' : 'Ürününüz hazır';
    if (!mobilya) urun.onay = t.onay;            // mobilyada sıranın da onayı gerekir, o sonraki ekranda sorulur
    const dosya = () => new File([urunGonderisi(urun, { onay: t.onay, tarih: new Date().toISOString() })], gonderiAdi(t.ad), { type: 'text/plain' });
    altta.replaceChildren(...[
      oda.tur === 'bilgisayar' ? bilgisayarda() : el('div', { class: 'dugmeler' }, el('button', { type: 'button', id: 'dene', disabled: true }, el('b', {}, 'Telefonumda dene'), el('span', { class: 'yazi' }, 'Hazırlanıyor…'))),
      el('div', { class: 'uyari', id: 'uyari', role: 'status' }, el('p', {}), el('button', { id: 'adresKopya', type: 'button', hidden: true }, 'Bağlantıyı kopyala')),
      mobilya ? sonrakiIs() : gonder(t, dosya),
      mobilya ? mobilyaBilgisi() : null,
      el('p', { class: 'don' }, el('button', { type: 'button', class: 'yazi-dugme', 'data-is': 'duzelt', onclick: () => { t.onay = null; if (t.sira) t.sira.onay = null; kaydet(t); duzelt(); } }, 'Ürünü düzelt')),
    ].filter(Boolean));
    kamerayiBagla();
  }

  // Bilgisayarda kamera yok. Mobilya fotoğrafsızdır, bağlantıya sığar: karekodla telefona geçer
  function bilgisayarda() {
    if (t.yol !== 'mobilya') return el('p', { class: 'soluk' }, 'Kamerayla denemek için ürünü telefonunuzdan ekleyin.');
    const yeri = el('div', { class: 'karekod' });
    const betik = el('script', { src: new URL('../ortak/qrcode.min.js?v=495c86e3', import.meta.url).href });
    betik.onload = () => {
      yeri.innerHTML = new window.QRCode({ content: location.href.split('#')[0] + baglantiYaz(t), padding: 0, ecl: 'L', join: true, container: 'svg-viewbox', color: '#17251c', background: '#ffffff', xmlDeclaration: false }).svg();
      yeri.firstElementChild.setAttribute('role', 'img');
      yeri.firstElementChild.setAttribute('aria-label', 'Bu ürünün karekodu');
      yeri.append(el('p', {}, 'Karekodu telefonunuzla okutun, ürünü kamerayla odanıza koyun.'));
    };
    document.head.append(betik);
    return yeri;
  }

  // Mobilya burada bitmez: alıcı onu kendi kuracak, sırasına da bakılır
  function sonrakiIs() {
    return el('section', { class: 'baglanti' },
      el('button', { type: 'button', class: 'ana genis', 'data-is': 'siraya', onclick: () => sirayaGit(t) }, 'Kurulumuna bakın'),
      el('p', { class: 'soluk' }, `Son iş: ${urun.adimlar.length} adımlık kurulum filmini izleyip sırasını onaylayın. Sonra gönderirsiniz.`));
  }

  function mobilyaBilgisi() {
    const { uyarilar } = govdeUret(t.girdi);
    return el('div', {},
      uyarilar.length ? el('details', { open: true }, el('summary', {}, 'Dikkat'), el('ul', { class: 'liste' }, uyarilar.map(u => el('li', {}, u)))) : null,
      el('details', {}, el('summary', {}, 'Kutudaki parçalar'), el('table', {}, el('tbody', {}, parcalar(urun).map(([n, ad]) => el('tr', {}, el('th', { scope: 'row' }, ad), el('td', {}, String(n))))))));
  }
}

/* ---------- Mobilyanın bağlantısı: #m1_… ---------- */

// Yalnız türün hazır hâlinden farklı olanlar yazılır, karekod kolay okunsun
export function baglantiYaz(t) {
  const ilk = VARSAYILAN(t.tur);
  const fark = Object.fromEntries(Object.entries(t.girdi).filter(([k, v]) => k === 'tur' || JSON.stringify(v) !== JSON.stringify(ilk[k])));
  const veri = new TextEncoder().encode(JSON.stringify([t.ad.trim(), fark]));
  return '#m1_' + btoa(String.fromCharCode(...veri)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export function baglantiOku(hash) {
  try {
    const ham = atob(hash.replace(/^#m1_/, '').replaceAll('-', '+').replaceAll('_', '/'));
    const [ad, fark] = JSON.parse(new TextDecoder().decode(Uint8Array.from(ham, h => h.charCodeAt(0))));
    const girdi = { ...VARSAYILAN(fark.tur), ...fark };
    govdeUrunu({ kod: 'x', ad: 'x', girdi });    // bozuksa burada durur
    return { yol: 'mobilya', tur: girdi.tur, ad: String(ad).slice(0, 70), girdi, yazilan: { en: cm(girdi.en), boy: cm(girdi.boy), derin: cm(girdi.derin) } };
  } catch {
    return null;
  }
}
