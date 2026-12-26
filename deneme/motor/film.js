// Adım hareketlerini anahtar karelere çevirir. Çıktı metre cinsindendir.
const MM = 0.001, GIZLI = 0.001;      // gizli parça binde bir boyda bekler: iki görüntüleyici de görünürlüğü canlandıramıyor
export const KARE = 60;               // saniyede örnek. Dönen gövdenin parçaları iki kare arasında ayrılmasın, vida ters dönmesin
export const FILM_TUR = 3;            // hızlandırılmış filmde vidalar 3 tur döner; gerçek tur sayısı adimlar dosyasında durur

/* Hızlandırılmış plan: aynı hareketler, kısa sürede. PLAN ve VIDALANMA geçici olarak değişir, geri konur.
   U.FILM.plan: kurulum.js kendi hızlı planını verir. Yoksa (elle yazılmış ayakkabılık) aşağıda gerçek plandan kısaltılır */
export function filmPlaniyla(U, is) {
  const { PLAN, KUCUK, TIP_SIRA, VIDALANMA, BITIS, TOPLAM } = U;
  const { plan = null, hazirlik = {}, bekleme = {} } = U.FILM || {};      // ürüne özel: gövdenin dönmesi ve ilk parçadan önceki bekleme
  const eski = {}, eskiH = {};
  for (let s = 1; s <= BITIS; s++) eski[s] = PLAN[s];
  for (const k in VIDALANMA) { eskiH[k] = VIDALANMA[k].h; VIDALANMA[k].h = VIDALANMA[k].l / FILM_TUR; }
  try {
    if (plan) {
      for (let s = 1; s <= BITIS; s++) PLAN[s] = plan[s];
      return is();
    }
    for (let s = 1; s <= TOPLAM; s++) {
      const e = eski[s], tg = hazirlik[s] || .5, pl = PLAN[s] = { tg, har: {}, ol: new Map(), kahraman: null, son: 0, kam: [] };
      let t = tg + (bekleme[s] || .05);
      const har = Object.entries(e.har).sort((a, b) => a[1].t0 - b[1].t0);
      har.forEach(([id], i) => { pl.har[id] = { t0: t + i * .8, a: .5, b: .25, c: .3 }; });
      if (har.length) t += (har.length - 1) * .8 + 1.1;
      // Aynı tür parçalar hafif arayla birlikte gider; sıra özgün plandaki sıradır
      const olay = [...e.ol.entries()].sort((a, b) => a[1].t0 - b[1].t0).map(([id]) => KUCUK.find(p => p.id === id));
      const gruplar = []; for (const p of olay) { const g = gruplar.find(x => x[0].tip === p.tip); g ? g.push(p) : gruplar.push([p]); }
      for (const g of gruplar) {
        const kilit = g[0].tip === 'kilit', vid = !!VIDALANMA[g[0].tip];
        g.forEach((p, i) => {
          const ev = { t0: t + i * .035, g: .5, d: vid ? .7 : .3, w: 0, k: kilit ? .35 : 0 };
          ev.bit = ev.t0 + ev.g + ev.d + ev.w + ev.k; pl.ol.set(p.id, ev);
          if (i === 0 && g === gruplar[0]) pl.kahraman = { p, ev };
        });
        t = Math.max(...g.map(p => pl.ol.get(p.id).bit)) + .1;
      }
      pl.son = t + .15;
      if (e.alyan && pl.kahraman) {
        const { p, ev } = pl.kahraman;
        pl.alyan = { p, t1: ev.t0 + ev.g + (p.tip === 'kilit' ? ev.d : 0), t2: ev.bit };
        pl.son = Math.max(pl.son, ev.bit + 1.05);
      }
    }
    PLAN[BITIS] = { ...eski[BITIS], son: 2.1 };
    return is();
  } finally {
    for (let s = 1; s <= BITIS; s++) PLAN[s] = eski[s];
    for (const k in VIDALANMA) VIDALANMA[k].h = eskiH[k];
  }
}

/* Verilen adımları arka arkaya örnekler → {sure, bolum, kareler:[{t, D}]}. giris: önce bitmiş ürün görünür, sonra parçalar toplanır */
export function ornekle(U, adimlar, { ara = .15, giris = false } = {}) {
  const kareler = [], bolum = []; let bas = 0;
  if (giris) {
    const son = U.durus(U.BITIS, U.PLAN[U.BITIS].son), dur = .8, top = .3;
    for (let i = 0; i <= Math.round((dur + top) * KARE); i++) {
      const t = i / KARE, k = Math.min(1, Math.max(0, (t - dur) / top)), b = 1 - k * k * (3 - 2 * k);
      kareler.push({ t, D: Object.fromEntries(Object.entries(son).map(([id, d]) => [id, d && b > 0 ? { ...d, b } : null])) });
    }
    bas = dur + top + 1 / KARE;
  }
  for (const s of adimlar) {
    const son = U.PLAN[s].son, n = Math.ceil(son * KARE);
    bolum.push({ adim: s, bas, son: bas + n / KARE });
    for (let i = 0; i <= n; i++) kareler.push({ t: bas + i / KARE, D: U.durus(s, Math.min(son, i / KARE)) });
    bas += n / KARE + Math.round(ara * KARE) / KARE;
  }
  return { kareler, bolum, sure: kareler.at(-1).t };
}

/* Doğrusal aradeğerle tolerans içinde kalan kareleri atar. sapma(i,a,b): i. karenin a-b arasından sapması */
function sadelestir(n, sapma, tol) {
  const tut = [0], olur = (a, b) => { for (let i = a + 1; i < b; i++) if (sapma(i, a, b) > tol) return false; return true; };
  let a = 0;
  while (a < n - 1) {
    let b = a + 1, adim = 1;
    while (b + adim < n && olur(a, b + adim)) { b += adim; adim *= 2; }
    for (; adim >= 1; adim = Math.floor(adim / 2)) if (b + adim < n && olur(a, b + adim)) b += adim;
    tut.push(b); a = b;
  }
  return tut;
}

export function klip(THREE, U, ad, { kareler, sure }, { bekle = 0, hepsi = false } = {}) {
  const izler = [], q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
  const enUzun = Math.max(...U.ANA.flatMap(a => a.b));
  const aciPayi = Math.min(.0008, .8 / enUzun);            // panelin ucu en çok 0,8 mm sapsın
  for (const p of U.PARCALAR) {
    const ham = kareler.map(k => k.D[p.id]), n = ham.length;
    if (ham.every(x => !x)) {
      if (hepsi) ham.fill({ p: new THREE.Vector3(), q: new THREE.Quaternion(), b: GIZLI }); else throw new Error(`${p.id} filmde hiç görünmüyor`);
    }
    // Gizli parça ürünün içinde, kendi yerinde bekler; belirmeden bir kare önce belireceği yere geçer. Dışarıda bekleseydi telefonun gördüğü dış ölçü büyürdü
    const ev = U.durus(U.BITIS, U.PLAN[U.BITIS].son)[p.id] || { p: new THREE.Vector3(0, 200, 0), q: new THREE.Quaternion() }, buyuk = !!p.b;
    const P = [], Q = [], B = [], T = kareler.map(k => k.t);
    for (let i = 0; i < n; i++) {
      let d = ham[i], b = d ? Math.max(GIZLI, d.b ?? 1) : GIZLI;
      if (!d) d = ham[i + 1] || ham[i - 1] || ev;
      const q = d.q.clone().normalize(); if (i && q.dot(Q[i - 1]) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
      P.push(d.p); Q.push(q); B.push(b);
    }
    const oran = (i, a, b) => (T[i] - T[a]) / (T[b] - T[a]);
    const kp = sadelestir(n, (i, a, b) => { const f = oran(i, a, b); return Math.hypot(P[a].x + (P[b].x - P[a].x) * f - P[i].x, P[a].y + (P[b].y - P[a].y) * f - P[i].y, P[a].z + (P[b].z - P[a].z) * f - P[i].z); }, .1);
    const kq = sadelestir(n, (i, a, b) => { if (Math.abs(Q[a].dot(Q[b])) < .7 && b - a > 1) return 9; q0.copy(Q[a]); q1.copy(Q[b]); q0.slerp(q1, oran(i, a, b)); return q0.angleTo(Q[i]); }, buyuk ? aciPayi : .003);
    const kb = sadelestir(n, (i, a, b) => Math.abs(B[a] + (B[b] - B[a]) * oran(i, a, b) - B[i]), .0005);   // gevşek olursa parçalar küçük kalır, birleşim yerleri aralanır
    const yaz = (K, dizi, duz) => { const t = K.map(i => T[i]), v = K.flatMap(i => duz(dizi[i])); if (bekle) { t.push(sure + bekle); v.push(...v.slice(-(v.length / K.length))); } return [t, v]; };
    izler.push(new THREE.VectorKeyframeTrack(`${p.id}.position`, ...yaz(kp, P, v => [v.x * MM, v.y * MM, v.z * MM])));
    izler.push(new THREE.QuaternionKeyframeTrack(`${p.id}.quaternion`, ...yaz(kq, Q, v => [v.x, v.y, v.z, v.w])));
    izler.push(new THREE.VectorKeyframeTrack(`${p.id}.scale`, ...yaz(kb, B, v => [v, v, v])));
  }
  return new THREE.AnimationClip(ad, sure + bekle, izler);
}
