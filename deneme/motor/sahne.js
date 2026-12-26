// Telefon görüntüleyicilerinin okuyabildiği sade sahne: metre, köşe rengi yok, kabartma yok, en çok 3 doku.
// Ahşabın rengi ve dokusu ürünün renginden gelir (cekirdek.js, malzemeler)
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
const MM = 0.001;
export const GIZLI_KALAN = new Set(['kavela', 'mil', 'alyan', 'tornavida']);   // kurulu üründe panellerin içinde kalan ya da kaldırılan

export function parcaSahnesi(THREE, U, { yalnizGorunen = false } = {}) {
  const { MAL, TIPMAL, GEO, PARCALAR, durus, BITIS, PLAN } = U;
  // Küçük renk dokusu: her hücre bir renk
  const W = 64, H = 64, HUC = 16, tuval = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = tuval.getContext('2d'), renkler = [];
  const hucre = renk => {                                          // renk: doğrusal [r,g,b]
    const an = renk.map(v => v.toFixed(3)).join(); let i = renkler.indexOf(an);
    if (i < 0) {
      i = renkler.push(an) - 1; if (i >= (W / HUC) * (H / HUC)) throw new Error('Renk dokusu doldu');
      x.fillStyle = '#' + new THREE.Color(...renk).getHexString(); x.fillRect((i % 4) * HUC, Math.floor(i / 4) * HUC, HUC, HUC);
    }
    return [((i % 4) + .5) * HUC / W, 1 - (Math.floor(i / 4) + .5) * HUC / H];
  };
  const palet = new THREE.CanvasTexture(tuval); palet.colorSpace = THREE.SRGBColorSpace;
  const std = o => new THREE.MeshStandardMaterial(o);
  const { map, color, roughness } = MAL.ahsap;
  const YENI = {
    ahsap: std({ name: 'ahsap', map, color, roughness, metalness: 0 }),
    ahsapKoyu: std({ name: 'ahsap_koyu', map, color: color.clone().multiplyScalar(.55), roughness: .7, metalness: 0 }),
    kumas: std({ name: 'kumas', map: MAL.kumas.map, color: MAL.kumas.color, roughness: .96, metalness: 0 }),
    mat: std({ name: 'mat', map: palet, roughness: .75, metalness: 0 }),
    metal: std({ name: 'metal', map: palet, roughness: .4, metalness: 1 }),
    cinko: std({ name: 'cinko', map: palet, roughness: .5, metalness: .9 }),
  };
  const adi = new Map(Object.entries(MAL).map(([k, v]) => [v, k])), KUME = { kayin: 'mat', arkalik: 'mat', plastik: 'mat', metal: 'metal', cinko: 'cinko', siyah: 'metal' };

  const hazir = new Map();                                          // geometri → [{geo, mal}]
  function parcala(geo, mal) {
    if (hazir.has(geo)) return hazir.get(geo);
    const a = geo.index ? geo.toNonIndexed() : geo, C = a.attributes.color, n = C.count, grup = new Map(), ad = adi.get(mal);
    for (let i = 0; i < n; i += 3) {
      const c = [C.getX(i), C.getY(i), C.getZ(i)], beyaz = Math.min(...c) > .98, gri = Math.max(...c) - Math.min(...c) < .01;
      let k, uv = null;
      if (ad === 'kumas') k = 'kumas';
      else if (ad === 'ahsap' && beyaz) k = 'ahsap';
      else if (ad === 'ahsap' && gri && c[0] > .3) k = 'ahsapKoyu';
      else { k = ad === 'ahsap' ? 'mat' : KUME[ad]; uv = hucre([mal.color.r * c[0], mal.color.g * c[1], mal.color.b * c[2]]); }
      if (!grup.has(k)) grup.set(k, { p: [], n: [], u: [] });
      const g = grup.get(k);
      for (let j = i; j < i + 3; j++) {
        g.p.push(a.attributes.position.getX(j), a.attributes.position.getY(j), a.attributes.position.getZ(j));
        g.n.push(a.attributes.normal.getX(j), a.attributes.normal.getY(j), a.attributes.normal.getZ(j));
        g.u.push(...(uv || [a.attributes.uv.getX(j), a.attributes.uv.getY(j)]));
      }
    }
    const cik = [...grup].map(([k, g]) => {
      const G = new THREE.BufferGeometry();
      G.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2));
      const B = mergeVertices(G, 1e-3); B.scale(MM, MM, MM); return { geo: B, mal: YENI[k], ad: k };
    });
    hazir.set(geo, cik); return cik;
  }

  const sahne = new THREE.Scene(); sahne.name = 'urun';
  const D = durus(BITIS, PLAN[BITIS].son);
  for (const p of PARCALAR) {
    if (yalnizGorunen && GIZLI_KALAN.has(p.tip)) continue;
    const g = new THREE.Group(), d = D[p.id]; g.name = p.id; g.userData = { tip: p.tip };
    if (d) { g.position.copy(d.p).multiplyScalar(MM); g.quaternion.copy(d.q); } else g.scale.setScalar(.001);   // dosyanın kendi duruşu: bitmiş ürün
    for (const { geo, mal, ad } of parcala(GEO[p.id], TIPMAL[p.tip])) { const m = new THREE.Mesh(geo, mal); m.name = `${p.id}_${ad}`; g.add(m); }
    sahne.add(g);
  }
  sahne.updateMatrixWorld(true);
  sahne.traverse(o => o.updateMatrix());
  return sahne;
}
