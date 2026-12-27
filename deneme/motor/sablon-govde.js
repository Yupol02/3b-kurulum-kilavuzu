// Levha gövde şablonu: kitaplık, TV ünitesi, ayakkabılık, dolap (docs/mimari.md 3.1).
// Birkaç ölçüden panelleri, delik yerlerini ve kurulum sırasını hesaplar. three gerekmez.
// Ölçüler mm. x sağ, y yukarı, z ön; yer y = 0, dış ölçünün ortası x = z = 0.

import { baslangicPaneli } from './denetim.js';

/* ==================== Sabitler ==================== */

const ARKALIK_KALIN = 3;
const KAPAK_BOSLUK = 2;          // kapağın gövdeyle, komşusuyla ve dış kenarla arası
const RAF_BOSLUK = 1;            // pimli rafın her iki yanındaki pay: pimin bileziği buraya sığar
const BAZA_GERI = 30;            // süpürgelik ayak burnuna yer bırakır
const BAZA_ALET = 25;            // bazanın arkasında alyanı çevirecek yer
const KAPAK_ARKASI_RAF = 20;     // kapaklı gözde raf önden bu kadar geride durur

const LEVHA_BOYU = 2800;         // yonga levhanın boyu: tek parça üst panel bundan uzun kesilemez
const RAF_ARASI = 120;
const EN_DAR_GOZ = 150;
const KAPAKLI_IC_BOY = 150;
const EN_COK_GOZ = 5;
const EN_COK_RAF = 10;

const MIL_EKSENI = 9;            // milin ekseni kilidin takıldığı yüzden 9 mm içeride
const KILIT_MESAFE = 34;         // panelin kenarından kilidin ortasına
const KAVELA_YUZDE = 10;         // 30 mm kavelanın panel yüzüne giren boyu
const KAVELA_KENARDA = 20;       // panel kenarına giren boyu
const PIM_YARICAP = 2.5;
const CANAK = { yandan: 4.5, kenardan: 20.5 };   // menteşe çanağının ortası: yan panelin iç yüzünden ve kapağın kenarından
const CIVI_ARASI = 250;
const AYAK_KOSE = { x: 45, z: 32 };
const AYAK_ACIKLIK = 35;         // orta ayak vida başını ve delikleri örtmesin

const YOGUNLUK = 680;            // yonga levha, kg/m³
const IKI_KISI = { kg: 25, uzun: 1200 };
const CEVRILMEZ = 100;           // kg. Kurulumda çevrilen gövde; yarısı kalkar, iki kişiye 25'er kilo düşer
const SARKMA = 900;
const DEVRILME = 600;
const EN_COK_CUMLE = 120;
const BIRLESTIREN = ['kilit', 'vida', 'civi'];                  // iki panel yerindeyken takılır, panel getirmez

const SAG = [1, 0, 0];
const SOL = [-1, 0, 0];
const UST = [0, 1, 0];
const ALT = [0, -1, 0];
const ON = [0, 0, 1];
const ARKA = [0, 0, -1];

/* ==================== Girdi ==================== */

// Mesajı satıcıya olduğu gibi gösterilir. alan: hangi soruya dönüleceği
export class GirdiHatasi extends Error {
  constructor(alan, mesaj) {
    super(mesaj);
    this.name = 'GirdiHatasi';
    this.alan = alan;
  }
}

const goz = (ek = {}) => ({ en: null, raflar: 0, gezer: false, kapak: 'yok', ...ek });

const VARSAYILANLAR = {
  kitaplik: () => ({
    en: 800, boy: 1800, derin: 300,
    taban: { tip: 'baza', boy: 60 },
    ust: 'arada',
    gozler: [goz({ raflar: 4 })],
    arkalik: 'tam',
    kulp: 'yok',
  }),
  tv: () => ({
    en: 1400, boy: 450, derin: 400,
    taban: { tip: 'ayak', boy: 100 },
    ust: 'ustte',
    gozler: [goz({ kapak: 'sol' }), goz({ raflar: 1 }), goz({ kapak: 'sag' })],
    arkalik: 'tam',
    kulp: 'dugme',
  }),
  ayakkabilik: () => ({
    en: 800, boy: 1100, derin: 340,
    taban: { tip: 'ayak', boy: 100 },
    ust: 'ustte',
    gozler: [goz({ raflar: 4, kapak: 'sol' }), goz({ raflar: 4, kapak: 'sag' })],
    arkalik: 'tam',
    kulp: 'dugme',
  }),
  dolap: () => ({
    en: 800, boy: 1800, derin: 400,
    taban: { tip: 'baza', boy: 60 },
    ust: 'arada',
    gozler: [goz({ raflar: 4, kapak: 'cift' })],
    arkalik: 'tam',
    kulp: 'dugme',
  }),
};

// Türün hazır girdisi; satıcı yalnız değiştireceğini değiştirir
export function VARSAYILAN(tur) {
  if (!VARSAYILANLAR[tur]) throw new GirdiHatasi('tur', 'Ürünün türünü seçin: kitaplık, TV ünitesi, ayakkabılık ya da dolap.');
  return { tur, kalinlik: 18, ...VARSAYILANLAR[tur](), baglanti: 'minifiks', renk: 'mese' };
}

const onda = v => Math.round(v * 10) / 10;
const cm = v => String(onda(v / 10)).replace('.', ',');

function olcuIste(alan, ad, deger, az, cok) {
  if (!Number.isFinite(deger)) throw new GirdiHatasi(alan, `${ad} yazılmamış.`);
  if (deger < az || deger > cok) throw new GirdiHatasi(alan, `${ad} ${cm(az)} ile ${cm(cok)} cm arasında olmalı.`);
}

function secimIste(alan, ad, deger, secenekler) {
  if (!secenekler.includes(deger)) throw new GirdiHatasi(alan, `${ad} için seçeneklerden birini seçin.`);
}

function girdiyiOku(girdi) {
  if (girdi?.gozler != null && !Array.isArray(girdi.gozler)) throw new GirdiHatasi('gozler', 'Ürünün kaç gözü olduğunu yeniden seçin.');
  const g = {
    kalinlik: 18,
    ust: 'ustte',
    arkalik: 'yok',
    kulp: 'yok',
    baglanti: 'minifiks',
    renk: 'mese',
    ...girdi,
    taban: { tip: 'yok', ...girdi?.taban },
    gozler: (girdi?.gozler?.length ? girdi.gozler : [{}]).map(goz),
  };
  if (!VARSAYILANLAR[g.tur]) VARSAYILAN(g.tur);
  olcuIste('en', 'Genişlik', g.en, 200, LEVHA_BOYU);
  olcuIste('boy', 'Yükseklik', g.boy, 200, 2600);
  olcuIste('derin', 'Derinlik', g.derin, 150, 800);
  olcuIste('kalinlik', 'Levha kalınlığı', g.kalinlik, 16, 25);
  secimIste('taban', 'Ürünün altı', g.taban.tip, ['yok', 'baza', 'ayak']);
  secimIste('ust', 'Üst panel', g.ust, ['ustte', 'arada']);
  secimIste('arkalik', 'Arkalık', g.arkalik, ['yok', 'tam']);
  secimIste('kulp', 'Kulp', g.kulp, ['yok', 'dugme']);
  secimIste('baglanti', 'Bağlantı', g.baglanti, ['minifiks', 'vida']);
  if (g.taban.tip === 'ayak') olcuIste('taban', 'Ayak boyu', g.taban.boy, 30, 250);
  if (g.taban.tip === 'baza') olcuIste('taban', 'Baza boyu', g.taban.boy, 50, 150);
  if (g.gozler.length > EN_COK_GOZ) throw new GirdiHatasi('gozler', `En çok ${EN_COK_GOZ} göz olabilir.`);
  for (const z of g.gozler) secimIste('kapak', 'Kapak', z.kapak, ['yok', 'sol', 'sag', 'cift']);
  if (g.gozler.some(z => z.kapak !== 'yok') && g.derin < 200) {
    throw new GirdiHatasi('derin', 'Kapaklı üründe derinlik en az 20 cm olmalı.');
  }
  return g;
}

/* ==================== Yerleşim: hangi panel nereden nereye ==================== */

function yerlesim(g) {
  const K = g.kalinlik;
  const kapakli = g.gozler.some(z => z.kapak !== 'yok');
  const zArka = -g.derin / 2;
  const zOn = g.derin / 2;
  const govdeArka = zArka + (g.arkalik === 'tam' ? ARKALIK_KALIN : 0);
  const govdeOn = zOn - (kapakli ? K + KAPAK_BOSLUK : 0);
  const altAlti = g.taban.tip === 'yok' ? 0 : g.taban.boy;
  const y = {
    yanAlti: g.taban.tip === 'ayak' ? altAlti : 0,
    altAlti,
    altUstu: altAlti + K,
    ustAlti: g.boy - K,
    boy: g.boy,
  };
  const icBoy = y.ustAlti - y.altUstu;
  if (icBoy < RAF_ARASI) {
    throw new GirdiHatasi('boy', `Ürünün içinde en az ${cm(RAF_ARASI)} cm yükseklik kalmalı. Boyu ya da alttaki yüksekliği düzeltin.`);
  }
  if (kapakli && icBoy < KAPAKLI_IC_BOY) {
    throw new GirdiHatasi('boy', `Kapaklı üründe içeride en az ${cm(KAPAKLI_IC_BOY)} cm yükseklik kalmalı.`);
  }
  const z = { arka: zArka, on: zOn, govdeArka, govdeOn, orta: (govdeArka + govdeOn) / 2, derin: govdeOn - govdeArka };
  const gozler = gozleriBol(g, y);
  return { K, kapakli, y, z, gozler, icYuz: g.en / 2 - K };
}

// Soldan sağa gözler: x0-x1 iç aralık, iki yanındaki panel ve raf üstlerinin yerden yüksekliği
function gozleriBol(g, y) {
  const K = g.kalinlik;
  const n = g.gozler.length;
  const ic = g.en - (n + 1) * K;
  const enler = gozEnleri(g.gozler, ic);
  let x = -g.en / 2 + K;
  return g.gozler.map((z, i) => {
    const x0 = onda(x);
    const x1 = i === n - 1 ? g.en / 2 - K : onda(x0 + enler[i]);
    x = x1 + K;
    if (z.kapak === 'cift' && x1 - x0 < 300) {
      throw new GirdiHatasi('kapak', 'Çift kapak için göz en az 30 cm geniş olmalı.');
    }
    if ((z.kapak === 'sol' || z.kapak === 'sag') && x1 - x0 > 800) {
      throw new GirdiHatasi('kapak', 'Tek kapak en çok 80 cm geniş olur. Çift kapak seçin.');
    }
    return {
      ...z,
      x0,
      x1,
      solu: i === 0 ? 'sol' : `dikme-${i}`,
      sagi: i === n - 1 ? 'sag' : `dikme-${i + 1}`,
      raflar: rafYerleri(z.raflar, y, K),
    };
  });
}

function gozEnleri(gozler, ic) {
  const yazili = gozler.filter(z => z.en != null);
  for (const z of yazili) {
    if (!Number.isFinite(z.en)) throw new GirdiHatasi('gozler', 'Göz genişliğini sayıyla yazın.');
  }
  const toplam = yazili.reduce((t, z) => t + z.en, 0);
  const bos = gozler.length - yazili.length;
  if (!bos && Math.abs(toplam - ic) > 1) {
    throw new GirdiHatasi('gozler', `Gözlerin toplamı ${cm(ic)} cm olmalı, siz ${cm(toplam)} cm yazdınız.`);
  }
  const paylar = esitBol(ic - toplam, bos);
  const enler = gozler.map(z => (z.en != null ? z.en : paylar.shift()));
  if (enler.some(e => e < EN_DAR_GOZ)) {
    throw new GirdiHatasi('gozler', `Her göz en az ${cm(EN_DAR_GOZ)} cm geniş olmalı.`);
  }
  return enler;
}

// Levha tam milimetre kesilir: artan milimetreler en dıştaki gözlere dağılır ki ürün simetrik kalsın
function esitBol(toplam, adet) {
  if (!adet) return [];
  const taban = Math.floor(toplam / adet);
  const paylar = Array(adet).fill(taban);
  let artan = toplam - taban * adet;
  for (let i = 0; artan > 0; i++) {
    const k = i % 2 ? adet - 1 - (i - 1) / 2 : i / 2;
    const ek = Math.min(1, artan);
    paylar[k] += ek;
    artan -= ek;
  }
  return paylar;
}

function rafYerleri(raflar, y, K) {
  if (!Array.isArray(raflar)) {
    if (!Number.isInteger(raflar) || raflar < 0 || raflar > EN_COK_RAF) {
      throw new GirdiHatasi('raflar', `Raf sayısı 0 ile ${EN_COK_RAF} arasında olmalı.`);
    }
    const ara = (y.ustAlti - y.altUstu - raflar * K) / (raflar + 1);
    if (raflar && ara < RAF_ARASI) {
      throw new GirdiHatasi('raflar', `Bu boya ${raflar} raf sığmıyor. Raflar arasında en az ${cm(RAF_ARASI)} cm kalmalı.`);
    }
    return Array.from({ length: raflar }, (_, i) => Math.round(y.altUstu + (i + 1) * (ara + K)));
  }
  if (raflar.some(r => !Number.isFinite(r))) throw new GirdiHatasi('raflar', 'Raf yüksekliğini sayıyla yazın.');
  if (raflar.length > EN_COK_RAF) throw new GirdiHatasi('raflar', `Bir gözde en çok ${EN_COK_RAF} raf olabilir.`);
  const sirali = [...raflar].sort((a, b) => a - b);
  sirali.forEach((ustu, i) => {
    const alttaki = i ? sirali[i - 1] : y.altUstu;
    if (ustu - K - alttaki >= RAF_ARASI) return;
    const nerede = i ? 'Raflar arasında' : 'En alttaki rafın altında';
    throw new GirdiHatasi('raflar', `${nerede} en az ${cm(RAF_ARASI)} cm kalmalı.`);
  });
  if (sirali.length && y.ustAlti - sirali.at(-1) < RAF_ARASI) {
    throw new GirdiHatasi('raflar', `En üstteki rafın üstünde en az ${cm(RAF_ARASI)} cm kalmalı.`);
  }
  return sirali;
}

/* ==================== Paneller ==================== */

// Soldan sağa ya da alttan üste adlar: "Sol dikme", "Orta dikme", "Soldan 4. dikme"
function siraAdi(i, n, ad, [bas, son, nereden]) {
  if (n === 1) return ad[0].toLocaleUpperCase('tr') + ad.slice(1);
  if (i === 0 && n <= 3) return `${bas} ${ad}`;
  if (i === n - 1 && n <= 3) return `${son} ${ad}`;
  return n === 3 ? `Orta ${ad}` : `${nereden} ${i + 1}. ${ad}`;
}
const SOLDAN = ['Sol', 'Sağ', 'Soldan'];
const ALTTAN = ['Alt', 'Üst', 'Alttan'];

// [x0, x1], [y0, y1], [z0, z1] aralıklarından panel
function panel(id, ad, rol, damar, x, y, z, ek = {}) {
  const ara = [x, y, z];
  return {
    id,
    ad,
    etiket: '',
    rol,
    b: ara.map(([a, b]) => onda(b - a)),
    c: ara.map(([a, b]) => Math.round((a + b) * 50) / 100),
    damar,
    ...ek,
  };
}

function panelleriKur(g, yer) {
  const { K, y, z, icYuz, gozler } = yer;
  const derinlik = [z.govdeArka, z.govdeOn];
  const yanUstu = g.ust === 'ustte' ? y.ustAlti : y.boy;
  const paneller = [
    panel('sol', 'Sol yan', 'yan', 1, [-g.en / 2, -icYuz], [y.yanAlti, yanUstu], derinlik),
    panel('sag', 'Sağ yan', 'yan', 1, [icYuz, g.en / 2], [y.yanAlti, yanUstu], derinlik),
    panel('alt', 'Alt panel', 'alt', 0, [-icYuz, icYuz], [y.altAlti, y.altUstu], derinlik),
  ];
  // Üstte duran panel kapakların üstünü de örter
  paneller.push(g.ust === 'ustte'
    ? panel('ust', 'Üst panel', 'ust', 0, [-g.en / 2, g.en / 2], [y.ustAlti, y.boy], [z.govdeArka, z.on])
    : panel('ust', 'Üst panel', 'ust', 0, [-icYuz, icYuz], [y.ustAlti, y.boy], derinlik));
  if (g.taban.tip === 'baza') {
    const on = z.govdeOn - BAZA_GERI;
    paneller.push(panel('baza', 'Baza', 'baza', 0, [-icYuz, icYuz], [0, y.altAlti], [on - K, on]));
  }
  gozler.slice(1).forEach((goz, i) => {
    const ad = siraAdi(i, gozler.length - 1, 'dikme', SOLDAN);
    paneller.push(panel(`dikme-${i + 1}`, ad, 'dikme', 1, [goz.x0 - K, goz.x0], [y.altUstu, y.ustAlti], derinlik));
  });
  paneller.push(...rafPanelleri(yer), ...kapakPanelleri(g, yer));
  if (g.arkalik === 'tam') {
    const pay = 2;                                            // arkalık kenardan görünmesin
    paneller.push(panel('arkalik', 'Arkalık', 'arkalik', 1, [-g.en / 2 + pay, g.en / 2 - pay], [y.altAlti + pay, y.boy - pay], [z.arka, z.govdeArka]));
  }
  return etiketle(paneller);
}

function rafPanelleri({ K, y, z, gozler }) {
  const raflar = [];
  gozler.forEach((goz, i) => {
    const pimli = goz.gezer || gozler.length > 1;
    const yanPay = pimli ? RAF_BOSLUK : 0;
    const arka = z.govdeArka + (pimli ? 2 : 0);
    const on = z.govdeOn - (goz.kapak === 'yok' ? 2 : KAPAK_ARKASI_RAF);
    goz.raflar.forEach((ustu, j) => {
      const ad = rafAdi(i, gozler.length, j, goz.raflar.length);
      raflar.push(panel(`raf-${raflar.length + 1}`, ad, 'raf', 0, [goz.x0 + yanPay, goz.x1 - yanPay], [ustu - K, ustu], [arka, on], { pimli, goz }));
    });
  });
  return raflar;
}

function rafAdi(i, gozSayisi, j, rafSayisi) {
  if (gozSayisi === 1) return siraAdi(j, rafSayisi, 'raf', ALTTAN);
  const gozAdi = siraAdi(i, gozSayisi, 'göz', SOLDAN);
  const raf = siraAdi(j, rafSayisi, 'rafı', ALTTAN);
  return `${gozAdi}ün ${raf[0].toLocaleLowerCase('tr')}${raf.slice(1)}`;
}

function kapakPanelleri(g, { K, y, z, gozler }) {
  const alti = y.altAlti + (g.taban.tip === 'yok' ? 3 : KAPAK_BOSLUK);
  const ustu = (g.ust === 'ustte' ? y.ustAlti : y.boy) - KAPAK_BOSLUK;
  const kapaklar = [];
  gozler.forEach((goz, i) => {
    if (goz.kapak === 'yok') return;
    // Komşu göz de kapaklıysa dikmeyi yarı yarıya, değilse tamamını örter
    const pay = komsu => (komsu && komsu.kapak !== 'yok' ? K / 2 - KAPAK_BOSLUK / 2 : K - KAPAK_BOSLUK);
    const x0 = goz.x0 - pay(gozler[i - 1]);
    const x1 = goz.x1 + pay(gozler[i + 1]);
    const orta = (x0 + x1) / 2;
    if (goz.kapak === 'cift') {
      kapaklar.push({ goz, taraf: 'sol', x: [x0, orta - KAPAK_BOSLUK / 2] });
      kapaklar.push({ goz, taraf: 'sag', x: [orta + KAPAK_BOSLUK / 2, x1] });
    } else {
      kapaklar.push({ goz, taraf: goz.kapak, x: [x0, x1] });
    }
  });
  return kapaklar.map(({ goz, taraf, x }, i) => {
    const ad = siraAdi(i, kapaklar.length, 'kapak', SOLDAN);
    return panel(`kapak-${i + 1}`, ad, 'kapak', 1, x, [alti, ustu], [z.on - K, z.on], { goz, taraf });
  });
}

// Aynı raflar birbirinin yerine takılabilir, o yüzden aynı harfi alır
function etiketle(paneller) {
  const harfler = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const verilen = new Map();
  for (const p of paneller) {
    const anahtar = p.rol === 'raf' ? `raf ${p.b.join('x')}` : p.id;
    if (!verilen.has(anahtar)) verilen.set(anahtar, harfler[verilen.size]);
    p.etiket = verilen.get(anahtar);
  }
  return paneller;
}

/* ==================== Bağlar ==================== */

// Birleşme çizgisi boyunca delik yerleri, ortadan uzaklık. Dar panelde sayı azalır
function minifiksYerleri(uzunluk) {
  const yari = uzunluk / 2;
  if (uzunluk >= 500) return { mil: [yari - 88, 88 - yari], kavela: [yari - 50, 50 - yari, 0] };
  if (uzunluk >= 240) return { mil: [yari - 88, 88 - yari], kavela: [yari - 50, 50 - yari] };
  if (uzunluk >= 120) return { mil: [0], kavela: [yari - 30, 30 - yari] };
  return { mil: [-uzunluk / 4], kavela: [uzunluk / 4] };
}

// onPay: öndeki vidanın ön kenardan en az uzaklığı
function vidaYerleri(uzunluk, onPay = 0) {
  const pay = Math.min(60, uzunluk / 4);
  const on = uzunluk / 2 - Math.max(pay, onPay);
  const arka = pay - uzunluk / 2;
  return uzunluk >= 500 ? [on, arka, 0] : [on, arka];
}

const topla = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const eksi = a => a.map(v => (v ? -v : 0));

function baglariKur(g, yer, paneller) {
  const { K, y, z, icYuz, gozler } = yer;
  const baglar = [];
  const sayac = {};
  const bul = id => paneller.find(p => p.id === id);

  function ekle(tip, a, b, n, yon, ek = {}) {
    sayac[tip] = (sayac[tip] || 0) + 1;
    baglar.push({ id: `${tip}-${sayac[tip]}`, tip, a, b, n: n.map(v => Math.round(v * 100) / 100), yon, ...ek });
  }

  // kar panelinin kenarı tas panelinin yüzüne dayanır. orta: birleşme yerinin ortası, yon: tas yüzünün dışı,
  // boyunca: birleşme çizgisinin ekseni, yuz: kilitlerin takılacağı yüz, kavelaKenarda: kavela önce kar'a takılır
  function birlestir({ tas, kar, orta, yon, boyunca, uzunluk, yuz, kavelaKenarda = false, onPay = 0 }) {
    const yerinde = (merkez, k) => merkez.map((v, i) => (i === boyunca ? v + k : v));
    if (g.baglanti === 'vida') {
      for (const k of vidaYerleri(uzunluk, onPay)) ekle('vida', tas, kar, topla(yerinde(orta, k), yon, -K), eksi(yon));
      return;
    }
    const eksen = topla(orta, yuz, K / 2 - MIL_EKSENI);
    const yerler = minifiksYerleri(uzunluk);
    for (const k of yerler.mil) {
      const n = yerinde(eksen, k);
      ekle('mil', tas, kar, n, yon);
      ekle('kilit', kar, tas, topla(topla(n, yon, KILIT_MESAFE), yuz, MIL_EKSENI), yuz, { kenar: eksi(yon) });
    }
    for (const k of yerler.kavela) {
      const n = yerinde(eksen, k);
      if (kavelaKenarda) ekle('kavela', kar, tas, n, eksi(yon), { gomme: KAVELA_KENARDA });
      else ekle('kavela', tas, kar, n, yon, { gomme: KAVELA_YUZDE });
    }
  }

  const YANLAR = [['sol', -1, SAG], ['sag', 1, SOL]];

  // Yan panellere yatay dayananlar: alt, araya giren üst, sabit raflar, baza
  const yatay = paneller.filter(p => p.rol === 'alt' || (p.rol === 'ust' && g.ust === 'arada') || (p.rol === 'raf' && !p.pimli));
  for (const p of yatay) {
    for (const [yan, sx, ice] of YANLAR) {
      birlestir({ tas: yan, kar: p.id, orta: [sx * icYuz, p.c[1], p.c[2]], yon: ice, boyunca: 2, uzunluk: p.b[2], yuz: ALT });
    }
  }
  const baza = bul('baza');
  if (baza) {
    for (const [yan, sx, ice] of YANLAR) {
      birlestir({ tas: yan, kar: 'baza', orta: [sx * icYuz, baza.c[1], baza.c[2]], yon: ice, boyunca: 1, uzunluk: baza.b[1], yuz: ARKA });
    }
  }

  // Dikmenin alttan giren vidasına alet, bazanın arkasından ulaşır
  const bazaArkasi = baza ? BAZA_GERI + K + BAZA_ALET : 0;
  // Dikmeler alt ve üst panelin arasında durur. Kilitleri kapaklı gözün içine bakar, açık gözden görünmez
  for (const p of paneller.filter(q => q.rol === 'dikme')) {
    const i = Number(p.id.slice('dikme-'.length));
    const yuz = gozler[i - 1].kapak !== 'yok' && gozler[i].kapak === 'yok' ? SOL : SAG;
    const ortak = { kar: p.id, boyunca: 2, uzunluk: z.derin, yuz };
    birlestir({ ...ortak, tas: 'alt', orta: [p.c[0], y.altUstu, z.orta], yon: UST, onPay: bazaArkasi });
    birlestir({ ...ortak, tas: 'ust', orta: [p.c[0], y.ustAlti, z.orta], yon: ALT, kavelaKenarda: true });
  }
  if (g.ust === 'ustte') {
    for (const [yan, sx, ice] of YANLAR) {
      const orta = [sx * (g.en / 2 - K / 2), y.ustAlti, z.orta];
      birlestir({ tas: 'ust', kar: yan, orta, yon: ALT, boyunca: 2, uzunluk: z.derin, yuz: ice, kavelaKenarda: true });
    }
  }

  rafPimleri(paneller, z, ekle);
  if (bul('arkalik')) arkalikCivileri(paneller, yer, ekle);
  if (g.taban.tip === 'ayak') ayaklar(g, yer, baglar, ekle);
  for (const p of paneller.filter(q => q.rol === 'kapak')) kapakParcalari(g, p, yer, ekle);
  return baglar;
}

// Dikmenin iki yüzündeki pim delikleri aynı yere gelirse levha delinir: sağdaki pimler 16 mm geride durur
function rafPimleri(paneller, z, ekle) {
  for (const raf of paneller.filter(p => p.rol === 'raf' && p.pimli)) {
    const { x0, x1, solu, sagi } = raf.goz;
    const n = raf.c[1] - raf.b[1] / 2 - PIM_YARICAP;
    for (const [tas, x, yon, kay] of [[solu, x0, SAG, 0], [sagi, x1, SOL, sagi === 'sag' ? 0 : 16]]) {
      for (const zPim of [z.govdeOn - 60, z.govdeArka + 42]) ekle('pim', tas, raf.id, [x, n, zPim - kay], yon);
    }
  }
}

function arkalikCivileri(paneller, { K, y, z, icYuz }, ekle) {
  const araliklar = (az, cok) => {
    const n = Math.max(1, Math.ceil((cok - az) / CIVI_ARASI));
    return Array.from({ length: n + 1 }, (_, i) => az + (cok - az) * i / n);
  };
  const civi = (b, x, h) => ekle('civi', 'arkalik', b, [x, h, z.arka], ARKA);
  for (const p of paneller) {
    if (p.rol === 'yan' || p.rol === 'dikme') {
      for (const h of araliklar(y.altUstu + 40, y.ustAlti - 40)) civi(p.id, p.c[0], h);
    }
    if (p.rol === 'alt' || p.rol === 'ust' || (p.rol === 'raf' && !p.pimli)) {
      for (const x of araliklar(-icYuz + 60, icYuz - 60)) civi(p.id, x, p.c[1]);
    }
  }
}

function ayaklar(g, { y, z, icYuz }, baglar, ekle) {
  const zler = [z.govdeOn - AYAK_KOSE.z, z.govdeArka + AYAK_KOSE.z];
  const yerler = [-1, 1].flatMap(sx => zler.map(zz => [sx * (icYuz - AYAK_KOSE.x), zz]));
  const dolu = baglar.filter(b => (b.a === 'alt' || b.b === 'alt') && b.yon[1] !== 0).map(b => [b.n[0], b.n[2]]);
  const bos = (x, zz) => dolu.every(d => Math.hypot(d[0] - x, d[1] - zz) >= AYAK_ACIKLIK);
  const orta = g.en > 1600 ? [-g.en / 6, g.en / 6] : g.en > 1000 ? [0] : [];
  for (const x of orta) {
    const kayma = [0, 1, -1, 2, -2, 3, -3].find(k => bos(x + k * AYAK_ACIKLIK, z.orta)) ?? 0;
    yerler.push([x + kayma * AYAK_ACIKLIK, z.orta]);
  }
  for (const [x, zz] of yerler) {
    ekle('ayakVidasi', 'alt', null, [x, y.altAlti, zz], ALT);
    ekle('ayak', 'alt', null, [x, y.altAlti, zz], ALT, { boy: g.taban.boy });
  }
}

function kapakParcalari(g, kapak, { K, y, z }, ekle) {
  const solda = kapak.taraf === 'sol';
  const { goz } = kapak;
  const panelId = solda ? goz.solu : goz.sagi;
  const yon = solda ? 1 : -1;
  const icYuzu = solda ? goz.x0 : goz.x1;
  const kenar = kapak.c[0] - yon * kapak.b[0] / 2;
  const uzaklik = Math.max((icYuzu - kenar) * yon + CANAK.yandan, CANAK.kenardan);
  const alti = kapak.c[1] - kapak.b[1] / 2;
  const ustu = alti + kapak.b[1];
  const raflar = goz.raflar.map(r => r - K / 2);
  for (const h of menteseYerleri(alti, ustu, raflar, [y.altUstu, y.ustAlti])) {
    ekle('mentese', kapak.id, panelId, [kenar + yon * uzaklik, h, z.on - K], ARKA, { kenar: solda ? SOL : SAG });
  }
  if (g.kulp === 'dugme') {
    // Boydan kapakta el hizası, alçakta kapağın üstü
    const h = Math.max(alti + 60, Math.min(ustu - 60, 1000));
    ekle('kulp', kapak.id, null, [kenar + yon * (kapak.b[0] - 40), h, z.on], ON);
  }
}

// Menteşenin yan panele oturan levhası 5 cm boyunda: raflara ve köşelere çarpmayan yere kaydırılır
function menteseYerleri(alti, ustu, raflar, [altUstu, ustAlti]) {
  const boy = ustu - alti;
  const adet = boy > 1600 ? 4 : boy > 900 ? 3 : 2;
  const pay = Math.min(100, boy / 4);
  const uygun = h => h >= altUstu + 30 && h <= ustAlti - 30 && raflar.every(r => Math.abs(h - r) >= 45);
  return Array.from({ length: adet }, (_, i) => {
    const hedef = Math.round(alti + pay + (boy - 2 * pay) * i / (adet - 1));
    for (let k = 0; k <= 90; k++) {
      if (uygun(hedef + k)) return hedef + k;
      if (uygun(hedef - k)) return hedef - k;
    }
    return hedef;
  });
}

/* ==================== Kurulum sırası ==================== */

const SAYILAR = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz', 'on', 'on bir', 'on iki'];
const sayi = n => SAYILAR[n] || String(n);
const buyukBas = s => s[0].toLocaleUpperCase('tr') + s.slice(1);

function birlestirSozleri(sozler) {
  if (sozler.length < 2) return sozler.join('');
  return sozler.slice(0, -1).join(', ') + ' ve ' + sozler.at(-1);
}

// Cümlede geçecek panel adları, "neyi" hâlinde: "alt paneli, bazayı ve iki rafı"
function neyi(paneller) {
  const tekler = { alt: 'alt paneli', ust: 'üst paneli', baza: 'bazayı' };
  const sozler = paneller.filter(p => tekler[p.id]).map(p => tekler[p.id]);
  const raf = paneller.filter(p => p.rol === 'raf').length;
  if (raf) sozler.push(raf === 1 ? 'rafı' : `${sayi(raf)} rafı`);
  return birlestirSozleri(sozler);
}

function sirayiKur(g, yer, paneller, baglar) {
  const sec = kosul => paneller.filter(kosul).map(p => p.id);
  const bagSec = kosul => baglar.filter(kosul).map(b => b.id);
  const dikmeler = sec(p => p.rol === 'dikme');
  const sabitRaflar = sec(p => p.rol === 'raf' && !p.pimli);
  const pimliRaflar = sec(p => p.rol === 'raf' && p.pimli);
  const kapaklar = sec(p => p.rol === 'kapak');
  const baza = sec(p => p.rol === 'baza');
  const arada = g.ust === 'arada';
  const cogulDikme = dikmeler.length > 1;
  const ozet = ids => neyi(paneller.filter(p => ids.includes(p.id)));

  // Araya giren üst panel yanlara yatay, dikmelere düşey bağlanır. İkisi aynı anda takılamaz:
  // dikme varsa önce alt, dikme ve üst birleşir, yanlar sonra iki taraftan kapanır.
  const alttanBaslar = g.en > g.boy || (dikmeler.length > 0 && arada);
  const vidali = g.baglanti === 'vida';
  const adimlar = [];
  const ekle = (ad, durus, { getir = [], tak = [], bag = [] }, cumle, bol = null) => {
    adimlar.push({ ad, durus, getir, tak, bag, cumle: [cumle].flat(), bol });
  };

  function ayakAdimi(ilkAdim) {
    if (g.taban.tip !== 'ayak') return;
    const bag = bagSec(b => b.tip === 'ayakVidasi' || b.tip === 'ayak');
    const cumle = 'Ayak vidalarını alt panele yarısına kadar sıkın, ayakları üzerlerine çevirin.';
    ekle('Ayaklar', 'sirt', { getir: ilkAdim ? ['alt'] : [], bag }, cumle);
  }

  if (vidali) vidaliGovde();
  else if (alttanBaslar) minifiksAlttan();
  else minifiksYandan();
  arkalikAdimi();
  rafAdimi();
  kapakAdimlari();
  return adimlar;

  /* ---------- Minifiks: sol yan yatık başlar ---------- */
  function minifiksYandan() {
    const ortada = ['alt', ...baza, ...sabitRaflar, ...(arada ? ['ust'] : [])];
    hazirlik(['sol', 'sag', ...(dikmeler.length ? ['alt'] : [])]);
    // Yan paneli yalnız altından tutan bir panel varsa sağ yan havada durmaz: gövde sırtüstü birleştirilir
    const havada = !sabitRaflar.length && !arada;
    const durus = havada ? 'sirt' : 'yatik';
    if (dikmeler.length) {
      // Adım sayısı 12'yi geçmesin diye alt panel ile sağ yan tek adımda
      ekle('Yan paneller', durus, { tak: [...ortada, 'sag'] }, havada
        ? `${ARKA_KENAR}${buyukBas(ozet(ortada))} sol yana itin, sağ yanı karşıdan kapatın.`
        : `Sol yanı yatık bırakın; ${ozet(ortada)} yukarıdan geçirin, sonra sağ yanı üstten kapatın.`);
    } else if (havada) {
      ekle('Alt panel', durus, { tak: ['alt'] }, `${ARKA_KENAR}Alt paneli sol yana itin.`);
      sagYan(durus);
    } else {
      ekle(sabitRaflar.length ? 'Raflar' : 'Alt ve üst panel', durus, { tak: ortada }, `Sol yanı yatık bırakın; ${ozet(ortada)} yukarıdan geçirin.`);
      ekle('Sağ yan', durus, { tak: ['sag'] }, 'Sağ yanı üstten kapatın, arada boşluk kalmayana kadar bastırın.');
    }
    kilitAdimi(durus);
    ayakAdimi(false);
    dikmeAdimi('sirt');
    if (!arada) ustAdimlari();
  }

  /* ---------- Minifiks: alt panelden başlar ---------- */
  function minifiksAlttan() {
    const ortada = [...baza, ...sabitRaflar, ...(arada && !dikmeler.length ? ['ust'] : [])];
    // Yalnız bir ucundan tutan panel boşlukta durmaz: böyle üründe gövde baştan sırtüstü kurulur
    const durus = ortada.length ? 'sirt' : 'dik';
    // Yan panel kilitlenene dek iki mile asılıdır. Dik gövdede ayak boyu kadar havada kalırdı; sırtüstü gövdede arka kenarı yere basar
    const yanDurusu = 'sirt';
    ayakAdimi(true);
    hazirlik(['alt', 'sol', 'sag', ...(arada && dikmeler.length ? ['ust', ...dikmeler] : [])], durus);
    dikmeAdimi(durus, durus === 'sirt' ? ARKA_KENAR : '');
    if (arada && dikmeler.length) {
      const bag = bagSec(b => b.tip === 'kilit' && dikmeler.includes(b.a) && b.b === 'ust');
      ekle('Üst panel', durus, { tak: ['ust'], bag },
        `Üst paneli ${cogulDikme ? 'dikmelere' : 'dikmeye'} oturtun. ${buyukBas(sayi(bag.length))} kilidi takıp saat yönünde çeyrek tur çevirin.`);
    }
    if (dikmeler.length) {
      const arasina = baza.length ? 'Sol yanı takın, bazayı ona oturtun, sağ yanı karşıdan kapatın.' : 'Sol ve sağ yanı iki taraftan yerine itin.';
      ekle('Yan paneller', yanDurusu, { tak: ['sol', ...baza, 'sag'] }, `${arasina} Arada boşluk kalmasın.`);
    } else {
      const solaGelen = ortada.filter(id => id !== 'baza');
      ekle('Sol yan', yanDurusu, { tak: ['sol', ...solaGelen] }, solaGelen.length
        ? `${ARKA_KENAR}Sol yanı alt panele itin, ${ozet(solaGelen)} da ona oturtun.`
        : `${ARKA_KENAR}Sol yanı alt panele itin, arada boşluk kalmayana kadar bastırın.`);
      sagYan(yanDurusu);
    }
    kilitAdimi(yanDurusu);
    if (!arada) ustAdimlari();
  }

  // Sırtüstü gövdede baza yere basmaz, tek ucundan tutar: sağ yanla aynı adımda takılır ki öbür ucu hemen tutulsun
  function sagYan(durus) {
    ekle('Sağ yan', durus, { tak: [...baza, 'sag'] }, baza.length
      ? 'Bazayı sol yana oturtun, sağ yanı karşıdan kapatın. Arada boşluk kalmasın.'
      : 'Sağ yanı karşıdan kapatın, arada boşluk kalmayana kadar bastırın.');
  }

  // Üst panele ait olanlar dışında, birleşmeden önce takılan bütün miller ve kavelalar
  function hazirlik(getir, durus = 'yatik') {
    const altta = dikmeler.length > 0;
    const ustte = altta && arada;
    const mil = bagSec(b => b.tip === 'mil' && (b.a !== 'ust' || ustte));
    const kavela = bagSec(b => b.tip === 'kavela' && (b.b !== 'ust' || arada));
    const milYeri = ustte ? 'yan panellerin iç yüzüne, alt ve üst panele'
      : altta ? 'yan panellerin iç yüzüne ve alt panelin üstüne'
        : 'yan panellerin iç yüzüne';
    ekle('Miller', durus, { getir: getir.filter(id => !gelmis(id) && !dikmeler.includes(id)), bag: mil },
      `Milleri ${milYeri}, bilezik panele değene kadar vidalayın.`);
    const kavelaCumlesi = ustte ? `Kavelaları yan panellere, alt panele ve ${cogulDikme ? 'dikmelerin' : 'dikmenin'} üst ucuna elinizle bastırın.`
      : altta ? 'Kavelaları yan panellerdeki ve alt paneldeki geniş deliklere elinizle bastırın.'
        : 'Kavelaları yan panellerin iç yüzündeki geniş deliklere elinizle bastırın.';
    ekle('Kavelalar', durus, { getir: getir.filter(id => dikmeler.includes(id)), bag: kavela }, kavelaCumlesi);
  }

  function gelmis(id) {
    return adimlar.some(a => a.getir.includes(id) || a.tak.includes(id));
  }

  function dikmeAdimi(durus, onek = '') {
    if (!dikmeler.length) return;
    const bag = bagSec(b => b.tip === 'kilit' && dikmeler.includes(b.a) && b.b === 'alt');
    const ne = cogulDikme ? 'Dikmeleri' : 'Dikmeyi';
    const nasil = durus === 'dik' ? 'alt panele yukarıdan indirin' : 'alt panelin millerine itin';
    ekle(cogulDikme ? 'Dikmeler' : 'Dikme', durus, { tak: dikmeler, bag },
      [
        `${onek}${ne} ${nasil}. ${buyukBas(sayi(bag.length))} kilidi takıp saat yönünde çeyrek tur çevirin.`,
        `${onek}${ne} ${nasil}, ${sayi(bag.length)} kilidi çeyrek tur çevirin.`,
      ]);
  }

  // Yan panellere bağlanan panellerin kilitleri. Gövde çevrilmeden sıkılır: yalnız mil ve kavelayla duran yan, çevirirken ayrılır
  function kilitAdimi(durus) {
    const bag = bagSec(b => b.tip === 'kilit' && (b.b === 'sol' || b.b === 'sag'));
    ekle(sabitRaflar.length ? 'Raf kilitleri' : 'Kilitler', durus, { bag }, [
      'Kilitleri oku kenara bakacak şekilde takın, saat yönünde çeyrek tur çevirin.',
      'Kilitleri oku kenara bakacak şekilde takıp çeyrek tur çevirin.',
    ]);
  }

  function ustAdimlari() {
    const durus = g.boy > IKI_KISI.uzun ? 'sirt' : 'dik';      // uzun gövdede üst panele boy yetmez, yatarken takılır
    const mil = bagSec(b => b.tip === 'mil' && b.a === 'ust');
    const kavela = bagSec(b => b.tip === 'kavela' && b.b === 'ust');
    const kilit = bagSec(b => b.tip === 'kilit' && b.b === 'ust');
    const kenar = dikmeler.length ? `yanların ve ${cogulDikme ? 'dikmelerin' : 'dikmenin'} üst kenarına` : 'yan panellerin üst kenarına';
    ekle('Üst panel hazırlığı', durus, { getir: ['ust'], bag: [...mil, ...kavela] }, [
      `Üst panelin altına ${sayi(mil.length)} mil vidalayın, ${kenar} ${sayi(kavela.length)} kavela takın.`,
      `Üst panelin altına mil vidalayın, ${kenar} kavela takın.`,
    ]);
    ekle('Üst panel', durus, { tak: ['ust'], bag: kilit },
      `Üst paneli ${durus === 'dik' ? 'yerine indirin' : 'gövdeye itin'}. ${buyukBas(sayi(kilit.length))} kilidi takıp saat yönünde çeyrek tur çevirin.`);
  }

  /* ---------- Vida: gövde baştan sona sırtüstü ---------- */
  // Vida yan panelin dışından girer; yatık yanın dışı yere bakacağı için gövde arka kenarları üstünde kurulur
  function vidaliGovde() {
    const vida = (a, bler) => bagSec(b => b.tip === 'vida' && b.a === a && bler.includes(b.b));
    // Karşı panelde ince bir ön delik vardır ya da hiç yoktur: vida dişini kendi açar
    const vidaAdimi = (ad, ic, yerlestir, nereden) => {
      const sik = `Vidaları ${nereden}, kendi yolunu açana kadar sıkın.`;
      ekle(ad, 'sirt', ic, `${yerlestir} ${sik}`, [
        { ad, durus: 'sirt', getir: ic.getir || [], tak: ic.tak, bag: [], cumle: [yerlestir] },
        { ad: `${ad} vidaları`, durus: 'sirt', getir: [], tak: [], bag: ic.bag, cumle: [sik] },
      ]);
    };
    let yerinde;
    if (alttanBaslar) {
      ayakAdimi(true);
      yerinde = ['alt'];
      if (dikmeler.length) {
        vidaAdimi(cogulDikme ? 'Dikmeler' : 'Dikme', { getir: gelmis('alt') ? [] : ['alt'], tak: dikmeler, bag: vida('alt', dikmeler) },
          `${cogulDikme ? 'Dikmeleri' : 'Dikmeyi'} alt paneldeki yerine dayayın.`, 'alttan');
        yerinde.push(...dikmeler);
        if (arada) {
          vidaAdimi('Üst panel', { tak: ['ust'], bag: vida('ust', dikmeler) },
            `Üst paneli ${cogulDikme ? 'dikmelere' : 'dikmeye'} dayayın.`, 'üstten');
          yerinde.push('ust');
        }
      }
      const solaGelen = [...baza];
      vidaAdimi('Sol yan', { getir: gelmis('alt') ? [] : ['alt'], tak: ['sol', ...solaGelen], bag: vida('sol', [...yerinde, ...solaGelen]) },
        `Sol yanı${solaGelen.length ? ' ve bazayı' : ''} yerine dayayın.`, 'dışarıdan');
      yerinde.push(...solaGelen);
    } else {
      yerinde = ['alt', ...baza];
      vidaAdimi('Alt panel', { getir: ['sol'], tak: yerinde, bag: vida('sol', yerinde) },
        `Sol yanı arka kenarı üstüne dikin, ${ozet(yerinde)} dayayın.`, 'dışarıdan');
    }
    const kalan = [...sabitRaflar, ...(arada && !gelmis('ust') ? ['ust'] : [])];
    if (kalan.length) {
      vidaAdimi(sabitRaflar.length ? 'Raflar' : 'Üst panel', { tak: kalan, bag: vida('sol', kalan) },
        `${buyukBas(ozet(kalan))} sol yana hizalayın.`, 'dışarıdan');
      yerinde = [...yerinde, ...kalan];
    }
    vidaAdimi('Sağ yan', { tak: ['sag'], bag: vida('sag', yerinde) }, 'Sağ yanı kapatın, kenarları eşitleyin.', 'dışarıdan');
    if (!alttanBaslar) {
      ayakAdimi(false);
      if (dikmeler.length) {
        vidaAdimi(cogulDikme ? 'Dikmeler' : 'Dikme', { tak: dikmeler, bag: vida('alt', dikmeler) },
          `${cogulDikme ? 'Dikmeleri' : 'Dikmeyi'} alt paneldeki yerine dayayın.`, 'alttan');
      }
    }
    if (!arada) {
      vidaAdimi('Üst panel', { tak: ['ust'], bag: vida('ust', ['sol', 'sag', ...dikmeler]) },
        'Üst paneli yerine dayayın.', 'üstten');
    }
  }

  /* ---------- İki bağlantıda da aynı olan son adımlar ---------- */
  function arkalikAdimi() {
    if (g.arkalik !== 'tam') return;
    const icerisi = [...(sabitRaflar.length ? ['raf'] : []), ...(dikmeler.length ? ['dikme'] : [])];
    const nereden = icerisi.length ? `kenarlarından ve ${icerisi.join(', ')} hizasından` : 'kenarlarından';
    ekle('Arkalık', 'yuz', { tak: ['arkalik'], bag: bagSec(b => b.tip === 'civi') }, `Arkalığı ortalayın, ${nereden} çivileyin.`);
  }

  function rafAdimi() {
    if (!pimliRaflar.length) return;
    const cok = pimliRaflar.length > 1;
    ekle(cok ? 'Raflar' : 'Raf', 'dik', { tak: pimliRaflar, bag: bagSec(b => b.tip === 'pim') },
      `Raf pimlerini deliklere takın, ${cok ? 'rafları' : 'rafı'} önden üstlerine oturtun.`);
  }

  function kapakAdimlari() {
    if (!kapaklar.length) return;
    const cok = kapaklar.length > 1;
    const kulplar = bagSec(b => b.tip === 'kulp');
    const kulp = kulplar.length ? `, ${cok ? 'kulpları' : 'kulpu'} önüne` : '';
    ekle('Kapak hazırlığı', 'dik', { getir: kapaklar, bag: [...bagSec(b => b.tip === 'mentese'), ...kulplar] },
      `Menteşeleri ${cok ? 'kapakların' : 'kapağın'} arkasına${kulp} vidalayın.`);
    ekle(cok ? 'Kapaklar' : 'Kapak', 'dik', { tak: kapaklar },
      `${cok ? 'Kapakları' : 'Kapağı'} önden yaklaştırın, menteşeleri gövdeye vidalayın. Kenar boşluklarını eşitleyin.`);
  }
}

const EN_AZ_ADIM = 6;
const ARKA_KENAR = 'Panelleri arka kenarı üstüne dikin. ';

// Gövde yatarken biten kurulumun son adımı. Satıcı bunu taşıyamaz: sıra değişince gerekip gerekmediğine yeniden bakılır
const KAPANIS = { ad: 'Ayağa kaldırma', durus: 'dik', getir: [], tak: [], bag: [], cumle: ['Yerine koyun, köşelere bastırıp sallanmadığına bakın.'] };
const kapanisGerek = adimlar => adimlar.at(-1).durus !== 'dik';

// Küçük üründe adımlar çok kalabalık olmasın: yerleştirme ile vidalama ayrılır. Kodlar burada verilir, taşınınca değişmez
function numarala(adimlar) {
  const sonuc = [...adimlar];
  while (sonuc.length + kapanisGerek(sonuc) < EN_AZ_ADIM) {
    const i = sonuc.findIndex(a => a.bol);
    if (i < 0) break;
    sonuc.splice(i, 1, ...sonuc[i].bol);
  }
  return sonuc.map((a, i) => ({ ...a, id: `a${i + 1}` }));
}

// Panel, ona ilk dokunulan adımda gelir: adım öne alınınca paneli de onunla gelir
function getirilenleriDuzelt(adimlar, bagi) {
  const taban = baslangicPaneli({ adimlar });
  const gelen = new Set();
  return adimlar.map(a => {
    const dokunulan = a.bag.map(id => bagi.get(id)).filter(b => !BIRLESTIREN.includes(b.tip)).map(b => b.a);
    const getir = [...new Set([...a.getir, ...(a.tak.length ? [taban] : []), ...dokunulan])].filter(id => !gelen.has(id) && !a.tak.includes(id));
    for (const id of [...getir, ...a.tak]) gelen.add(id);
    return { ...a, getir };
  });
}

// Yalnız ayrı duran panele iş yapan adımda gövde çevrilmez: menteşe takılacak diye dolap kaldırılıp yeniden yatırılmaz
function bosunaCevirme(adimlar, bagi) {
  const govde = new Set();
  const ayriIs = adimlar.map(a => {
    const ayri = govde.size > 0 && a.bag.length > 0 && !a.tak.length && a.bag.every(id => !govde.has(bagi.get(id).a));
    if (a.tak.length) for (const id of [baslangicPaneli({ adimlar }), ...a.tak]) govde.add(id);
    return ayri;
  });
  let durus = null;
  return adimlar.map((a, i) => {
    const sonraki = adimlar.find((_, k) => k > i && !ayriIs[k]);
    if (!ayriIs[i] || sonraki?.durus === a.durus) durus = a.durus;
    return { ...a, durus };
  });
}

// sira: satıcının dizdiği adım kodları. Verilmezse şablonun kendi sırası
function sirayaKoy(ham, sira, baglar, ikiKisi) {
  const dizili = sira ? sira.map(id => ham.find(a => a.id === id)) : ham;
  const bagi = new Map(baglar.map(b => [b.id, b]));
  let adimlar = bosunaCevirme(getirilenleriDuzelt(dizili, bagi), bagi);
  if (kapanisGerek(adimlar)) adimlar = [...adimlar, { ...KAPANIS, id: `a${ham.length + 1}` }];
  let durus = null;
  return adimlar.map((a, i) => {
    const cevrilir = durus && durus !== a.durus;
    const cumleler = cevrilir ? a.cumle.map(c => c.replace(ARKA_KENAR, '')) : a.cumle;      // yatan gövdenin panelleri zaten arka kenarı üstündedir
    const cumle = cumleSec(cumleler, cevrilir ? cevirme(a.durus, ikiKisi) : ['']);
    durus = govdeVar(adimlar, i) ? a.durus : null;
    return { id: a.id, ad: a.ad, durus: a.durus, getir: a.getir, tak: a.tak, bag: a.bag, cumle };
  });
}

// Çevrilecek bir gövde ancak iki panel birleşince vardır
const govdeVar = (adimlar, i) => adimlar.slice(0, i + 1).some(a => a.tak.length > 0);

// Uzundan kısaya; cümleye sığan ilki yazılır
function cevirme(durus, ikiKisi) {
  const kim = ikiKisi ? 'iki kişi ' : '';
  return {
    sirt: [`Gövdeyi ${kim}sırtüstü yatırın. `],
    yuz: [`Gövdeyi ${kim}yüzüstü çevirin. `],
    dik: [`Gövdeyi ${kim}ayağa kaldırın. `, `Gövdeyi ${kim}kaldırın. `],
  }[durus] || [''];
}

function cumleSec(cumleler, onekler) {
  const hepsi = cumleler.flatMap(c => onekler.map(o => o + c));
  return hepsi.find(c => c.length <= EN_COK_CUMLE) ?? hepsi.at(-1);
}

/* ==================== Özet ve uyarılar ==================== */

const agirlik = paneller => paneller.reduce((kg, { b }) => kg + b[0] * b[1] * b[2] * 1e-9 * YOGUNLUK, 0);

function ikiKisiGerek(g, paneller) {
  return agirlik(paneller) > IKI_KISI.kg || g.boy > IKI_KISI.uzun || g.en > IKI_KISI.uzun;
}

function ozetle(g, paneller, baglar, adimlar) {
  const kucuk = {};
  for (const b of baglar) kucuk[b.tip] = (kucuk[b.tip] || 0) + 1;
  return {
    panel: paneller.length,
    kucuk,
    agirlik: Math.round(agirlik(paneller)),
    kisi: ikiKisiGerek(g, paneller) ? 2 : 1,
    adim: adimlar.length,
  };
}

function uyarilariYaz(g, yer, paneller, ozet) {
  const uyarilar = [];
  const govdeKg = agirlik(paneller.filter(p => p.rol !== 'kapak' && !p.pimli));      // çevrilirken raf ve kapak daha takılmamıştır
  const genis = yer.gozler.filter(z => z.x1 - z.x0 > SARKMA);
  if (genis.length) {
    const en = Math.max(...genis.map(z => z.x1 - z.x0));
    const ne = genis.some(z => z.raflar.length) ? 'Raf' : 'Üst panel';
    uyarilar.push(`${ne} ${cm(en)} cm boyunca desteksiz, ortadan sarkabilir. Araya dikme koymanızı öneririz.`);
  }
  if (govdeKg > CEVRILMEZ) uyarilar.push(`Gövde kurulurken yaklaşık ${Math.round(govdeKg)} kg, iki kişi çeviremez. Ürünü iki ayrı gövdeye bölün.`);
  else if (ozet.kisi === 2) uyarilar.push(`Ürün yaklaşık ${ozet.agirlik} kg. Kurulumu iki kişi yapmalı.`);
  if (g.boy > DEVRILME) uyarilar.push('Boyu 60 cm’yi geçiyor. Kutuya duvara sabitleme parçası koyun.');
  if (g.arkalik === 'yok' && g.boy > DEVRILME) uyarilar.push('Arkalık yok, gövde yana doğru esneyebilir.');
  if (g.baglanti === 'vida' && (g.ust === 'ustte' || yer.gozler.length > 1)) uyarilar.push('Vida başları üst panelde görünür.');
  if (yer.gozler.some(z => ['sol', 'sag'].includes(z.kapak) && z.x1 - z.x0 > 600)) {
    uyarilar.push('60 cm’den geniş kapak zamanla sarkabilir. Çift kapak daha iyi olur.');
  }
  return uyarilar;
}

/* ==================== Şablon ==================== */

// → { …ürünün parçaları, sirala }. sirala(kodlar): aynı ürünün adımları satıcının sırasıyla. Hızlıdır, panelleri yeniden hesaplamaz
function govdeKur(girdi) {
  const g = girdiyiOku(girdi);
  const yer = yerlesim(g);
  const paneller = panelleriKur(g, yer);
  const baglar = baglariKur(g, yer, paneller);
  const ikiKisi = ikiKisiGerek(g, paneller);
  const ham = numarala(sirayiKur(g, yer, paneller, baglar));
  return { g, yer, paneller, baglar, kodlar: ham.map(a => a.id), sirala: sira => sirayaKoy(ham, sira, baglar, ikiKisi) };
}

export function govdeUret(girdi) {
  const { g, yer, paneller, baglar, sirala } = govdeKur(girdi);
  const adimlar = sirala();
  const ozet = ozetle(g, paneller, baglar, adimlar);
  return {
    olcu: { en: g.en, boy: g.boy, derin: g.derin },
    parcalar: paneller.map(({ id, ad, etiket, rol, b, c, damar }) => ({ id, ad, etiket, rol, b, c, damar })),
    baglar,
    adimlar,
    bitis: g.boy > DEVRILME
      ? 'Kurulum bitti. Devrilmemesi için duvara sabitleyin.'
      : 'Kurulum bitti. Ürünü yerine koyabilirsiniz.',
    ozet,
    uyarilar: uyarilariYaz(g, yer, paneller, ozet),
  };
}

// Sırası değişebilen adımların kodları ve onları istenen sırayla yazan işlev (motor/sira.js)
export function govdeSirasi(girdi) {
  const { kodlar, sirala } = govdeKur(girdi);
  return { kodlar, sirala };
}

const KULP_CIKINTISI = 27;

// Şablonun girdisinden tam ürün dosyası. Örnek ürünler de satıcı ekranı da buradan geçer
export function govdeUrunu({ kod, ad, girdi, onay = null }) {
  const { olcu, parcalar, baglar, adimlar, bitis } = govdeUret(girdi);
  // Kulp yazılan derinliğe girmez ama odada yer kaplar; alıcı bunu bilmeli
  const kulplu = baglar.some(b => b.tip === 'kulp');
  const olcuNotu = kulplu ? `Kulplarla derinlik yaklaşık ${Math.round((olcu.derin + KULP_CIKINTISI) / 10)} cm.` : undefined;
  return {
    surum: 1, kod, ad, tur: girdi.tur, grup: 'Mobilya', renk: girdi.renk, olculer: [{ ad: 'Standart', ...olcu }], ...(olcuNotu && { olcuNotu }),
    sablon: { ad: 'govde', surum: 1, girdi }, parcalar, baglar, adimlar, bitis, onay,
  };
}
