// Satıcının fotoğrafı: okunur, küçültülür, yuvarlak üründe kenar çizgisi bulunur. Tarayıcıda çalışır, fotoğraf telefondan çıkmaz.
import { cikar } from './profil.js';

const EN_BUYUK = 1600;                         // piksel; ürün dosyası telefonda ağırlaşmasın

// kaynak: dosya (Blob), "data:" adresi, sayfa adresi ya da hazır tuval → tuval
export async function fotoOku(kaynak) {
  if (kaynak instanceof HTMLCanvasElement) return kaynak;
  const dosya = typeof kaynak === 'string' ? await (await fetch(kaynak)).blob() : kaynak;
  const b = await createImageBitmap(dosya);
  const oran = Math.min(1, EN_BUYUK / Math.max(b.width, b.height));
  const t = document.createElement('canvas');
  t.width = Math.round(b.width * oran);
  t.height = Math.round(b.height * oran);
  t.getContext('2d', { willReadFrequently: true }).drawImage(b, 0, 0, t.width, t.height);
  b.close();
  return t;
}

// Ürünün fotoğraftaki kenarı. boy: ürünün yazılan boyu, mm
export function kenarBul(tuval, boy) {
  const veri = tuval.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, tuval.width, tuval.height);
  return cikar(veri, { boy: boy / 1000 });
}

// Bulunan kenar fotoğrafın üstünde: satıcı doğru bulunup bulunmadığını gözüyle görür
export function kenarCiz(tuval, { profil, kare }) {
  const t = document.createElement('canvas');
  t.width = tuval.width;
  t.height = tuval.height;
  const x = t.getContext('2d');
  x.drawImage(tuval, 0, 0);
  x.strokeStyle = '#ff2d55';
  x.lineWidth = Math.max(2, t.width / 400);
  for (const yan of [-1, 1]) {
    x.beginPath();
    profil.forEach(([q, w], i) => {
      const y = kare.alt - q * (kare.alt - kare.ust);
      const u = kare.kes + kare.egim * y + yan * w * kare.rmax;
      if (i) x.lineTo(u, y);
      else x.moveTo(u, y);
    });
    x.stroke();
  }
  return t;
}

const PAY = .06;                               // yazılan ölçü fotoğraftan bu kadar ayrılırsa uyarılır

// Yazılan ölçü fotoğrafla uyuşuyor mu? Ölçüler mm girer, rapor cm çıkar
export function fotoRaporu(sekil, { boy, cap }) {
  const r = sekil.profil;
  const yazilan = cap / boy;
  const cm = pay => +(pay * cap / 10).toFixed(1);
  const rapor = {
    uyari: [...sekil.uyari],
    fotodakiOran: +sekil.oran.toFixed(3),
    yazilanOran: +yazilan.toFixed(3),
    taban: cm(r[2][1]),
    agiz: cm(r.at(-3)[1]),
    enDar: cm(Math.min(...r.slice(8, -8).map(p => p[1]))),
  };
  if (Math.abs(sekil.oran / yazilan - 1) > PAY) {
    rapor.uyari.push(`Yazılan ölçü fotoğrafla uyuşmuyor: fotoğrafta çap boyun ${rapor.fotodakiOran} katı, yazılanda ${rapor.yazilanOran}`);
  }
  return rapor;
}
