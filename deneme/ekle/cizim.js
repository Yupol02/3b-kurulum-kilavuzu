// Mobilyanın yazdıkça değişen çizimi: şablonun hesapladığı paneller, önden ve hafif sağ üstten. three beklenmez, anında çizilir.
import { RENKLER } from '../motor/cekirdek.js';
import { cm } from '../motor/urun.js';

const KACIS = { x: .4, y: .25 };                 // derinliğin 1 mm'si sağa ve yukarı bu kadar kayar
const SIRA = ['arkalik', 'baza', 'alt', 'yan-sol', 'ic', 'yan-sag', 'ust', 'kapak'];      // arkadan öne

function ton(hex, k) {
  const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  return '#' + v.map(c => Math.round(k > 1 ? c + (255 - c) * (k - 1) : c * k).toString(16).padStart(2, '0')).join('');
}

const kenarlar = p => ({ x0: p.c[0] - p.b[0] / 2, x1: p.c[0] + p.b[0] / 2, y0: p.c[1] - p.b[1] / 2, y1: p.c[1] + p.b[1] / 2, z0: p.c[2] - p.b[2] / 2, z1: p.c[2] + p.b[2] / 2 });

function sirasi(p) {
  if (p.rol === 'yan') return SIRA.indexOf(p.c[0] < 0 ? 'yan-sol' : 'yan-sag');
  if (p.rol === 'raf' || p.rol === 'dikme') return SIRA.indexOf('ic');
  return SIRA.indexOf(p.rol);
}
// Aynı katta soldan sağa, sonra aşağıdan yukarı
const arkadanOne = (a, b) => sirasi(a) - sirasi(b) || (a.c[0] + a.b[0] / 2) - (b.c[0] + b.b[0] / 2) || a.c[1] - b.c[1];

// Bölmelerin iç sınırları: yan ve dikme panellerinin arası
export function bolmeler(parcalar) {
  const dik = parcalar.filter(p => p.rol === 'yan' || p.rol === 'dikme').map(kenarlar).sort((a, b) => a.x0 - b.x0);
  const alt = kenarlar(parcalar.find(p => p.rol === 'alt')).y1;
  const ust = kenarlar(parcalar.find(p => p.rol === 'ust')).y0;
  return dik.slice(1).map((d, i) => ({ x0: dik[i].x1, x1: d.x0, y0: alt, y1: ust }));
}

// urun: { parcalar, baglar } · secili: bölme sırası ya da null · dokunulur: bölmeler düğme olur · olculu: ölçü çizgileri
export function govdeCiz({ parcalar, baglar }, { en, boy, derin, renk = 'mese' }, { secili = null, dokunulur = false, olculu = true, enCok = 250 } = {}) {
  const W = 360;
  const pay = olculu ? { sol: 54, sag: 44, ust: 6, alt: 30 } : { sol: 4, sag: 4, ust: 4, alt: 4 };
  const olcek = Math.min((W - pay.sol - pay.sag) / (en + derin * KACIS.x), (enCok - pay.ust - pay.alt) / (boy + derin * KACIS.y));
  const H = Math.round((boy + derin * KACIS.y) * olcek + pay.ust + pay.alt);
  const bos = (W - pay.sol - pay.sag - (en + derin * KACIS.x) * olcek) / 2;
  const nokta = (x, y, z) => {
    const geri = derin / 2 - z;
    return [pay.sol + bos + (x + en / 2 + geri * KACIS.x) * olcek, H - pay.alt - (y + geri * KACIS.y) * olcek].map(v => v.toFixed(1)).join(',');
  };
  const { renk: ana, arkalik } = RENKLER[renk] || RENKLER.mese;
  const yuz = (noktalar, dolgu, ek = '') => `<polygon points="${noktalar.join(' ')}" fill="${dolgu}"${ek}/>`;

  // Bir panelin görünen üç yüzü: üst, sağ, ön
  const panel = p => {
    const k = kenarlar(p);
    if (p.rol === 'arkalik') return yuz([nokta(k.x0, k.y0, k.z1), nokta(k.x1, k.y0, k.z1), nokta(k.x1, k.y1, k.z1), nokta(k.x0, k.y1, k.z1)], ton(arkalik, .84), ' stroke="none"');
    const icerde = p.rol === 'raf' || p.rol === 'alt';
    return yuz([nokta(k.x0, k.y1, k.z1), nokta(k.x1, k.y1, k.z1), nokta(k.x1, k.y1, k.z0), nokta(k.x0, k.y1, k.z0)], ton(ana, icerde ? .88 : 1.22))
      + yuz([nokta(k.x1, k.y0, k.z1), nokta(k.x1, k.y1, k.z1), nokta(k.x1, k.y1, k.z0), nokta(k.x1, k.y0, k.z0)], ton(ana, .76))
      + yuz([nokta(k.x0, k.y0, k.z1), nokta(k.x1, k.y0, k.z1), nokta(k.x1, k.y1, k.z1), nokta(k.x0, k.y1, k.z1)], ton(ana, p.rol === 'kapak' ? 1.08 : 1));
  };
  const gozler = bolmeler(parcalar);
  const seciliKapak = p => p.rol === 'kapak' && secili !== null && gozler[secili] && p.c[0] > gozler[secili].x0 && p.c[0] < gozler[secili].x1;

  const ayak = b => {
    const [x, , z] = b.n;
    return yuz([nokta(x - 14, 0, z), nokta(x + 14, 0, z), nokta(x + 19, b.boy, z), nokta(x - 19, b.boy, z)], ton(ana, .62));
  };
  const ayaklar = baglar.filter(b => b.tip === 'ayak').sort((a, b) => a.n[2] - b.n[2]).map(ayak).join('');
  const govde = [...parcalar].filter(p => p.rol !== 'minder').sort(arkadanOne).map(p => (seciliKapak(p) ? `<g opacity=".3">${panel(p)}</g>` : panel(p))).join('');
  const kulplar = baglar.filter(b => b.tip === 'kulp').map(b => {
    const [x, y] = nokta(b.n[0], b.n[1], b.n[2]).split(',');
    return `<circle cx="${x}" cy="${y}" r="${Math.max(1.6, 13 * olcek).toFixed(1)}" fill="#2c3230" stroke="none"/>`;
  }).join('');

  const goz = (g, i) => {
    const kose = [nokta(g.x0, g.y0, derin / 2), nokta(g.x1, g.y0, derin / 2), nokta(g.x1, g.y1, derin / 2), nokta(g.x0, g.y1, derin / 2)];
    return `<polygon class="goz" points="${kose.join(' ')}" role="button" tabindex="0" data-goz="${i}" data-odak="goz-${i}" aria-pressed="${i === secili}" aria-label="${i + 1}. bölme"/>`;
  };

  const cizgi = (a, b) => `<line x1="${a.split(',')[0]}" y1="${a.split(',')[1]}" x2="${b.split(',')[0]}" y2="${b.split(',')[1]}"/>`;
  const kaydir = (n, dx, dy) => n.split(',').map((v, i) => (Number(v) + [dx, dy][i]).toFixed(1)).join(',');
  const yaz = (a, b, dx, dy, metin, yer) => {
    const [x, y] = [0, 1].map(i => (Number(a.split(',')[i]) + Number(b.split(',')[i])) / 2 + [dx, dy][i]);
    return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${yer}">${metin}</text>`;
  };
  let olculer = '';
  if (olculu) {
    const on = derin / 2;
    const e = [kaydir(nokta(-en / 2, 0, on), 0, 9), kaydir(nokta(en / 2, 0, on), 0, 9)];
    const b = [kaydir(nokta(-en / 2, 0, on), -9, 0), kaydir(nokta(-en / 2, boy, on), -9, 0)];
    const d = [kaydir(nokta(en / 2, 0, on), 9, 3), kaydir(nokta(en / 2, 0, -on), 9, 3)];
    olculer = `<g class="olculer">${[e, b, d].map(([p, q]) => cizgi(p, q)).join('')}${yaz(...e, 0, 16, cm(en), 'middle')}${yaz(...b, -7, 5, cm(boy), 'end')}${yaz(...d, 7, 10, cm(derin), 'start')}</g>`;
  }
  const cizgiRengi = ton(ana, .5);
  return `<svg class="cizim" viewBox="0 0 ${W} ${H}" role="${dokunulur ? 'group' : 'img'}" aria-label="Ürünün çizimi, ${cm(en)} × ${cm(boy)} × ${cm(derin)} cm"><g stroke="${cizgiRengi}" stroke-width=".7" stroke-linejoin="round">${ayaklar}${govde}${kulplar}</g>${dokunulur ? gozler.map(goz).join('') : ''}${olculer}</svg>`;
}
