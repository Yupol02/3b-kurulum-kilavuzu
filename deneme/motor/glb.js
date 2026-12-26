// Android dosyasını küçültür: birbirinin aynı veriler bir kez yazılır. Kurulumda parçaların çoğu bir adım boyunca kıpırdamaz,
// three her birine ayrı kayıt açar; yüz elli parçalı dolapta dosyanın yarısı bu tekrardır. Hareketin kendisi değişmez.
const DORT = n => Math.ceil(n / 4) * 4;          // glb'de her bölüm 4 baytın katında başlar
const BASLIK = 12;
const BOLUM = 8;

function ac(veri) {
  const g = new DataView(veri);
  const boy = g.getUint32(BASLIK, true);
  const bas = BASLIK + BOLUM;
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(veri, bas, boy)));
  return { json, ikili: new Uint8Array(veri, bas + boy + BOLUM) };
}

function kapat(json, parcalar) {
  const yazi = new TextEncoder().encode(JSON.stringify(json));
  const jsonBoyu = DORT(yazi.length);
  const ikiliBoyu = parcalar.reduce((t, p) => t + DORT(p.length), 0);
  const veri = new ArrayBuffer(BASLIK + 2 * BOLUM + jsonBoyu + ikiliBoyu);
  const g = new DataView(veri);
  const bayt = new Uint8Array(veri);
  const baslik = [0x46546c67, 2, veri.byteLength, jsonBoyu, 0x4e4f534a];
  baslik.forEach((v, i) => g.setUint32(i * 4, v, true));
  bayt.fill(32, BASLIK + BOLUM, BASLIK + BOLUM + jsonBoyu);
  bayt.set(yazi, BASLIK + BOLUM);
  let o = BASLIK + BOLUM + jsonBoyu;
  g.setUint32(o, ikiliBoyu, true);
  g.setUint32(o + 4, 0x004e4942, true);
  o += BOLUM;
  for (const p of parcalar) {
    bayt.set(p, o);
    o += DORT(p.length);
  }
  return veri;
}

// Aynı içeriği bir kez tutar → { sirasi(anahtar, deger), liste }
function tekler() {
  const yer = new Map();
  const liste = [];
  const sirasi = (anahtar, deger) => {
    if (!yer.has(anahtar)) yer.set(anahtar, liste.push(deger) - 1);
    return yer.get(anahtar);
  };
  return { sirasi, liste };
}

const icerik = bayt => {
  let s = '';
  for (let i = 0; i < bayt.length; i += 4096) s += String.fromCharCode(...bayt.subarray(i, i + 4096));
  return s;
};

export function glbKucult(kaynak) {
  const { json, ikili } = ac(kaynak);
  const bolumler = tekler();                     // bufferView
  const diziler = tekler();                      // accessor

  const yeniBolum = i => {
    const { byteOffset = 0, byteLength, ...kalan } = json.bufferViews[i];
    const bayt = ikili.subarray(byteOffset, byteOffset + byteLength);
    return bolumler.sirasi(JSON.stringify(kalan) + icerik(bayt), { kalan, bayt });
  };
  const yeniDizi = i => {
    const dizi = { ...json.accessors[i], bufferView: yeniBolum(json.accessors[i].bufferView) };
    return diziler.sirasi(JSON.stringify(dizi), dizi);
  };

  for (const a of json.animations || []) {
    const ornekler = tekler();
    const yeni = a.samplers.map(s => {
      const o = { ...s, input: yeniDizi(s.input), output: yeniDizi(s.output) };
      return ornekler.sirasi(JSON.stringify(o), o);
    });
    for (const k of a.channels) k.sampler = yeni[k.sampler];
    a.samplers = ornekler.liste;
  }
  for (const m of json.meshes || []) {
    for (const p of m.primitives) {
      for (const ad in p.attributes) p.attributes[ad] = yeniDizi(p.attributes[ad]);
      if (p.indices !== undefined) p.indices = yeniDizi(p.indices);
    }
  }
  for (const r of json.images || []) if (r.bufferView !== undefined) r.bufferView = yeniBolum(r.bufferView);

  let o = 0;
  json.accessors = diziler.liste;
  json.bufferViews = bolumler.liste.map(({ kalan, bayt }) => {
    const b = { ...kalan, byteOffset: o, byteLength: bayt.length };
    o += DORT(bayt.length);
    return b;
  });
  json.buffers = [{ byteLength: o }];
  return kapat(json, bolumler.liste.map(b => b.bayt));
}
