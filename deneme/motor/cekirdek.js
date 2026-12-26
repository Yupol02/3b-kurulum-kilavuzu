// Mobilyanın ortak çekirdeği: geometri örücü, delikli panel, küçük parçalar, dokular ve malzemeler.
// Ölçüler mm. Eksenler: x sağ, y yukarı, z ön. three dışarıdan verilir.
// Node'da resim çizilemez: dokular boş kalır, geometri ve hareket yine doğrudur (hızlı sınamalar için).

export const PI = Math.PI;

/* ==================== Ölçüler ==================== */

// Küçük parçanın kendi ekseni: y = 0 panel yüzeyi, +y dışarıda kalan uç.
// alt, ust: [yarıçap, y] noktaları · dis: [y0, y1, diş dibi r, diş tepesi r, hatve] · yuva: altıgen yuva [kenar r, y, derinlik]
export const SEKIL = {
  kavela: {
    alt: [],
    dis: null,
    ust: [[0, -15], [3.1, -15], [3.9, -14], [3.9, 14], [3.1, 15], [0, 15]],
  },
  mil: {
    alt: [[0, -11], [2.3, -11]],
    dis: [-11, 0, 2.3, 3, 2.75],
    ust: [[1.5, 0], [3.6, 0], [3.6, 1.5], [2.2, 1.5], [2.2, 26], [1.5, 26], [1.5, 31], [2.5, 31.3], [3.3, 32.4], [3.3, 35.2], [2.9, 36]],
    yuva: [2.9, 36, 3],
  },
  vida: {
    alt: [[0, -50], [1.7, -46]],
    dis: [-46, -18, 1.7, 2.45, 3.2],
    ust: [[1.7, -18], [2.45, -18], [2.45, -3.2], [4.4, -.2], [4.4, 0]],
    yuva: [4.4, 0, 2.4],
  },
  ayakVidasi: {
    alt: [[0, -15], [3.4, -15]],
    dis: [-15, 15, 3.4, 3.95, 1.25],
    ust: [],
    yuva: [3.4, 15, 3],
  },
  // 3 mm arkalık + 19 mm panel; başı arkalığın üstünde kalır
  civi: { profil: [[0, -22], [.75, -20], [.75, 0], [1.9, 0], [1.9, .7], [1.2, 1], [0, 1]] },
  // Raf pimi: 10 mm'si yan panelde, 9 mm'si dışarıda; raf dışarıdaki ucun üstüne oturur
  pim: { profil: [[0, -10], [2.1, -10], [2.5, -9.4], [2.5, 0], [3.4, 0], [3.4, 1], [2.5, 1], [2.5, 8.3], [1.9, 9], [0, 9]] },
  kulp: { profil: [[8, 0], [8, 1.5], [5.6, 3.5], [5, 9], [5.4, 13], [8, 16.5], [13, 18.5], [14.5, 20.5], [14.5, 23], [13.4, 25], [9, 26.2], [0, 26.6]] },
};
export const KILIT = { r: 7.3, boy: 13.5, mesafe: 34 };
export const PIM = { r: 2.5, gomme: 10, cikinti: 9 };
export const CIVI = { boy: 22 };
export const KULP = { cap: 29, cikinti: 26.6 };
// Çanak menteşe. yan: çanak ortasından yan panelin iç yüzüne · kenar: çanak ortasından kapağın kenarına
// (18 mm'lik yan paneli tam örten kapakta) · vida: kol vidasının kapaktan uzaklığı
export const MENTESE = { cap: 35, derin: 11.5, yan: 4.5, kenar: 22.5, vida: 37, boy: 62 };

// Yerine girerken vidalanan boy ve hatve: dönüş açısı bundan hesaplanır
export const VIDALANMA = {
  mil: { l: 11, h: 2.75 },
  vida: { l: 32, h: 3.2 },
  ayakVidasi: { l: 15, h: 1.25 },
  ayak: { l: 15, h: 1.25 },
};

// Panele açılan deliğin kesiti: [derinlik, yarıçap]. Karşı panele giren kavelanın boyu değişir, onun için işlevdir
export const DELIK_KESITI = {
  kavela: boy => [[0, 4.05], [boy + .5, 4.05]],
  mil: [[0, 3.05], [11.5, 3.05]],
  milYolu: [[0, 4.05], [27, 4.05]],            // milin başı karşı panelin kenarından girer
  kilit: [[0, 7.6], [14, 7.6]],
  vidaBasi: [[0, 4.6], [3.4, 2.6], [18, 2.6]],  // 18 mm paneli boydan boya geçer
  vidaUcu: [[0, 2.55], [32.5, 2.55]],
  ayakVidasi: [[0, 4.1], [15.5, 4.1]],
  pim: [[0, 2.6], [10.5, 2.6]],
  mentese: [[0, 17.7], [12, 17.7]],
};

// arkalik: ince arka levha, gövdenin renginde ama desensiz ve biraz açık
export const RENKLER = {
  mese: { ad: 'Meşe', renk: '#dcbb8d', arkalik: '#e9d9bf' },
  beyaz: { ad: 'Beyaz', renk: '#f1f0ec', arkalik: '#efece5' },
  antrasit: { ad: 'Antrasit', renk: '#41464b', arkalik: '#70757a' },
  ceviz: { ad: 'Ceviz', renk: '#7c573b', arkalik: '#a98a70' },
};

// Kutudaki parça listesinin sırası
export const TIP_SIRA = [
  'yan', 'dikme', 'ust', 'alt', 'raf', 'arka', 'arkalik', 'baza', 'kapak', 'ayak', 'minder',
  'kavela', 'mil', 'kilit', 'vida', 'pim', 'mentese', 'kulp', 'civi', 'ayakVidasi', 'alyan', 'tornavida',
];

/* ==================== Sayı yardımcıları ==================== */

export const kis = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const kar = (a, b, t) => a + (b - a) * t;

// Yumuşak başlar, yumuşak biter
export const yum = t => {
  t = kis(t);
  return t * t * t * (t * (6 * t - 15) + 10);
};

// a anında 0, b anında 1
export const gecis = (a, b, t) => {
  t = kis((t - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// Panel yüzeyindeki deliği panelGeo'nun beklediği biçime çevirir. merkez: panelin kurulu hâldeki ortası
export function delikYeri(merkez, nokta, yon, profil, ek = {}) {
  const e = yon.findIndex(v => v !== 0);
  const u = (e + 1) % 3;
  const v = (e + 2) % 3;
  return { e, s: yon[e], u: nokta[u] - merkez[u], v: nokta[v] - merkez[v], profil, ...ek };
}

/* ==================== Dokular ==================== */

const cizilir = typeof document !== 'undefined';

function rastgele(tohum) {
  let t = tohum;
  return () => (t = t * 16807 % 2147483647) / 2147483647;
}

const GUR = (() => {
  const r = rastgele(11);
  return new Float32Array(65536).map(() => r());
})();

// Yumuşak gürültü, 0-1
function gur(x, y) {
  const X = Math.floor(x);
  const Y = Math.floor(y);
  let a = x - X;
  let b = y - Y;
  a = a * a * (3 - 2 * a);
  b = b * b * (3 - 2 * b);
  const i = X & 255;
  const i1 = (X + 1) & 255;
  const j = (Y & 255) << 8;
  const j1 = ((Y + 1) & 255) << 8;
  const p = GUR[j | i];
  const r = GUR[j1 | i];
  const s = p + (GUR[j | i1] - p) * a;
  return s + (r + (GUR[j1 | i1] - r) * a - s) * b;
}

function tuval(w, h) {
  return Object.assign(document.createElement('canvas'), { width: w, height: h });
}

// Teğet kesim ahşap: yıllık halkaların düzlemle kesişimi. acik: en açık renk, fark: halkada ne kadar koyulduğu
const AHSAP = {
  mese: { acik: [230, 199, 156], fark: [66, 76, 80], cizik: '98,62,30', tohum: 1330833023 },   // tohumlar ilk sürümünki: doku aynı kalsın
  ceviz: { acik: [146, 105, 74], fark: [70, 58, 46], cizik: '42,24,14', tohum: 29 },
};

function ahsapTuvali({ acik, fark, cizik, tohum }) {
  const W = 1024;
  const H = 512;
  const r = rastgele(tohum);
  const c = tuval(W, H);
  const x = c.getContext('2d');
  const im = x.createImageData(W, H);
  const d = im.data;
  for (let j = 0; j < H; j++) {
    const v = j / H * 450;
    for (let i = 0; i < W; i++) {
      const u = i / W * 900;
      const cy = 215 + 50 * gur(u / 420, 3);
      const h = 20 + u * .06 + 26 * gur(u / 240, 9);
      const w = Math.hypot(v - cy, h) / 8.5 + .9 * gur(u / 110, v / 16);
      const f = w - Math.floor(w);
      const halka = f < .22 ? 1 - f / .22 : Math.pow((f - .22) / .78, 4) * .5;
      const k = .42 * halka + .34 * gur(u / 70, v / .9) + .16 * gur(u / 22, v * 2.2) + .16 * gur(u / 260, v / 55);
      const o = (j * W + i) * 4;
      d[o] = acik[0] - fark[0] * k;
      d[o + 1] = acik[1] - fark[1] * k;
      d[o + 2] = acik[2] - fark[2] * k;
      d[o + 3] = 255;
    }
  }
  x.putImageData(im, 0, 0);
  for (let i = 0; i < 5200; i++) {
    x.fillStyle = `rgba(${cizik},${.08 + r() * .16})`;
    x.fillRect(r() * W, r() * H, 4 + r() * 16, 1);
  }
  return c;
}

// Bezayağı dokuma: atkı ve çözgü sırayla üstte
function dokumaTuvali() {
  const S = 256;
  const N = 16;
  const h = S / N;
  const r = rastgele(165042394);
  const c = tuval(S, S);
  const x = c.getContext('2d');
  x.fillStyle = '#777';
  x.fillRect(0, 0, S, S);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const yatay = (i + j) % 2 === 0;
      const t = 205 + r() * 45;
      const g = yatay ? x.createLinearGradient(0, j * h, 0, (j + 1) * h) : x.createLinearGradient(i * h, 0, (i + 1) * h, 0);
      g.addColorStop(0, 'rgb(120,120,120)');
      g.addColorStop(.5, `rgb(${t | 0},${t | 0},${t | 0})`);
      g.addColorStop(1, 'rgb(110,110,110)');
      x.fillStyle = g;
      x.fillRect(i * h + (yatay ? 0 : 1), j * h + (yatay ? 1 : 0), yatay ? h : h - 2, yatay ? h - 2 : h);
    }
  }
  return c;
}

/* ==================== three isteyen bölüm ==================== */

const hazirlar = new WeakMap();

// Aynı three için bir kez kurulur: doku çizmek telefonda yavaştır
export function cekirdek(THREE) {
  if (!hazirlar.has(THREE)) hazirlar.set(THREE, kur(THREE));
  return hazirlar.get(THREE);
}

function kur(THREE) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const Y = V(0, 1, 0);
  const I = new THREE.Quaternion();
  const donQ = (x, y, z, a) => new THREE.Quaternion().setFromAxisAngle(V(x, y, z), a);

  /* ---------- Geometri örücü: konum, normal, uv, renk ---------- */
  // Köşe: [x, y, z, nx, ny, nz, u, v, renk]
  class Ag {
    constructor() {
      this.p = [];
      this.n = [];
      this.u = [];
      this.c = [];
      this.m = null;
      this.nm = null;
      this.renk = [1, 1, 1];
    }

    boya(h, k = 1) {
      const c = new THREE.Color(h);
      this.renk = [c.r * k, c.g * k, c.b * k];
      return this;
    }

    // Bundan sonraki köşeler bu yere taşınır; null geri alır
    yer(m) {
      this.m = m;
      this.nm = m ? new THREE.Matrix3().getNormalMatrix(m) : null;
      return this;
    }

    kose(v) {
      const p = V(v[0], v[1], v[2]);
      const n = V(v[3], v[4], v[5]);
      if (this.m) {
        p.applyMatrix4(this.m);
        n.applyMatrix3(this.nm).normalize();
      }
      this.p.push(p.x, p.y, p.z);
      this.n.push(n.x, n.y, n.z);
      this.u.push(v[6] || 0, v[7] || 0);
      this.c.push(...(v[8] || this.renk));
    }

    // Yönü normallere göre kendisi düzeltir
    ucgen(a, b, c) {
      const x1 = b[0] - a[0];
      const y1 = b[1] - a[1];
      const z1 = b[2] - a[2];
      const x2 = c[0] - a[0];
      const y2 = c[1] - a[1];
      const z2 = c[2] - a[2];
      const gx = y1 * z2 - z1 * y2;
      const gy = z1 * x2 - x1 * z2;
      const gz = x1 * y2 - y1 * x2;
      if (gx * gx + gy * gy + gz * gz < 1e-12) return;
      const d = gx * (a[3] + b[3] + c[3]) + gy * (a[4] + b[4] + c[4]) + gz * (a[5] + b[5] + c[5]);
      this.kose(a);
      if (d < 0) {
        this.kose(c);
        this.kose(b);
      } else {
        this.kose(b);
        this.kose(c);
      }
    }

    dort(a, b, c, d) {
      this.ucgen(a, b, c);
      this.ucgen(a, c, d);
    }

    // Eksenlere paralel düz kutu; al ve ust iki karşı köşe
    kutu(al, ust) {
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3;
        const k = (i + 2) % 3;
        for (const s of [0, 1]) {
          const n = [0, 0, 0];
          n[i] = s ? 1 : -1;
          const q = (a, b) => {
            const p = [0, 0, 0];
            p[i] = s ? ust[i] : al[i];
            p[j] = a ? ust[j] : al[j];
            p[k] = b ? ust[k] : al[k];
            return [...p, ...n];
          };
          this.dort(q(0, 0), q(1, 0), q(1, 1), q(0, 1));
        }
      }
      return this;
    }

    // Torna: profil [[r,y]...]; dış yüzde aşağıdan yukarı, delik duvarında yukarıdan aşağı
    torna(pr, seg = 24, koyu = null) {
      for (let i = 0; i < pr.length - 1; i++) {
        const [r0, y0] = pr[i];
        const [r1, y1] = pr[i + 1];
        const dr = r1 - r0;
        const dy = y1 - y0;
        const l = Math.hypot(dr, dy);
        if (!l) continue;
        const nr = dy / l;
        const ny = -dr / l;
        for (let k = 0; k < seg; k++) {
          const f0 = k / seg * 2 * PI;
          const f1 = (k + 1) / seg * 2 * PI;
          const rk = koyu ? this.renk.map(c => c * koyu(k)) : undefined;
          const q = (f, r, y) => [r * Math.cos(f), y, -r * Math.sin(f), nr * Math.cos(f), ny, -nr * Math.sin(f), y / 900 + .1, f * .03 + r / 450, rk];
          this.dort(q(f0, r0, y0), q(f1, r0, y0), q(f1, r1, y1), q(f0, r1, y1));
        }
      }
      return this;
    }

    // Sağ yönlü gerçek vida dişi
    helis(y0, y1, rc, rk, h, seg = 12) {
      const f = (a, y) => {
        let w = y / h - a / (2 * PI);
        w -= Math.floor(w);
        return rc + (rk - rc) * (1 - Math.abs(2 * w - 1)) * kis((y - y0) / (h / 2)) * kis((y1 - y) / (h / 2));
      };
      const n = Math.ceil((y1 - y0) / h * 4);
      const e = h / 14;
      const q = (k, j) => {
        const a = k / seg * 2 * PI;
        const y = y0 + (y1 - y0) * j / n;
        const r = f(a, y);
        const fa = (f(a + .05, y) - f(a - .05, y)) / .1 / r;
        const fy = (f(a, Math.min(y1, y + e)) - f(a, Math.max(y0, y - e))) / (2 * e);
        const c = Math.cos(a);
        const s = Math.sin(a);
        const nx = c + fa * s;
        const nz = -s + fa * c;
        const l = Math.hypot(nx, fy, nz);
        return [r * c, y, -r * s, nx / l, -fy / l, nz / l];
      };
      for (let j = 0; j < n; j++) {
        for (let k = 0; k < seg; k++) this.dort(q(k, j), q(k + 1, j), q(k + 1, j + 1), q(k, j + 1));
      }
      return this;
    }

    // 4 mm alyan yuvası: r yarıçaplı düz yüzün ortasında gerçek oyuk
    yuva(r, y, d) {
      const R = f => 2 / Math.cos((f % (PI / 3)) - PI / 6);
      const c = this.renk;
      const koyu = c.map(v => v * .35);
      const C = Math.cos;
      const S = Math.sin;
      const yukari = [0, 1, 0];
      const u = (q, f, h, n, rk) => [q * C(f), h, -q * S(f), ...n, 0, 0, rk];
      for (let k = 0; k < 24; k++) {
        const f0 = k / 24 * 2 * PI;
        const f1 = (k + 1) / 24 * 2 * PI;
        const m = (Math.floor(k / 4) + .5) * PI / 3;
        const g0 = R(f0 + 1e-6);
        const g1 = R(f1 - 1e-6);
        const ic = [-C(m), 0, S(m)];
        this.dort(u(r, f0, y, yukari, c), u(r, f1, y, yukari, c), u(g1, f1, y, yukari, c), u(g0, f0, y, yukari, c));
        this.dort(u(g0, f0, y, ic, koyu), u(g1, f1, y, ic, koyu), u(g1, f1, y - d, ic, koyu), u(g0, f0, y - d, ic, koyu));
        this.ucgen([0, y - d, 0, 0, 1, 0, 0, 0, koyu], u(g0, f0, y - d, yukari, koyu), u(g1, f1, y - d, yukari, koyu));
      }
      return this;
    }

    geo() {
      const g = new THREE.BufferGeometry();
      const yaz = (ad, dizi, n) => g.setAttribute(ad, new THREE.Float32BufferAttribute(dizi, n));
      yaz('position', this.p, 3);
      yaz('normal', this.n, 3);
      yaz('uv', this.u, 2);
      yaz('color', this.c, 3);
      return g;
    }
  }

  /* ---------- Panel: 1 mm pahlı kutu. Delikler yüzeye gerçekten açılır, duvarı ve dibi vardır ---------- */
  // damar: ağaç damarının ekseni · kayma: her panel dokunun başka yerinden kesilmiş görünsün diye sayı
  function panelGeo(b, delikler, damar, kayma = 0) {
    const a = b.map(v => v / 2);
    const c = 1;
    const g = new Ag();
    const E3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    const SEG = 24;

    for (let i = 0; i < 3; i++) {
      for (const s of [1, -1]) {
        const u = (i + 1) % 3;
        const v = (i + 2) % 3;
        const U1 = a[u] - c;
        const V1 = a[v] - c;
        const n = E3[i].map(k => k * s);
        const dl = delikler.filter(d => d.e === i && (d.s === s || d.tam));
        const dis = [[-U1, -V1], [U1, -V1], [U1, V1], [-U1, V1]].map(p => new THREE.Vector2(...p));
        const ic = dl.map(d => {
          const r = d.s === s ? d.profil[0][1] : d.profil.at(-1)[1];
          return [...Array(SEG)].map((_, k) => new THREE.Vector2(d.u + r * Math.cos(k / SEG * 2 * PI), d.v + r * Math.sin(k / SEG * 2 * PI)));
        });
        const hep = [...dis, ...ic.flat()];
        const yap = q => {
          const p = [0, 0, 0];
          p[i] = s * a[i];
          p[u] = q.x;
          p[v] = q.y;
          return [...p, ...n];
        };
        for (const [x, y, z] of THREE.ShapeUtils.triangulateShape(dis, ic)) g.ucgen(yap(hep[x]), yap(hep[y]), yap(hep[z]));

        for (const d of dl) {
          if (d.s !== s) continue;
          const o = [0, 0, 0];
          o[i] = s * a[i];
          o[u] = d.u;
          o[v] = d.v;
          const X = V(...E3[u]);
          const YY = V(...n);
          const Z = X.clone().cross(YY);
          g.yer(new THREE.Matrix4().makeBasis(X, YY, Z).setPosition(...o)).boya('#ffffff', .55);
          const pr = d.profil.map(([der, r]) => [r, -der]);
          if (!d.tam && !d.acik) pr.push([0, pr.at(-1)[1]]);
          g.torna(pr, SEG).yer(null).boya('#ffffff');
        }
      }
    }

    // Pahlar
    for (let i = 0; i < 3; i++) {
      for (let j = i + 1; j < 3; j++) {
        const k = 3 - i - j;
        for (const si of [1, -1]) {
          for (const sj of [1, -1]) {
            const n = [0, 0, 0];
            n[i] = si * Math.SQRT1_2;
            n[j] = sj * Math.SQRT1_2;
            const q = (x, y, z) => {
              const p = [0, 0, 0];
              p[i] = si * (a[i] - x);
              p[j] = sj * (a[j] - y);
              p[k] = z * (a[k] - c);
              return [...p, ...n];
            };
            g.dort(q(0, c, -1), q(0, c, 1), q(c, 0, 1), q(c, 0, -1));
          }
        }
      }
    }
    for (const x of [1, -1]) {
      for (const y of [1, -1]) {
        for (const z of [1, -1]) {
          const w = 1 / Math.sqrt(3);
          const n = [x * w, y * w, z * w];
          g.ucgen(
            [x * a[0], y * (a[1] - c), z * (a[2] - c), ...n],
            [x * (a[0] - c), y * a[1], z * (a[2] - c), ...n],
            [x * (a[0] - c), y * (a[1] - c), z * a[2], ...n],
          );
        }
      }
    }

    // Ahşap uv: damar yönü boyunca u, dik yönde v (900 × 450 mm = bir doku)
    for (let t = 0; t < g.p.length / 3; t++) {
      const n = [0, 1, 2].map(k => Math.abs(g.n[t * 3 + k]));
      const i = n.indexOf(Math.max(...n));
      let w = damar;
      if (i === damar) {
        const o = [0, 1, 2].filter(k => k !== i);
        w = a[o[0]] > a[o[1]] ? o[0] : o[1];
      }
      const x = 3 - i - w;
      g.u[t * 2] = (g.p[t * 3 + w] + a[w]) / 900 + kayma * .37;
      g.u[t * 2 + 1] = (g.p[t * 3 + x] + (i * 7)) / 450 + .5 + kayma * .21;
    }
    return g.geo();
  }

  // Yumuşak köşeli, ortası hafif şişkin minder
  function minderGeo(b) {
    const h = b.map(v => v / 2);
    const r = 17;
    const g = new Ag();
    const bol = (hv, n) => {
      const k = [0, .12, .32, .62, 1].map(t => -hv + r * t);
      const o = [];
      for (let i = 1; i < n; i++) o.push(kar(-hv + r, hv - r, i / n));
      return [...k, ...o, ...k.map(v => -v).reverse()];
    };
    const Ls = [bol(h[0], 22), bol(h[1], 2), bol(h[2], 10)];
    for (let i = 0; i < 3; i++) {
      for (const s of [1, -1]) {
        const u = (i + 1) % 3;
        const v = (i + 2) % 3;
        const nk = (a, b) => {
          const q = [0, 0, 0];
          q[i] = s * h[i];
          q[u] = a;
          q[v] = b;
          const ic = q.map((t, k) => kis(t, -(h[k] - r), h[k] - r));
          const d = V(q[0] - ic[0], q[1] - ic[1], q[2] - ic[2]).normalize();
          const p = [ic[0] + d.x * r, ic[1] + d.y * r, ic[2] + d.z * r];
          const sis = (1 - (p[0] / h[0]) ** 2) * (1 - (p[2] / h[2]) ** 2);
          if (p[1] > 0) {
            p[1] += 5 * sis * (p[1] / h[1]);
            d.x += 10 * p[0] / h[0] ** 2 * (1 - (p[2] / h[2]) ** 2) * d.y;
            d.z += 10 * p[2] / h[2] ** 2 * (1 - (p[0] / h[0]) ** 2) * d.y;
            d.normalize();
          }
          return [...p, d.x, d.y, d.z, (i === 0 ? p[1] : p[0]) / 48, (i === 2 ? p[1] : p[2]) / 48];
        };
        for (let a = 0; a < Ls[u].length - 1; a++) {
          for (let b = 0; b < Ls[v].length - 1; b++) {
            g.dort(nk(Ls[u][a], Ls[v][b]), nk(Ls[u][a + 1], Ls[v][b]), nk(Ls[u][a + 1], Ls[v][b + 1]), nk(Ls[u][a], Ls[v][b + 1]));
          }
        }
      }
    }
    return g.geo();
  }

  /* ---------- Küçük parçalar ---------- */
  function bagGeo(tip) {
    const s = SEKIL[tip];
    const g = new Ag();
    if (tip === 'kavela') return g.torna(s.ust, 24, k => k % 2 ? .74 : 1).geo();   // yivli yüz
    g.torna(s.alt, 20);
    if (s.dis) g.helis(...s.dis);
    if (s.ust.length) g.torna(s.ust, 20);
    return g.yuva(...s.yuva).geo();
  }

  const tornaGeo = (tip, seg) => new Ag().torna(SEKIL[tip].profil, seg).geo();

  // Yerel +x: ok ve ağız (mil buradan girer) · +y: dışarı. Ağız -135..40°, dar yarık 40..115°, dolu duvar 115..225°.
  // Saat yönünde çeyrek turda milin boynu dar yarığa girer ve baş içeride kilitli kalır.
  function kilitGeo() {
    const g = new Ag();
    const r = KILIT.r;
    const ri = 5.3;
    const C = Math.cos;
    const S = Math.sin;
    g.torna([[0, -4.5], [r, -4.5], [r, -.4], [6.9, 0]], 32).yuva(6.9, 0, 3);
    const yay = (d0, d1, y0, y1) => {
      const n = Math.ceil((d1 - d0) / 12);
      const A = k => (d0 + (d1 - d0) * k / n) * PI / 180;
      const q = (f, R, y, nx, ny, nz) => [R * C(f), y, -R * S(f), nx, ny, nz];
      for (let k = 0; k < n; k++) {
        const a = A(k);
        const b = A(k + 1);
        g.dort(q(a, r, y0, C(a), 0, -S(a)), q(b, r, y0, C(b), 0, -S(b)), q(b, r, y1, C(b), 0, -S(b)), q(a, r, y1, C(a), 0, -S(a)));
        g.dort(q(a, ri, y0, -C(a), 0, S(a)), q(b, ri, y0, -C(b), 0, S(b)), q(b, ri, y1, -C(b), 0, S(b)), q(a, ri, y1, -C(a), 0, S(a)));
        for (const [y, n] of [[y0, -1], [y1, 1]]) g.dort(q(a, ri, y, 0, n, 0), q(b, ri, y, 0, n, 0), q(b, r, y, 0, n, 0), q(a, r, y, 0, n, 0));
      }
      for (const [f, s] of [[A(0), 1], [A(n), -1]]) {
        const nx = s * S(f);
        const nz = s * C(f);
        g.dort(q(f, ri, y0, nx, 0, nz), q(f, r, y0, nx, 0, nz), q(f, r, y1, nx, 0, nz), q(f, ri, y1, nx, 0, nz));
      }
    };
    yay(40, 115, -7, -4.5);
    yay(40, 115, -13.5, -11);
    yay(115, 225, -13.5, -4.5);
    g.boya('#c8321a').ucgen([6.4, .07, 0, 0, 1, 0], [3.3, .07, -2, 0, 1, 0], [3.3, .07, 2, 0, 1, 0]);
    return g.geo();
  }

  function ayakGeo(boy = 60) {
    const govde = [[0, 15.5], [4.1, 15.5], [4.1, 0], [21, 0], [22, 1], [15.5, boy - 3]].reverse().map(p => [p[0], -p[1]]);
    const taban = [[0, -boy], [14.5, -boy], [15.5, 1 - boy], [15.5, 3 - boy]];
    return new Ag().torna(govde, 32).boya('#3a3a38').torna(taban, 32).geo().rotateX(PI);
  }

  // Uç başlangıçta, +y kısa kol 25 mm, +x uzun kol 70 mm
  function alyanGeo() {
    const g = new Ag();
    const yol = [[0, 0, 0, 1], [0, 20, 0, 1]];
    for (let i = 1; i <= 5; i++) {
      const a = i / 5 * PI / 2;
      yol.push([5 - 5 * Math.cos(a), 20 + 5 * Math.sin(a), Math.sin(a), Math.cos(a)]);
    }
    yol.push([70, 25, 1, 0]);
    const q = (i, k, m) => {
      const [x, y, tx, ty] = yol[i];
      const f = k * PI / 3;
      const R = 2.24;
      const w = (p, b) => [ty * p, -tx * p, -b];
      const a = w(R * Math.cos(f), R * Math.sin(f));
      const n = w(Math.cos(m), Math.sin(m));
      return [x + a[0], y + a[1], a[2], ...n];
    };
    for (let i = 0; i < yol.length - 1; i++) {
      for (let k = 0; k < 6; k++) {
        const m = (k + .5) * PI / 3;
        g.dort(q(i, k, m), q(i, k + 1, m), q(i + 1, k + 1, m), q(i + 1, k, m));
      }
    }
    for (const [i, s] of [[0, -1], [yol.length - 1, 1]]) {
      const [x, y, tx, ty] = yol[i];
      const n = [tx * s, ty * s, 0];
      const u = v => [v[0], v[1], v[2], ...n];
      for (let k = 0; k < 6; k++) g.ucgen([x, y, 0, ...n], u(q(i, k, 0)), u(q(i, k + 1, 0)));
    }
    return g.geo();
  }

  // Uç başlangıçta, +y sap. Alyan gibi tutulur ve döner
  function tornavidaGeo() {
    const g = new Ag();
    g.boya('#aeb3b6').torna([[0, 0], [.9, .4], [2.9, 6], [2.9, 62]], 12);
    g.boya('#c2571d').torna([[2.9, 62], [7, 62], [9.5, 66], [9.5, 72], [12.5, 78], [13, 104], [11.5, 122], [7, 128], [0, 129]], 16);
    return g.geo();
  }

  // Kapağa gömülü çanak ve yana vidalanan kol. Yerel +y: kapaktan dolabın içine · +x: yan panele doğru · z: dolabın boyu.
  // yan: çanak ortasından yan panelin iç yüzüne uzaklık; iki kapağın paylaştığı dikmede büyür
  // bolum: kapak açılınca çanak kapakla döner, kol gövdede kalır; o yüzden ayrı ayrı da çizilebilir
  function menteseGeo(yan = MENTESE.yan, bolum = 'hepsi') {
    const g = new Ag();
    if (bolum !== 'kol') menteseCanagi(g);
    if (bolum !== 'canak') menteseKolu(g, yan);
    return g.geo();
  }

  function menteseCanagi(g) {
    const r = MENTESE.cap / 2;
    // Dışı deliğin içinde kalır, ağzı ve içi görünür
    g.torna([[0, -MENTESE.derin], [r, -MENTESE.derin], [r, 0], [r + 1.6, 0], [r + 1.6, 1.2], [r - 2, 1.2]], 28);
    g.boya('#ffffff', .55).torna([[r - 2, 1.2], [r - 2, -8.5], [0, -8.5]], 28);
    for (const s of [-1, 1]) {                                         // iki kulağı ve vidaları
      g.boya('#ffffff').kutu([-6, 0, s > 0 ? r : -r - 12], [6, 1.1, s > 0 ? r + 12 : -r]);
      g.boya('#ffffff', .6).yer(new THREE.Matrix4().makeTranslation(0, 1.1, s * (r + 6))).torna([[3.4, 0], [3.4, .6], [2, 1.4], [0, 1.4]], 10).yer(null);
    }
  }

  // Mafsaldan yan panele uzanan kol ve yan panele vidalanan haç biçimli levha
  function menteseKolu(g, yan) {
    const levha = yan - 3;
    const uca = (x, y, z) => new THREE.Matrix4().makeRotationZ(PI / 2).setPosition(x, y, z);      // ekseni dolabın içine bakan vida
    g.boya('#ffffff').kutu([-8, -7, -8], [3, 5, 8]);
    g.kutu([-7, 5, -5.5], [levha, MENTESE.boy, 5.5]);
    g.kutu([levha, 20, -9], [yan, 54, 9]);
    g.kutu([levha, 31, -27], [yan, 43, 27]);
    g.boya('#ffffff', .6);
    for (const z of [-20, 20]) g.yer(uca(levha, MENTESE.vida, z)).torna([[3.6, 0], [3.6, .8], [2.2, 1.7], [0, 1.7]], 10);
    g.yer(uca(-7, 30, 0)).torna([[2.6, 0], [2.6, .7], [0, .7]], 10);
    g.yer(uca(-7, 50, 0)).torna([[3.2, 0], [3.2, .7], [0, .7]], 10);
    g.yer(null);
  }

  const ORTAK = {
    kavela: bagGeo('kavela'),
    mil: bagGeo('mil'),
    vida: bagGeo('vida'),
    ayakVidasi: bagGeo('ayakVidasi'),
    kilit: kilitGeo(),
    ayak: ayakGeo(),
    alyan: alyanGeo(),
    civi: tornaGeo('civi', 10),
    pim: tornaGeo('pim', 12),
    kulp: tornaGeo('kulp', 28),
    mentese: menteseGeo(),
    tornavida: tornavidaGeo(),
  };

  /* ---------- Malzemeler ---------- */
  function doku(ciz, sar) {
    const t = cizilir ? new THREE.CanvasTexture(ciz()) : new THREE.Texture();
    t.wrapS = sar;
    t.wrapT = sar;
    t.anisotropy = 4;
    t.colorSpace = THREE.SRGBColorSpace;
    t.userData.mimeType = 'image/jpeg';
    return t;
  }

  const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });

  function ahsapMalzemesi(renk) {
    if (!RENKLER[renk]) throw new Error('Bilinmeyen renk: ' + renk);
    if (!AHSAP[renk]) return std({ color: RENKLER[renk].renk, roughness: renk === 'beyaz' ? .5 : .62 });
    const d = doku(() => ahsapTuvali(AHSAP[renk]), THREE.MirroredRepeatWrapping);
    return std({ map: d, bumpMap: d, bumpScale: .35, roughness: .56 });
  }

  let sabit = null;
  function sabitMalzemeler() {
    if (sabit) return sabit;
    const dokuma = doku(dokumaTuvali, THREE.RepeatWrapping);
    sabit = {
      kayin: std({ color: '#e3c596', roughness: .72 }),
      metal: std({ color: '#b4b8bb', metalness: 1, roughness: .4 }),
      cinko: std({ color: '#a3a8ab', metalness: .9, roughness: .5 }),
      siyah: std({ color: '#4a4e52', metalness: .85, roughness: .42 }),
      plastik: std({ color: '#ffffff', roughness: .6 }),
      kumas: std({ color: '#6d8297', map: dokuma, bumpMap: dokuma, bumpScale: 1.1, roughness: .96 }),
    };
    return sabit;
  }

  // Ürünün rengine göre malzemeler. Dokular ilk istendiğinde çizilir
  const renkliler = new Map();
  function malzemeler(renk = 'mese') {
    if (renkliler.has(renk)) return renkliler.get(renk);
    const MAL = { ahsap: ahsapMalzemesi(renk), arkalik: std({ color: RENKLER[renk].arkalik, roughness: .8 }), ...sabitMalzemeler() };
    const ahsaplar = ['yan', 'dikme', 'raf', 'alt', 'arka', 'ust', 'baza', 'kapak', 'ayak'];
    const TIPMAL = {
      ...Object.fromEntries(ahsaplar.map(tip => [tip, MAL.ahsap])),
      arkalik: MAL.arkalik,
      minder: MAL.kumas,
      kavela: MAL.kayin,
      mil: MAL.metal,
      vida: MAL.metal,
      ayakVidasi: MAL.metal,
      civi: MAL.metal,
      pim: MAL.metal,
      kulp: MAL.metal,
      kilit: MAL.cinko,
      mentese: MAL.cinko,
      alyan: MAL.siyah,
      tornavida: MAL.plastik,
    };
    const m = { MAL, TIPMAL };
    renkliler.set(renk, m);
    return m;
  }

  return {
    V, Y, I, donQ, kis, kar, yum, gecis,
    Ag, panelGeo, minderGeo, menteseGeo, ayakGeo, delikYeri, ORTAK,
    malzemeler, RENKLER,
    get MAL() { return malzemeler().MAL; },
    get TIPMAL() { return malzemeler().TIPMAL; },
    SEKIL, KILIT, PIM, MENTESE, KULP, CIVI, VIDALANMA, DELIK_KESITI, TIP_SIRA,
  };
}
