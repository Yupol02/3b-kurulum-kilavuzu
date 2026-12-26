// Ölçü denemesi için iki model: 200 cm yer şeridi ve gerçek boyda gardırop çerçevesi. Ölçüler metre.
export const SERIT = { boy: 2, en: .12, kalin: .001 };
export const DOLAP = { en: 1.8, boy: 2.1, derin: .6, kiris: .03 };

export function seritSahnesi(THREE) {
  const W = 2048, H = 128, t = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = t.getContext('2d'), k = W / 200;
  x.fillStyle = '#ffd400'; x.fillRect(0, 0, W, H); x.fillStyle = '#d3262b'; x.fillRect(0, 0, k, H); x.fillRect(W - k, 0, k, H); x.fillStyle = '#111';   // ilk ve son santim kırmızı: uçlar uzaktan seçilsin
  for (let cm = 1; cm < 200; cm++) {                                       // uçlarda çizgi yok: kırmızı kenara kadar gitsin
    const b = cm % 10 === 0 ? 62 : cm % 5 === 0 ? 40 : 24, w = cm % 10 === 0 ? 4 : 2;
    x.fillRect(Math.min(W - w, Math.max(0, cm * k - w / 2)), 0, w, b);
  }
  x.font = '700 36px Arial, sans-serif'; x.textBaseline = 'bottom';
  for (let cm = 0; cm <= 200; cm += 10) { if (cm === 190) continue; x.textAlign = cm === 0 ? 'left' : cm === 200 ? 'right' : 'center'; x.fillText(String(cm), cm === 0 ? 16 : cm === 200 ? W - 16 : cm * k, H - 6); }
  const d = new THREE.CanvasTexture(t); d.colorSpace = THREE.SRGBColorSpace;
  const ust = new THREE.MeshStandardMaterial({ name: 'serit', map: d, roughness: .9, metalness: 0 }), yan = new THREE.MeshStandardMaterial({ name: 'kenar', color: '#ffd400', roughness: .9, metalness: 0 });
  const s = new THREE.Scene(); s.name = 'serit';
  const g = new THREE.PlaneGeometry(SERIT.boy, SERIT.en); g.rotateX(-Math.PI / 2); g.translate(0, SERIT.kalin, 0);
  const a = new THREE.BoxGeometry(SERIT.boy, SERIT.kalin, SERIT.en); a.translate(0, SERIT.kalin / 2, 0);
  a.setIndex([...a.index.array].filter((_, i) => Math.floor(i / 6) !== 2)); a.clearGroups();   // üst yüzü yok: yazılı yüzle titreşmesin
  const m1 = new THREE.Mesh(g, ust), m2 = new THREE.Mesh(a, yan); m1.name = 'serit_ust'; m2.name = 'serit_govde'; s.add(m2, m1);
  s.updateMatrixWorld(true); return s;
}

export function dolapSahnesi(THREE) {
  const { en: E, boy: B, derin: D, kiris: k } = DOLAP, s = new THREE.Scene(); s.name = 'dolap';
  const kir = new THREE.MeshStandardMaterial({ name: 'kiris', color: '#1f4e5f', roughness: .6, metalness: 0 });
  const kut = (ad, w, h, d, x, y, z, m = kir) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); const o = new THREE.Mesh(g, m); o.name = ad; s.add(o); };
  for (const x of [-1, 1]) for (const z of [-1, 1]) kut(`dikme_${x > 0 ? 'sag' : 'sol'}_${z > 0 ? 'on' : 'arka'}`, k, B, k, x * (E - k) / 2, B / 2, z * (D - k) / 2);
  for (const y of [0, 1]) for (const z of [-1, 1]) kut(`yatay_${y}_${z > 0 ? 'on' : 'arka'}`, E - 2 * k, k, k, 0, y ? B - k / 2 : k / 2, z * (D - k) / 2);
  for (const y of [0, 1]) for (const x of [-1, 1]) kut(`derin_${y}_${x > 0 ? 'sag' : 'sol'}`, k, k, D - 2 * k, x * (E - k) / 2, y ? B - k / 2 : k / 2, 0);
  const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 512 }), x = c.getContext('2d');
  x.fillStyle = '#fbf9f5'; x.fillRect(0, 0, 1024, 512); x.fillStyle = '#22303a'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '700 150px Arial, sans-serif'; x.fillText('180 × 210 × 60', 512, 200, 960); x.font = '500 76px Arial, sans-serif'; x.fillText('cm · genişlik × yükseklik × derinlik', 512, 360, 940);
  const d = new THREE.CanvasTexture(c); d.colorSpace = THREE.SRGBColorSpace;
  const yazi = new THREE.MeshStandardMaterial({ name: 'levha', map: d, roughness: .9, metalness: 0 });
  const g = new THREE.PlaneGeometry(.9, .45); g.translate(0, 1.35, D / 2 - k / 2); const l = new THREE.Mesh(g, yazi); l.name = 'levha'; s.add(l);
  const arka = new THREE.BoxGeometry(.9, .45, .008); arka.translate(0, 1.35, D / 2 - k / 2 - .005); const l2 = new THREE.Mesh(arka, kir); l2.name = 'levha_arka'; s.add(l2);
  for (const sx of [-1, 1]) kut(`tasiyici_${sx > 0 ? 'sag' : 'sol'}`, (E - .9) / 2 - k, .012, .012, sx * (.45 + ((E - .9) / 2 - k) / 2), 1.35, D / 2 - k / 2);
  s.updateMatrixWorld(true); return s;
}
