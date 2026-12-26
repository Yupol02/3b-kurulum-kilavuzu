// Ürün resmi: sahneyi küçük bir stüdyoda çeker. Tarayıcıda çalışır.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const KALITE = .86;
let cizici = null;                              // tarayıcı çok sayıda çizim alanı açtırmaz: tek bir tane kurulur ve hep o kullanılır
let ortam = null;

function studyo(en, boy) {
  if (!cizici) {
    cizici = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    cizici.toneMapping = THREE.NeutralToneMapping;
    cizici.toneMappingExposure = 1.05;
    cizici.shadowMap.enabled = true;
    ortam = new THREE.PMREMGenerator(cizici).fromScene(new RoomEnvironment(), .04).texture;
  }
  cizici.setSize(en, boy);
  return cizici;
}

const jpeg = tuval => new Promise(r => tuval.toBlob(r, 'image/jpeg', KALITE));

function golgeli(icerik, hazirla) {
  const k = icerik.clone(true);
  k.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
  });
  hazirla?.(k);
  return k;
}

function kameraKoy(c, hedef, uzak, az, el) {
  c.position.set(
    hedef.x + uzak * Math.sin(az) * Math.cos(el),
    hedef.y + uzak * Math.sin(el),
    hedef.z + uzak * Math.cos(az) * Math.cos(el),
  );
  c.lookAt(hedef);
  c.updateMatrixWorld(true);
}

/* ---------- Elle verilen kadraj: deneme sayfalarının ve film karelerinin resimleri ---------- */

export async function resimCek(icerik, { hedef, uzak, az, el, hazirla, en = 960, boy = 720, yakin = false, arka = '#ece7df', zemin = '#e2d8c8' }) {
  const r = studyo(en, boy);
  const s = new THREE.Scene();
  s.background = new THREE.Color(arka);
  s.environment = ortam;
  s.environmentIntensity = .7;
  s.add(golgeli(icerik, hazirla));

  const G = yakin ? .8 : 2.5;                    // küçük üründe gölge daha sık örneklenir
  const g = new THREE.DirectionalLight('#fff3e0', 2.2);
  g.position.set(-2, 4, 3);
  g.castShadow = true;
  g.shadow.mapSize.set(2048, 2048);
  Object.assign(g.shadow.camera, { left: -G, right: G, top: G, bottom: -G });
  g.shadow.normalBias = yakin ? .003 : .01;
  if (yakin) g.shadow.radius = 5;
  s.add(g);

  const z = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: zemin, roughness: 1 }));
  z.receiveShadow = true;
  z.position.y = -.0005;
  s.add(z);

  const c = new THREE.PerspectiveCamera(30, en / boy, .05, 50);
  kameraKoy(c, new THREE.Vector3(...hedef), uzak, az, el);
  r.render(s, c);
  return jpeg(r.domElement);
}

/* ---------- Vitrin resmi: bütün ürünlerde aynı fon, kadraj kendiliğinden ---------- */

// Ürünün duruşuna göre bakış: yanından ve üstünden açı (radyan)
const BAKIS = {
  mobilya: { az: .5, el: .27 },
  masa: { az: .35, el: .2 },
  duvar: { az: .32, el: .06 },
  yatay: { az: .3, el: .72 },                    // halı: üstünden bakılmazsa ince bir şerit görünür
};
const DOLULUK = .78;                             // ürün karenin en çok bu kadarını kaplar
const URUN_PAS = 15;                             // ürün bu kadar ayrı ışıkla çizilip ortalanır: yumuşak ışık, pürüzsüz kenar
const GOLGE_PAS = 72;                            // yerdeki gölge küçük çizilir, çok daha sık örneklenir
const GOLGE_PIKSEL = 360;
const GOLGE_RENGI = [58, 50, 38];
const FON = [[0, [244, 242, 238]], [.55, [236, 233, 227]], [1, [224, 220, 212]]];      // yukarıdan aşağı, sRGB

function bakisSec(kutu, aile, yer) {
  if (yer === 'duvar') return BAKIS.duvar;
  const b = kutu.getSize(new THREE.Vector3());
  if (b.y < .15 * Math.max(b.x, b.z)) return BAKIS.yatay;
  return aile === 'mobilya' ? BAKIS.mobilya : BAKIS.masa;
}

function butunKoseler(icerik) {
  const l = [];
  icerik.traverse(o => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) l.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld));
  });
  return l;
}

function kadrajla(c, icerik, kutu, { az, el }) {
  const koseler = butunKoseler(icerik);
  const hedef = kutu.getCenter(new THREE.Vector3());
  let uzak = kutu.getSize(new THREE.Vector3()).length() * 2;
  const sag = new THREE.Vector3();
  const yukari = new THREE.Vector3();
  const p = new THREE.Vector3();
  const tan = Math.tan(c.fov * Math.PI / 360);
  for (let i = 0; i < 5; i++) {                  // ortala, uzaklığı ayarla, yeniden bak
    kameraKoy(c, hedef, uzak, az, el);
    const al = [9, 9];
    const ust = [-9, -9];
    for (const k of koseler) {
      p.copy(k).project(c);
      al[0] = Math.min(al[0], p.x);
      al[1] = Math.min(al[1], p.y);
      ust[0] = Math.max(ust[0], p.x);
      ust[1] = Math.max(ust[1], p.y);
    }
    c.matrixWorld.extractBasis(sag, yukari, p);
    hedef.addScaledVector(sag, (al[0] + ust[0]) / 2 * uzak * tan).addScaledVector(yukari, (al[1] + ust[1]) / 2 * uzak * tan);
    uzak *= Math.max(ust[0] - al[0], ust[1] - al[1]) / 2 / DOLULUK;
  }
  hedef.y -= .02 * uzak * tan;                   // gölgeye altta yer kalsın
  kameraKoy(c, hedef, uzak, az, el);
}

// i. ışığın yönü. Beşte üçü sol üstteki geniş pencere, kalanı tavan: ürünün yere değdiği yer koyulaşır
function isikYonu(i, sayi, yer) {
  const a = i * 2.39996;                         // altın açı: örnekler kümelenmez
  const u = Math.sqrt((i + .5) / sayi);
  const x = u * Math.cos(a);
  const z = u * Math.sin(a);
  const tavan = i % 5 >= 3;
  if (yer === 'duvar') return tavan ? new THREE.Vector3(.8 * x, .8 * z, 1) : new THREE.Vector3(-.9 + .6 * x, 1.2 + .6 * z, 1.9);
  return tavan ? new THREE.Vector3(1.5 * x, 1, 1.5 * z) : new THREE.Vector3(-1.1 + .7 * x, 1.75, 1.35 + .7 * z);
}

// keskin: ürünün kendi üstündeki gölge. Yerdeki gölge bulanık örneklenir ve payı yoktur: ürünün dibinde ışık sızmasın
function isikKur(orta, cap, keskin) {
  const isik = new THREE.DirectionalLight('#fff8f0', 2.1);
  const G = cap * .75;
  isik.castShadow = true;
  isik.shadow.mapSize.setScalar(keskin ? 1024 : 512);
  Object.assign(isik.shadow.camera, { left: -G, right: G, top: G, bottom: -G, near: cap * .1, far: cap * 8 });
  isik.shadow.normalBias = keskin ? cap * .0025 : 0;
  isik.shadow.radius = 3;
  isik.target.position.copy(orta);
  return isik;
}

// Aynı sahneyi ışığın yerini değiştirerek çizer, sonuçları toplar → saydamlığı çarpılmış ortalama, 0-255
function ortalama(r, sahne, c, isik, orta, cap, yer, sayi, piksel) {
  const toplam = new Float32Array(piksel * piksel * 4);
  const okuma = document.createElement('canvas');
  okuma.width = piksel;
  okuma.height = piksel;
  const x = okuma.getContext('2d', { willReadFrequently: true });
  r.setSize(piksel, piksel);
  r.setClearColor(0, 0);
  for (let i = 0; i < sayi; i++) {
    isik.position.copy(orta).addScaledVector(isikYonu(i, sayi, yer).normalize(), cap * 4);
    c.setViewOffset(piksel, piksel, (i * .7549) % 1 - .5, (i * .5698) % 1 - .5, piksel, piksel);      // pikselin altında kaydırma: kenar tırtıklanmaz
    r.render(sahne, c);
    x.clearRect(0, 0, piksel, piksel);
    x.drawImage(r.domElement, 0, 0);
    const d = x.getImageData(0, 0, piksel, piksel).data;
    for (let k = 0; k < d.length; k += 4) {
      const a = d[k + 3] / 255 / sayi;
      toplam[k] += d[k] * a;
      toplam[k + 1] += d[k + 1] * a;
      toplam[k + 2] += d[k + 2] * a;
      toplam[k + 3] += d[k + 3] / sayi;
    }
  }
  c.clearViewOffset();
  return toplam;
}

// Ürün çizilmez ama gölgesi düşer: gölge, ürünün altında da sürer
function golgeSahnesi(icerik, kutu, cap, yer) {
  const s = new THREE.Scene();
  const k = icerik.clone(true);
  const gizli = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
  k.traverse(o => { if (o.isMesh) o.material = gizli; });
  const tutan = new THREE.Mesh(new THREE.PlaneGeometry(cap * 16, cap * 16), new THREE.ShadowMaterial({ color: '#000000', opacity: 1 }));
  if (yer === 'duvar') tutan.position.set(0, kutu.min.y, kutu.min.z);
  else {
    tutan.rotation.x = -Math.PI / 2;
    tutan.position.y = kutu.min.y;
  }
  tutan.receiveShadow = true;
  s.add(k, tutan);
  return s;
}

function fonRengi(t) {
  const i = FON.findIndex(([y]) => y >= t) || 1;
  const [y0, a] = FON[i - 1];
  const [y1, b] = FON[i];
  return a.map((v, k) => v + (b[k] - v) * (t - y0) / (y1 - y0));
}

// Küçük gölge resmini büyük karede okur (iki yönde doğrusal ara değer)
function golgeOku(golge, u, v) {
  const n = GOLGE_PIKSEL;
  const x = Math.min(n - 1.001, Math.max(0, u * n - .5));
  const y = Math.min(n - 1.001, Math.max(0, v * n - .5));
  const i = x | 0;
  const j = y | 0;
  const al = (a, b) => golge[(b * n + a) * 4 + 3];
  const ust = al(i, j) + (al(i + 1, j) - al(i, j)) * (x - i);
  const alt = al(i, j + 1) + (al(i + 1, j + 1) - al(i, j + 1)) * (x - i);
  return (ust + (alt - ust) * (y - j)) / 255;
}

// sahne: metre ölçülü ürün · yer: zemin, masa, duvar
export async function vitrinResmi(sahne, { aile = 'basit', yer = 'zemin', piksel = 1000 } = {}) {
  const r = studyo(piksel, piksel);
  const icerik = golgeli(sahne);
  const s = new THREE.Scene();
  s.environment = ortam;
  s.environmentIntensity = .62;
  s.add(icerik);
  s.updateMatrixWorld(true);
  const kutu = new THREE.Box3().setFromObject(icerik);
  const orta = kutu.getCenter(new THREE.Vector3());
  const cap = kutu.getSize(new THREE.Vector3()).length();
  const c = new THREE.PerspectiveCamera(24, 1, .02, 200);
  kadrajla(c, icerik, kutu, bakisSec(kutu, aile, yer));

  const pencere = isikKur(orta, cap, true);
  s.add(pencere, pencere.target);
  const urun = ortalama(r, s, c, pencere, orta, cap, yer, URUN_PAS, piksel);
  const g = golgeSahnesi(icerik, kutu, cap, yer);
  const yumusak = isikKur(orta, cap, false);
  g.add(yumusak, yumusak.target);
  const golge = ortalama(r, g, c, yumusak, orta, cap, yer, GOLGE_PAS, GOLGE_PIKSEL);
  pencere.dispose();
  yumusak.dispose();

  const t = document.createElement('canvas');
  t.width = piksel;
  t.height = piksel;
  const x = t.getContext('2d');
  const son = x.createImageData(piksel, piksel);
  let q = 9;
  for (let j = 0; j < piksel; j++) {
    const fon = fonRengi(j / (piksel - 1));
    for (let i = 0; i < piksel; i++) {
      const k = (j * piksel + i) * 4;
      const koyu = .62 * golgeOku(golge, (i + .5) / piksel, (j + .5) / piksel);
      const acik = 1 - urun[k + 3] / 255;
      q = q * 1103515245 + 12345 & 0x7fffffff;   // çok hafif kum: düz fonda renk basamağı görünmesin
      const kum = (q >> 16) % 100 / 100;
      for (let e = 0; e < 3; e++) son.data[k + e] = urun[k + e] + acik * (fon[e] + (GOLGE_RENGI[e] - fon[e]) * koyu) + kum;
      son.data[k + 3] = 255;
    }
  }
  x.putImageData(son, 0, 0);
  return jpeg(t);
}
