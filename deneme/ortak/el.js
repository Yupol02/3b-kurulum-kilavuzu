// Sayfada eleman kurma: el('button', { class: 'ana', onclick }, 'Gönder')
export function el(etiket, ozellik = {}, ...cocuklar) {
  const e = document.createElement(etiket);
  for (const [k, v] of Object.entries(ozellik)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  e.append(...cocuklar.flat(Infinity).filter(c => c !== null && c !== undefined && c !== false));
  return e;
}
