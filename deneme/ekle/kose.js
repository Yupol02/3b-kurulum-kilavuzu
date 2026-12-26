// Fotoğrafta ürünün dört köşesi: bulunan yere konur, satıcı parmağıyla düzeltir. Parmağın altı küçük büyüteçte görünür.
import { el } from '../ortak/el.js?v=a557af4c';
import { esle, koseDogruMu } from '../motor/duzle.js';

const ADLAR = ['Sol üst köşe', 'Sağ üst köşe', 'Sağ alt köşe', 'Sol alt köşe'];
const BUYUTEC = 108;
const KARE = [[0, 0], [1, 0], [1, 1], [0, 1]];

function cizgiYolu(koseler, yuvarlak) {
  const nereye = esle(KARE, koseler);
  const noktalar = yuvarlak ? [...Array(48)].map((_, i) => nereye(.5 + .5 * Math.cos(i * Math.PI / 24), .5 + .5 * Math.sin(i * Math.PI / 24))) : koseler;
  return 'M' + noktalar.map(p => p.map(v => v.toFixed(4)).join(' ')).join('L') + 'Z';
}

// tuval: fotoğraf · koseler: 0-1 arasında dört nokta · degisti(koseler): parmak kalkınca
export function koseSecici({ tuval, koseler, yuvarlak = false, degisti }) {
  let k = koseler.map(p => [...p]);
  const oran = tuval.width / tuval.height;
  tuval.className = '';
  const buyutec = el('canvas', { class: 'buyutec', width: BUYUTEC, height: BUYUTEC, hidden: true });
  const kutu = el('div', { class: 'kose', style: `aspect-ratio:${tuval.width}/${tuval.height};width:min(100%,calc(50vh*${oran.toFixed(3)}))` }, tuval);
  kutu.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"><path class="golge" fill-rule="evenodd"/><path class="cizgi"/></svg>');
  const tutacaklar = k.map((_, i) => el('button', { type: 'button', class: 'tutacak', 'aria-label': `${ADLAR[i]}, ok tuşlarıyla kaydırın` }));
  kutu.append(...tutacaklar, buyutec);

  function ciz() {
    const yol = cizgiYolu(k, yuvarlak);
    kutu.querySelector('.golge').setAttribute('d', 'M0 0H1V1H0Z' + yol);
    kutu.querySelector('.cizgi').setAttribute('d', yol);
    tutacaklar.forEach((t, i) => {
      t.style.left = k[i][0] * 100 + '%';
      t.style.top = k[i][1] * 100 + '%';
    });
  }

  function buyut(i) {
    const [x, y] = k[i];
    const alan = tuval.width * .16;
    const c = buyutec.getContext('2d');
    c.fillStyle = '#17251c';
    c.fillRect(0, 0, BUYUTEC, BUYUTEC);
    c.drawImage(tuval, x * tuval.width - alan / 2, y * tuval.height - alan / 2, alan, alan, 0, 0, BUYUTEC, BUYUTEC);
    c.strokeStyle = '#ff2d55';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(BUYUTEC / 2, 34);
    c.lineTo(BUYUTEC / 2, BUYUTEC - 34);
    c.moveTo(34, BUYUTEC / 2);
    c.lineTo(BUYUTEC - 34, BUYUTEC / 2);
    c.stroke();
    buyutec.hidden = false;
    buyutec.classList.toggle('sagda', x < .5);
  }

  function gotur(i, x, y) {
    const yeni = k.map(p => [...p]);
    yeni[i] = [x, y].map(v => Math.min(1, Math.max(0, v)));
    if (koseDogruMu(yeni)) k = yeni;
    ciz();
  }

  tutacaklar.forEach((t, i) => {
    let kayma = null;                            // parmak tutacağın tam ortasına basmaz: ilk dokunuşta köşe zıplamasın
    const konum = e => {
      const r = kutu.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
    };
    t.addEventListener('pointerdown', e => {
      t.setPointerCapture(e.pointerId);
      const [x, y] = konum(e);
      kayma = [k[i][0] - x, k[i][1] - y];
      buyut(i);
    });
    t.addEventListener('pointermove', e => {
      if (!kayma) return;
      const [x, y] = konum(e);
      gotur(i, x + kayma[0], y + kayma[1]);
      buyut(i);
    });
    const birak = () => {
      if (!kayma) return;
      kayma = null;
      buyutec.hidden = true;
      degisti(k);
    };
    t.addEventListener('pointerup', birak);
    t.addEventListener('pointercancel', birak);
    t.addEventListener('keydown', e => {
      const yon = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!yon) return;
      e.preventDefault();
      gotur(i, k[i][0] + yon[0] * .005, k[i][1] + yon[1] * .005);
      degisti(k);
    });
  });
  ciz();
  return kutu;
}
