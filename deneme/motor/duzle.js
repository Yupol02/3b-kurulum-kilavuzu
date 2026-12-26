// Düz ürünün (tablo, halı, kutunun ön yüzü) fotoğrafı: dört köşe bulunur, eğik çekilmişse düzleştirilir. three gerekmez.
// Resim düzeni ImageData gibidir: { data, width, height }. Köşe sırası: sol üst, sağ üst, sağ alt, sol alt.

export const TAM = [[0, 0], [1, 0], [1, 1], [0, 1]];       // fotoğrafın kendi köşeleri, 0-1

/* ==================== Köşeleri bulma ==================== */

const EN_AZ_PAY = .08;                           // ürün karenin bu kadarından azsa bulunan şey ürün değildir
const EN_COK_PAY = .93;                          // bu kadarını kaplıyorsa fotoğraf zaten ürünün kendisidir
const FARK = 30;                                 // arka planla ürün arasında aranan en az renk farkı

const ortanca = d => d.sort((a, b) => a - b)[d.length >> 1];

// Karenin bir kenarındaki şeridin rengi
function seritRengi({ data, width: W }, x0, y0, x1, y1) {
  const kanal = [[], [], []];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) for (let k = 0; k < 3; k++) kanal[k].push(data[(y * W + x) * 4 + k]);
  return kanal.map(ortanca);
}

// Arka plana benzemeyen en büyük bitişik alan. İçinde kalan delikler ürüne sayılır: çerçevenin içi duvarla aynı renk olabilir
function enBuyukAlan(resim) {
  const { data, width: W, height: H } = resim;
  const s = Math.max(2, Math.round(Math.min(W, H) * .02));
  const arka = [seritRengi(resim, 0, 0, W, s), seritRengi(resim, 0, H - s, W, H), seritRengi(resim, 0, 0, s, H), seritRengi(resim, W - s, 0, W, H)];
  const dolu = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const p = i * 4;
    dolu[i] = arka.every(a => Math.hypot(data[p] - a[0], data[p + 1] - a[1], data[p + 2] - a[2]) > FARK) ? 1 : 0;
  }
  const yigin = new Int32Array(W * H);
  const komsular = i => [i % W ? i - 1 : -1, i % W < W - 1 ? i + 1 : -1, i - W, i + W].filter(j => j >= 0 && j < W * H);
  // Karenin kenarından yürüyerek varılan boşluk arka plandır (3), kalanı ürün
  let n = 0;
  const gez = i => {
    if (dolu[i]) return;
    dolu[i] = 3;
    yigin[n++] = i;
  };
  for (let x = 0; x < W; x++) [x, (H - 1) * W + x].forEach(gez);
  for (let y = 0; y < H; y++) [y * W, y * W + W - 1].forEach(gez);
  while (n) komsular(yigin[--n]).forEach(gez);
  for (let i = 0; i < W * H; i++) dolu[i] = dolu[i] === 3 ? 0 : 1;
  let secilen = [];
  for (let bas = 0; bas < W * H; bas++) {
    if (dolu[bas] !== 1) continue;
    const alan = [];
    yigin[n++] = bas;
    dolu[bas] = 2;
    while (n) {
      const i = yigin[--n];
      alan.push(i);
      for (const j of komsular(i)) {
        if (dolu[j] !== 1) continue;
        dolu[j] = 2;
        yigin[n++] = j;
      }
    }
    if (alan.length > secilen.length) secilen = alan;
  }
  return secilen;
}

export function alaniOlc(k) {
  let t = 0;
  k.forEach(([x, y], i) => {
    const [u, v] = k[(i + 1) % k.length];
    t += x * v - u * y;
  });
  return Math.abs(t) / 2;
}

// Küçük bir kopya yeter (uzun kenarı 400 nokta). yuvarlak: dairenin çevresindeki kare aranır
// → köşeler 0-1 arasında ya da null: satıcı kendisi yerleştirir
export function koseBul(resim, { yuvarlak = false } = {}) {
  const { width: W, height: H } = resim;
  const alan = enBuyukAlan(resim);
  if (alan.length < W * H * EN_AZ_PAY) return null;
  const en = { x0: W, y0: H, x1: 0, y1: 0 };
  const uc = [null, null, null, null];
  const puan = [(x, y) => -x - y, (x, y) => x - y, (x, y) => x + y, (x, y) => y - x];
  const enIyi = [-Infinity, -Infinity, -Infinity, -Infinity];
  for (const i of alan) {
    const x = i % W;
    const y = (i - x) / W;
    en.x0 = Math.min(en.x0, x);
    en.x1 = Math.max(en.x1, x + 1);
    en.y0 = Math.min(en.y0, y);
    en.y1 = Math.max(en.y1, y + 1);
    puan.forEach((f, k) => {
      const v = f(x + .5, y + .5);
      if (v > enIyi[k]) {
        enIyi[k] = v;
        uc[k] = [x + (k === 1 || k === 2 ? 1 : 0), y + (k > 1 ? 1 : 0)];
      }
    });
  }
  const kare = [[en.x0, en.y0], [en.x1, en.y0], [en.x1, en.y1], [en.x0, en.y1]];
  const koseler = yuvarlak ? kare : uc;
  const beklenen = alaniOlc(koseler) * (yuvarlak ? Math.PI / 4 : 1);
  if (beklenen > W * H * EN_COK_PAY) return TAM;
  if (Math.abs(alan.length / beklenen - 1) > .12) return null;      // bulunan alan dört köşeli (ya da yuvarlak) değil
  return koseler.map(([x, y]) => [x / W, y / H]);
}

/* ==================== Düzleştirme ==================== */

// Sekiz bilinmeyenli denklem: hedefteki dört nokta kaynaktaki dört noktaya gider → (x, y) => [u, v]
export function esle(hedef, kaynak) {
  const A = [];
  hedef.forEach(([x, y], i) => {
    const [u, v] = kaynak[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  });
  for (let s = 0; s < 8; s++) {
    let p = s;
    for (let i = s + 1; i < 8; i++) if (Math.abs(A[i][s]) > Math.abs(A[p][s])) p = i;
    [A[s], A[p]] = [A[p], A[s]];
    if (Math.abs(A[s][s]) < 1e-12) throw new Error('Köşeler bir dörtgen oluşturmuyor');
    for (let i = 0; i < 8; i++) {
      if (i === s) continue;
      const k = A[i][s] / A[s][s];
      for (let j = s; j < 9; j++) A[i][j] -= k * A[s][j];
    }
  }
  const h = A.map((satir, i) => satir[8] / satir[i]);
  return (x, y) => {
    const w = h[6] * x + h[7] * y + 1;
    return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w];
  };
}

// Köşeleri sıralı ve içe çökmemiş mi: ters çevrilmiş ya da kesişen dörtgen kabul edilmez
export function koseDogruMu(k) {
  return k.every((a, i) => {
    const b = k[(i + 1) % 4];
    const c = k[(i + 2) % 4];
    return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > .002;
  });
}

// Fotoğraftaki dörtgenin en / boy oranı, yaklaşık (karşılıklı kenarların ortalaması)
export function koseOrani(koseler, W, H) {
  const kenar = (i, j) => Math.hypot((koseler[i][0] - koseler[j][0]) * W, (koseler[i][1] - koseler[j][1]) * H);
  return (kenar(0, 1) + kenar(3, 2)) / (kenar(0, 3) + kenar(1, 2));
}

// Dörtgenin içi, en × boy noktalık düz resim olarak
export function duzlestir({ data, width: W, height: H }, koseler, en, boy) {
  const nereden = esle([[0, 0], [en, 0], [en, boy], [0, boy]], koseler.map(([x, y]) => [x * W, y * H]));
  const cikan = new Uint8ClampedArray(en * boy * 4);
  for (let y = 0; y < boy; y++) {
    for (let x = 0; x < en; x++) {
      const [u, v] = nereden(x + .5, y + .5);
      const a = Math.min(W - 1, Math.max(0, u - .5));
      const b = Math.min(H - 1, Math.max(0, v - .5));
      const x0 = a | 0;
      const y0 = b | 0;
      const x1 = Math.min(W - 1, x0 + 1);
      const y1 = Math.min(H - 1, y0 + 1);
      const fx = a - x0;
      const fy = b - y0;
      const p = (y * en + x) * 4;
      for (let k = 0; k < 3; k++) {
        const ust = data[(y0 * W + x0) * 4 + k] * (1 - fx) + data[(y0 * W + x1) * 4 + k] * fx;
        const alt = data[(y1 * W + x0) * 4 + k] * (1 - fx) + data[(y1 * W + x1) * 4 + k] * fx;
        cikan[p + k] = ust * (1 - fy) + alt * fy;
      }
      cikan[p + 3] = 255;
    }
  }
  return { data: cikan, width: en, height: boy };
}
