// Sipariş, Salonum ve proje. Adreste # varsa gelen liste gösterilir, yoksa kendi listeniz düzenlenir.
import { oku, salonOku, yaz } from './depo.js?v=36bb0107';
import { bosListe, listeOku, listeYaz, ODALAR, SINIR, urunCikar, urunEkle, urunSayisi } from './liste.js?v=36bb0107';

const { sayfa, kok, magaza } = document.body.dataset;
const TIP = { siparis: 'siparis', salonum: 'liste', proje: 'proje' }[sayfa];
const magazaKoku = new URL(kok, location.href);
const yer = yol => new URL(yol, magazaKoku).href;
const govde = document.querySelector('#liste');
const { urunler, gruplar, magaza: magazaBilgi } = await fetch(yer('urunler.json?v=36bb0107')).then(r => r.json());

/* ---------- Küçük yardımcılar ---------- */
function el(etiket, ozellik = {}, ...cocuklar) {
  const e = document.createElement(etiket);
  for (const [k, v] of Object.entries(ozellik)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  e.append(...cocuklar.flat(Infinity).filter(c => c !== null && c !== undefined && c !== false));
  return e;
}
const urunAdresi = (kod, olcu, ek = '') => {
  const parca = [olcu ? `olcu-${olcu + 1}` : '', ek].filter(Boolean).join('-');
  return yer(`${kod}/`) + (parca ? '#' + parca : '');
};
// Sayı ile birimi ayrı satıra düşmesin
const bolunmez = yazi => yazi.replaceAll(' ×', '\u00a0×').replaceAll('× ', '×\u00a0').replaceAll(' cm', '\u00a0cm');
const olcuYazisi = (u, i) => {
  const { ad, yazi } = u.olculer[i];
  return bolunmez(u.olculer.length > 1 ? `${ad}: ${yazi[0].toLocaleLowerCase('tr')}${yazi.slice(1)}` : yazi);
};
const taninan = u => urunler[u.kod] && urunler[u.kod].olculer[u.olcu];
const resim = u => el('img', { src: yer(u.resim + '?v=36bb0107'), width: 1000, height: 1000, alt: '', loading: 'lazy' });

/* ---------- Satırlar ---------- */
function gorunenSatir({ kod, olcu, adet }) {
  const u = urunler[kod];
  if (!taninan({ kod, olcu })) return el('li', { class: 'satir yok' }, el('p', {}, 'Bu ürün artık yok.'));
  return el('li', { class: 'satir' },
    el('a', { href: urunAdresi(kod, olcu), tabindex: -1, 'aria-hidden': 'true' }, resim(u)),
    el('div', {},
      el('b', {}, u.ad),
      el('small', {}, olcuYazisi(u, olcu)),
      el('p', { class: 'is' },
        el('a', { href: urunAdresi(kod, olcu), 'aria-label': `${u.ad}: koy, bak` }, 'Koy, bak'),
        u.kurulum ? el('a', { href: urunAdresi(kod, olcu, 'kur'), 'aria-label': `${u.ad}: kur, bak` }, 'Kur, bak') : null)),
    adet > 1 || TIP === 'proje' ? el('em', {}, `${adet} adet`) : null);
}

function adetDugmeleri(ad, adet, degis) {
  return el('div', { class: 'adet', role: 'group', 'aria-label': `${ad}, adet` },
    el('button', { type: 'button', 'aria-label': 'Azalt', disabled: adet === 0, onclick: () => degis(adet - 1) }, '−'),
    el('output', {}, String(adet)),
    el('button', { type: 'button', 'aria-label': 'Artır', disabled: adet >= SINIR.adet, onclick: () => degis(adet + 1) }, '+'));
}

/* Bir üründen kaç tane olacağını yazar; 0 olunca listeden çıkar. */
function adetYaz(liste, oda, kod, olcu, adet) {
  if (adet <= 0) return urunCikar(liste, kod, olcu, oda);
  const varMi = liste.odalar[oda].urunler.some(u => u.kod === kod && u.olcu === olcu);
  const yeni = varMi ? structuredClone(liste) : urunEkle(liste, kod, olcu, oda);
  const u = yeni.odalar[oda].urunler.find(x => x.kod === kod && x.olcu === olcu);
  if (u) u.adet = adet;
  return yeni;
}

/* Mağazadaki bütün ürünler, her ölçü ayrı satır: seçmek için tek dokunuş yeter. */
function secici(liste, oda, degisti) {
  const adedi = (kod, olcu) => liste.odalar[oda].urunler.find(u => u.kod === kod && u.olcu === olcu)?.adet ?? 0;
  return gruplar.map(g => [
    el('h3', {}, g.ad),
    el('ul', { class: 'satirlar' }, g.urunler.map(kod => {
      const u = urunler[kod];
      return el('li', { class: 'satir sec' }, resim(u), el('div', {}, el('b', {}, u.ad), u.olculer.map((o, i) =>
        el('div', { class: 'olcu-satiri', 'data-urun': `${kod}-${i}` }, el('small', {}, olcuYazisi(u, i)), adetDugmeleri(`${u.ad} ${o.yazi}`, adedi(kod, i), n => degisti(adetYaz(liste, oda, kod, i, n), `${kod}-${i}`, n))))));
    })),
  ]);
}

/* ---------- Bağlantı: gönder, kopyala, karekod, yazdır ---------- */
let karekodYukle;
const karekodcu = () => karekodYukle ??= new Promise((tamam, ret) => {
  const b = el('script', { src: new URL('./qrcode.min.js?v=36bb0107', import.meta.url).href });
  b.onload = () => tamam(window.QRCode);
  b.onerror = () => ret(new Error('karekod inmedi'));
  document.head.append(b);
});

function baglantiKutusu(liste, { baslik, aciklama, karekod = false, paylasYazi }) {
  const adres = location.href.split('#')[0] + listeYaz(liste);
  const durum = el('p', { class: 'soluk', role: 'status' });
  const kopyala = el('button', { type: 'button', class: navigator.share ? '' : 'ana', onclick: async () => {
    try {
      await navigator.clipboard.writeText(adres);
      kopyala.textContent = 'Kopyalandı';
    } catch {
      durum.textContent = 'Bağlantı: ' + adres;
    }
  } }, 'Kopyala');
  const gonder = navigator.share ? el('button', { type: 'button', class: 'ana', onclick: () => navigator.share({ title: paylasYazi, url: adres }).catch(() => {}) }, 'Gönder') : null;
  const kutu = el('section', { class: 'baglanti', id: 'baglanti' },
    el('h2', {}, baslik), aciklama ? el('p', { class: 'soluk' }, aciklama) : null,
    el('div', { class: 'yan-yana dar' }, gonder, kopyala), durum,
    el('p', { class: 'don' }, el('a', { href: adres, 'data-is': 'onizle' }, 'Gidecek sayfaya bakın')));
  if (karekod) {
    const kurulumlu = liste.odalar.some(o => o.urunler.some(u => urunler[u.kod]?.kurulum));
    const yeri = el('div', { class: 'karekod', 'data-kart': kurulumlu ? 'Kurulumu izlemek için telefonunuzla okutun.' : 'Ürünlerinizi görmek için telefonunuzla okutun.' });
    kutu.append(yeri);
    karekodcu().then(QR => {
      yeri.innerHTML = new QR({ content: adres, padding: 0, ecl: 'M', join: true, container: 'svg-viewbox', color: '#17251c', background: '#ffffff', xmlDeclaration: false }).svg();
      yeri.firstElementChild.setAttribute('role', 'img');
      yeri.firstElementChild.setAttribute('aria-label', 'Bu listenin karekodu');
      yeri.append(el('div', {}, el('p', {}, `Yazdırıp kutunun içine koyun. Alıcı okutunca ${kurulumlu ? 'kurulumu izler' : 'ürünlerini görür'}.`), el('button', { type: 'button', onclick: () => print() }, 'Yazdır')));
    }, () => yeri.remove());
  }
  return kutu;
}

const magazayaDon = yazi => el('p', { class: 'don' }, el('a', { href: magazaKoku.href }, yazi));
const bilinenler = liste => ({ ...liste, odalar: liste.odalar.map(o => ({ ...o, urunler: o.urunler.filter(taninan) })) });

/* ---------- Toplam (proje) ---------- */
function toplam(liste) {
  const sayim = new Map();
  for (const { kod, olcu, adet } of liste.odalar.flatMap(o => o.urunler).filter(taninan)) {
    const k = `${kod}~${olcu}`;
    sayim.set(k, { kod, olcu, adet: (sayim.get(k)?.adet ?? 0) + adet });
  }
  if (!sayim.size) return null;
  return el('section', { class: 'toplam' }, el('h2', {}, `Toplam ${urunSayisi(bilinenler(liste))} ürün`),
    el('table', {}, el('tbody', {}, [...sayim.values()].map(({ kod, olcu, adet }) =>
      el('tr', {}, el('th', { scope: 'row' }, urunler[kod].ad, el('small', {}, olcuYazisi(urunler[kod], olcu))), el('td', {}, `${adet} adet`))))));
}

/* ---------- Gelen liste ---------- */
function goster(liste) {
  const kurulumlu = liste.odalar.some(o => o.urunler.some(u => urunler[u.kod]?.kurulum));
  if (TIP === 'siparis') {
    return [
      el('h1', {}, 'Siparişiniz'),
      el('p', { class: 'giris' }, `${magazaBilgi.ad} mağazasından aldıklarınız.${kurulumlu ? ' Kutuyu açmadan önce kurulumu bir kez izleyin.' : ''}`),
      el('ul', { class: 'satirlar' }, liste.odalar[0].urunler.map(gorunenSatir)),
      magazayaDon('Mağazanın bütün ürünleri'),
    ];
  }
  if (TIP === 'liste') {
    return [
      el('h1', {}, 'Sizinle paylaşılan liste'),
      el('p', { class: 'giris' }, 'Ürünleri kendi odanıza koyup bakabilirsiniz.'),
      el('ul', { class: 'satirlar' }, liste.odalar[0].urunler.map(gorunenSatir)),
      el('div', { class: 'yan-yana' }, el('button', { type: 'button', class: 'ana', onclick: () => {
        let salon = salonOku();
        for (const u of liste.odalar[0].urunler.filter(taninan)) if (!salon.odalar[0].urunler.some(x => x.kod === u.kod && x.olcu === u.olcu)) salon = urunEkle(salon, u.kod, u.olcu);
        yaz(salon);
        location.href = location.pathname;
      } }, 'Hepsini Salonuma ekle')),
      magazayaDon('Mağazanın bütün ürünleri'),
    ];
  }
  return [
    el('h1', {}, 'Proje'),
    el('p', { class: 'giris' }, `${magazaBilgi.ad} ürünleriyle, oda oda.`),
    ...liste.odalar.map(o => el('section', { class: 'oda' }, el('h2', {}, o.ad || 'Oda'), el('ul', { class: 'satirlar' }, o.urunler.map(gorunenSatir)))),
    toplam(liste),
    el('div', { class: 'yan-yana' },
      el('button', { type: 'button', onclick: () => print() }, 'Yazdır'),
      el('button', { type: 'button', onclick: () => {
        const benim = oku('proje');
        if (urunSayisi(benim) && listeYaz(benim) !== listeYaz(liste) && !confirm('Hazırladığınız projenin yerine bu geçecek. Devam edilsin mi?')) return;
        yaz(bilinenler(liste));
        location.href = location.pathname;
      } }, 'Kopyasını düzenle')),
    magazayaDon('Mağazanın bütün ürünleri'),
  ];
}

/* ---------- Kendi listem ---------- */
function siparisHazirla(liste) {
  const sayi = urunSayisi(liste);
  return [
    el('h1', {}, 'Sipariş bağlantısı'),
    el('p', { class: 'giris' }, 'Sattığınız ürünleri seçin. Alıcı bu bağlantıda yalnız onları görür.'),
    secici(liste, 0, kaydet),
    sayi ? baglantiKutusu(liste, { baslik: `${sayi} ürün seçildi`, aciklama: 'Alıcının adını yazmanız gerekmez, bağlantıda tutulmaz.', karekod: true, paylasYazi: 'Siparişiniz' }) : null,
    sayi ? el('p', { class: 'don' }, el('button', { type: 'button', class: 'yazi-dugme', onclick: () => kaydet(bosListe('siparis')) }, 'Seçimi temizle')) : null,
  ];
}

function salonum(liste) {
  const urunleri = liste.odalar[0].urunler;
  if (!urunleri.length) return [el('h1', {}, 'Salonum'), el('p', { class: 'giris' }, 'Listeniz boş. Beğendiğiniz ürünün sayfasında “Salonuma ekle” yazısına dokunun.'), magazayaDon('Ürünlere bakın')];
  return [
    el('h1', {}, 'Salonum'),
    el('ul', { class: 'satirlar' }, urunleri.map(u => {
      const satir = gorunenSatir(u);
      const ad = urunler[u.kod]?.ad ?? 'Ürün';
      const yeri = satir.querySelector('.is') ?? satir;
      yeri.append(el('button', { type: 'button', class: 'yazi-dugme', 'aria-label': `${ad}, listeden çıkar`, onclick: () => kaydet(urunCikar(liste, u.kod, u.olcu)) }, 'Çıkar'));
      return satir;
    })),
    baglantiKutusu(liste, { baslik: 'Evdekilere sorun', aciklama: 'Liste yalnız bu cihazda durur. Kaybolmaması için bağlantısını kendinize de gönderin.', paylasYazi: 'Salonum' }),
    magazayaDon('Başka ürün ekleyin'),
  ];
}

let acikSecici = null;                                  // hangi odaya ürün ekleniyor
function projeHazirla(liste) {
  const odaEkle = ad => {
    const yeni = structuredClone(liste);
    // Yeni projede ilk oda adsız bekler; ilk seçilen ad ona yazılır
    if (yeni.odalar.length === 1 && !yeni.odalar[0].ad && !yeni.odalar[0].urunler.length) yeni.odalar[0].ad = ad;
    else yeni.odalar.push({ ad, urunler: [] });
    acikSecici = yeni.odalar.length - 1;
    kaydet(yeni);
  };
  const adsiz = liste.odalar.length === 1 && !liste.odalar[0].ad && !liste.odalar[0].urunler.length;
  const kendi = el('form', { class: 'kendi-oda', hidden: true, onsubmit: e => {
    e.preventDefault();
    const ad = [...e.target.elements.ad.value.trim()].slice(0, SINIR.ad).join('');      // bağlantıya da bu kadarı sığar
    if (ad) odaEkle(ad);
  } }, el('input', { name: 'ad', type: 'text', maxlength: SINIR.ad, 'aria-label': 'Odanın adı', placeholder: 'Odanın adı', autocomplete: 'off' }), el('button', { type: 'submit' }, 'Ekle'));
  const odaSec = el('select', { id: 'odaSec', onchange: e => {
    if (e.target.value === '+') {
      kendi.hidden = false;
      kendi.elements.ad.focus();
    } else if (e.target.value) odaEkle(e.target.value);
  } }, el('option', { value: '' }, 'Oda seçin'), ODALAR.map(ad => el('option', { value: ad }, ad)), el('option', { value: '+' }, 'Kendim yazacağım'));

  return [
    el('h1', {}, 'Proje'),
    el('p', { class: 'giris' }, 'Ürünleri oda oda sıralayın. Bağlantıyı müşterinize ya da satın almaya gönderin.'),
    adsiz ? null : liste.odalar.map((o, i) => el('section', { class: 'oda', 'data-oda': i },
      el('header', {}, el('h2', {}, o.ad || 'Oda'), el('button', { type: 'button', class: 'yazi-dugme', 'aria-label': `${o.ad || 'Oda'}, sil`, onclick: () => {
        const yeni = structuredClone(liste);
        yeni.odalar.splice(i, 1);
        acikSecici = null;
        kaydet(yeni.odalar.length ? yeni : bosListe('proje'));
      } }, 'Odayı sil')),
      acikSecici === i ? el('div', { class: 'acik-secici' }, secici(liste, i, kaydet), el('button', { type: 'button', class: 'ana', onclick: () => { acikSecici = null; ciz(`[data-oda="${i}"] .urun-ekle`); } }, 'Tamam'))
        : [el('ul', { class: 'satirlar' }, o.urunler.map(gorunenSatir)), el('button', { type: 'button', class: 'urun-ekle', onclick: () => { acikSecici = i; ciz(`[data-oda="${i}"] .adet button:last-child`); } }, o.urunler.length ? 'Ürünleri değiştir' : 'Ürün ekle')])),
    liste.odalar.length < SINIR.oda ? el('section', { class: 'oda-ekle' }, el('label', { for: 'odaSec' }, adsiz ? 'Hangi odadan başlıyorsunuz?' : 'Başka oda ekleyin'), odaSec, kendi) : null,
    acikSecici === null ? toplam(liste) : null,
    acikSecici === null && urunSayisi(liste) ? baglantiKutusu(liste, { baslik: 'Projeyi gönderin', paylasYazi: 'Proje' }) : null,
  ];
}

/* ---------- Çizim ---------- */
let benim = null;
const HAZIRLA = { siparis: siparisHazirla, liste: salonum, proje: projeHazirla };

function kaydet(yeni, satir, adet) {
  benim = yeni;
  yaz(yeni);
  // Yeniden çizilince parmağın altındaki düğme aynı kalsın: + ile artıran yeniden + bulur
  ciz(satir ? `[data-urun="${satir}"] button:${adet === 0 ? 'last' : 'first'}-child` : null, satir);
}

function ciz(odak, satir) {
  const gelen = listeOku(location.hash);
  const liste = gelen?.tip === TIP ? gelen : null;
  const bozuk = !liste && location.hash.length > 1;
  document.body.dataset.kip = liste ? 'gelen' : 'benim';
  govde.dataset.magaza = magazaBilgi.ad;
  const basilan = document.activeElement?.closest('.adet button');
  const yon = basilan && (basilan.nextElementSibling ? 'first' : 'last');
  govde.replaceChildren(...[
    bozuk ? el('p', { class: 'uyari dolu' }, 'Bağlantı eksik gelmiş. Gönderen kişiden yeniden isteyin.') : null,
    liste ? goster(liste) : HAZIRLA[TIP](benim ??= oku(TIP)),
  ].flat(Infinity).filter(Boolean));
  if (!odak) return;
  const ayni = satir && yon && govde.querySelector(`[data-urun="${satir}"] button:${yon}-child:not(:disabled)`);
  (ayni || govde.querySelector(odak))?.focus({ preventScroll: Boolean(satir) });
}

addEventListener('hashchange', () => {
  ciz();
  scrollTo(0, 0);
});
addEventListener('pageshow', e => {
  if (!e.persisted) return;
  benim = null;                                         // geri tuşu: ürün sayfasında liste değişmiş olabilir
  ciz();
});
ciz();
document.body.dataset.hazir = '';
