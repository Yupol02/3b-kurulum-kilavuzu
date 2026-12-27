// Kurulum filmini sayfada canlı oynatır: dosya üretilmez, satıcı sırayı değiştirince aynı sahne yeni hareketle oynar. Tarayıcıda çalışır.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { filmPlaniyla } from './film.js';
import { parcaSahnesi } from './sahne.js';
import { kurulumBul } from './uretim.js';

const MM = .001;
const GORUS = 26;                                // derece
const BAKIS = { az: .5, el: .42 };               // önden, sağdan ve üstten: önde bekleyen parçalar gövdeyi kapatmasın
const DOLULUK = .9;
const ORNEK = 8;                                 // kadraj, adımın içinden bu kadar ana bakar
const YUMUSAMA = 5;                              // kameranın yeni kadraja kayma hızı, 1/sn
const ARA = .35;                                 // arka arkaya oynarken iki adım arası, sn
const DONME = .006;                              // parmağın bir pikseline düşen dönme, radyan
const SAKLA = 4;                                 // son bakılan sıraların hareketi yeniden hesaplanmasın
const VURGU = '#f2a81d';

const kis = (v, a, b) => Math.min(b, Math.max(a, v));

// tuval: <canvas> · olay({ adim, oynuyor }): adım ya da oynama değişince · azalt: hareket istemeyen, adımın sonunu görür
export function izleyici(tuval, { olay = () => {}, azalt = false } = {}) {
  const cizici = new THREE.WebGLRenderer({ canvas: tuval, antialias: true, alpha: true });
  cizici.toneMapping = THREE.NeutralToneMapping;
  cizici.toneMappingExposure = 1.05;
  cizici.shadowMap.enabled = true;
  const pmrem = new THREE.PMREMGenerator(cizici);
  const ortam = pmrem.fromScene(new RoomEnvironment(), .04);
  pmrem.dispose();

  const sahne = new THREE.Scene();
  sahne.environment = ortam.texture;
  sahne.environmentIntensity = 1;                // panelin gölgede kalan yüzü de seçilsin
  const isik = new THREE.DirectionalLight('#fff3e0', 1.8);
  isik.castShadow = true;
  isik.shadow.mapSize.set(1024, 1024);
  isik.shadow.radius = 4;
  const zemin = new THREE.Mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: '#2a2418', opacity: .22 }));
  zemin.receiveShadow = true;
  zemin.position.y = -.0005;
  sahne.add(isik, isik.target, zemin);
  const kamera = new THREE.PerspectiveCamera(GORUS, 1, .05, 60);

  const hesaplar = new Map();                    // sıra → hareket
  let U = null;
  let parcalar = null;                           // { imza, kok, dugum: Map(ad → grup) }
  let sureler = [];
  let kadrajlar = [];
  let s = 1;
  let t = 0;
  let oynuyor = false;
  let surekli = false;
  let cevrilen = 0;                              // satıcının parmağıyla çevirdiği açı
  let bakis = null;                              // kameranın şimdiki yeri: { hedef, uzak }
  let kare = 0;
  let onceki = 0;
  let isikAdimi = 0;                             // ışığın ayarlandığı adım
  let birakildi = false;

  /* ==================== Ürün ==================== */

  function sahneyeKoy() {
    const imza = U.PARCALAR.map(p => p.id).join();
    if (parcalar?.imza === imza) return;         // yalnız sıra değiştiyse parçalar aynı kalır
    if (parcalar) at(parcalar.kok);
    const kok = parcaSahnesi(THREE, U);
    kok.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
    });
    sahne.add(kok);
    parcalar = { imza, kok, dugum: new Map(kok.children.map(g => [g.name, g])) };
  }

  function at(kok) {
    sahne.remove(kok);
    kok.traverse(o => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      o.material.map?.dispose();
      o.material.dispose();
    });
  }

  // urun: ürün dosyası · anahtar: sırası aynı olan ürün yeniden hesaplanmaz
  function kur(urun, anahtar) {
    U = hesaplar.get(anahtar) || kurulumBul(urun)(THREE, urun, 0);
    hesaplar.delete(anahtar);
    hesaplar.set(anahtar, U);
    if (hesaplar.size > SAKLA) hesaplar.delete(hesaplar.keys().next().value);
    sureler = filmPlaniyla(U, () => [0, ...[...Array(U.BITIS)].map((_, i) => U.PLAN[i + 1].son)]);
    kadrajlar = [];
    isikAdimi = 0;
    vurgula([]);
    sahneyeKoy();
    s = kis(s, 1, U.BITIS);
    t = kis(t, 0, sureler[s]);
    iste();
  }

  const an = (adim, sn) => filmPlaniyla(U, () => U.durus(adim, sn));

  /* ==================== Kadraj ==================== */

  // Adım boyunca görünen her şeyin köşeleri, metre
  function noktalar(adim) {
    if (kadrajlar[adim]) return kadrajlar[adim];
    const l = [];
    for (let i = 0; i <= ORNEK; i++) {
      const D = an(adim, sureler[adim] * i / ORNEK);
      for (const p of U.PARCALAR) {
        const d = D[p.id];
        if (!d || (d.b ?? 1) < .5) continue;
        const h = p.b ? p.b.map(v => v / 2) : null;
        for (let k = 0; k < (h ? 8 : 1); k++) {
          const v = h ? new THREE.Vector3(k & 1 ? h[0] : -h[0], k & 2 ? h[1] : -h[1], k & 4 ? h[2] : -h[2]).applyQuaternion(d.q) : new THREE.Vector3();
          l.push(v.add(d.p).multiplyScalar(MM));
        }
      }
    }
    kadrajlar[adim] = l;
    return l;
  }

  const ekseni = { x: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3() };
  function yonKoy() {
    const az = BAKIS.az + cevrilen;
    kamera.position.set(Math.sin(az) * Math.cos(BAKIS.el), Math.sin(BAKIS.el), Math.cos(az) * Math.cos(BAKIS.el));
    kamera.lookAt(0, 0, 0);
    kamera.updateMatrixWorld(true);
    kamera.matrixWorld.extractBasis(ekseni.x, ekseni.y, ekseni.z);
  }

  // Bütün noktaların sığdığı en yakın yer
  function hedefKadraj(adim) {
    yonKoy();
    const l = noktalar(adim);
    const { x, y, z } = ekseni;
    const ty = Math.tan(GORUS * Math.PI / 360) * DOLULUK;
    const tx = ty * kamera.aspect;
    let sag = -Infinity;
    let sol = -Infinity;
    let ust = -Infinity;
    let alt = -Infinity;
    // Yarı açının düzlemleri: her yanda en dıştaki nokta kadrajı belirler
    for (const p of l) {
      const [a, b, c] = [p.dot(x), p.dot(y), p.dot(z)];
      sag = Math.max(sag, a + c * tx);
      sol = Math.max(sol, -a + c * tx);
      ust = Math.max(ust, b + c * ty);
      alt = Math.max(alt, -b + c * ty);
    }
    const uzak = Math.max((sag + sol) / 2 / tx, (ust + alt) / 2 / ty);
    return { yer: new THREE.Vector3().addScaledVector(x, (sag - sol) / 2).addScaledVector(y, (ust - alt) / 2).addScaledVector(z, uzak) };
  }

  function isikKoy() {
    const kutu = new THREE.Box3().setFromPoints(noktalar(s));
    const orta = kutu.getCenter(new THREE.Vector3());
    const cap = kutu.getSize(new THREE.Vector3()).length() * .6;
    isik.target.position.copy(orta);
    isik.position.copy(orta).add(new THREE.Vector3(-1.2, 2.6, 1.7).setLength(cap * 3));
    Object.assign(isik.shadow.camera, { left: -cap, right: cap, top: cap, bottom: -cap, near: cap * .5, far: cap * 6 });
    isik.shadow.camera.updateProjectionMatrix();
    isik.shadow.normalBias = cap * .006;
  }

  /* ==================== Çizim ==================== */

  function ciz(gecen) {
    const D = an(s, t);
    for (const [ad, g] of parcalar.dugum) {
      const d = D[ad];
      g.visible = !!d && (d.b ?? 1) > .01;
      if (!g.visible) continue;
      g.position.copy(d.p).multiplyScalar(MM);
      g.quaternion.copy(d.q);
      g.scale.setScalar(d.b ?? 1);
    }
    if (isikAdimi !== s) isikKoy();
    isikAdimi = s;
    const { yer } = hedefKadraj(s);
    const hiz = azalt || !bakis ? 1 : 1 - Math.exp(-YUMUSAMA * gecen);
    bakis = bakis ? bakis.lerp(yer, hiz) : yer;
    kamera.position.copy(bakis);
    cizici.render(sahne, kamera);
    return bakis.distanceTo(yer) > .002;
  }

  function dongu(simdi) {
    kare = 0;
    if (birakildi || !U || !tuval.width) return;
    const gecen = Math.min(.05, (simdi - onceki) / 1000 || 0);      // sekme arkadan dönünce film atlamasın
    onceki = simdi;
    if (oynuyor) ilerle(gecen);
    const kayiyor = ciz(gecen);
    if (oynuyor || kayiyor) iste();
  }
  function iste() {
    if (kare || birakildi) return;
    if (!oynuyor) onceki = performance.now();
    kare = requestAnimationFrame(dongu);
  }

  function ilerle(gecen) {
    t += gecen;
    if (t < sureler[s] + (surekli ? ARA : 0)) return;
    if (surekli && s < U.BITIS) {
      s += 1;
      t = 0;
      return bildir();
    }
    t = sureler[s];
    oynuyor = false;
    bildir();
  }
  const bildir = () => olay({ adim: s, oynuyor });

  function boyutla() {
    const { clientWidth: en, clientHeight: boy } = tuval;
    if (!en || !boy) return;
    cizici.setPixelRatio(Math.min(devicePixelRatio, 2));
    cizici.setSize(en, boy, false);
    kamera.aspect = en / boy;
    kamera.updateProjectionMatrix();
    bakis = null;
    iste();
  }
  const gozcu = new ResizeObserver(boyutla);
  gozcu.observe(tuval);

  /* ==================== Parmakla çevirme ==================== */

  let tutulan = null;
  const tut = e => {
    tutulan = { no: e.pointerId, x: e.clientX, yol: 0 };
    tuval.setPointerCapture(e.pointerId);
  };
  const surukle = e => {
    if (tutulan?.no !== e.pointerId) return;
    const dx = e.clientX - tutulan.x;
    tutulan.x = e.clientX;
    tutulan.yol += Math.abs(dx);
    cevrilen -= dx * DONME;
    bakis = null;                                // parmağı gecikmeden izler
    iste();
  };
  const birak = e => {
    const dokundu = tutulan?.no === e.pointerId && tutulan.yol < 6 && e.type === 'pointerup';
    tutulan = null;
    if (dokundu) (oynuyor ? dur : devam)();
  };
  tuval.addEventListener('pointerdown', tut);
  tuval.addEventListener('pointermove', surukle);
  tuval.addEventListener('pointerup', birak);
  tuval.addEventListener('pointercancel', birak);

  /* ==================== Vurgulama ==================== */

  const vurgulu = new Map();                     // malzeme → düz sarısı: ahşabın üstünde de belli olsun
  let boyanan = [];
  function vurgula(idler) {
    for (const [m, mal] of boyanan) m.material = mal;
    boyanan = [];
    for (const id of idler) {
      parcalar?.dugum.get(id)?.traverse(m => {
        if (!m.isMesh) return;
        boyanan.push([m, m.material]);
        if (!vurgulu.has(m.material)) vurgulu.set(m.material, new THREE.MeshStandardMaterial({ color: VURGU, emissive: VURGU, emissiveIntensity: .28, roughness: .8 }));
        m.material = vurgulu.get(m.material);
      });
    }
    if (U) iste();
  }

  /* ==================== Dışarıdan ==================== */

  // hep: sonuna kadar bütün adımlar. Verilmezse yalnız bu adım oynar
  function oyna(adim, { hep = false } = {}) {
    s = kis(adim, 1, U.BITIS);
    surekli = hep;
    oynuyor = !azalt || hep;
    t = oynuyor ? 0 : sureler[s];
    onceki = performance.now();
    bildir();
    iste();
  }
  function dur() {
    oynuyor = false;
    bildir();
  }
  function devam() {
    if (!U) return;
    if (t >= sureler[s] - .01) return oyna(s === U.BITIS ? 1 : s, { hep: surekli });
    oynuyor = true;
    onceki = performance.now();
    bildir();
    iste();
  }
  // Oynatmadan adımın bir anını gösterir. oran: 0 başı, 1 sonu
  function goster(adim, oran = 1) {
    s = kis(adim, 1, U.BITIS);
    t = sureler[s] * oran;
    oynuyor = false;
    bildir();
    iste();
  }

  // Verilen parçaların göründüğü ilk adımın sonunu gösterir ve onları boyar
  function parcalariGoster(idler, adimlar) {
    const gorunur = adim => {
      const D = an(adim, sureler[adim]);
      return idler.every(id => D[id] && (D[id].b ?? 1) > .5);
    };
    goster(adimlar.find(gorunur) || adimlar[0]);
    vurgula(idler);
  }

  function kapat() {
    birakildi = true;
    cancelAnimationFrame(kare);
    gozcu.disconnect();
    if (parcalar) at(parcalar.kok);
    for (const m of vurgulu.values()) m.dispose();
    ortam.dispose();
    isik.dispose();
    cizici.dispose();
    cizici.forceContextLoss();                   // tarayıcı çok sayıda açık çizim alanına izin vermez
  }

  boyutla();
  return { kur, oyna, dur, devam, goster, vurgula, parcalariGoster, kapat, get adim() { return s; }, get oynuyor() { return oynuyor; }, get sonAdim() { return U?.BITIS || 0; } };
}
