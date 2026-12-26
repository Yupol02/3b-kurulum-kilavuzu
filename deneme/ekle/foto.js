// Fotoğraf seçme ve okuma. Fotoğraf küçültülüp yeniden yazılır: konum bilgisi silinir, telefondan çıkmaz.
import { el } from '../ortak/el.js?v=a557af4c';
import { fotoOku } from '../motor/foto.js';

export const jpeg = (tuval, kalite = .88) => new Promise(r => tuval.toBlob(r, 'image/jpeg', kalite));
export const veriAdresi = blob => new Promise((tamam, ret) => {
  const o = new FileReader();
  o.onload = () => tamam(o.result);
  o.onerror = () => ret(new Error('Fotoğraf okunamadı.'));
  o.readAsDataURL(blob);
});

export async function fotoAl(dosya) {
  try {
    return await fotoOku(dosya);
  } catch {
    throw new Error('Bu fotoğraf açılamadı. Başka bir fotoğraf seçin ya da ekran görüntüsünü alıp onu seçin.');
  }
}

// Düğme gibi görünen dosya seçici: telefon hem kamerayı hem galeriyi sorar
export function fotoSec({ yazi, sinif = '', coklu = false, secildi }) {
  const giris = el('input', { type: 'file', accept: 'image/*', multiple: coklu, 'aria-label': yazi, onchange: () => {
    const d = [...giris.files];
    giris.value = '';
    if (d.length) secildi(coklu ? d : d[0]);
  } });
  return el('label', { class: 'foto-sec ' + sinif }, giris, el('span', {}, yazi));
}

export function kucult(tuval, enUzun) {
  const oran = Math.min(1, enUzun / Math.max(tuval.width, tuval.height));
  const t = el('canvas', { width: Math.round(tuval.width * oran), height: Math.round(tuval.height * oran) });
  t.getContext('2d', { willReadFrequently: true }).drawImage(tuval, 0, 0, t.width, t.height);
  return t;
}
export const noktalar = tuval => tuval.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, tuval.width, tuval.height);
