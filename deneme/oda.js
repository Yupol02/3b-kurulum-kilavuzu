// Modeli telefonun kendi oda görüntüleyicisinde açar. Boy kilitlidir: iki parmakla büyüyüp küçülmez.
(() => {
  const ua = navigator.userAgent, kok = new URL('./', document.currentScript.src), SURUM = '2d332f7c';
  const iphone = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), android = /android/i.test(ua);
  const ar = (() => { const l = document.createElement('a').relList; return !!(l && l.supports && l.supports('ar')); })();
  // iPhone'da Chrome, Edge, Firefox ve DuckDuckGo modeli açabilir ama bunu bildirmez; başka uygulamaların iç tarayıcısı açamaz
  const bilinen = /CriOS\/|EdgiOS\/|FxiOS\/|DuckDuckGo\/|Ddg\//.test(ua), gomulu = !!(window.webkit && window.webkit.messageHandlers);
  const icTarayici = /firefox|; wv\)|Instagram|FBAN|FBAV|musical_ly/i.test(ua);
  const tur = iphone ? (bilinen || (ar && !gomulu) ? 'iphone' : 'iphone-yok') : android ? (icTarayici ? 'android-yok' : 'android') : 'bilgisayar';
  const adres = d => new URL(d + '?v=' + SURUM, kok).href, temiz = () => location.href.split('#')[0];

  function ac(ad, baslik) {
    const a = document.createElement('a');
    if (tur === 'iphone') {
      a.rel = 'ar'; a.appendChild(document.createElement('img')); a.href = adres(ad + '.usdz') + '#allowsContentScaling=0'; a.click(); return true;
    }
    if (tur !== 'android') return false;
    const p = new URLSearchParams({ mode: 'ar_preferred', disable_occlusion: 'true', resizable: 'false', title: baslik });
    a.href = 'intent://arvr.google.com/scene-viewer/1.2?' + p + '&file=' + encodeURIComponent(adres(ad + '.glb')) +
      '#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;S.browser_fallback_url=' + encodeURIComponent(temiz() + '#oda-yok') + ';end;';
    // Görüntüleyici açılırsa sayfa arkada kalır. Beş saniye sonra hâlâ öndeyse açılmamış olabilir
    denendi = true; clearTimeout(bekleyen); bekleyen = setTimeout(() => acilmadi(true), 5000);
    a.click(); return true;
  }

  let bekleyen, denendi = false;
  const kutu = () => document.querySelector('#uyari'), urunSayfasi = () => !!document.querySelector('a.oda');
  function sil() { const u = kutu(); if (!u) return; clearTimeout(bekleyen); u.classList.remove('dolu'); u.querySelector('p').textContent = ''; u.querySelector('button').hidden = true; }
  function uyar(yazi, dugme = true) {
    const u = kutu(), d = u && u.querySelector('button'); if (!u) return;
    u.querySelector('p').textContent = yazi; d.textContent = 'Bağlantıyı kopyala'; d.hidden = !dugme; u.classList.add('dolu'); u.scrollIntoView({ block: 'nearest' });
  }
  function acilmadi(belki) {
    const kilavuz = urunSayfasi() ? ' Ürünü yukarıdaki “Adım adım kılavuzu aç” düğmesinden çevirerek görebilirsiniz.' : '';
    uyar(tur === 'iphone-yok' ? 'Bu uygulamanın içinden kamera açılamıyor. Bağlantı kopyalanıp Safari’de açılınca çalışır.'
      : tur === 'android-yok' ? 'Bu tarayıcı kamerayla gösteremiyor. Bağlantı kopyalanıp Chrome’da açılınca çalışır.'
      : tur === 'bilgisayar' ? 'Kamerayla görmek için bu sayfa telefonda açılmalı.' + (/Linux/.test(ua) && navigator.maxTouchPoints > 1 ? ' Zaten telefondaysa tarayıcının “Masaüstü sitesi” seçeneği kapatılmalı.' : '')
      : (belki ? 'Kamera açılmadıysa bu telefon desteklemiyor olabilir.' : 'Bu telefonda kamerayla gösterim açılamadı.') + kilavuz);
  }
  document.addEventListener('visibilitychange', () => { if (denendi && document.visibilityState === 'hidden') sil(); });      // açıldı: eski uyarı kalmasın
  document.addEventListener('click', e => {
    const d = e.target.closest('[data-model]');
    if (d) { e.preventDefault(); sil(); if (!urunSayfasi() && kutu()) d.after(kutu()); if (!ac(d.dataset.model, d.dataset.baslik)) acilmadi(); return; }
    if (e.target.closest('#adresKopya')) {
      const elle = () => uyar('Bağlantı: ' + temiz(), false);
      if (!navigator.clipboard) elle(); else navigator.clipboard.writeText(temiz()).then(() => { e.target.textContent = 'Kopyalandı'; }, elle);
    }
  });
  function bak() {
    if (location.hash !== '#oda-yok') return;
    history.replaceState(null, '', location.pathname + location.search);          // işaret, bağlantıyı paylaşan kişiyle gitmesin
    if (tur === 'android') acilmadi();
  }
  addEventListener('hashchange', bak);
  addEventListener('DOMContentLoaded', () => { document.documentElement.dataset.tur = tur; const k = document.querySelector('#telefon'); if (k) k.hidden = tur !== 'bilgisayar'; bak(); });
  window.__oda = { tur, ac };
})();
