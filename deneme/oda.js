// Ürünü odada gerçek boyunda gösterir. iPhone'da Apple'ın görüntüleyicisi, Android'de sayfanın kendi kamerası (WebXR) açılır.
// Google'ın hazır görüntüleyicisi (Scene Viewer) kullanılmaz: 26 Ekim 2026'dan beri kapalı. Boy iki yolda da kilitlidir.
(() => {
  const ua = navigator.userAgent, kok = new URL('./', document.currentScript.src), SURUM = '4f83c0e3', ADIMLAR = ["Milleri yan panellerin iç yüzüne, bilezik panele değene kadar vidalayın.","Kavelaları yan panellerin iç yüzündeki geniş deliklere elinizle bastırın.","Sol paneli yatık bırakın; arka desteği ve iki rafı yukarıdan geçirin.","Sağ paneli üstten kapatın, arada boşluk kalmayana kadar bastırın.","Gövdeyi sırtüstü yatırın. Kilitleri oku kenara bakacak şekilde takın, saat yönünde çeyrek tur çevirin.","Ayak vidalarını alt rafa yarısına kadar sıkın, ayakları üzerlerine çevirin.","Gövdeyi kaldırıp arkasını çevirin. Arka desteği üç vidayla üst rafa bağlayın.","Üst panelin altına dört mil vidalayın, yan panellerin üst kenarına dört kavela takın.","Üst paneli yerine indirin. Dört kilidi takıp saat yönünde çeyrek tur çevirin."];
  const iphone = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), android = /android/i.test(ua);
  const ar = (() => { const l = document.createElement('a').relList; return !!(l && l.supports && l.supports('ar')); })();
  // iPhone'da Chrome, Edge, Firefox ve DuckDuckGo modeli açabilir ama bunu bildirmez; başka uygulamaların iç tarayıcısı açamaz
  const bilinen = /CriOS\/|EdgiOS\/|FxiOS\/|DuckDuckGo\/|Ddg\//.test(ua), gomulu = !!(window.webkit && window.webkit.messageHandlers);
  const chrome = /Chrome\//.test(ua) && !/; wv\)|SamsungBrowser|OPR\/|EdgA\/|Instagram|FBAN|FBAV|musical_ly/.test(ua);
  let tur = iphone ? (bilinen || (ar && !gomulu) ? 'iphone' : 'iphone-yok') : android ? 'android-bekle' : 'bilgisayar';
  const adres = d => new URL(d + '?v=' + SURUM, kok).href, temiz = () => location.href.split('#')[0];
  const kutu = () => document.querySelector('#uyari'), urunSayfasi = () => !!document.querySelector('a.oda'), de = (siz, sen) => urunSayfasi() ? siz : sen;

  function sil() { const u = kutu(); if (!u) return; u.classList.remove('dolu'); u.querySelector('p').textContent = ''; u.querySelector('button').hidden = true; }
  function uyar(yazi, dugme = true) {
    const u = kutu(), d = u && u.querySelector('button'); if (!u) return;
    u.querySelector('p').textContent = yazi; d.textContent = 'Bağlantıyı kopyala'; d.hidden = !dugme; u.classList.add('dolu'); u.scrollIntoView({ block: 'nearest' });
  }
  function acilmadi() {
    const kilavuz = urunSayfasi() ? ' Ürünü yukarıdaki “Adım adım kılavuzu aç” düğmesinden çevirerek görebilirsiniz.' : '';
    if (tur === 'iphone-yok') uyar('Bu uygulamanın içinden kamera açılamıyor. Bağlantı kopyalanıp Safari’de açılınca çalışır.');
    else if (tur === 'android-yok') uyar('Bu tarayıcı kamerayla gösteremiyor. Bağlantı kopyalanıp Chrome’da açılınca çalışır.');
    else if (tur === 'android-eski') uyar('Bu telefon kamerayla gösterimi desteklemiyor.' + kilavuz, false);
    else if (tur === 'bilgisayar') uyar('Kamerayla görmek için bu sayfa telefonda açılmalı.' + (/Linux/.test(ua) && navigator.maxTouchPoints > 1 ? ' Zaten telefondaysa tarayıcının “Masaüstü sitesi” seçeneği kapatılmalı.' : ''));
    else uyar('Kamera açılamadı. Kamera izni sorulursa izin verilmeli. Sayfa yenilenip yeniden denenebilir.' + kilavuz, false);
  }

  /* ---------- iPhone ---------- */
  function iphoneAc(ad) { const a = document.createElement('a'); a.rel = 'ar'; a.appendChild(document.createElement('img')); a.href = adres(ad + '.usdz') + '#allowsContentScaling=0'; a.click(); }

  /* ---------- Android ---------- */
  // Dosya indikten sonra kütüphane kamera desteğini bir daha sorar, telefon hemen cevap vermeyebilir. O ana kadar kamera açılamaz
  const acilabilir = async (mv, sn) => { for (let i = 0; i < sn * 10 && !mv.canActivateAR; i++) await new Promise(r => setTimeout(r, 100)); return mv.canActivateAR; };
  const DOSYA = { kurulum: 'adimlar' }, odalar = new Map();
  function odaKur(ad, baslik) {
    const mv = document.createElement('model-viewer'), adimli = ad === 'kurulum', o = { mv, durum: 'bekle' };
    mv.innerHTML = `<button slot="exit-webxr-ar-button" class="ar-kapat">Kapat</button><div class="ar-ust"><b></b><p></p></div>` + (adimli ? `<div class="ar-alt"><small></small><p></p><div><button data-git="-1">Geri</button><button data-git="0">Tekrar</button><button data-git="1" class="ar-ileri">İleri</button></div></div>` : '');
    const ust = mv.querySelector('.ar-ust'), alt = mv.querySelector('.ar-alt'), ipucu = y => { ust.querySelector('p').textContent = y; ust.hidden = !y; }; ust.querySelector('b').textContent = adimli ? '' : baslik;
    const son = ADIMLAR.length + 1; let adim = 0, yerde = false, sayac;
    async function goster(n) {
      adim = Math.min(son, Math.max(1, n)); alt.hidden = false;
      alt.querySelector('small').textContent = adim < son ? `Adım ${adim} / ${ADIMLAR.length}` : 'Bitti'; alt.querySelector('p').textContent = adim < son ? ADIMLAR[adim - 1] : 'Ürün odada böyle durur.';
      alt.querySelector('[data-git="-1"]').disabled = adim === 1; alt.querySelector('[data-git="1"]').disabled = adim === son;
      // Önce durdur: oynarken ad değişirse kütüphane iki adımı karıştırıyor, parçalar arada kalıyor
      const klip = adim < son ? 'adim-' + adim : 'bitis'; mv.pause(); if (mv.animationName === klip) mv.currentTime = 0; else { mv.animationName = klip; await mv.updateComplete; } mv.play({ repetitions: 1 });
    }
    if (alt) { alt.hidden = true; alt.addEventListener('click', e => { const d = e.target.closest('[data-git]'); if (d) goster(adim + +d.dataset.git); }); }
    for (const [k, v] of Object.entries({ src: adres((DOSYA[ad] || ad) + '.glb'), alt: baslik, ar: '', 'ar-modes': 'webxr', 'ar-scale': 'fixed', 'ar-placement': 'floor', 'xr-environment': '', loading: 'eager', 'shadow-intensity': '1', 'shadow-softness': ad === 'serit' ? '0' : '1', 'animation-crossfade-duration': '0', 'interaction-prompt': 'none' })) mv.setAttribute(k, v);
    // Şeritte yumuşak gölge yok: ucun nerede bittiğini örtüyordu
    mv.inert = true;                                                 // kamera kapalıyken ne görünür ne seçilir
    mv.addEventListener('load', async () => { await acilabilir(mv, 15); o.durum = 'hazir'; yazilar(); sirada(); }); mv.addEventListener('error', () => { if (o.durum === 'bekle') { o.durum = 'hata'; yazilar(); sirada(); } });
    mv.addEventListener('ar-status', e => {
      const d = e.detail.status; clearTimeout(sayac);
      if (d === 'session-started') {
        mv.inert = false; yerde = false; if (alt) { alt.hidden = true; mv.pause(); if (adim) { mv.animationName = 'bitis'; mv.updateComplete.then(() => { mv.currentTime = mv.duration; }); } }
        ipucu(de('Telefonu yere doğru tutun, yavaşça gezdirin.', 'Telefonu yere doğru tut, yavaşça gezdir.'));
        sayac = setTimeout(() => { if (!yerde) ipucu(de('Zemin bulunamadı. Işığı açın ya da deseni olan bir zemini deneyin.', 'Zemin bulunamadı. Işığı aç ya da deseni olan bir zemini dene.')); }, 12000);
      } else if (d === 'object-placed') {
        if (yerde) return; yerde = true;
        if (adimli) { ipucu(''); goster(1); } else ipucu(de('Kaydırmak için bir parmağınızı, çevirmek için iki parmağınızı kullanın.', 'Kaydırmak için bir parmağını, çevirmek için iki parmağını kullan.'));
      } else if (d === 'not-presenting') mv.inert = true;
      else if (d === 'failed') { o.red = true; mv.inert = true; acilmadi(); }
    });
    document.body.appendChild(mv); return o;
  }
  const dugmeler = () => [...document.querySelectorAll('[data-model]')];
  function sirada() { for (const d of dugmeler()) { const ad = d.dataset.model, o = odalar.get(ad); if (!o) { odalar.set(ad, odaKur(ad, d.dataset.baslik)); return; } if (o.durum === 'bekle') return; } }      // teker teker iner: ilk düğme bekletilmesin
  function yazilar() {
    for (const d of dugmeler()) {
      const y = d.querySelector('.yazi'), o = odalar.get(d.dataset.model); y.dataset.yazi ??= d.dataset.android || y.textContent;
      const bekle = tur === 'android' && (!o || o.durum === 'bekle'); y.textContent = bekle ? 'Hazırlanıyor…' : y.dataset.yazi; d.classList.toggle('bekle', bekle);
    }
  }
  async function androidBak() {
    let var_ = false; try { var_ = !!navigator.xr && await navigator.xr.isSessionSupported('immersive-ar'); } catch { }
    tur = var_ ? 'android' : chrome && navigator.xr ? 'android-eski' : 'android-yok'; document.documentElement.dataset.tur = tur;
    if (tur !== 'android') { yazilar(); return; }
    const b = document.createElement('script'); b.type = 'module'; b.src = adres('model-viewer.min.js'); b.onerror = () => { for (const d of dugmeler()) odalar.set(d.dataset.model, { durum: 'hata' }); yazilar(); };
    document.head.appendChild(b); sirada(); yazilar();
  }
  async function androidAc(ad) {
    const o = odalar.get(ad); if (!o || o.durum === 'bekle') return;
    if (o.durum === 'hata') { uyar('Ürün indirilemedi. İnternet bağlantısı denetlenip sayfa yenilenmeli.', false); return; }
    if (o.red || !(o.mv.canActivateAR || await acilabilir(o.mv, 3))) { acilmadi(); return; }      // izin bir kez reddedildiyse sayfa yenilenmeden açılmaz; dokunuş 5 saniye geçerli
    o.mv.activateAR();
  }

  document.addEventListener('click', e => {
    const d = e.target.closest('[data-model]');
    if (d) {
      e.preventDefault(); sil(); if (!urunSayfasi() && kutu()) d.after(kutu());
      if (tur === 'iphone') iphoneAc(d.dataset.model); else if (tur === 'android') androidAc(d.dataset.model); else if (tur !== 'android-bekle') acilmadi();
      return;
    }
    if (e.target.closest('#adresKopya')) {
      const elle = () => uyar('Bağlantı: ' + temiz(), false);
      if (!navigator.clipboard) elle(); else navigator.clipboard.writeText(temiz()).then(() => { e.target.textContent = 'Kopyalandı'; }, elle);
    }
  });
  addEventListener('DOMContentLoaded', () => { document.documentElement.dataset.tur = tur; const k = document.querySelector('#telefon'); if (k) k.hidden = tur !== 'bilgisayar'; if (android && !iphone) androidBak(); });
  window.__oda = { get tur() { return tur; }, odalar };
})();
