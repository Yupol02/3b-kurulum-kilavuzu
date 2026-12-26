// Kurulum hareketinin geometrisi: iki kutu birbirine giriyor mu, köşeleri yumuşatılmış yol, yolun üstünde bir yer.
// three gerekmez; noktalar [x, y, z] dizisidir. Ölçüler mm.

const nokta = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const carp = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/* ==================== Kutular ==================== */

// m: merkez · q: dönüş (x, y, z, w) · h: yarım boylar → { m, e: üç birim eksen, h, r: çevreleyen küre }
export function kutuYap(m, q, h) {
  const { x, y, z, w } = q;
  const e = [
    [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)],
    [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)],
    [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)],
  ];
  return { m, e, h, r: Math.hypot(...h) };
}

// Kutunun bir yöndeki yarım uzunluğu
export const yarisi = (k, yon) => Math.abs(nokta(k.e[0], yon)) * k.h[0] + Math.abs(nokta(k.e[1], yon)) * k.h[1] + Math.abs(nokta(k.e[2], yon)) * k.h[2];

// İki dönük kutunun en az ne kadar iç içe olduğu; 0: aralarında bir düzlem var, değmiyorlar
export function ortusme(a, b) {
  const d = [b.m[0] - a.m[0], b.m[1] - a.m[1], b.m[2] - a.m[2]];
  if (Math.hypot(...d) >= a.r + b.r) return 0;
  let en = Infinity;
  const ayirir = yon => {
    const uzun = Math.hypot(...yon);
    if (uzun < 1e-4) return false;                 // paralel iki kenar yeni bir eksen vermez
    const o = (yarisi(a, yon) + yarisi(b, yon) - Math.abs(nokta(d, yon))) / uzun;
    en = Math.min(en, o);
    return o <= 0;
  };
  for (const yon of a.e) if (ayirir(yon)) return 0;
  for (const yon of b.e) if (ayirir(yon)) return 0;
  for (const u of a.e) {
    for (const v of b.e) if (ayirir(carp(u, v))) return 0;
  }
  return en;
}

// Nokta kutunun içinde ya da kutuya "pay" kadar yakın mı?
export function icinde(k, p, pay = 0) {
  const d = [p[0] - k.m[0], p[1] - k.m[1], p[2] - k.m[2]];
  return k.e.every((yon, i) => Math.abs(nokta(d, yon)) < k.h[i] + pay);
}

/* ==================== Yollar ==================== */

const ara = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
const uzaklik = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);

// Köşeleri yuvarlanmış yol. donus: köşeden en çok ne kadar önce dönülmeye başlanır
export function yolKur(duraklar, donus = 120, parca = 10) {
  const d = duraklar.filter((p, i) => !i || uzaklik(p, duraklar[i - 1]) > 1e-3);
  const noktalar = [d[0]];
  for (let i = 1; i < d.length - 1; i++) {
    const once = uzaklik(d[i - 1], d[i]);
    const sonra = uzaklik(d[i], d[i + 1]);
    const r = Math.min(donus, once * .5, sonra * .5);
    const a = ara(d[i], d[i - 1], r / once);
    const b = ara(d[i], d[i + 1], r / sonra);
    for (let k = 0; k <= parca; k++) {
      const f = k / parca;
      noktalar.push(ara(ara(a, d[i], f), ara(d[i], b, f), f));
    }
  }
  if (d.length > 1) noktalar.push(d.at(-1));
  const uzunluklar = [0];
  for (let i = 1; i < noktalar.length; i++) uzunluklar.push(uzunluklar[i - 1] + uzaklik(noktalar[i - 1], noktalar[i]));
  return { noktalar, uzunluklar, boy: uzunluklar.at(-1) };
}

// f: 0 başı, 1 sonu
export function yoldaki({ noktalar, uzunluklar, boy }, f) {
  if (f <= 0 || !boy) return noktalar[0];
  if (f >= 1) return noktalar.at(-1);
  const hedef = f * boy;
  let i = 1;
  while (uzunluklar[i] < hedef) i++;
  const parca = uzunluklar[i] - uzunluklar[i - 1];
  return ara(noktalar[i - 1], noktalar[i], parca ? (hedef - uzunluklar[i - 1]) / parca : 0);
}
