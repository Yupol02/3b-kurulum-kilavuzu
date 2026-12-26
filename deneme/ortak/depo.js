// Telefonda duran listeler: Salonum, hazırlanan sipariş ve proje. Hiçbiri sunucuya gitmez.
import { bosListe, listeOku, listeYaz } from './liste.js?v=a557af4c';

const anahtar = tip => `kurbak.${document.body.dataset.magaza}.${tip}`;

/* Kayıt yasaksa (gizli pencere, dolu bellek) sayfa yine çalışır, yalnız liste kalıcı olmaz. */
let gecici = {};

export function oku(tip) {
  let ham = gecici[tip];
  try {
    ham = localStorage.getItem(anahtar(tip)) ?? ham;
  } catch { /* kayıt kapalı */ }
  const liste = listeOku(ham);
  return liste?.tip === tip ? liste : bosListe(tip);
}

export function yaz(liste) {
  const ham = listeYaz(liste);
  gecici[liste.tip] = ham;
  try {
    localStorage.setItem(anahtar(liste.tip), ham);
  } catch { /* kayıt kapalı */ }
  if (liste.tip === 'liste') dispatchEvent(new Event('kurbak-salon'));
}

export const salonOku = () => oku('liste');
