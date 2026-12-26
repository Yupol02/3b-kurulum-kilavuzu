// Örnek ürün: 30 cm'lik, iki renkli mat vazo ve içine konan zeytin dalları. Kendi tasarımımız, satışta değil.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { yuvarlak, a4, ek, A4 } from './bicim.js';
export const VAZO = { boy: .30, cap: .18, dalli: .70 };
const KESIT = [[0, 4.6], [.03, 5.25], [.1, 6.7], [.2, 8.1], [.3, 8.82], [.38, 9], [.48, 8.72], [.58, 7.85], [.68, 6.45], [.77, 5], [.84, 4.08], [.89, 3.76], [.94, 3.8], [.98, 4.08], [1, 4.3]];
export function vazoProfili(THREE, n = 72) {
  const e = new THREE.CatmullRomCurve3(KESIT.map(([t, r]) => new THREE.Vector3(r, t * 30, 0)), false, 'centripetal').getSpacedPoints(n), enb = Math.max(...e.map(p => p.x));
  return e.map(p => [Math.min(1, Math.max(0, p.y / 30)), p.x / enb]);
}
const zar = t => () => { t = t + 0x6D2B79F5 | 0; let r = Math.imul(t ^ t >>> 15, 1 | t); r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r; return ((r ^ r >>> 14) >>> 0) / 4294967296; };      // her üretimde aynı vazo

function sir(THREE) {                                                    // altı koyu sır, üstü benekli çıplak çamur
  const W = 1024, H = 1024, t = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = t.getContext('2d'), z = zar(7), don = i => i / W * Math.PI * 2;
  x.fillStyle = '#e4d8c3'; x.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 3) { x.fillStyle = `rgba(${z() < .5 ? '120,95,60' : '255,250,238'},${.05 * z()})`; x.fillRect(0, y, W, 2 + 2 * z()); }               // çark izi
  for (let i = 0; i < 2600; i++) { const r = .5 + 1.5 * z() ** 3; x.fillStyle = `rgba(${z() < .8 ? '92,68,44' : '40,34,30'},${.25 + .5 * z()})`; x.beginPath(); x.ellipse(z() * W, z() * H, r, r * (.7 + .6 * z()), z() * 3, 0, 7); x.fill(); }
  const cizgi = i => H * .5 + 13 * Math.sin(don(i) * 2 + .6) + 7 * Math.sin(don(i) * 5 + 2) + 3 * Math.sin(don(i) * 11);                     // başı sonu birleşir
  x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= W; i += 4) x.lineTo(i, cizgi(i)); x.lineTo(W, H); x.closePath(); x.fillStyle = '#23505d'; x.fill(); x.save(); x.clip();
  for (let i = 0; i < 1500; i++) { const r = 2 + 9 * z(); x.fillStyle = `rgba(${z() < .5 ? '18,48,58' : '62,116,128'},${.05 + .07 * z()})`; x.beginPath(); x.ellipse(z() * W, H * .45 + z() * H * .55, r, r * 1.6, 0, 0, 7); x.fill(); } x.restore();
  x.lineWidth = 5; x.strokeStyle = 'rgba(120,84,50,.5)'; x.beginPath(); for (let i = 0; i <= W; i += 4) x.lineTo(i, cizgi(i) - 2); x.stroke();                       // sırın bittiği yerdeki pas
  const d = new THREE.CanvasTexture(t); d.colorSpace = THREE.SRGBColorSpace; d.wrapS = THREE.RepeatWrapping; d.anisotropy = 8; d.userData.mimeType = 'image/jpeg'; return d;
}

function dallar(THREE) {
  const z = zar(41), V = (x, y, w) => new THREE.Vector3(x, y, w), govde = [], ust = [], alt = [], SAYI = 7;
  const yaprak = (kok, yon, yukari, boy) => {                            // iki yüzlü, ortası hafif katlı; arka yüz ayrı renk
    const y = yon.clone().normalize(), s = new THREE.Vector3().crossVectors(y, yukari).normalize(), n = new THREE.Vector3().crossVectors(s, y).normalize(), en = boy * .125, K = [[0, 0], [.2, .75], [.45, 1], [.72, .72], [1, 0]];
    const nokta = (t, yan) => { const k = K.find(q => q[0] === t); return kok.clone().addScaledVector(y, t * boy).addScaledVector(s, yan * k[1] * en).addScaledVector(n, Math.abs(yan) * k[1] * en * .35 - boy * .16 * t * t); };
    const P = K.map(([t]) => [nokta(t, -1), nokta(t, 0), nokta(t, 1)]), on = [], ar = [];
    for (let i = 0; i < 4; i++) for (const j of [0, 1]) { const [a, b, c, d] = [P[i][j], P[i][j + 1], P[i + 1][j], P[i + 1][j + 1]]; for (const u of [[a, b, d], [a, d, c]]) { if (new THREE.Vector3().subVectors(u[1], u[0]).cross(new THREE.Vector3().subVectors(u[2], u[0])).lengthSq() < 1e-16) continue; on.push(...u); ar.push(u[0], u[2], u[1]); } }
    for (const [dizi, hedef] of [[on, ust], [ar, alt]]) { const g = new THREE.BufferGeometry().setFromPoints(dizi); g.computeVertexNormals(); hedef.push(g); }
  };
  const filiz = (egri, kalin, bas, adim, boyu) => {
    govde.push(new THREE.TubeGeometry(egri, 18, kalin, 6)); const uz = egri.getLength();
    for (let d = bas * uz, i = 0; d < uz * .97; d += adim * (.8 + .4 * z()), i++) for (const yan of [-1, 1]) {
      const t = d / uz, p = egri.getPointAt(t), y = egri.getTangentAt(t), dik = new THREE.Vector3().crossVectors(y, Math.abs(y.y) > .9 ? V(1, 0, 0) : V(0, 1, 0)).normalize().applyAxisAngle(y, i * 1.9 + z() * .6), yon = y.clone().multiplyScalar(.75 + .35 * z()).addScaledVector(dik, yan * (.8 + .3 * z()));
      yaprak(p, yon, y.clone().multiplyScalar(-.4).add(V(0, 1, 0)), boyu * (.72 + .45 * z()) * (1 - .35 * t));
    }
    yaprak(egri.getPointAt(1), egri.getTangentAt(1), V(0, 1, .01), boyu * .7);
  };
  for (let i = 0; i < SAYI; i++) {
    const a = i / SAYI * Math.PI * 2 + z() * .5, c = Math.cos(a), s = Math.sin(a), acil = .075 + .15 * z(), tepe = .47 + .19 * ((i * 3) % SAYI) / (SAYI - 1), buk = (z() - .5) * .07;
    const e = new THREE.CatmullRomCurve3([V(-c * .02, .12, -s * .02), V(c * .004, .2, s * .004), V(c * .021, .285, s * .021), V(c * acil * .5 - s * buk, .285 + (tepe - .285) * .5, s * acil * .5 + c * buk), V(c * acil, tepe, s * acil)]);
    filiz(e, .0019, .47, .021, .066);
    if (i % 2 === 0) { const b = e.getPointAt(.66), y = a + (z() < .5 ? 1 : -1) * (.7 + .5 * z()), u = .1 + .05 * z(); filiz(new THREE.QuadraticBezierCurve3(b, b.clone().add(V(Math.cos(y) * u * .5, u * .55, Math.sin(y) * u * .5)), b.clone().add(V(Math.cos(y) * u, u * .8, Math.sin(y) * u))), .0013, .22, .02, .055); }
  }
  const mal = (name, color, roughness) => new THREE.MeshStandardMaterial({ name, color, roughness, metalness: 0 }), g = new THREE.Group();
  for (const [ad, l, m] of [['dal_govde', govde, mal('dal', '#6b5a41', .9)], ['yaprak_ust', ust, mal('yaprak', '#66794f', .72)], ['yaprak_alt', alt, mal('yaprak_alt', '#a3ad92', .85)]]) { const k = new THREE.Mesh(mergeGeometries(l.map(q => { const w = q.index ? q.toNonIndexed() : q; w.deleteAttribute('uv'); return w; })), m); k.name = ad; g.add(k); }
  // Yazılan yükseklik tam tutsun: vazonun ağzının üstü esnetilir
  let en = 0; for (const m of g.children) { m.geometry.computeBoundingBox(); en = Math.max(en, m.geometry.boundingBox.max.y); } const AGIZ = .3, k = (VAZO.dalli - AGIZ) / (en - AGIZ);
  for (const m of g.children) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > AGIZ) p.setY(i, AGIZ + (p.getY(i) - AGIZ) * k); }
  return g;
}

const A4_YERI = [VAZO.cap / 2 + .05 + A4.en / 2, 0, 0];
// ekler 'kapali': Android dosyası, dal ve A4 düğmeyle açılır. dal / kagit: iPhone dosyaları, ek parça baştan yerinde
export function vazoSahnesi(THREE, { ekler = false, dal = false, kagit = false } = {}) {
  const s = new THREE.Scene(), std = o => new THREE.MeshStandardMaterial({ metalness: 0, ...o }); s.name = 'vazo';
  const g = yuvarlak(THREE, vazoProfili(THREE), { ...VAZO, et: .0045, dis: std({ name: 'sir', map: sir(THREE), roughness: .62 }), ic: std({ name: 'camur', color: '#cdbfa8', roughness: .85 }) }); g.name = 'vazo'; s.add(g);
  if (ekler || dal) s.add(ek(dallar(THREE), 'dal', [0, 0, 0], { acik: dal })); if (ekler || kagit) s.add(ek(a4(THREE), 'kiyas_a4', A4_YERI, { acik: kagit }));
  s.updateMatrixWorld(true); return s;
}
