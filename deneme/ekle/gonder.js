// "Gönder": telefonun paylaşım penceresi, yoksa dosya iner. Kime gideceğini satıcı seçer; sayfa hiçbir yere kendiliğinden bir şey yollamaz.
import { el } from '../ortak/el.js?v=16a20bd0';
import { hemenKaydet, kaydet } from './cerceve.js?v=16a20bd0';

function indir(dosya) {
  const adres = URL.createObjectURL(dosya);
  const a = el('a', { href: adres, download: dosya.name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(adres), 60000);
}

// dosya: File ya da basınca hazırlayan işlev (eksik varsa null döner)
export function gonder(t, dosya) {
  const paylasir = typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File(['x'], 'x.txt', { type: 'text/plain' })] });
  const durum = el('p', { class: 'soluk', role: 'status' }, paylasir ? 'Açılan pencereden size yazan kişiyi seçin. Ürününüze bakıp bağlantısını size yollayacağız.' : 'Dosya bu cihaza iner. Size yazan kişiye e-posta ya da WhatsApp ile yollayın.');
  const dugme = el('button', { type: 'button', class: 'ana genis', 'data-is': 'gonder', onclick: async () => {
    const d = typeof dosya === 'function' ? await dosya() : dosya;
    if (!d) return;
    let nasil = 'indi';
    if (paylasir) {
      try {
        await navigator.share({ files: [d] });     // yalnız dosya: başlık da verilince iPhone'da WhatsApp'a yalnız yazının gittiği bildirildi. Ürünün adı dosyanın adında
        nasil = 'paylasildi';
      } catch (h) {
        if (h.name === 'AbortError') return;     // satıcı pencereyi kapattı
      }
    }
    if (nasil === 'indi') indir(d);
    t.gonderildi = new Date().toISOString();
    kaydet(t);
    hemenKaydet();
    durum.textContent = nasil === 'indi' ? `İndi: ${d.name}. Size yazan kişiye e-posta ya da WhatsApp ile yollayın.` : 'Paylaşıldı. Ürününüze bakıp bağlantısını size yollayacağız.';
    kutu.querySelector('.don')?.remove();
    kutu.append(el('p', { class: 'don' }, el('a', { href: '#' }, 'Başka ürün ekleyin')));
  } }, 'Gönder');
  const kutu = el('section', { class: 'baglanti' }, dugme, durum);
  return kutu;
}
