// Satıcının ürünleri yalnız bu telefonda durur (IndexedDB: fotoğraf da sığar). Kayıt kapalıysa sayfa yine çalışır, kapanınca unutur.
const DEPO = 'taslaklar';
const bellek = new Map();

const ac = new Promise(tamam => {
  try {
    const istek = indexedDB.open('kurbak-ekle', 1);
    istek.onupgradeneeded = () => istek.result.createObjectStore(DEPO, { keyPath: 'no' });
    istek.onsuccess = () => tamam(istek.result);
    istek.onerror = () => tamam(null);
  } catch {
    tamam(null);
  }
});

// is: depoya bir istek yollar. Olmazsa null döner, bellekteki kopya kullanılır
async function sor(kip, is) {
  const db = await ac;
  if (!db) return null;
  return new Promise(tamam => {
    try {
      const istek = is(db.transaction(DEPO, kip).objectStore(DEPO));
      istek.onsuccess = () => tamam(istek.result ?? true);
      istek.onerror = () => tamam(null);
    } catch {
      tamam(null);
    }
  });
}

export async function hepsi() {
  const kayitli = await sor('readonly', d => d.getAll());
  const birlesik = new Map([...(Array.isArray(kayitli) ? kayitli : []), ...bellek.values()].map(t => [t.no, t]));
  return [...birlesik.values()].sort((a, b) => b.degisti - a.degisti);
}

export async function al(no) {
  if (bellek.has(no)) return bellek.get(no);
  const t = await sor('readonly', d => d.get(no));
  return t && t !== true ? t : null;
}

export async function koy(taslak) {
  taslak.degisti = Date.now();
  bellek.set(taslak.no, taslak);
  await sor('readwrite', d => d.put(taslak));
}

export async function sil(no) {
  bellek.delete(no);
  await sor('readwrite', d => d.delete(no));
}

let soruldu = false;
export async function yeni(alanlar) {
  if (!soruldu) navigator.storage?.persist?.().catch(() => {});      // tarayıcı yer açarken bu kaydı silmesin
  soruldu = true;
  const taslak = { no: Math.max(0, ...(await hepsi()).map(t => t.no)) + 1, ad: '', gonderildi: null, onay: null, ...alanlar };
  await koy(taslak);
  return taslak;
}
