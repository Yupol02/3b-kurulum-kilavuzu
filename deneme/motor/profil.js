// Yuvarlak ürünün fotoğrafından kenar çizgisi. Girdi: ImageData düzeni {data, width, height}. Üç boyut kitaplığı gerekmez.
// boy: ürünün metre olarak yazılan boyu; tabanın fotoğrafta ne kadar kavisli görünebileceğini sınırlar.
// Fotoğraf şartı: düz arka plan, ürünün tamamı karede, telefon ürünün orta hizasında ve yaklaşık 2 metre uzakta (yakınlaştırarak).
const ortanca = d => { const s = [...d].sort((a, b) => a - b); return s[s.length >> 1]; };

export function cikar({ data, width: W, height: H }, { adet = 160, boy: gercek = .3 } = {}) {
  const uyari = [], N = W * H, serit = Math.max(3, Math.round(W * .04)), fark = new Float32Array(N), golge = new Uint8Array(N), hist = new Float64Array(256);
  const yum0 = new Float32Array(N * 3); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let k = 0; k < 3; k++) { let t = 0, n = 0; for (let v = Math.max(0, y - 1); v <= Math.min(H - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(W - 1, x + 1); u++) { t += data[(v * W + u) * 4 + k]; n++; } yum0[(y * W + x) * 3 + k] = t / n; }      // kum azalsın
  // Arka plan her satırın iki ucundan okunur: duvar, masa ve yavaş ışık değişimi böyle ayrılır.
  // Gölge, arka planın aynı renkte daha koyusudur; yalnız işaretlenir, ürünün kendisi de öyle olabilir
  const golgeMi = (p, a, pay) => { let pa = 0, aa = 0, pp = 0; for (let k = 0; k < 3; k++) { pa += p[k] * a[k]; aa += a[k] * a[k]; pp += p[k] * p[k]; } const oran = pa / (aa || 1); return oran > .3 && oran < pay && Math.sqrt(Math.max(0, pp - pa * oran)) < 5 + .04 * Math.sqrt(aa) * oran; };
  for (let y = 0; y < H; y++) {
    const uc = [0, W - serit].map(b => [0, 1, 2].map(k => ortanca(Array.from({ length: serit }, (_, i) => data[(y * W + b + i) * 4 + k]))));
    if (golgeMi(uc[0], uc[1], .85)) uc[0] = uc[1]; else if (golgeMi(uc[1], uc[0], .85)) uc[1] = uc[0];      // gölge karenin kenarına kadar uzanmış
    for (let x = 0; x < W; x++) {
      const f = x / (W - 1), i = y * W + x, a = [0, 1, 2].map(k => uc[0][k] + (uc[1][k] - uc[0][k]) * f), p = [0, 1, 2].map(k => yum0[i * 3 + k]);
      fark[i] = Math.min(255, Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2])); hist[fark[i] | 0]++; golge[i] = golgeMi(p, a, 1) ? 1 : 0;
    }
  }
  // Otsu eşiği, sonra ürünün kenarına yaklaşmak için yarısı
  let top = 0; for (let i = 0; i < 256; i++) top += i * hist[i]; let w = 0, m = 0, en = -1, esik = 0;
  for (let i = 0; i < 256; i++) { w += hist[i]; if (!w || w === N) continue; m += i * hist[i]; const a = m / w, b = (top - m) / (N - w), v = w * (N - w) * (a - b) ** 2; if (v > en) { en = v; esik = i; } } esik = Math.min(20, Math.max(11, esik * .5));      // masaya yakın renkli ürün kaçmasın diye alçak tutulur
  const im = new Int32Array(N), yigin = new Int32Array(N);
  function parca() {                                                  // en büyük bitişik parça ve satır satır iki kenarı
    im.fill(0); let no = 0, buyuk = 0, alan = 0;
    for (let s = 0; s < N; s++) { if (im[s] || fark[s] < esik) continue; no++; let n = 0, a = 0; yigin[n++] = s; im[s] = no; while (n) { const i = yigin[--n], x = i % W; a++; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && !im[j] && fark[j] >= esik) { im[j] = no; yigin[n++] = j; } } if (a > alan) { alan = a; buyuk = no; } }
    if (alan < N * .01) throw new Error('Üründen emin olunamadı: arka planla rengi çok yakın');
    const sol = new Float32Array(H).fill(NaN), sag = new Float32Array(H).fill(NaN), kenar = (s, x, yon) => { const h = Math.min(200, fark[s + Math.min(W - 1, Math.max(0, x + yon * 4))]) / 2; let u = x - yon * 2; for (let i = 0; i < 7; i++, u += yon) { const p = fark[s + u], q = fark[s + u + yon]; if (p < h && q >= h) return u + yon * (h - p) / (q - p); } return x - yon * .5; };      // renk farkının yarıya düştüğü yer, piksel altı
    for (let y = 0; y < H; y++) { let a = -1, b = -1; for (let x = 0; x < W; x++) if (im[y * W + x] === buyuk) { if (a < 0) a = x; b = x; } if (a < 0) continue; const s = y * W; sol[y] = a > 3 ? kenar(s, a, 1) + .5 : a; sag[y] = b < W - 4 ? kenar(s, b, -1) + .5 : b + 1; }
    const gen = y => sag[y] - sol[y] || 0; let enGen = 0; for (let y = 0; y < H; y++) enGen = Math.max(enGen, gen(y)); let ust = 0, alt = H - 1; while (gen(ust) <= enGen * .03) ust++; while (gen(alt) <= enGen * .03) alt--;
    return { sol, sag, ust, alt, enGen, buyuk };
  }
  let p = parca();
  // Gölge silinir; ürünün üst kısmı da arka planın koyusu gibiyse (beyaz duvarda gri vazo) dokunulmaz
  { const sinir = Math.round(p.alt - (p.alt - p.ust) * .35); let g = 0, n = 0; for (let y = p.ust; y < sinir; y++) for (let x = 0; x < W; x++) if (im[y * W + x] === p.buyuk) { n++; g += golge[y * W + x]; } if (g < n * .2) { for (let i = 0; i < N; i++) if (golge[i]) fark[i] = 0; p = parca(); } }
  const { sol, sag, ust, alt, enGen } = p, boy = alt - ust + 1, dolu = d => d.filter(v => v === v);
  if (ust < 2 || alt > H - 3 || Math.min(...dolu(sol)) < 2 || Math.max(...dolu(sag)) > W - 2) uyari.push('Ürün ya da gölgesi karenin kenarına değiyor');
  // Eksen: orta kısımdaki orta noktalardan geçen doğru
  let n = 0, sy = 0, sx = 0, syy = 0, sxy = 0; for (let y = Math.round(ust + boy * .08); y < ust + boy * .8; y++) { const x = (sol[y] + sag[y]) / 2; if (x !== x) continue; n++; sy += y; sx += x; syy += y * y; sxy += x * y; } const egim = (n * sxy - sy * sx) / (n * syy - sy * sy), kes = (sx - egim * sy) / n, eksen = y => kes + egim * y;
  if (Math.abs(egim) > .035) uyari.push('Fotoğraf eğik: ' + (Math.atan(egim) * 180 / Math.PI).toFixed(1) + ' derece');
  const r = []; let yamuk = 0; for (let y = ust; y <= alt; y++) { const a = eksen(y) - sol[y], b = sag[y] - eksen(y); if (a !== a) { r.push(r.at(-1) || 0); continue; } const s = Math.abs(a - b) > enGen * .03; if (s && y < alt - boy * .06) yamuk++; r.push(s ? Math.min(a, b) : (a + b) / 2); }      // bir yana taşan gölge sayılmaz
  if (yamuk > boy * .12) uyari.push('Ürün yuvarlak görünmüyor ya da bir yanında kulp var');
  const suz = r.map((_, i) => ortanca(r.slice(Math.max(0, i - 2), i + 3)));
  // Taban ve ağız düz kesiktir ama fotoğrafta öne doğru yarım elips görünür. Uçtaki satırlara en iyi oturan yarım elipsin ortası gerçek kenardır.
  // Orta hizadan 2 metreden bakışta kavis, yarıçapın boy/4 katıdır (boy metre); iki katından çoğuna izin verilmez, yoksa kâsenin yuvarlak dibi kesik sanılır
  const kavis = al => { const S = Math.min(Math.round(boy * .06), Math.round(enGen * .1), Math.round(2 + .55 * gercek * al(Math.round(boy * .03)))); let iyi = 0, enAz = Infinity; for (let b = 0; b <= S; b++) { const R = al(b); let t = 0; const k = Math.max(b, 3); for (let d = 0; d < k; d++) { const e = b ? R * Math.sqrt(1 - ((b - d - .5) / b) ** 2 || 0) : al(3); t += (al(d) - (d < b ? e : R)) ** 2; } t = Math.sqrt(t / k) / R + b * 1e-5; if (t < enAz) { enAz = t; iyi = b; } } return iyi; };
  const kU = kavis(d => r[d]), kA = kavis(d => r[boy - 1 - d]), Y0 = ust + kU, Y1 = alt - kA, L = Y1 - Y0; for (let d = 0; d < kU + 2; d++) suz[d] = r[Math.max(d, kU)]; for (let d = 0; d < kA + 2; d++) suz[boy - 1 - d] = r[boy - 1 - Math.max(d, kA)];
  const rmax = Math.max(...suz), profil = []; for (let i = 0; i < adet; i++) { const t = i / (adet - 1), y = kU + (1 - t) * L, a = Math.floor(y), f = y - a; profil.push([t, (suz[a] * (1 - f) + (suz[a + 1] ?? suz[a]) * f) / rmax]); }
  const yum = profil.map(([t], i) => { const k = Math.min(2, i, adet - 1 - i), d = profil.slice(i - k, i + k + 1); return [t, d.reduce((s, q) => s + q[1], 0) / d.length]; }), ym = Math.max(...yum.map(q => q[1])); for (const q of yum) q[1] /= ym;
  const renk = [0, 1, 2].map(k => { const d = []; for (let y = Math.round(ust + boy * .25); y < ust + boy * .75; y += 3) { const e = eksen(y), a = r[y - ust] * .6; for (let x = Math.round(e - a); x < e + a; x += 3) d.push(data[(y * W + x) * 4 + k]); } return ortanca(d); });
  return { profil: yum, uyari, renk, kare: { W, H, ust: Y0, alt: Y1, rmax, egim, kes }, oran: 2 * rmax / L };
}
// Fotoğrafı modele giydirir: ön yarı fotoğrafın kendisi, arka yarı onun aynası; kenarda arka plan görünmesin diye biraz içeriden okunur
export const fotoUV = ({ W, H, ust, alt, rmax, egim, kes }) => (x, t) => { const y = alt - t * (alt - ust); return [(kes + egim * y + x * rmax * .965) / W, 1 - y / H]; };
