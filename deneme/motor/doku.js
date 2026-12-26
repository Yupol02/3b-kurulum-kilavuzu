// Basit ürünlerin dokuları. Hepsi tarayıcıda çizilir, dışarıdan resim inmez. Tohumlar sabittir: aynı ürün her üretimde aynı görünür.

// ad: satıcının göreceği ad · renk: başka renk seçilmezse · tekrar: dokunun gerçek boyu (metre); yoksa ürünün çevresini bir kez sarar
export const DOKULAR = {
  seramik: { ad: 'Mat seramik', renk: '#d9d0c0', puruz: .62 },
  toprak: { ad: 'Pişmiş toprak', renk: '#b5684a', puruz: .92 },
  keten: { ad: 'Keten kumaş', renk: '#e4d9c4', puruz: .95, tekrar: [.07, .07] },
  jut: { ad: 'Jüt örgü', renk: '#bd9a68', puruz: .97, tekrar: [.09, .032] },
  duz: { ad: 'Düz renk', renk: '#d8d4cc', puruz: .75 },
};

function rastgele(tohum) {
  let t = tohum;
  return () => {
    t = t + 0x6D2B79F5 | 0;
    let r = Math.imul(t ^ t >>> 15, 1 | t);
    r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r;
    return ((r ^ r >>> 14) >>> 0) / 4294967296;
  };
}

function tuval(w, h) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  return [c, c.getContext('2d')];
}

const parcala = renk => [1, 3, 5].map(i => parseInt(renk.slice(i, i + 2), 16));

// Rengin k katı; 1'den büyükse beyaza, küçükse siyaha yaklaşır
function ton(renk, k, saydam = 1) {
  const [r, g, b] = parcala(renk).map(v => Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k));
  return `rgba(${r},${g},${b},${saydam})`;
}

// Sağ kenardan taşan leke sol kenardan devam eder: dikiş yeri görünmesin
function leke(x, W, X, Y, rx, ry, aci, dolgu) {
  x.fillStyle = dolgu;
  for (const kay of [-W, 0, W]) {
    if (X + kay + rx < 0 || X + kay - rx > W) continue;
    x.beginPath();
    x.ellipse(X + kay, Y, rx, ry, aci, 0, 7);
    x.fill();
  }
}

/* ---------- Ürünü bir kez saran dokular ---------- */

function seramik(renk) {
  const W = 1024;
  const H = 1024;
  const [c, x] = tuval(W, H);
  const r = rastgele(17);
  x.fillStyle = renk;
  x.fillRect(0, 0, W, H);
  for (let i = 0; i < 700; i++) leke(x, W, r() * W, r() * H, 20 + 70 * r(), 14 + 40 * r(), 0, ton(renk, r() < .5 ? .8 : 1.35, .05));
  for (let y = 0; y < H; y += 4) {                                       // çark izi
    x.fillStyle = ton(renk, r() < .5 ? .7 : 1.5, .07 * r());
    x.fillRect(0, y, W, 2 + 3 * r());
  }
  for (let i = 0; i < 1500; i++) {                                       // sırın içindeki demir benekleri
    const b = .5 + 1.7 * r() ** 4;
    leke(x, W, r() * W, r() * H, b, b * (.7 + .5 * r()), r() * 3, ton(renk, .42, .2 + .4 * r()));
  }
  return c;
}

function toprak(renk) {
  const W = 1024;
  const H = 1024;
  const [c, x] = tuval(W, H);
  const r = rastgele(23);
  x.fillStyle = renk;
  x.fillRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) leke(x, W, r() * W, r() * H, 30 + 90 * r(), 12 + 40 * r(), 0, ton(renk, r() < .5 ? .82 : 1.22, .07));
  for (let y = 0; y < H; y += 3) {
    x.fillStyle = ton(renk, r() < .5 ? .7 : 1.4, .1 * r());
    x.fillRect(0, y, W, 1 + 3 * r());
  }
  for (let i = 0; i < 260; i++) leke(x, W, r() * W, H * (.7 + .3 * r()), 10 + 50 * r(), 6 + 16 * r(), 0, ton(renk, 1.75, .05));      // alta doğru kireç beyazı
  for (let i = 0; i < 5200; i++) {                                       // gözenek ve kum
    const b = .5 + 1.1 * r() ** 2;
    leke(x, W, r() * W, r() * H, b, b, 0, ton(renk, r() < .65 ? .55 : 1.5, .16 + .3 * r()));
  }
  return c;
}

/* ---------- Tekrar eden dokular ---------- */

// Düz dokuma keten: iplikler tek tek; bazısı kalın, bazısı açık
function keten(renk) {
  const S = 512;
  const IP = 4;                                                         // bir ipliğin genişliği, piksel
  const N = S / IP;
  const [c, x] = tuval(S, S);
  const r = rastgele(31);
  const [R, G, B] = parcala(renk);
  const im = x.createImageData(S, S);
  const iplik = () => [...Array(N)].map(() => ({ ton: .93 + .1 * r(), faz: r() * 7, kalin: r() < .1 ? 1.07 : 1 }));
  const atki = iplik();
  const cozgu = iplik();
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const a = i / IP | 0;
      const b = j / IP | 0;
      const yatay = (a + b) % 2 === 0;
      const ip = yatay ? atki[b] : cozgu[a];
      const boyunca = (yatay ? i : j) / S * 2 * Math.PI;
      const enine = ((yatay ? j : i) % IP + .5) / IP;
      const kabarti = .8 + .25 * Math.sin(Math.PI * enine);
      const dalga = 1 + .035 * Math.sin(boyunca * 3 + ip.faz) + .02 * Math.sin(boyunca * 11 + ip.faz * 3);
      const k = ip.ton * ip.kalin * kabarti * dalga * (.98 + .04 * r());
      const o = (j * S + i) * 4;
      im.data[o] = R * k;
      im.data[o + 1] = G * k;
      im.data[o + 2] = B * k;
      im.data[o + 3] = 255;
    }
  }
  x.putImageData(im, 0, 0);
  return c;
}

// Bir sıra saç örgüsü: iki yandan gelen tutamlar ortada sırayla üst üste biner. u örgü boyunca, v örgünün eni
function jut(renk) {
  const W = 768;
  const H = 256;
  const N = 6;
  const P = W / N;
  const [c, x] = tuval(W, H);
  const r = rastgele(47);
  x.fillStyle = ton(renk, .3);
  x.fillRect(0, 0, W, H);
  const tutam = (X, ustte, tohum, koyu) => {
    const z = rastgele(tohum);
    x.save();
    x.translate(X, H * (ustte ? .31 : .69));
    x.rotate((ustte ? 1 : -1) * .56);
    const L = P * .92;
    const K = H * .2;
    const g = x.createLinearGradient(0, -K, 0, K);
    g.addColorStop(0, ton(renk, .62 * koyu));
    g.addColorStop(.35, ton(renk, 1.06 * koyu));
    g.addColorStop(.6, ton(renk, .98 * koyu));
    g.addColorStop(1, ton(renk, .5 * koyu));
    x.beginPath();
    x.ellipse(0, 0, L, K, 0, 0, 7);
    x.fillStyle = g;
    x.fill();
    x.clip();
    for (let i = 0; i < 46; i++) {                                       // lifler
      const y = (z() * 2 - 1) * K;
      x.strokeStyle = ton(renk, z() < .5 ? .55 : 1.4, .2 + .35 * z());
      x.lineWidth = .8 + 1.6 * z();
      x.beginPath();
      x.moveTo(-L, y * .75);
      x.quadraticCurveTo(0, y * 1.25 + (z() - .5) * 10, L, y * .7);
      x.stroke();
    }
    x.restore();
    x.save();
    x.translate(X, H * (ustte ? .31 : .69));
    x.rotate((ustte ? 1 : -1) * .56);
    x.strokeStyle = ton(renk, .28, .55);
    x.lineWidth = 3;
    x.beginPath();
    x.ellipse(0, 0, L, K, 0, 0, 7);
    x.stroke();
    x.restore();
  };
  const koyuluk = [...Array(2 * N)].map(() => .9 + .16 * r());
  for (let i = -2; i <= N + 1; i++) {                                    // başı ve sonu aynı: yan yana dizilince dikiş yok
    const k = (i + 2 * N) % N;
    tutam(i * P, true, 100 + k, koyuluk[2 * k]);
    tutam((i + .5) * P, false, 200 + k, koyuluk[2 * k + 1]);
  }
  return c;
}

const CIZER = { seramik, toprak, keten, jut };

// Malzeme ve dokunun gerçek boyu. renk verilmezse dokunun kendi rengi kullanılır
export function dokuluMalzeme(THREE, ad, renk, ek = {}) {
  const d = DOKULAR[ad];
  if (!d) throw new Error('Bilinmeyen doku: ' + ad);
  const r = renk || d.renk;
  const m = new THREE.MeshStandardMaterial({ name: ad, roughness: d.puruz, metalness: 0, ...ek });
  if (!CIZER[ad]) {
    m.color.set(r);
    return { mal: m, tekrar: null };
  }
  const t = new THREE.CanvasTexture(CIZER[ad](r));
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.userData.mimeType = 'image/jpeg';
  m.map = t;
  return { mal: m, tekrar: d.tekrar || null };
}
