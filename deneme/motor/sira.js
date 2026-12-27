// Satıcının kurulum sırası: adımı bir yukarı ya da aşağı alır, olmuyorsa nedenini ve yapılabilecek olanı söyler. three gerekmez.
// Adımlar kodlarıyla anılır (a1, a2 …); kod adımın kendisine aittir, yeri değişince değişmez.
import { denetle, kurulurMu } from './denetim.js';
import { govdeSirasi, govdeUrunu } from './sablon-govde.js';

export const EN_COK_CUMLE = 200;                 // satıcının yazdığı cümle; alıcı bunu kurarken okur
export const EN_COK_NOT = 300;
const EN_COK_BIRLIKTE = 3;

const yerineKoy = (dizi, nereden, nereye) => {
  const yeni = [...dizi];
  yeni.splice(nereye, 0, ...yeni.splice(nereden, 1));
  return yeni;
};

// girdi: şablonun girdisi → { kodlar, imza, adimlar(sira), tasi(sira, kod, yon) }
export function siraDefteri(girdi) {
  const urun = govdeUrunu({ kod: 'sira', ad: 'Sıra', girdi });
  const { kodlar, sirala } = govdeSirasi(girdi);
  const kuran = sira => ({ ...urun, adimlar: sirala(sira) });
  // Önerilen sıra kurulmalı ve eldekinden riskli olmamalı
  const olur = (sira, enCokUyari) => {
    const u = kuran(sira);
    return kurulurMu(u) && denetle(u).uyarilar.length <= enCokUyari;
  };

  // Olmayan taşımanın yerine yapılabilecek olan: aynı yönde daha uzağa, yoksa yanındaki adımlarla birlikte
  function cozumBul(sira, i, yon, enCokUyari) {
    const sinir = yon < 0 ? 0 : sira.length - 1;
    for (let yer = i + 2 * yon; yon < 0 ? yer >= sinir : yer <= sinir; yer += yon) {
      const yeni = yerineKoy(sira, i, yer);
      if (olur(yeni, enCokUyari)) return { tur: 'uzak', yer: yer + 1, sira: yeni };
    }
    for (let adet = 2; adet <= EN_COK_BIRLIKTE; adet++) {
      const atlanan = i + adet * yon;            // bu adım, birlikte giden adımların öbür yanına geçer
      if (atlanan < 0 || atlanan >= sira.length) break;
      const yeni = yerineKoy(sira, atlanan, i);
      if (olur(yeni, enCokUyari)) return { tur: 'birlikte', adet, sira: yeni };
    }
    return null;
  }

  return {
    kodlar,
    imza: imzasi(urun.adimlar),
    adimlar: sirala,
    gecerli: sira => ayniKodlar(sira, kodlar) && kurulurMu(kuran(sira)),

    // yon: -1 yukarı, +1 aşağı
    // → { sonuc: 'oldu', sira } · 'riskli': kurulur ama dikkat ister, satıcı isterse sira uygulanır · 'olmaz': kurulamaz
    tasi(sira, kod, yon) {
      const i = sira.indexOf(kod);
      const komsu = sira[i + yon];
      if (i < 0 || !komsu) return null;          // en üstte ya da en altta
      const yeni = yerineKoy(sira, i, i + yon);
      const eski = denetle(kuran(sira)).uyarilar;
      const { hatalar, uyarilar } = denetle(kuran(yeni));
      if (!hatalar.length && uyarilar.length <= eski.length) return { sonuc: 'oldu', sira: yeni };
      const [sorun] = hatalar.length ? hatalar : uyarilar.filter(u => !eski.some(e => e.mesaj === u.mesaj));
      return { sonuc: hatalar.length ? 'olmaz' : 'riskli', sira: yeni, komsu, neden: sorun.mesaj, engel: sorun.engel, cozum: cozumBul(sira, i, yon, eski.length) };
    },
  };
}

const ayniKodlar = (a, b) => Array.isArray(a) && a.length === b.length && [...a].sort().join() === [...b].sort().join();

// Adımların içi aynı mı? Satıcı ölçüyü değiştirince parçalar aynı kaldıysa dizdiği sıra korunur, değilse yeniden başlanır
const imzasi = adimlar => JSON.stringify(adimlar.map(a => [a.durus, a.getir, a.tak, a.bag]));
