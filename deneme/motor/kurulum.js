// Ürün dosyasından kurulum hareketi (docs/mimari.md 3.4). Ölçüler mm, süreler saniye.
// Önce sıra baştan sona bir kez yürütülür: gövde nerede durur, bekleyen parçalar nereye dizilir, her parça hangi yoldan
// çarpmadan gelir (ADIM). Süreler ayrı hesaplanır (PLAN): telefondaki adımlar gerçek hızda, iPhone filmi hızlı oynar.
import { cekirdek, delikYeri, DELIK_KESITI, KILIT, KULP, MENTESE, PI, PIM, TIP_SIRA, VIDALANMA, gecis, kar, kis, yum } from './cekirdek.js';
import { baslangicPaneli, gelisYonu } from './denetim.js';
import { icinde, kutuYap, ortusme, yarisi, yolKur, yoldaki } from './yol.js';

/* ==================== Ayarlar ==================== */

// Bir adımın içinde küçük parçaların sırası: paneller birleşmeden önce ve birleştikten sonra takılanlar
const ONCE = ['mil', 'kavela', 'pim', 'ayakVidasi', 'ayak', 'mentese', 'kulp'];
const SONRA = ['kilit', 'vida', 'civi'];

// ara, boy: önde dizilirken tuttuğu genişlik ve derinlik · yat: yerde yatarken ekseninin yüksekliği · geri: başlangıç noktasının arkasında kalan boyu
// yaklas: yerine girmeden önce hizalandığı uzaklık · r: yolda çevresinde aranan boşluk
const KUCUKLER = {
  mil: { ara: 26, boy: 48, yat: 3.6, geri: 11, yaklas: 62, r: 8 },
  kavela: { ara: 24, boy: 30, yat: 3.9, geri: 15, yaklas: 45, r: 8 },
  pim: { ara: 20, boy: 20, yat: 3.4, geri: 10, yaklas: 40, r: 8 },
  ayakVidasi: { ara: 24, boy: 32, yat: 4, geri: 15, yaklas: 60, r: 8 },
  ayak: { ara: 62, boy: 44, yaklas: 60, r: 22 },
  mentese: { ara: 62, boy: 62, yaklas: 60, r: 25 },
  kulp: { ara: 44, boy: 30, yaklas: 60, r: 16 },
  kilit: { ara: 26, boy: 16, yaklas: 50, r: 10 },
  vida: { ara: 22, boy: 52, yat: 4.4, geri: 50, yaklas: 75, r: 10 },
  civi: { ara: 14, boy: 24, yat: 1.9, geri: 22, yaklas: 60, r: 6 },
};

// Alyanla sıkılanlar: yuvanın ağzının yüzeyden yüksekliği
const ALYAN_YUVASI = { mil: 36, kilit: 0, vida: 0, ayakVidasi: 15 };
const ALYAN = { uzak: 34, batma: 1.8, oturma: .2, cikma: .15 };   // uzak, batma: mm · oturma, cikma: yuvaya girip çıkması, sn

const ARA = 90;                  // gövde ile ilk bekleyen parça arası
const YANYANA = 60;              // bekleyen iki parça arası
const TEPSI_ARA = 70;            // bekleyen panellerle küçük parçalar arası
const TEPSI_DAR = 30;            // 60 cm'ye sığmak için en çok buraya kadar daralır
const TEPSI_EN = 700;            // küçük parça sırası bundan uzunsa alt sıraya geçer
const EN_UZAK = 600;             // bekleyen parça gövdenin en çok bu kadar önünde başlar: oda dar
const RAF_HIZA = 40;             // önden giren raf gövdenin bu kadar önünde hizalanır
const TASMA = 40;                // yığında üstteki panel alttakinden en çok bu kadar taşar
const DEGME = .5;                // yolda bundan az iç içe geçme değme sayılır
const UZUN = 1200;               // bundan uzun ürün yatarken odanın içine değil duvar boyunca uzanır
const EL_PAYI = 60;              // arkadan sıkılan vidanın ardında alyana ve ele kalan yer
const KAPAK_ACISI = 82 * PI / 180;   // yan yana açılan iki kapağın kulpları birbirine değmesin

const YUM_HIZI = 1.875;          // yum'un ortadaki hızı, düz gidişin katı
const UCUS_HIZI = 7200;          // filmde küçük parça saniyede en çok bu kadar mm gider, yoksa göz izleyemez
const DUVAR_PAYI = 60;           // panel yolda bitmiş ürünün arka çizgisini en çok bu kadar geçer
const UCUS_PAYI = 6;             // panel boşta giderken ötekilere bundan çok yaklaşmaz: iki kare arasında köşesi kesilen yol da çarpmasın

// Gerçek hız ve iPhone filminin hızı (saniye)
// donus: gövdenin her çeyrek turu · panel: hiz mm/sn, enHizli: köşesinin en çok hızı, enAz sn, giris: yerine düz itilmesi, ara: sonraki panele kadar
const GERCEK = {
  kay: .7, donus: 1.3, bekleme: .9, cevir: 1.3, bitis: .35,
  alyan: { hiz: 1500, enAz: 1, belirme: .35 },
  panel: { hiz: 1000, enHizli: 2600, enAz: 1, giris: .7, ara: .15 },
  kapak: { basla: .6, ac: 1.5, bekle: 1.3, kapa: 1.3 },
};
const FILM = {
  kay: .5, donus: 1, bekleme: .4, cevir: .8, bitis: .15,
  alyan: { hiz: 2800, enAz: .8, belirme: 0 },
  panel: { hiz: 2800, enHizli: 6000, enAz: .45, giris: .25, ara: .02 },
  kapak: { basla: .2, ac: .9, bekle: .5, kapa: .8 },
};

// Bir grubun ilk parçası yavaş ve tek başına gider, izleyen ne yapacağını ondan öğrenir; kalanı arka arkaya gelir
function grupSuresi(hizli, tip, ilk, uzunluk) {
  const kilit = tip === 'kilit';
  const vidali = !!VIDALANMA[tip];
  if (hizli) return { g: Math.max(kis(uzunluk / 2600, .45, 1.4), uzunluk * YUM_HIZI / UCUS_HIZI), d: vidali ? .7 : .3, w: 0, k: kilit ? .35 : 0 };
  const g = kis(uzunluk / 900, .8, 2.4);
  if (ilk) return { g: g + .2, d: vidali ? 2.7 : .75, w: kilit ? .45 : 0, k: kilit ? 1.4 : 0 };
  return { g, d: vidali ? 1.7 : .55, w: 0, k: kilit ? .6 : 0 };
}

const eksi = a => a.map(v => (v ? -v : 0));
const ekseni = yon => yon.findIndex(v => v !== 0);
const dizi = v => [v.x, v.y, v.z];

export function kurulum(THREE, urun) {
  const { V, Y, donQ, panelGeo, minderGeo, menteseGeo, ayakGeo, ORTAK, malzemeler } = cekirdek(THREE);
  const { MAL, TIPMAL } = malzemeler(urun.renk);
  const Vd = a => V(a[0], a[1], a[2]);
  const TOPLAM = urun.adimlar.length;
  const BITIS = TOPLAM + 1;

  // Gövdenin duruşu: ürün eksenleri → oda. Uzun ürün yan yatar, sırtına ve yüzüne o hâlde yuvarlanır
  const { en: EN, boy: BOY } = urun.olculer?.[0] ?? urun.olcu;
  const uzunUrun = BOY > UZUN && BOY > EN;
  const yanYatik = donQ(0, 0, 1, PI / 2);
  const yatir = aci => (uzunUrun ? donQ(1, 0, 0, aci).multiply(yanYatik) : donQ(1, 0, 0, aci));
  const DURUS = {
    dik: donQ(0, 1, 0, 0),
    yatik: yanYatik,
    sirt: yatir(-PI / 2),
    yuz: yatir(PI / 2),
    arka: donQ(0, 1, 0, PI),
  };
  const YATIK = donQ(1, 0, 0, PI / 2);

  /* ==================== Parçalar ==================== */

  const GEL = new Map();                          // panel → geldiği adım
  const TAK = new Map();                          // panel → gövdeye takıldığı adım
  const BAG = new Map();                          // küçük parça → takıldığı adım
  urun.adimlar.forEach((a, i) => {
    for (const id of [...(a.getir || []), ...(a.tak || [])]) if (!GEL.has(id)) GEL.set(id, i + 1);
    for (const id of a.tak || []) TAK.set(id, i + 1);
    for (const id of a.bag || []) BAG.set(id, i + 1);
  });
  const BASLANGIC = baslangicPaneli(urun);
  TAK.set(BASLANGIC, GEL.get(BASLANGIC));

  const ANA = urun.parcalar.filter(p => p.rol !== 'minder').map(p => {
    if (!TAK.has(p.id)) throw new Error(`${p.ad} hiçbir adımda takılmıyor.`);
    return { id: p.id, tip: p.rol, b: p.b, c: p.c, damar: p.damar, adim: GEL.get(p.id), kur: TAK.get(p.id) };
  });
  const MINDERLER = urun.parcalar.filter(p => p.rol === 'minder').map(p => ({ id: p.id, tip: 'minder', b: p.b, c: p.c, adim: BITIS }));
  const PANEL = new Map(ANA.map(a => [a.id, { ...a, C: Vd(a.c), h: a.b.map(v => v / 2) }]));

  const KUCUK = urun.baglar.map(b => {
    if (!BAG.has(b.id)) throw new Error(`${b.id} hiçbir adımda takılmıyor.`);
    const k = { id: b.id, tip: b.tip, P: b.n, out: b.yon, tasiyici: b.a, karsi: b.b, adim: BAG.get(b.id), kenar: b.kenar, boy: b.boy };
    if (b.tip === 'kavela') k.P = b.n.map((v, i) => v + b.yon[i] * (15 - b.gomme));      // kavelanın kendi ortası
    if (b.tip === 'mentese') k.yan = menteseYani(b);
    return k;
  });

  // Çanağın ortasından, menteşenin tutunduğu panelin iç yüzüne uzaklık
  function menteseYani({ b, n, kenar }) {
    const { c, h } = PANEL.get(b);
    const e = ekseni(kenar);
    return (c[e] - kenar[e] * h[e] - n[e]) * kenar[e];
  }

  // Kapak açılınca çanak kapakla döner, kol gövdede kalır: menteşe iki ayrı parça olarak çizilir
  const CANAK = KUCUK.filter(k => k.tip === 'mentese').map(k => ({ ...k, id: k.id + '-canak', ana: k.id }));
  const ALET = KUCUK.some(k => k.tip in ALYAN_YUVASI) ? [{ id: 'alyan', tip: 'alyan' }] : [];
  const PARCALAR = [...ANA, ...MINDERLER, ...KUCUK, ...CANAK, ...ALET];
  const LISTE = Object.fromEntries(TIP_SIRA.map(tip => [tip, PARCALAR.filter(p => p.tip === tip && !p.ana).length]));

  // Küçük parçanın kurulu hâldeki dönüşü. Kilidin oku ve menteşenin kolu "kenar" yönüne bakar
  const YER = new Map(KUCUK.map(k => {
    const o = Vd(k.out);
    const Q = new THREE.Quaternion();
    if (k.kenar) {
      const x = Vd(k.kenar);
      Q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, o, x.clone().cross(o)));
    } else Q.setFromUnitVectors(Y, o);
    return [k.id, { P: Vd(k.P), o, Q }];
  }));

  /* ---------- Çizimler: panellerde gerçek delikler ---------- */

  function delikleriAc() {
    const DELIK = new Map(ANA.map(a => [a.id, []]));
    const del = (id, nokta, yon, kesit, ek) => DELIK.get(id).push(delikYeri(PANEL.get(id).c, nokta, yon, kesit, ek));
    for (const { tip, a, b, n, yon, gomme } of urun.baglar) {
      if (tip === 'kavela') {
        del(a, n, yon, DELIK_KESITI.kavela(gomme));
        del(b, n, eksi(yon), DELIK_KESITI.kavela(30 - gomme));
      }
      if (tip === 'mil') {
        del(a, n, yon, DELIK_KESITI.mil);
        del(b, n, eksi(yon), DELIK_KESITI.milYolu, { acik: true });
      }
      if (tip === 'vida') {
        const kalin = PANEL.get(a).b[ekseni(yon)];
        const [bas, boyun] = DELIK_KESITI.vidaBasi;
        del(a, n, yon, [bas, boyun, [kalin, boyun[1]]], { tam: true });
        del(b, n.map((v, i) => v - yon[i] * kalin), yon, DELIK_KESITI.vidaUcu);
      }
      if (['kilit', 'pim', 'mentese', 'ayakVidasi'].includes(tip)) del(a, n, yon, DELIK_KESITI[tip]);
    }
    return DELIK;
  }

  function cizimler() {
    const DELIK = delikleriAc();
    const GEO = {};
    const ortak = new Map();                      // aynı ölçüdeki ayaklar ve menteşeler tek çizimi paylaşır: dosya küçük kalır
    const birKez = (ad, ciz) => {
      if (!ortak.has(ad)) ortak.set(ad, ciz());
      return ortak.get(ad);
    };
    ANA.forEach((a, i) => { GEO[a.id] = panelGeo(a.b, DELIK.get(a.id), a.damar, i); });
    for (const m of MINDERLER) GEO[m.id] = minderGeo(m.b);
    for (const k of KUCUK) {
      if (k.tip === 'ayak') GEO[k.id] = birKez('ayak ' + k.boy, () => ayakGeo(k.boy));
      else if (k.tip === 'mentese') GEO[k.id] = birKez('kol ' + k.yan.toFixed(2), () => menteseGeo(k.yan, 'kol'));
      else GEO[k.id] = ORTAK[k.tip];
    }
    for (const k of CANAK) GEO[k.id] = birKez('canak', () => menteseGeo(k.yan, 'canak'));
    for (const p of ALET) GEO[p.id] = ORTAK[p.tip];
    return GEO;
  }

  const GEO = cizimler();

  const ACI = 180 / PI;
  // Eksenlere oturan 24 duruş
  const DONUSLER = (() => {
    const l = [];
    const ceyrek = [0, 1, 2, 3].map(k => k * PI / 2);
    for (const x of ceyrek) for (const y of ceyrek) for (const z of ceyrek) {
      const q = donQ(0, 1, 0, y).multiply(donQ(1, 0, 0, x)).multiply(donQ(0, 0, 1, z));
      if (!l.some(k => Math.abs(k.dot(q)) > .999)) l.push(q);
    }
    return l;
  })();
  const yonu = (yon, q) => Vd(yon).applyQuaternion(q);

  // Dönüş bir ya da iki çeyrek turdan geçer: köşegen eksende savrulan panel hiçbir yere benzemez
  function donmeYollari(q0, q1) {
    if (q0.angleTo(q1) * ACI < 100) return [null];
    return DONUSLER.filter(q => q.angleTo(q0) * ACI < 91 && q.angleTo(q1) * ACI < 91);
  }

  /* ==================== Yere basan noktalar ==================== */

  function koseler(al, ust) {
    const l = [];
    for (const x of [al[0], ust[0]]) for (const y of [al[1], ust[1]]) for (const z of [al[2], ust[2]]) l.push(V(x, y, z));
    return l;
  }
  const panelKoseleri = new Map(ANA.map(a => [a.id, koseler(a.c.map((v, i) => v - a.b[i] / 2), a.c.map((v, i) => v + a.b[i] / 2))]));

  // Küçük parçanın panelden dışarı taşan ucu: [uzunluk, yarıçap]
  const UC = { mil: [36, 3.3], pim: [PIM.cikinti, PIM.r], ayakVidasi: [15, 4], mentese: [MENTESE.boy, 20], kulp: [KULP.cikinti, KULP.cap / 2], civi: [1, 2] };
  function uc(k) {
    if (k.tip === 'kavela') return [15, 3.9];
    if (k.tip === 'ayak') return [k.boy, 15.5];
    return UC[k.tip] || [0, 0];
  }
  const ucNoktalari = new Map(KUCUK.map(k => {
    const { P, Q } = YER.get(k.id);
    const [uzun, r] = uc(k);
    const n = k.tip === 'ayak' ? 24 : 6;
    return [k.id, [...Array(n)].map((_, i) => V(r * Math.cos(i / n * 2 * PI), uzun, r * Math.sin(i / n * 2 * PI)).applyQuaternion(Q).add(P))];
  }));

  // Ürünün dış kutusu: gövde dönerken odadaki yerini bu belirler, sonradan eklenen panel gövdeyi oynatmaz
  const DIS = (() => {
    const hepsi = [...panelKoseleri.values(), ...KUCUK.filter(k => k.tip === 'ayak').map(k => ucNoktalari.get(k.id))].flat();
    const k = new THREE.Box3().setFromPoints(hepsi);
    return { arka: k.min.z, koseler: koseler(dizi(k.min), dizi(k.max)), capraz: k.min.distanceTo(k.max) };
  })();

  /* ==================== Gövdenin duruşu ==================== */

  const gecici = V(0, 0, 0);
  // D = {q, p}: kurulu ölçüdeki x noktası → q·x + p
  const nokta = (D, v) => v.clone().applyQuaternion(D.q).add(D.p);
  const merkezi = (D, id) => ({ c: nokta(D, PANEL.get(id).C), q: D.q.clone() });

  // Gövdeyi yere bastırır. Arkası ürünün arka çizgisinden geriye geçmez: ürün duvar önünde kurulabilsin. pay: arkada bırakılan yer
  function oturt(q, noktalar, pay = 0) {
    let taban = Infinity;
    for (const v of noktalar) taban = Math.min(taban, gecici.copy(v).applyQuaternion(q).y);
    let sol = Infinity;
    let sag = -Infinity;
    let arka = Infinity;
    for (const v of DIS.koseler) {
      gecici.copy(v).applyQuaternion(q);
      sol = Math.min(sol, gecici.x);
      sag = Math.max(sag, gecici.x);
      arka = Math.min(arka, gecici.z);
    }
    return { q: q.clone(), p: V(-(sol + sag) / 2, -taban, DIS.arka + pay - arka) };
  }

  // Bir duruştan ötekine en az çeyrek turla geçilir; eşitlerden bilinen duruşlardan geçeni ve en az yükseleni seçilir
  function donusYolu(q0, q1, noktalar) {
    const komsu = (a, b) => a.angleTo(b) * ACI < 91;
    const bilinen = q => Object.values(DURUS).some(k => k.angleTo(q) < .01);
    const boyu = q => {
      const l = noktalar.map(v => gecici.copy(v).applyQuaternion(q).y);
      return Math.max(...l) - Math.min(...l);
    };
    const bedel = yol => yol.slice(1).reduce((t, q) => t + boyu(q) + (bilinen(q) ? 0 : 300), 0);
    let yollar = [[q0]];
    for (;;) {
      const varan = yollar.filter(yol => komsu(yol.at(-1), q1)).map(yol => [...yol, q1]);
      if (varan.length) return varan.sort((a, b) => bedel(a) - bedel(b))[0];
      yollar = yollar.flatMap(yol => DONUSLER.filter(q => komsu(yol.at(-1), q) && !yol.some(k => k.angleTo(q) < .01)).map(q => [...yol, q]));
    }
  }

  function donusKur(D0, D1, noktalar) {
    const yol = donusYolu(D0.q, D1.q, noktalar);
    return {
      yol, noktalar,
      duraksiz: D0.q.angleTo(D1.q) * ACI > 179,   // aynı eksende yarım tur: ortasında durmaz
      ilk: D0.p.z - oturt(D0.q, noktalar).p.z,
      son: D1.p.z - oturt(D1.q, noktalar).p.z,
      kalkma: D1.p.y - oturt(D1.q, noktalar).p.y,
    };
  }
  function donusAni({ yol, noktalar, duraksiz, ilk, son, kalkma }, f) {
    const kac = yol.length - 1;
    const x = (duraksiz ? yum(f) : f) * kac;
    const i = Math.min(kac - 1, Math.floor(x));
    const q = yol[i].clone().slerp(yol[i + 1], duraksiz ? x - i : yum(x - i));
    const D = oturt(q, noktalar);
    const e = yum(f);
    D.p.y += kalkma * e;
    D.p.z += kar(ilk, son, e);
    return D;
  }

  const donukler = [DURUS.dik, DURUS.arka];
  // Yatan gövdeye arkadan panel girer ya da vida sıkılırsa gövde o kadar önde durur. Aynı duruştaki adımlar ortak pay alır
  function arkaPayi(s) {
    const ayni = k => urun.adimlar[k - 1]?.durus === urun.adimlar[s - 1].durus && DURUSU[k] === DURUSU[s];
    if (donukler.includes(DURUSU[s])) return 0;
    let bas = s;
    let son = s;
    while (ayni(bas - 1)) bas--;
    while (ayni(son + 1)) son++;
    const D = oturt(DURUSU[s], [V(0, 0, 0)]);
    let pay = 0;
    for (const k of KUCUK) {
      if (k.adim < bas || k.adim > son || k.adim < TAK.get(k.tasiyici) || yonu(k.out, D.q).z > -.9) continue;
      pay = Math.max(pay, KUCUKLER[k.tip].yaklas + EL_PAYI - (nokta(D, Vd(k.P)).z - DIS.arka));
    }
    for (const a of ANA) {
      if (a.id === BASLANGIC || a.kur < bas || a.kur > son) continue;
      const yon = gelisYonu(urun, a.kur, a.id);
      if (!yon || yonu(yon, D.q).z > -.9) continue;
      const arka = Math.min(...panelKoseleri.get(a.id).map(v => nokta(D, v).z));
      pay = Math.max(pay, girisPayi(a.id, a.kur) - (arka - DIS.arka));
    }
    return pay;
  }

  // Panelin düz girmeye başladığı uzaklık: birbirine girecek millerin ve menteşenin boyu, biraz da boşluk
  function girisPayi(id, s) {
    const baglayan = KUCUK.filter(k => (k.adim < s || (k.adim === s && ONCE.includes(k.tip))) && (k.tasiyici === id || k.karsi === id) && ['mil', 'kavela', 'mentese'].includes(k.tip));
    return Math.max(20, ...baglayan.map(k => uc(k)[0])) + 45;
  }

  // Kapaktan sonra önden girecek raf varsa bekleyen kapak ona gövdenin önünde yer bırakır
  function rafaYer(id) {
    const raflar = ANA.filter(a => a.tip === 'raf' && a.kur >= GEL.get(id) && a.kur < TAK.get(id));
    return PANEL.get(id).tip === 'kapak' && raflar.length ? Math.max(...raflar.map(a => a.b[2])) + RAF_HIZA + 30 : 0;
  }
  // Bekleyen kapak, yanındaki kapağın gövdenin önünde hizalanacağı yeri de kapatmaz
  const kapakYeri = id => Math.max(rafaYer(id), girisPayi(id, TAK.get(id)) + PANEL.get(id).b[2] + 15);

  const onu = (D, noktalar) => Math.max(...noktalar.map(v => gecici.copy(v).applyQuaternion(D.q).z + D.p.z));

  /* ==================== Bekleyen paneller nereye dizilir ==================== */

  // Panel gövdeye girmeden önce üstüne takılacak küçük parçalar, takılma sırasıyla
  const hazirligi = id => KUCUK.filter(k => k.tasiyici === id && ONCE.includes(k.tip) && k.adim <= TAK.get(id))
    .sort((a, b) => a.adim - b.adim || ONCE.indexOf(a.tip) - ONCE.indexOf(b.tip));

  // Panel yerde yatarken alabileceği duruşlar: ilk takılacak parçaların yüzü yukarı bakar. Uzun panel sonra uzun ekseninde çevrilebilsin (devrilme)
  function yatislari(id) {
    const { b } = PANEL.get(id);
    const ince = b.indexOf(Math.min(...b));
    const isler = hazirligi(id).map(k => k.out);
    const yuz = isler.find(yon => ekseni(yon) === ince);
    const kenarlar = isler.filter(yon => ekseni(yon) !== ince);
    const hedef = DURUSU[TAK.get(id)];
    const eksen = [0, 1, 2].map(i => (i === ince ? 1 : 0));
    return DONUSLER.filter(q => Math.abs(yonu(eksen, q).y) > .9 && (!yuz || yonu(yuz, q).y > .9)).map(q => {
      const k = kutuYap([0, 0, 0], q, b.map(v => v / 2));
      const devrilme = devrilmesi(q, hedef, b.map(v => v / 2));
      const kapali = kenarlar.filter(yon => yonu(yon, q).z < -.9).length;       // kenarına parça takılacaksa o kenar gövdeye bakmasın
      return { q, en: 2 * yarisi(k, [1, 0, 0]), derin: 2 * yarisi(k, [0, 0, 1]), boy: b[ince], bedel: q.angleTo(hedef) * ACI + .2 * devrilme + 200 * kapali };
    });
  }

  const KIPLER = {
    azDonen: () => true,
    enine: y => y.en >= y.derin,
    boyuna: y => y.derin >= y.en,
  };
  const yatisSec = (id, kip) => yatislari(id).filter(KIPLER[kip]).sort((a, b) => a.bedel - b.bedel || a.derin - b.derin)[0];

  // Önce takılacak panel üstte. Küçük panelin üstüne büyüğü konmaz, o zaman yeni yığın açılır
  function yiginlar(idler, kip) {
    const l = [];
    for (const id of [...idler].reverse()) {
      const y = yatisSec(id, kip);
      const alttaki = l.at(-1);
      if (alttaki && y.en <= alttaki.en + 2 * TASMA && y.derin <= alttaki.derin + 2 * TASMA) alttaki.paneller.push({ id, ...y });
      else l.push({ en: y.en, derin: y.derin, bedel: 0, paneller: [{ id, ...y }] });
    }
    return l.reverse();
  }

  function ogeleriKur(yeniler, s, kip) {
    const tekler = yeniler.filter(id => hazirligi(id).length).sort((a, b) => PANEL.get(a).c[0] - PANEL.get(b).c[0]);
    const sirasi = id => TAK.get(id) * 100 + (urun.adimlar[TAK.get(id) - 1].tak || []).indexOf(id);
    const yiginlik = yeniler.filter(id => !tekler.includes(id)).sort((a, b) => sirasi(a) - sirasi(b));
    const ogeler = tekler.map(id => {
      const y = yatisSec(id, kip);
      return { en: y.en, derin: y.derin, bedel: y.bedel, paneller: [{ id, ...y }] };
    });
    return [...ogeler, ...yiginlar(yiginlik, kip)];
  }

  // Öğeleri önden arkaya sıralara böler. dolu: yerinde kalan panellerin kapladığı alan
  function siralaraBol(ogeler, on, enSinir, dolu) {
    const toplam = l => l.reduce((t, o) => t + o.en, 0) + YANYANA * (l.length - 1);
    if (dolu && ogeler.length) {
      const sagda = Math.abs(dolu.sag) <= Math.abs(dolu.sol);
      const w = toplam(ogeler);
      if ((sagda ? dolu.sag : -dolu.sol) + YANYANA + w <= enSinir / 2) {
        return { siralar: [{ ogeler, x: sagda ? dolu.sag + YANYANA : dolu.sol - YANYANA - w, z: dolu.arka }] };
      }
    }
    const siralar = [];
    for (const o of ogeler) {
      const son = siralar.at(-1);
      if (son && toplam([...son.ogeler, o]) <= enSinir) son.ogeler.push(o);
      else siralar.push({ ogeler: [o] });
    }
    let z = dolu ? dolu.on + YANYANA : on + Math.max(ARA, ...ogeler.flatMap(o => o.paneller).filter(p => PANEL.get(p.id).tip === 'kapak').map(p => kapakYeri(p.id)));
    for (const sira of siralar) {
      sira.x = -toplam(sira.ogeler) / 2;
      sira.z = z;
      z += Math.max(...sira.ogeler.map(o => o.derin)) + YANYANA;
    }
    return { siralar };
  }

  // Üç dizilişten odada en az yer tutanı. Yeni gelen panellerin yeri: Map(panel → {c, q})
  function yerlestir(yeniler, s, on, enSinir, dolu) {
    let enIyi = null;
    if (!yeniler.length) return new Map();
    for (const kip of Object.keys(KIPLER)) {
      const ogeler = ogeleriKur(yeniler, s, kip);
      const { siralar } = siralaraBol(ogeler, on, enSinir, dolu);
      const son = siralar.at(-1);
      const derin = son.z + Math.max(...son.ogeler.map(o => o.derin)) - on;
      const donme = ogeler.reduce((t, o) => t + o.bedel, 0) / ogeler.length;
      const puan = derin + donme * .5 + (son.z - on > EN_UZAK ? 1e4 : 0);
      if (!enIyi || puan < enIyi.puan - 1) enIyi = { puan, siralar };
    }
    const yerler = new Map();
    for (const { ogeler, x, z } of enIyi.siralar) {
      let sol = x;
      for (const o of ogeler) {
        let y = 0;
        for (const p of o.paneller) {
          yerler.set(p.id, { c: V(sol + o.en / 2, y + p.boy / 2, z + o.derin / 2), q: p.q.clone() });
          y += p.boy;
        }
        sol += o.en + YANYANA;
      }
    }
    return yerler;
  }

  /* ==================== Sırayı yürütürken tutulanlar ==================== */

  const takili = new Set();                       // gövdedeki paneller
  const takiliBag = new Set();                    // yerine takılmış küçük parçalar
  const bekleyen = new Map();                     // panel → {c, q}
  let govde = null;

  const panelKutusu = (id, yer) => kutuYap(dizi(yer.c), yer.q, PANEL.get(id).h);
  const kaplama = idler => {
    const k = idler.map(id => panelKutusu(id, bekleyen.get(id)));
    return {
      sol: Math.min(...k.map(b => b.m[0] - yarisi(b, [1, 0, 0]))),
      sag: Math.max(...k.map(b => b.m[0] + yarisi(b, [1, 0, 0]))),
      arka: Math.min(...k.map(b => b.m[2] - yarisi(b, [0, 0, 1]))),
      on: Math.max(...k.map(b => b.m[2] + yarisi(b, [0, 0, 1]))),
    };
  };
  const yeriNe = id => (takili.has(id) ? merkezi(govde, id) : bekleyen.get(id));
  const ustundekiler = id => KUCUK.filter(k => k.tasiyici === id && takiliBag.has(k.id));

  function govdeNoktalari(paneller = takili, baglar = takiliBag) {
    return [
      ...[...paneller].flatMap(id => panelKoseleri.get(id)),
      ...KUCUK.filter(k => baglar.has(k.id) && paneller.has(k.tasiyici)).flatMap(k => ucNoktalari.get(k.id)),
    ];
  }

  // Yolu kapatabilecek her şey: paneller ve gövdeye takılmış ayaklar
  function engeller(haric = null) {
    const l = [];
    for (const a of ANA) {
      const yer = a.id === haric ? null : yeriNe(a.id);
      if (yer) l.push(panelKutusu(a.id, yer));
    }
    for (const k of KUCUK) {
      if (k.tip !== 'ayak' || !takiliBag.has(k.id) || !takili.has(k.tasiyici)) continue;
      const { P, o, Q } = YER.get(k.id);
      l.push(kutuYap(dizi(nokta(govde, P.clone().addScaledVector(o, k.boy / 2))), govde.q.clone().multiply(Q), [22, k.boy / 2, 22]));
    }
    return l;
  }

  // Küçük parçanın odadaki yeri, taşıyan panelin o anki yerinden
  function kucukHali(k, tasiyan) {
    const { P, o, Q } = YER.get(k.id);
    return {
      p: P.clone().sub(PANEL.get(k.tasiyici).C).applyQuaternion(tasiyan.q).add(tasiyan.c),
      o: o.clone().applyQuaternion(tasiyan.q),
      q: tasiyan.q.clone().multiply(Q),
    };
  }

  /* ==================== Panelin yolu ==================== */

  // Çevrilirken en az ne kadar yükselir? 1,4 m'lik panel kısa ekseninde döndürülürse tavana dikilir
  const devrilmesi = (q0, q1, h) => Math.min(...donmeYollari(q0, q1).map(ara => (ara ? yarisi(kutuYap([0, 0, 0], ara, h), [0, 1, 0]) : 0)));

  // Gövde o adımda nasıl durur? Daha tek panelse işlenen yüzü yukarıda yere yatar; kenarı üstünde kendi başına duramaz
  const DURUSU = Object.fromEntries(urun.adimlar.map((a, i) => {
    const s = i + 1;
    const q = DURUS[a.durus];
    const tek = !ANA.some(p => p.id !== BASLANGIC && p.kur <= s);
    const yuz = KUCUK.find(k => k.adim === s && k.tasiyici === BASLANGIC)?.out;
    if (!tek || !yuz || yonu(yuz, q).y > .9) return [s, q];
    const sonraki = DURUS[urun.adimlar[i + 1]?.durus || 'dik'];
    const { h } = PANEL.get(BASLANGIC);
    const bedel = k => k.angleTo(sonraki) * ACI + yarisi(kutuYap([0, 0, 0], k, h), [0, 0, 1]) + devrilmesi(k, sonraki, h);
    return [s, DONUSLER.filter(k => yonu(yuz, k).y > .9).sort((x, y) => bedel(x) - bedel(y))[0]];
  }));

  function donme({ q0, ara, q1, bas, bit }, f) {
    const e = kis((f - bas) / (bit - bas));
    if (!ara) return q0.clone().slerp(q1, yum(e));
    return e < .5 ? q0.clone().slerp(ara, yum(e * 2)) : ara.clone().slerp(q1, yum(e * 2 - 1));
  }

  // Panelin yol üstündeki yeri. uclar: üstündeki millerin uçları, panelin ortasına göre; hiçbiri yere batmaz
  function yolAni({ yol, donus, h, uclar }, f) {
    const q = donme(donus, f);
    const [x, y, z] = yoldaki(yol, f);
    const k = kutuYap([0, 0, 0], q, h);
    let taban = yarisi(k, [0, 1, 0]);
    for (const u of uclar) taban = Math.max(taban, -gecici.copy(u).applyQuaternion(q).y);
    return { c: V(x, Math.max(y, taban), z), q };
  }

  // Panel bekledikten yerden, "yon" tarafında hizalanacağı yere çarpmadan nasıl gider?
  function panelYolu(id, bas, son, yon, yakin) {
    const { h, C } = PANEL.get(id);
    const engel = engeller(id);
    const uclar = ustundekiler(id).flatMap(k => ucNoktalari.get(k.id)).map(v => v.clone().sub(C));
    const govdeUclari = KUCUK.filter(k => takiliBag.has(k.id) && k.tasiyici !== id)
      .map(k => {
        const hal = kucukHali(k, yeriNe(k.tasiyici));
        return dizi(hal.p.clone().addScaledVector(hal.o, uc(k)[0]));
      });

    const temiz = (yer, ucluMu, bosluk = 0) => {
      const kutu = kutuYap(dizi(yer.c), yer.q, h);
      const genis = bosluk ? kutuYap(dizi(yer.c), yer.q, h.map(v => v + bosluk)) : kutu;
      if (engel.some(e => ortusme(genis, e) > DEGME)) return false;
      if (!ucluMu) return true;
      if (govdeUclari.some(p => icinde(kutu, p, -DEGME))) return false;
      return !uclar.some(u => {
        const p = dizi(gecici.copy(u).applyQuaternion(yer.q).add(yer.c));
        return engel.some(e => icinde(e, p, -DEGME));
      });
    };

    const adaylar = [];
    for (const pay of payListesi(id, son, yon, yakin)) {
      const hiza = son.c.clone().addScaledVector(yon, pay);
      for (const ara of donmeYollari(bas.q, son.q)) {
        for (const duraklar of guzergahlar(id, bas, hiza, ara, son.q, engel)) {
          const yol = yolKur(duraklar.map(dizi));
          [[.05, .9], [.35, .97], [0, .6], [.55, 1]].forEach(([b, t], i) => {
            const m = { yol, h, uclar, hiza, son, donus: { q0: bas.q, ara, q1: son.q, bas: b, bit: t } };
            const { boy, tepe, arka } = yoluOlc(m, 12);
            const geri = Math.max(0, DIS.arka - arka);
            adaylar.push({ m, boy, geri, bedel: boy + .4 * tepe + 2 * geri + 15 * i });
          });
        }
      }
    }
    adaylar.sort((a, b) => a.bedel - b.bedel);

    // Kalkarken ve hizaya otururken komşusuna değebilir, arada boşluk bırakır
    const bosluk = (yer, m, enCok) => Math.min(enCok, .2 * Math.min(yer.c.distanceTo(bas.c), yer.c.distanceTo(m.hiza)));
    const yolAcik = ({ m, boy }, enCok) => {
      const kac = 8 * Math.ceil(kis(boy / 8, 40, 480) / 8);
      for (const adim of [8, 1]) {                                     // önce seyrek bakılır, çarpan yol çabuk elenir
        for (let i = adim; i <= kac; i += adim) {
          const yer = yolAni(m, i / kac);
          if (!temiz(yer, true, bosluk(yer, m, enCok))) return false;
        }
      }
      const duz = Math.ceil(kis(m.hiza.distanceTo(son.c) / 10, 10, 200));
      for (let i = 0; i <= duz; i++) if (!temiz({ c: m.hiza.clone().lerp(son.c, i / duz), q: son.q }, false)) return false;
      return true;
    };
    const kacCarpma = m => [...Array(40)].filter((_, i) => !temiz(yolAni(m, (i + 1) / 40), false)).length;
    const enAzCarpan = () => adaylar.map(a => ({ ...a, kac: kacCarpma(a.m) })).sort((a, b) => a.kac - b.kac)[0];
    // Arkası duvar: gövdenin arkasından dolaşan yol ancak başka hiçbir yol yoksa seçilir
    const duvarsiz = adaylar.filter(a => a.geri <= DUVAR_PAYI);
    const { m } = duvarsiz.find(a => yolAcik(a, UCUS_PAYI)) || duvarsiz.find(a => yolAcik(a, 0)) || adaylar.find(a => yolAcik(a, 0)) || enAzCarpan();
    return { ...m, olcu: yoluOlc(m, 240) };
  }

  // Panelin gerçekte aldığı yol: dönerken yerden kalkması da sayılır. sicrama: bir saniyelik harekette köşesinin en yüksek hızı
  function yoluOlc(m, kac) {
    const kose = koseler(eksi(m.h), m.h);
    const o = { boy: 0, tepe: 0, arka: Infinity, sicrama: 0 };
    let once = null;
    for (let i = 0; i <= kac; i++) {
      const { c, q } = yolAni(m, yum(i / kac));
      const l = kose.map(v => v.clone().applyQuaternion(q).add(c));
      const adim = once ? Math.max(...l.map((v, j) => v.distanceTo(once.l[j]))) : 0;
      if (once) o.boy += c.distanceTo(once.c) * .6 + adim * .4;
      o.sicrama = Math.max(o.sicrama, adim * kac);
      o.tepe = Math.max(o.tepe, ...l.map(v => v.y));
      o.arka = Math.min(o.arka, ...l.map(v => v.z));
      once = { c, l };
    }
    return o;
  }

  // Hizalanma uzaklığı: yakında yer varsa yakında, iki yanı kapalı göze giren raf için gövdenin dışında
  function payListesi(id, son, yon, yakin) {
    const y = dizi(yon);
    const ucu = k => k.m[0] * y[0] + k.m[1] * y[1] + k.m[2] * y[2];
    const kendi = panelKutusu(id, son);
    const dis = Math.max(...[...takili].map(t => panelKutusu(t, merkezi(govde, t))).map(k => ucu(k) + yarisi(k, y)));
    const cik = dis - (ucu(kendi) - yarisi(kendi, y)) + RAF_HIZA;
    return cik > yakin ? [yakin, cik] : [yakin];
  }

  // Yerden kalkıp hizaya giden yollar: doğrudan, önce yana, önce geriye, önce öne, her şeyin üstünden
  function guzergahlar(id, bas, hiza, ara, q1, engel) {
    const { h } = PANEL.get(id);
    const S = bas.c;
    const yukselis = q => yarisi(kutuYap([0, 0, 0], q, h), [0, 1, 0]);
    const orta = q => Math.hypot(yukselis(q), Math.min(...h));
    const R = Math.max(yukselis(bas.q), yukselis(q1), ara ? orta(ara) : 0);
    const tepe = Math.max(...engel.map(k => k.m[1] + yarisi(k, [0, 1, 0])));
    const alcak = Math.max(hiza.y, S.y + 80);
    const l = [];
    for (const y of [alcak, alcak + R, alcak + R + 180, alcak + R + 380]) {
      const kalk = V(S.x, y, S.z);
      l.push([S, kalk, hiza]);
      if (Math.abs(hiza.x - S.x) > 20) l.push([S, kalk, V(hiza.x, y, S.z), hiza]);
      if (Math.abs(hiza.z - S.z) > 20) l.push([S, kalk, V(S.x, y, hiza.z), hiza]);
    }
    // Önce gövdenin önünden çekilir, dönmesini orada yapar: derin raf yığının üstünde dönerse gövdeye çarpar
    const govdeOnu = Math.max(...[...takili].map(t => panelKutusu(t, merkezi(govde, t))).map(k => k.m[2] + yarisi(k, [0, 0, 1])));
    const k0 = panelKutusu(id, bas);
    const donmeYeri = govdeOnu + Math.hypot(yarisi(k0, [1, 0, 0]), yarisi(k0, [0, 0, 1])) + 20;
    for (const disari of [Math.max(S.z, hiza.z), Math.max(S.z, hiza.z, donmeYeri)]) {
      for (const y of [S.y + 80, S.y + 80 + R]) {
        l.push([S, V(S.x, y, S.z), V(S.x, y, disari), hiza]);
        l.push([S, V(S.x, y, S.z), V(S.x, y, disari), V(hiza.x, y, disari), hiza]);
        l.push([S, V(S.x, y, S.z), V(S.x, y, disari), V(hiza.x, hiza.y, disari), hiza]);
      }
    }
    const H = tepe + R + 60;
    l.push([S, V(S.x, H, S.z), V(hiza.x, H, hiza.z), hiza]);
    return l;
  }

  /* ==================== Küçük parçanın yolu ==================== */

  function kucukYolu(S, A, r, engel) {
    const sinir = (e, yon) => Math.max(...engel.map(k => yon * k.m[e] + yarisi(k, [0, 1, 2].map(i => (i === e ? 1 : 0)))));
    const PAY = 45 + r;
    const cikislar = [
      V(A.x, A.y, Math.max(A.z, sinir(2, 1) + PAY)),                   // öne
      V(A.x, Math.max(A.y, sinir(1, 1) + PAY), A.z),                   // yukarı
      V(Math.max(A.x, sinir(0, 1) + PAY), A.y, A.z),                   // sağa
      V(Math.min(A.x, -sinir(0, -1) - PAY), A.y, A.z),                 // sola
    ];
    const adaylar = [];
    const ekle = (...duraklar) => {
      const kalk = V(S.x, S.y + kis(S.distanceTo(A) * .2, 40, 120), S.z);
      const yol = yolKur([S, kalk, ...duraklar].map(dizi), 90, 6);
      adaylar.push({ yol, bedel: yol.boy });
    };
    ekle(V(S.x + (A.x - S.x) * .5, Math.max(S.y, A.y) + 60, S.z + (A.z - S.z) * .5), A);
    ekle(A);
    for (const B of cikislar) {
      if (B.distanceTo(A) < 5) continue;
      ekle(B, A);
      ekle(V(S.x, B.y, S.z), B, A);
      ekle(V(B.x, Math.max(B.y, S.y), S.z), B, A);
      ekle(V(S.x, sinir(1, 1) + PAY, S.z), V(B.x, sinir(1, 1) + PAY, B.z), B, A);
    }
    const H = sinir(1, 1) + PAY;
    ekle(V(S.x, H, S.z), V(A.x, H, A.z), A);
    // Önde bekleyen yığın yolu kapatıyorsa üstünden ya da yanından dolaşıp gövdeyle yığının arasına iner
    const yigin = [...bekleyen].map(([id, yer]) => panelKutusu(id, yer));
    const govdeOnu = Math.max(...[...takili].map(id => panelKutusu(id, merkezi(govde, id))).map(k => k.m[2] + yarisi(k, [0, 0, 1])));
    if (yigin.length && takili.size) {
      const ustu = Math.max(...yigin.map(k => k.m[1] + yarisi(k, [0, 1, 0]))) + PAY;
      const ara = govdeOnu + 40;
      ekle(V(S.x, ustu, S.z), V(A.x, ustu, ara), V(A.x, A.y, ara), A);
      for (const yan of [-1, 1]) {
        const x = yan * (Math.max(...yigin.map(k => yan * k.m[0] + yarisi(k, [1, 0, 0]))) + PAY);
        ekle(V(x, A.y, S.z), V(x, A.y, ara), V(A.x, A.y, ara), A);
      }
    }
    adaylar.sort((a, b) => a.bedel - b.bedel);
    for (const pay of [r, r / 2, 1]) {
      const acik = adaylar.find(({ yol }) => {
        const kac = 8 * Math.ceil(yol.boy / 64);                         // 8 mm'de bir: en ince panel 16 mm
        for (const adim of [8, 1]) {
          for (let i = adim; i <= kac; i += adim) {
            const p = yoldaki(yol, i / kac);
            if (p[1] < 1 || engel.some(k => icinde(k, p, pay))) return false;
          }
        }
        return true;
      });
      if (acik) return acik.yol;
    }
    return adaylar[0].yol;
  }

  /* ==================== Önde duran küçük parçalar ==================== */

  // Her tür kendi sırasında, takılma sırasıyla → {yer: Map(parça → {p, q}), en, derin}
  function tepsiKur(gruplar) {
    const siralar = [];
    for (const g of gruplar) {
      const { ara } = KUCUKLER[g[0].tip];
      const sirada = Math.max(1, Math.floor(TEPSI_EN / ara));
      const kac = Math.ceil(g.length / sirada);
      const bol = Math.ceil(g.length / kac);
      for (let i = 0; i < g.length; i += bol) siralar.push(g.slice(i, i + bol));
    }
    const en = Math.max(0, ...siralar.map(l => l.length * KUCUKLER[l[0].tip].ara));
    const yer = new Map();
    let z = 0;
    let sonSira = 0;
    for (const l of siralar) {
      const { ara, boy } = KUCUKLER[l[0].tip];
      l.forEach((k, i) => yer.set(k.id, yatanKucuk(k, (i - (l.length - 1) / 2) * ara, z + boy / 2)));
      sonSira = z;
      z += boy + 25;
    }
    return { yer, en, sonSira, sonra: siralar.map(l => l.length * KUCUKLER[l[0].tip].ara)[0] || 0 };
  }

  // z: parçaya ayrılan yerin ortası
  function yatanKucuk(k, x, z) {
    const { yat, boy, geri } = KUCUKLER[k.tip];
    if (k.tip === 'kilit') return { p: V(x, KILIT.boy, z), q: DURUS.dik.clone() };
    if (k.tip === 'kulp') return { p: V(x, 0, z), q: DURUS.dik.clone() };
    if (k.tip === 'ayak') return { p: V(x, k.boy, z), q: donQ(1, 0, 0, PI) };
    if (k.tip === 'mentese') return { p: V(x, MENTESE.derin, z), q: DURUS.dik.clone() };      // çanağının üstünde durur
    return { p: V(x, yat, z - boy / 2 + geri), q: YATIK.clone() };
  }

  /* ==================== Bir adımın hazırlanması ==================== */

  const ADIM = {};

  function adimiHazirla(s) {
    const a = urun.adimlar[s - 1];
    const q1 = DURUSU[s];
    const yeniler = ANA.filter(p => p.adim === s && p.id !== BASLANGIC).map(p => p.id);
    const govdeYeni = GEL.get(BASLANGIC) === s;
    const vardi = takili.size > 0;
    const baglar = KUCUK.filter(k => k.adim === s);
    const D = { s, q: q1, olaylar: [], bas: new Map(), kucuk: new Map(), donus: null, it: 0, cek: 0 };

    // Gövde: önce döner, sonra bu adımın sonuna dek yerinde durur
    const once = govdeNoktalari();
    if (govdeYeni) takili.add(BASLANGIC);
    const sonPaneller = new Set([...takili, ...(a.tak || [])]);
    const sonBaglar = new Set([...takiliBag, ...baglar.map(k => k.id)]);
    const eski = govde;
    govde = takili.size ? oturt(q1, govdeNoktalari(sonPaneller, sonBaglar), arkaPayi(s)) : null;
    if (vardi && eski.q.angleTo(q1) > .01) D.donus = donusKur(eski, govde, once);
    D.govde = govde;

    // Bekleyen paneller dönen gövdenin önünden çekilir; gövde küçülünce de geri yaklaşır
    const on = govde ? onu(govde, govdeNoktalari(sonPaneller, sonBaglar)) : DIS.arka;
    D.on = on;
    for (const [id, yer] of bekleyen) D.bas.set(id, { c: yer.c.clone(), q: yer.q.clone() });
    if (bekleyen.size) {
      let supuran = on;
      if (D.donus) for (let i = 0; i <= 24; i++) supuran = Math.max(supuran, onu(donusAni(D.donus, i / 24), once));
      const { arka } = kaplama([...bekleyen.keys()]);
      const ara = Math.max(ARA, ...[...bekleyen.keys()].map(rafaYer));
      if (arka < supuran + 40) D.it = supuran + ara - arka;
      if (arka + D.it - on > EN_UZAK) D.cek = on + ara - arka - D.it;
      for (const yer of bekleyen.values()) yer.c.z += D.it + D.cek;
    }

    // Yeni gelen paneller
    const govdeEni = govde ? 2 * Math.max(...DIS.koseler.map(v => Math.abs(nokta(govde, v).x))) : 0;
    const enSinir = Math.max(1200, govdeEni + 200);
    const dolu = bekleyen.size ? kaplama([...bekleyen.keys()]) : null;
    for (const [id, yer] of yerlestir(yeniler, s, on, enSinir, dolu)) {
      bekleyen.set(id, yer);
      D.bas.set(id, { c: yer.c.clone(), q: yer.q.clone() });
    }

    // Küçük parçalar en önde; oda dar olduğu için uzakta kalacaklarsa panellerin yanında
    const gruplar = [...ONCE, ...SONRA].map(tip => baglar.filter(k => k.tip === tip)).filter(g => g.length).map(g => ilkiSec(g, s));
    const tepsi = tepsiKur(gruplar);
    const alan = bekleyen.size ? kaplama([...bekleyen.keys()]) : null;
    const kalan = alan ? on + EN_UZAK - tepsi.sonSira - alan.on : 0;
    const yerTepsi = V(0, 0, alan ? alan.on + kis(kalan, TEPSI_DAR, TEPSI_ARA) : on + ARA + 10);
    if (alan && kalan < TEPSI_DAR) yerTepsi.set(alan.sag + YANYANA + tepsi.en / 2, 0, alan.arka);
    for (const { p } of tepsi.yer.values()) p.add(yerTepsi);
    D.tepsi = tepsi.yer;
    const yatanAlyan = { p: yerTepsi.clone().add(V(tepsi.sonra / 2 + 40, 2.6, 24)), q: YATIK.clone() };

    for (const g of gruplar.filter(g => ONCE.includes(g[0].tip))) {
      cevirmeleriEkle(g, D);
      D.olaylar.push(grupOlayi(g, D));
    }
    for (const id of a.tak || []) if (id !== BASLANGIC) D.olaylar.push(takmaOlayi(id, s));
    for (const g of gruplar.filter(g => SONRA.includes(g[0].tip))) D.olaylar.push(grupOlayi(g, D));

    const ilk = D.olaylar.find(o => o.tur === 'grup' && o.parcalar[0].k.tip in ALYAN_YUVASI);
    if (ilk) D.alyan = alyanKur(ilk, yatanAlyan);
    ADIM[s] = D;
  }

  // Grubun ilk parçası izleyene dönük ve öndeki olsun; kalanlar dosyadaki sırasıyla
  function ilkiSec(g, s) {
    const puan = k => {
      const tas = takili.has(k.tasiyici) || TAK.get(k.tasiyici) === s ? merkezi(govde, k.tasiyici) : bekleyen.get(k.tasiyici);
      if (!tas) return 0;
      const hal = kucukHali(k, tas);
      return 300 * hal.o.z + 300 * hal.o.y + hal.p.z - .2 * Math.abs(hal.p.x);
    };
    const i = g.map(puan).reduce((en, v, j, l) => (v > l[en] + 1 ? j : en), 0);
    return [g[i], ...g.filter((_, j) => j !== i)];
  }

  function grupOlayi(g, D) {
    const engel = engeller();
    const parcalar = g.map(k => {
      const hal = kucukHali(k, yeriNe(k.tasiyici));
      const { yaklas, r } = KUCUKLER[k.tip];
      const S = D.tepsi.get(k.id);
      const yol = kucukYolu(S.p, hal.p.clone().addScaledVector(hal.o, yaklas), r, engel);
      const is = { k, yol };
      D.kucuk.set(k.id, is);
      return is;
    });
    for (const k of g) takiliBag.add(k.id);
    return { tur: 'grup', parcalar };
  }

  // Üstüne parça takılacak yüz yere bakıyorsa panel önce çevrilir. Kulp için kapak dikilir: arkasında menteşeler var, yüzüstü yatamaz
  function cevirmeleriEkle(g, D) {
    const paneller = [...new Set(g.map(k => k.tasiyici))].filter(id => bekleyen.has(id));
    const terste = paneller.filter(id => yonu(g.find(k => k.tasiyici === id).out, bekleyen.get(id).q).y < -.5);
    if (!terste.length) return;
    const dikilir = g[0].tip === 'kulp';
    const isler = terste.map(id => {
      const bas = bekleyen.get(id);
      const h = PANEL.get(id).h;
      const uclar = ustundekiler(id).flatMap(k => ucNoktalari.get(k.id)).map(v => v.clone().sub(PANEL.get(id).C));
      const q1 = donQ(1, 0, 0, dikilir ? -PI / 2 : PI).multiply(bas.q);
      // Dikilen kapak, yanındaki kapağın gövdeye yaklaşırken geçeceği yeri kapatmasın
      const arka = Math.max(bas.c.z - yarisi(panelKutusu(id, bas), [0, 0, 1]), D.on + kapakYeri(id) + MENTESE.boy);
      const kayma = arka - bas.c.z + yarisi(panelKutusu(id, bas), [0, 0, 1]);
      const ani = f => {
        const e = yum(f);
        const q = donQ(1, 0, 0, (dikilir ? -PI / 2 : PI) * e).multiply(bas.q);
        const k = kutuYap([0, 0, 0], q, h);
        let taban = yarisi(k, [0, 1, 0]);
        for (const u of uclar) taban = Math.max(taban, -gecici.copy(u).applyQuaternion(q).y);
        const z = dikilir ? arka - kayma * (1 - e) + yarisi(k, [0, 0, 1]) : bas.c.z;
        return { c: V(bas.c.x, taban + (dikilir ? 0 : 60 * Math.sin(PI * e)), z), q };
      };
      const son = ani(1);
      son.q = q1;
      bekleyen.set(id, son);
      return { id, ani };
    });
    D.olaylar.push({ tur: 'cevir', isler });
  }

  function takmaOlayi(id, s) {
    const bas = bekleyen.get(id);
    const son = merkezi(govde, id);
    const yon = Vd(gelisYonu(urun, s, id) || [0, 1, 0]).applyQuaternion(govde.q).round();
    const yol = panelYolu(id, bas, son, yon, girisPayi(id, s));
    bekleyen.delete(id);
    takili.add(id);
    return { tur: 'tak', id, ...yol };
  }

  /* ==================== Alyan ==================== */

  // Alyanın ucu yuvada, uzun kolu dışarıda. Kilitte kol panelin içine doğru başlar ki komşu panele çarpmadan çeyrek tur dönsün
  const alyanDonusu = (hal, kilit) => hal.q.clone().multiply(donQ(0, 1, 0, kilit ? PI : PI / 3));
  const alyanYeri = (hal, tip, acik) => V(0, ALYAN_YUVASI[tip] - ALYAN.batma + ALYAN.uzak * acik, 0).applyQuaternion(hal.q).add(hal.p);

  function alyanKur({ parcalar }, din) {
    const engel = engeller();
    const { k } = parcalar[0];
    const kilit = k.tip === 'kilit';
    const hal = kucukHali(k, yeriNe(k.tasiyici));
    const uzak = { p: hal.p.clone().addScaledVector(hal.o, kilit ? 0 : KUCUKLER[k.tip].yaklas), q: hal.q };
    const gel = kucukYolu(din.p, alyanYeri(uzak, k.tip, 1), 10, engel);
    const git = kucukYolu(din.p, alyanYeri(hal, k.tip, 1), 10, engel);
    return { k, din, uzak, gel, git };
  }

  /* ==================== Süreler ==================== */

  function planYap(s, hiz) {
    const hizli = hiz === FILM;
    const D = ADIM[s];
    const pl = { tg: 0, son: 0, olay: new Map(), ol: new Map(), donus: null, it: null, cek: null };
    let t = 0;
    const sureli = sure => {
      const z = { t0: t, sure };
      t += sure;
      return z;
    };
    if (D.it) pl.it = sureli(hiz.kay);
    if (D.donus) pl.donus = sureli(turSuresi(hiz.donus, DIS.capraz, hiz) * (D.donus.yol.length - 1) * (D.donus.duraksiz ? .8 : 1));
    if (D.cek) pl.cek = sureli(hiz.kay);
    pl.tg = t;                                    // yeni parçalar yer açılınca belirir
    if (D.olaylar.length || !t) t += hiz.bekleme;

    for (const o of D.olaylar) {
      if (o.tur === 'cevir') pl.olay.set(o, sureli(Math.max(...o.isler.map(({ id }) => turSuresi(hiz.cevir, Math.hypot(...PANEL.get(id).b), hiz)))));
      if (o.tur === 'tak') {
        const { hiz: mmSn, enHizli, enAz, giris, ara } = hiz.panel;
        const sure = Math.max(enAz, o.olcu.boy / mmSn, o.olcu.sicrama / enHizli);
        const itis = Math.max(giris, o.hiza.distanceTo(o.son.c) * YUM_HIZI / enHizli);
        pl.olay.set(o, { t0: t, sure, giris: itis });
        t += sure + itis + ara;
      }
      if (o.tur === 'grup') t = grubuPlanla(o, D.alyan?.k === o.parcalar[0].k ? alyanBekle(D.alyan, o, t, hiz, pl) : t, hizli, pl);
    }
    if (D.alyan) {
      const ev = pl.ol.get(D.alyan.k.id);
      pl.alyan = { t1: ev.t0 + ilkIs(D.alyan.k, ev), t2: ev.bit, gelme: ucus(D.alyan.gel, hiz), gitme: ucus(D.alyan.git, hiz) };
      t = Math.max(t, ev.bit + ALYAN.cikma + pl.alyan.gitme + .05);
    }
    pl.son = t + hiz.bitis;
    return pl;
  }

  // Çeyrek tur: 2,5 metrelik gövdenin ucu da gözle izlenebilsin diye büyük parça daha yavaş döner
  const turSuresi = (sure, uzunluk, hiz) => Math.max(sure, uzunluk * PI / hiz.panel.enHizli);
  const ucus = (yol, hiz) => Math.max(hiz.alyan.enAz, yol.boy / hiz.alyan.hiz);
  // Parçanın yola çıkmasından alyanın işine kadar geçen süre: kilit önce yuvasına oturur
  const ilkIs = (k, ev) => ev.g + (k.tip === 'kilit' ? ev.d + ev.w : 0);
  // Alyan yetişemeyecekse ilk parça onu bekler
  function alyanBekle({ k, gel }, { parcalar }, t, hiz, pl) {
    const ev = grupSuresi(hiz === FILM, k.tip, true, parcalar[0].yol.boy);
    return Math.max(t, pl.tg + hiz.alyan.belirme + ucus(gel, hiz) + ALYAN.oturma - ilkIs(k, ev));
  }

  function grubuPlanla({ parcalar }, t, hizli, pl) {
    const sayi = parcalar.length;
    const aralik = hizli ? Math.min(.035, .8 / sayi) : Math.min(.17, 3.2 / sayi);
    let bas = t;
    let son = t;
    parcalar.forEach(({ k, yol }, i) => {
      const ev = { ...grupSuresi(hizli, k.tip, i === 0, yol.boy) };
      ev.t0 = bas;
      ev.bit = ev.t0 + ev.g + ev.d + ev.w + ev.k;
      pl.ol.set(k.id, ev);
      son = Math.max(son, ev.bit);
      bas = i === 0 && !hizli ? ev.bit + .15 : bas + aralik;
    });
    return son + (hizli ? .1 : .2);
  }

  function bitisPlani(hiz) {
    const { basla, ac, bekle, kapa } = hiz.kapak;
    const kapaklar = ANA.filter(a => a.tip === 'kapak');
    const pl = { tg: .4, son: MINDERLER.length ? 2.3 : 1.2, ol: new Map(), olay: new Map(), kapak: new Map() };
    kapaklar.forEach((k, i) => {
      const t0 = basla + i * .15;
      pl.kapak.set(k.id, { t0, t1: t0 + ac, t2: t0 + ac + bekle, t3: t0 + ac + bekle + kapa });
      pl.son = Math.max(pl.son, t0 + ac + bekle + kapa + .3);
    });
    return pl;
  }

  const butunPlanlar = hiz => {
    const planlar = {};
    for (let s = 1; s <= TOPLAM; s++) planlar[s] = planYap(s, hiz);
    planlar[BITIS] = bitisPlani(hiz);
    return planlar;
  };

  /* ==================== t anındaki duruş ==================== */

  function govdeAni(s, t) {
    if (s === BITIS) return ADIM[TOPLAM].govde;
    const { donus, govde: G } = ADIM[s];
    const z = PLAN[s].donus;
    if (!donus || t >= z.t0 + z.sure) return G;
    return donusAni(donus, kis((t - z.t0) / z.sure));
  }

  function bekleyenAni(id, s, t) {
    const D = ADIM[s];
    const pl = PLAN[s];
    const bas = D.bas.get(id);
    let yer = { c: bas.c.clone(), q: bas.q.clone() };
    if (PANEL.get(id).adim < s) {
      if (D.it) yer.c.z += D.it * yum((t - pl.it.t0) / pl.it.sure);
      if (D.cek) yer.c.z += D.cek * yum((t - pl.cek.t0) / pl.cek.sure);
    }
    for (const o of D.olaylar) {
      if (o.tur === 'grup') continue;
      const z = pl.olay.get(o);
      if (t <= z.t0) break;
      const f = kis((t - z.t0) / z.sure);
      if (o.tur === 'cevir') {
        const is = o.isler.find(i => i.id === id);
        if (is) yer = is.ani(f);
      } else if (o.id === id) {
        yer = yolAni(o, yum(f));
        if (f >= 1) yer = { c: yer.c.lerp(o.son.c, yum((t - z.t0 - z.sure) / z.giris)), q: o.son.q.clone() };
      }
    }
    return yer;
  }

  // Bitişte kapaklar bir kez açılıp kapanır: önünde ne kadar yer istediği görünür. Dış ön köşesinden döner, gövdeye değmez
  const MENTESE_YONU = new Map(KUCUK.filter(k => k.tip === 'mentese').map(k => [k.tasiyici, k.kenar[0]]));
  function acilan(id, yer, s, t) {
    const z = s === BITIS && PLAN[s].kapak.get(id);
    const yon = MENTESE_YONU.get(id);
    if (!z || !yon) return yer;
    const aci = KAPAK_ACISI * (yum((t - z.t0) / (z.t1 - z.t0)) - yum((t - z.t2) / (z.t3 - z.t2)));
    if (!aci) return yer;
    const { C, h } = PANEL.get(id);
    const G = govdeAni(s, t);
    const mil = nokta(G, V(C.x + yon * h[0], C.y, C.z + h[2]));
    const don = donQ(0, 1, 0, yon * aci);
    return { c: yer.c.clone().sub(mil).applyQuaternion(don).add(mil), q: don.multiply(yer.q) };
  }

  // Uçarken dönen parça yere batmasın: ekseni boyunca iki ucu ve yarıçapı
  const SILINDIR = new Map(KUCUK.map(k => {
    const g = GEO[k.id];
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    return [k.id, { uclar: [min.y, max.y], r: Math.max(-min.x, max.x, -min.z, max.z) }];
  }));
  function yerdenYukari(id, p, q) {
    const { uclar, r } = SILINDIR.get(id);
    const egim = gecici.copy(Y).applyQuaternion(q).y;
    const taban = r * Math.sqrt(Math.max(0, 1 - egim * egim)) - Math.min(...uclar.map(u => u * egim));
    p.y = Math.max(p.y, taban);
    return p;
  }

  const donuk = (hal, a) => hal.q.clone().multiply(donQ(0, 1, 0, a));
  const KILITLI = -PI / 2;                        // kilit dışarıdan bakınca saat yönünde çeyrek tur döner
  // Yerine "o" kadar uzaktaki vidanın kendi ekseninde ne kadar dönük olduğu: hatve kadar ilerleyince bir tam tur
  function vidaAcisi(tip, o) {
    const v = VIDALANMA[tip];
    return v ? Math.min(o, v.l) / v.h * 2 * PI : 0;
  }

  function kucukAni(k, s, t, tasiyan) {
    if (k.adim > s || !tasiyan) return null;
    const hal = kucukHali(k, tasiyan);
    const kilit = k.tip === 'kilit';
    const ev = k.adim === s ? PLAN[s].ol.get(k.id) : null;
    if (!ev || t >= ev.bit) return { p: hal.p, q: donuk(hal, kilit ? KILITLI : 0), b: 1 };

    const { yaklas } = KUCUKLER[k.tip];
    const tez = ADIM[s].tepsi.get(k.id);
    let u = t - ev.t0;
    if (u <= 0) {
      const b = gecis(PLAN[s].tg, PLAN[s].tg + .35, t);
      return b > 0 ? { p: tez.p.clone(), q: tez.q.clone(), b } : null;
    }
    if (u < ev.g) {
      const e = yum(u / ev.g);
      const q1 = donuk(hal, vidaAcisi(k.tip, yaklas));
      const q = tez.q.clone().slerp(q1, yum(e * 1.25));
      return { p: yerdenYukari(k.id, Vd(yoldaki(ADIM[s].kucuk.get(k.id).yol, e)), q), q, b: 1 };
    }
    u -= ev.g;
    if (u < ev.d) {
      const x = u / ev.d;
      const v = VIDALANMA[k.tip];
      // Vida önce deliğe değer, sonra eşit hızla döner; ötekiler yumuşakça itilir
      const o = v ? (x < .2 ? kar(yaklas, v.l, yum(x / .2)) : v.l * (1 - (x - .2) / .8)) : yaklas * (1 - yum(x));
      return { p: hal.p.addScaledVector(hal.o, o), q: donuk(hal, vidaAcisi(k.tip, o)), b: 1 };
    }
    u -= ev.d + ev.w;
    return { p: hal.p, q: donuk(hal, ev.k ? KILITLI * yum(u / ev.k) : 0), b: 1 };
  }

  function alyanAni(s, t, D) {
    const a = ADIM[s]?.alyan;
    if (!a) return null;
    const { t1, t2, gelme, gitme } = PLAN[s].alyan;
    const { oturma, cikma } = ALYAN;
    const { k, din, uzak, gel, git } = a;
    const kilit = k.tip === 'kilit';
    const b = gecis(PLAN[s].tg, PLAN[s].tg + .35, t);
    if (b <= 0) return null;
    const giris = yum((t - t1 + oturma + gelme) / gelme);
    const cikis = yum((t - t2 - cikma) / gitme);
    if (cikis > 0) {
      const hal = D[k.id];
      return { p: Vd(yoldaki(git, 1 - cikis)), q: alyanDonusu(hal, kilit).slerp(din.q, cikis), b };
    }
    if (giris < 1) return { p: Vd(yoldaki(gel, giris)), q: din.q.clone().slerp(alyanDonusu({ q: donuk(uzak, kilit ? 0 : vidaAcisi(k.tip, KUCUKLER[k.tip].yaklas)) }, kilit), giris), b };
    const hal = t < t1 ? { p: uzak.p, q: donuk(uzak, kilit ? 0 : vidaAcisi(k.tip, KUCUKLER[k.tip].yaklas)) } : D[k.id];
    const acik = 1 - gecis(t1 - oturma, t1, t) + gecis(t2, t2 + cikma, t);
    return { p: alyanYeri(hal, k.tip, acik), q: alyanDonusu(hal, kilit), b };
  }

  // s. adımın t anında bütün parçaların yeri: {id: {p, q, b} | null}; null henüz sahnede yok demektir
  function durus(s, t) {
    const D = {};
    const G = govdeAni(s, t);
    const paneller = new Map();
    for (const a of ANA) {
      const govdede = s > a.kur || (a.id === BASLANGIC && s >= a.adim);
      let yer = null;
      if (govdede) yer = merkezi(G, a.id);
      else if (s >= a.adim) yer = bekleyenAni(a.id, s, t);
      const b = s > a.adim ? 1 : gecis(PLAN[s].tg, PLAN[s].tg + .35, t);
      if (yer) paneller.set(a.id, { kapali: yer, acik: acilan(a.id, yer, s, t) });
      const son = paneller.get(a.id)?.acik;
      D[a.id] = son && b > 0 ? { p: son.c, q: son.q, b } : null;
    }
    for (const k of KUCUK) {
      const tas = paneller.get(k.tasiyici);
      D[k.id] = kucukAni(k, s, t, k.tip === 'mentese' ? tas?.kapali : tas?.acik);
    }
    for (const k of CANAK) D[k.id] = kucukAni({ ...k, id: k.ana }, s, t, paneller.get(k.tasiyici)?.acik);
    for (const m of MINDERLER) {
      const inis = 280 * (1 - yum((t - .5) / 1.4));
      D[m.id] = s === BITIS ? { p: Vd(m.c).add(V(0, inis, 0)), q: new THREE.Quaternion(), b: 1 } : null;
    }
    for (const p of ALET) D[p.id] = s === BITIS ? null : alyanAni(s, t, D);
    return D;
  }

  /* ==================== Hazırlama ==================== */

  for (let s = 1; s <= TOPLAM; s++) adimiHazirla(s);
  const PLAN = butunPlanlar(GERCEK);

  return {
    TOPLAM, BITIS, ANA, KUCUK, PARCALAR, LISTE, GEO, TIPMAL, MAL, PLAN, VIDALANMA, TIP_SIRA,
    FILM: { plan: butunPlanlar(FILM) }, durus,
  };
}
