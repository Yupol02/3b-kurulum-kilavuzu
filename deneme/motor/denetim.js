// Kurulum sırasının denetimi: "Bu sırayla gerçekten takılır mı?" (docs/mimari.md 3.2)
// three gerekmez, tarayıcıda ve Node'da çalışır. Ölçüler mm, adım numaraları 1'den başlar.

/* ==================== Sabitler ==================== */

// Gövde bu duruştayken ürünün hangi yönü tavana bakar
export const YUKARI = {
  yatik: [1, 0, 0],
  sirt: [0, 0, 1],
  yuz: [0, 0, -1],
  arka: [0, 1, 0],
  dik: [0, 1, 0],
};
// Pimlere yalnız oturan raf bu duruşlarda düşer. Sırtüstü gövdede arkalığa yaslanır, yalnız kayabilir; arkalık yoksa arkadan düşer
const RAF_DUSUREN = { yuz: 'yüzüstü çevriliyor', yatik: 'yan yatırılıyor', sirt: 'sırtüstü yatırılıyor' };
const ON = [0, 0, 1];
const YONLER = [[0, 1, 0], [0, 0, 1], [1, 0, 0], [-1, 0, 0], [0, 0, -1], [0, -1, 0]];

// Yan yana duran iki panelin değmesi çarpma değildir
const TEMAS = .5;

// Paneller birleşmeden önce takılanlar ve ikisi de yerindeyken takılanlar
const ONCE = ['kavela', 'mil', 'pim', 'mentese', 'kulp', 'ayakVidasi', 'ayak'];
const SONRA = ['kilit', 'vida', 'civi'];
// İki paneli birbirine çeken parçalar; çivi arkalığı tutar ama gövdeyi sıkmaz
const SIKAN = ['kilit', 'vida'];
// Bu parçalar panelin geleceği doğrultuyu belirler
const YOL_GOSTEREN = ['kavela', 'mil', 'mentese'];
// Raf pimin üstüne, kapak menteşeyle bir panele tutunur; o panel yerinde olmalı
const TUTUNAN = ['pim', 'mentese'];

// Ağzın önünde alet ve el için gereken boşluk: alyanın kısa kolu, 5 cm vida, çekiç
const ALET_BOYU = { kilit: 50, vida: 90, civi: 120 };
const ALET_YARICAPI = 8;

const TIP_ADI = {
  kavela: ['Kavela', 'Kavelalar'],
  mil: ['Mil', 'Miller'],
  kilit: ['Kilit', 'Kilitler'],
  vida: ['Vida', 'Vidalar'],
  civi: ['Çivi', 'Çiviler'],
  pim: ['Raf pimi', 'Raf pimleri'],
  mentese: ['Menteşe', 'Menteşeler'],
  kulp: ['Kulp', 'Kulplar'],
  ayak: ['Ayak', 'Ayaklar'],
  ayakVidasi: ['Ayak vidası', 'Ayak vidaları'],
};

/* ==================== Küçük yardımcılar ==================== */

const ayni = (a, b) => a.every((v, i) => v === b[i]);
const eksi = a => a.map(v => (v ? -v : 0));
const ekseni = yon => yon.findIndex(v => v !== 0);

function yonunSirasi(yonler) {
  const sira = [];
  for (const yon of yonler) {
    if (!sira.some(y => ayni(y, yon))) sira.push(yon);
  }
  return sira;
}

const kutu = p => ({
  az: p.c.map((v, i) => v - p.b[i] / 2),
  cok: p.c.map((v, i) => v + p.b[i] / 2),
});

const carpar = (k, m) => [0, 1, 2].every(i => Math.min(k.cok[i], m.cok[i]) - Math.max(k.az[i], m.az[i]) > TEMAS);

// Panelin yerinden o yöne doğru çekilirken geçtiği bütün yer
function geciyor(k, yon) {
  const i = ekseni(yon);
  const az = [...k.az];
  const cok = [...k.cok];
  if (yon[i] > 0) cok[i] = Infinity;
  else az[i] = -Infinity;
  return { az, cok };
}

// "sol yan, dikme ve üst panel"; çoksa "sol yan, dikme ve 4 parça"
function sirala(adlar) {
  const kucuk = adlar.map(ad => ad.toLocaleLowerCase('tr'));
  if (kucuk.length < 2) return kucuk.join('');
  if (kucuk.length > 3) return `${kucuk[0]}, ${kucuk[1]} ve ${kucuk.length - 2} parça`;
  return kucuk.slice(0, -1).join(', ') + ' ve ' + kucuk.at(-1);
}

const buyukBas = s => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);

/* ==================== Ürünü okuma ==================== */

function oku(urun) {
  const adimlar = urun.adimlar || [];
  return {
    adimlar,
    baslangic: baslangicPaneli(urun),
    parca: new Map((urun.parcalar || []).map(p => [p.id, { ...p, kutu: kutu(p) }])),
    bag: new Map((urun.baglar || []).map(b => [b.id, b])),
  };
}

// Gövdenin başlangıcı: bir yere takılmayan, ötekilerin ona takıldığı panel. Olağan sırada ilk gelen paneldir;
// satıcı başka bir panelin hazırlığını öne alınca da değişmez.
export function baslangicPaneli(urun) {
  const adimlar = urun.adimlar || [];
  const takilan = new Set(adimlar.flatMap(a => a.tak || []));
  const gelen = adimlar.flatMap(a => [...(a.getir || []), ...(a.tak || [])]);
  return gelen.find(id => !takilan.has(id)) ?? gelen[0] ?? null;
}

/* ==================== Panelin geleceği yön ==================== */

// takili: Map(panel → kaçıncı takıldığı) · takilanBag: şimdiye dek takılan küçük parçalar
function yolBul(u, id, durus, takili, takilanBag) {
  const p = u.parca.get(id);
  const yukari = YUKARI[durus] || YUKARI.dik;
  const eksenler = new Map();                                // eksen → o eksende bağlandığı takılı paneller
  let pimli = false;
  for (const bagId of takilanBag) {
    const b = u.bag.get(bagId);
    if (b.a !== id && b.b !== id) continue;
    if (b.tip === 'pim' && b.b === id) pimli = true;
    if (!YOL_GOSTEREN.includes(b.tip)) continue;
    const komsu = b.a === id ? b.b : b.a;
    if (!takili.has(komsu)) continue;
    const e = ekseni(b.yon);
    if (!eksenler.has(e)) eksenler.set(e, new Set());
    eksenler.get(e).add(komsu);
  }

  if (eksenler.size > 1) return { yon: null, engel: tersEksen(eksenler, takili, u.baslangic), sebep: 'eksen' };

  let yonler = yonunSirasi(pimli ? [ON, yukari, ...YONLER] : [yukari, ON, ...YONLER]);
  if (eksenler.size === 1) {
    const [e] = eksenler.keys();
    yonler = yonler.filter(y => ekseni(y) === e);
  }

  const denenen = [];
  for (const yon of yonler) {
    if (ayni(yon, eksi(yukari))) continue;                   // aşağısı yer: oradan panel gelmez
    const yol = geciyor(p.kutu, yon);
    const engel = [...takili.keys()].filter(t => t !== id && carpar(yol, u.parca.get(t).kutu));
    if (!engel.length) return { yon, engel: [] };
    denenen.push(engel);
  }
  return { yon: null, engel: enAnlamli(denenen, takili, u.baslangic), sebep: 'kapali' };
}

// Satıcıya söylenecek engel: başlangıç paneli değil, sonradan yolu kapatan panel
function enAnlamli(secenekler, takili, baslangic) {
  const sonTakilan = engel => Math.max(...engel.map(id => takili.get(id)));
  const puan = engel => [engel.includes(baslangic) ? 1 : 0, engel.length, -sonTakilan(engel)];
  const sirali = [...secenekler].sort((a, b) => {
    const x = puan(a);
    const y = puan(b);
    const i = x.findIndex((v, k) => v !== y[k]);
    return i < 0 ? 0 : x[i] - y[i];
  });
  return sirali[0] || [];
}

function tersEksen(eksenler, takili, baslangic) {
  return enAnlamli([...eksenler.values()].map(s => [...s]), takili, baslangic);
}

/* ==================== Alet ==================== */

// Kilidin, vidanın ya da çivinin önü açık mı? Engel olan paneller; ağız yere bakıyorsa 'yer'
function aletEngeli(u, b, durus, takili, takilanBag) {
  const boy = ALET_BOYU[b.tip];
  const e = ekseni(b.yon);
  const az = b.n.map(v => v - ALET_YARICAPI);
  const cok = b.n.map(v => v + ALET_YARICAPI);
  az[e] = Math.min(b.n[e], b.n[e] + b.yon[e] * boy);
  cok[e] = Math.max(b.n[e], b.n[e] + b.yon[e] * boy);
  const engel = [...takili.keys()].filter(id => carpar({ az, cok }, u.parca.get(id).kutu));
  if (engel.length) return engel;

  const asagi = eksi(YUKARI[durus] || YUKARI.dik);
  if (!ayni(asagi, b.yon)) return [];
  const uc = k => (asagi[e] > 0 ? k.cok[e] : -k.az[e]);
  let yer = Math.max(...[...takili.keys()].map(id => uc(u.parca.get(id).kutu)));
  for (const id of takilanBag) {                             // ayaklar gövdeyi yerden kaldırır
    const ayak = u.bag.get(id);
    if (ayak.tip === 'ayak' && ayni(ayak.yon, asagi)) yer = Math.max(yer, ayak.n[e] * asagi[e] + (ayak.boy || 0));
  }
  return yer - b.n[e] * asagi[e] < boy - TEMAS ? 'yer' : [];
}

/* ==================== Sırayı baştan sona yürütme ==================== */

// Her panel takılmadan hemen önce gor(adimNo, id, yol) çağrılır. ilkHatadaDur: yalnız "geçiyor mu" sorusu için
function yurut(u, { gor = null, ilkHatadaDur = false } = {}) {
  const hatalar = [];
  const uyarilar = [];
  const gelen = new Set();
  const getirilen = new Set();
  const takili = new Map();
  const takilanBag = new Set();
  const ad = id => u.parca.get(id)?.ad || 'Parça';

  const hata = (adim, tur, parca, engel, mesaj) => hatalar.push({ adim, tur, parca, engel, mesaj, oneri: null });

  function gel(id, no) {
    if (!u.parca.has(id)) return hata(no, 'eksik', id, [], 'Bu adımda listede olmayan bir parça var.');
    gelen.add(id);
    if (id === u.baslangic && !takili.has(id)) takili.set(id, 0);
  }

  // Taşınan adım yüzünden panel önce takılıp sonra "gelebilir": asıl hatayı bağlar söyler, burada ses çıkarılmaz
  function getir(id, no) {
    if (getirilen.has(id)) return hata(no, 'eksik', id, [], `${ad(id)} iki kez geliyor.`);
    getirilen.add(id);
    gel(id, no);
  }

  // Aynı sorunu yaşayan parçalar ve engeller tek cümlede toplanır
  function gruplaVeYaz(no, sorunlar) {
    const gruplar = new Map();
    for (const s of sorunlar) {
      const anahtar = [s.tur, s.bag.tip, s.sebep].join('|');
      if (!gruplar.has(anahtar)) gruplar.set(anahtar, { ...s, engel: [], adet: 0 });
      const g = gruplar.get(anahtar);
      g.adet += 1;
      g.engel.push(...s.engel.filter(id => !g.engel.includes(id)));
    }
    for (const g of gruplar.values()) {
      const tipAdi = (TIP_ADI[g.bag.tip] || ['Parça', 'Parçalar'])[g.adet > 1 ? 1 : 0];
      const engelAdi = sirala(g.engel.map(ad));
      const cumle = {
        gelmedi: `${tipAdi} takılamaz, ${engelAdi} daha gelmedi.`,
        takilmadi: `${tipAdi} takılamaz, ${engelAdi} daha takılmadı.`,
        kapandi: `${tipAdi} takılamaz, ${engelAdi} deliği kapatmış.`,
        yerinde: `${tipAdi} takılamaz, ${engelAdi} yerine takılmış.`,
        vidasiz: `${tipAdi} takılamaz, önce ayak vidası gerekiyor.`,
        onu: `${tipAdi} sıkılamaz, ${engelAdi} aletin önünü kapatıyor.`,
        yer: `${tipAdi} sıkılamaz, bu duruşta yere bakıyor.`,
      }[g.sebep];
      hata(no, g.tur, g.bag.id, g.engel, cumle);
    }
  }

  function bagSorunu(b) {
    const bagSorun = (sebep, engel) => ({ tur: 'bag', bag: b, sebep, engel });
    if (ONCE.includes(b.tip)) {
      if (!gelen.has(b.a)) return bagSorun('gelmedi', [b.a]);
      if ((b.tip === 'mentese' || b.tip === 'kulp') && takili.has(b.a)) return bagSorun('yerinde', [b.a]);
      if (b.tip === 'pim' && takili.has(b.b)) return bagSorun('yerinde', [b.b]);
      if ((b.tip === 'mil' || b.tip === 'kavela') && takili.has(b.a) && takili.has(b.b)) {
        // İki panel birleşmiş: sonradan gelen söylenir
        return takili.get(b.a) > takili.get(b.b) ? bagSorun('yerinde', [b.a]) : bagSorun('kapandi', [b.b]);
      }
      if (b.tip === 'ayak' && !ayakVidasiVar(b)) return bagSorun('vidasiz', []);
      return null;
    }
    const olmayan = [b.a, b.b].filter(id => id && !takili.has(id));
    return olmayan.length ? bagSorun('takilmadi', olmayan) : null;
  }

  function ayakVidasiVar(ayak) {
    const vidalar = [...u.bag.values()].filter(b => b.tip === 'ayakVidasi' && ayni(b.n, ayak.n));
    return !vidalar.length || vidalar.some(b => takilanBag.has(b.id));
  }

  function baglariTak(no, durus, baglar) {
    const sorunlar = [];
    for (const b of baglar) {
      let sorun = bagSorunu(b);
      if (!sorun && ALET_BOYU[b.tip]) {
        const engel = aletEngeli(u, b, durus, takili, takilanBag);
        if (engel === 'yer') sorun = { tur: 'alet', bag: b, sebep: 'yer', engel: [] };
        else if (engel.length) sorun = { tur: 'alet', bag: b, sebep: 'onu', engel };
      }
      if (sorun) sorunlar.push(sorun);
      takilanBag.add(b.id);
    }
    gruplaVeYaz(no, sorunlar);
  }

  function panelTak(id, no, durus) {
    if (id === u.baslangic) return;
    if (takili.has(id)) return hata(no, 'eksik', id, [], `${ad(id)} iki kez takılıyor.`);
    const tutunacak = new Set();
    for (const b of u.bag.values()) {
      if (!TUTUNAN.includes(b.tip)) continue;
      const oteki = b.tip === 'pim' ? (b.b === id && b.a) : (b.a === id && b.b);
      if (oteki && !takili.has(oteki)) tutunacak.add(oteki);
    }
    const yol = yolBul(u, id, durus, takili, takilanBag);
    gor?.(no, id, yol);
    if (tutunacak.size) {
      const engel = [...tutunacak];
      hata(no, 'bag', id, engel, `${ad(id)} takılamaz, ${sirala(engel.map(ad))} daha takılmadı.`);
    } else if (!yol.yon) {
      hata(no, 'yol', id, yol.engel, yolCumlesi(id, yol));
    }
    takili.set(id, takili.size);
  }

  function rafDusuyorMu(no, i) {
    const { durus } = u.adimlar[i];
    if (!RAF_DUSUREN[durus] || durus === u.adimlar[i - 1]?.durus) return;
    const raflar = [...takili.keys()].filter(id => [...u.bag.values()].some(b => b.tip === 'pim' && b.b === id));
    if (!raflar.length) return;
    if (durus === 'sirt' && [...takili.keys()].some(id => u.parca.get(id).rol === 'arkalik')) {
      uyarilar.push({ adim: no, tur: 'gevsek', parca: raflar[0], engel: raflar, mesaj: `Gövde bu adımda sırtüstü yatırılıyor, ${raflar.length > 1 ? 'raflar' : 'raf'} pimlerinden kayabilir.` });
      return;
    }
    hata(no, 'bag', raflar[0], [], `${raflar.length > 1 ? 'Raflar' : ad(raflar[0])} pimlerinden düşer, gövde bu adımda ${RAF_DUSUREN[durus]}.`);
  }

  // Paneller yalnız mil ve kavelayla dururken gövde çevrilirse ayrılabilir. Dikkatle yapılabildiği için hata değil uyarıdır
  function sikilmamisMi(no, i) {
    const simdiki = YUKARI[u.adimlar[i].durus];
    const onceki = YUKARI[u.adimlar[i - 1]?.durus];
    if (!onceki || !simdiki || ayni(simdiki, onceki)) return;
    const cift = b => [b.a, b.b].sort().join();
    const sikan = [...u.bag.values()].filter(b => SIKAN.includes(b.tip) && takili.has(b.a) && takili.has(b.b));
    const sikili = new Set(sikan.filter(b => takilanBag.has(b.id)).map(cift));
    const gevsek = sikan.filter(b => !sikili.has(cift(b)));
    if (!gevsek.length) return;
    const ayrilan = [...new Set(gevsek.map(b => (takili.get(b.a) > takili.get(b.b) ? b.a : b.b)))];
    const ne = TIP_ADI[gevsek[0].tip][gevsek.length > 1 ? 1 : 0];
    uyarilar.push({ adim: no, tur: 'gevsek', parca: gevsek[0].id, engel: ayrilan, mesaj: `${ne} daha sıkılmadı, gövde çevrilirken ${sirala(ayrilan.map(ad))} ayrılabilir.` });
  }

  // Vidalı panel, vidası sıkılana dek elle tutulur. Araya başka adım girerse tutacak el kalmaz
  function vidasizKaldiMi(no, i) {
    const yeni = u.adimlar[i].tak || [];         // bu adımda gelen panel öncekini tutmaz, onu da tutmak gerekir
    const yerinde = id => takili.has(id) && !yeni.includes(id);
    const vidasi = id => [...u.bag.values()].filter(b => SIKAN.includes(b.tip) && (b.a === id || b.b === id) && yerinde(b.a) && yerinde(b.b));
    const kalan = (u.adimlar[i - 1]?.tak || []).filter(id => {
      const v = vidasi(id);
      return v.length && v.every(b => b.tip === 'vida' && !takilanBag.has(b.id));
    });
    if (kalan.length) uyarilar.push({ adim: no, tur: 'gevsek', parca: kalan[0], engel: kalan, mesaj: `${buyukBas(sirala(kalan.map(ad)))} daha vidalanmadı, siz öbür parçayı takarken düşebilir.` });
  }

  function yolCumlesi(id, yol) {
    const engelAdi = sirala(yol.engel.map(ad));
    if (yol.sebep === 'eksen') return `${ad(id)} buraya giremiyor, ${engelAdi} başka yönden bağlanıyor.`;
    const yanMi = yol.engel.every(e => u.parca.get(e).rol === 'yan');
    return `${ad(id)} buraya giremiyor, ${engelAdi} ${yanMi ? 'kapanmış' : 'yolu kapatıyor'}.`;
  }

  u.adimlar.forEach((a, i) => {
    if (ilkHatadaDur && hatalar.length) return;
    const no = i + 1;
    const tak = (a.tak || []).filter(id => u.parca.has(id));
    for (const id of a.getir || []) getir(id, no);
    for (const id of a.tak || []) {
      if (!gelen.has(id)) gel(id, no);
    }
    const baglar = [];
    for (const id of a.bag || []) {
      const b = u.bag.get(id);
      if (!b) hata(no, 'eksik', id, [], 'Bu adımda listede olmayan bir parça var.');
      else if (takilanBag.has(id) || baglar.includes(b)) hata(no, 'eksik', id, [], `${TIP_ADI[b.tip]?.[0] || 'Parça'} iki kez takılıyor.`);
      else baglar.push(b);
    }
    rafDusuyorMu(no, i);
    sikilmamisMi(no, i);
    // Yalnız gövdeyi çeviren adım: ortada en az iki panellik bir gövde olmalı
    const bos = !(a.getir || []).length && !tak.length && !baglar.length;
    if (bos && takili.size < 2) hata(no, 'yol', null, [], 'Burada daha çevrilecek bir gövde yok.');
    // Aynı adımda önce hazırlık parçaları, sonra paneller, en son kilit ve vida
    baglariTak(no, a.durus, ONCE.flatMap(tip => baglar.filter(b => b.tip === tip)));
    for (const id of tak) panelTak(id, no, a.durus);
    baglariTak(no, a.durus, baglar.filter(b => SONRA.includes(b.tip)));
    vidasizKaldiMi(no, i);
  });

  if (!(ilkHatadaDur && hatalar.length)) eksikleriYaz();
  return { hatalar, uyarilar };

  function eksikleriYaz() {
    const son = u.adimlar.length;
    for (const p of u.parca.values()) {
      if (p.rol === 'minder') continue;                      // minder kurulum bitince konur, adımı yoktur
      if (!takili.has(p.id)) hata(son, 'eksik', p.id, [], `${p.ad} hiçbir adımda takılmıyor.`);
    }
    const unutulan = new Map();
    for (const b of u.bag.values()) {
      if (takilanBag.has(b.id)) continue;
      if (!unutulan.has(b.tip)) unutulan.set(b.tip, []);
      unutulan.get(b.tip).push(b);
    }
    for (const [tip, baglar] of unutulan) {
      const tekil = (TIP_ADI[tip]?.[0] || 'parça').toLocaleLowerCase('tr');
      hata(son, 'eksik', baglar[0].id, [], `${baglar.length} ${tekil} hiçbir adımda takılmıyor.`);
    }
  }
}

/* ==================== Öneri ==================== */

// i. adımı j. adımın önüne alır; sona almak için j = adım sayısı + 1. Verilen ürün değişmez
export function adimTasi(urun, i, j) {
  const n = urun.adimlar.length;
  if (!(i >= 1 && i <= n && j >= 1 && j <= n + 1)) throw new RangeError('Böyle bir adım yok');
  const adimlar = [...urun.adimlar];
  const [adim] = adimlar.splice(i - 1, 1);
  adimlar.splice(j > i ? j - 2 : j - 1, 0, adim);
  return { ...urun, adimlar };
}

// Tek adımı taşıyarak bütün sırayı düzelten yerler
function gecenTasimalar(urun) {
  const n = urun.adimlar.length;
  const gecen = [];
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= n + 1; j++) {
      if (j === i || j === i + 1) continue;                  // yerinde kalıyor
      const yeni = adimTasi(urun, i, j);
      if (kurulurMu(yeni)) gecen.push({ adim: i, once: j });
    }
  }
  return gecen;
}

// Önce hatanın çıktığı adımı, sonra engel olan adımı, en kısa yoldan taşımayı önerir
function oneriSec(urun, hata, gecen) {
  const engelAdimi = urun.adimlar.findIndex(a => hata.engel.some(e => (a.tak || []).includes(e))) + 1;
  const puan = ({ adim, once }) => {
    const kim = adim === hata.adim ? 0 : adim === engelAdimi ? 100 : 200;
    return kim + Math.abs(once > adim ? once - 1 - adim : once - adim);
  };
  return [...gecen].sort((a, b) => puan(a) - puan(b))[0] || null;
}

/* ==================== Dışa verilenler ==================== */

// hatalar: bu sırayla kurulamaz · uyarilar: kurulur ama riskli
export function denetle(urun) {
  const { hatalar, uyarilar } = yurut(oku(urun));
  if (hatalar.length && hatalar.every(h => h.tur !== 'eksik')) {
    const gecen = gecenTasimalar(urun);
    for (const h of hatalar) h.oneri = oneriSec(urun, h, gecen);
  }
  return { tamam: !hatalar.length, hatalar, uyarilar };
}

// Yalnız "kurulur mu?" sorusu: ilk hatada durur, öneri aramaz, uyarıya bakmaz
export const kurulurMu = urun => !yurut(oku(urun), { ilkHatadaDur: true }).hatalar.length;

// Panelin geldiği taraf, ürün ekseninde birim vektör: [1,0,0] = sağdan gelir. Gelecek yer yoksa null.
// Başlangıç paneli yukarıdan konur.
export function gelisYonu(urun, adimNo, parcaId) {
  const u = oku(urun);
  if (parcaId === u.baslangic) return YUKARI[u.adimlar[adimNo - 1]?.durus] || YUKARI.dik;
  let sonuc = null;
  yurut(u, {
    gor: (no, id, yol) => {
      if (no === adimNo && id === parcaId) sonuc = yol.yon;
    },
  });
  return sonuc;
}
