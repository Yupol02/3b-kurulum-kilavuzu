// Ürünü odada gerçek boyunda gösterir. iPhone'da Apple'ın görüntüleyicisi, Android'de sayfanın kendi kamerası (WebXR) açılır.
// Google'ın hazır görüntüleyicisi (Scene Viewer) kullanılmaz: 26 Ekim 2026'dan beri kapalı. Boy iki yolda da kilitlidir.
(() => {
  const ua = navigator.userAgent, kok = new URL('./', document.currentScript.src), SURUM = '16a20bd0', ADIMLAR = ["Milleri yan panellerin iç yüzüne, bilezik panele değene kadar vidalayın.","Kavelaları yan panellerin iç yüzündeki geniş deliklere elinizle bastırın.","Sol paneli yatık bırakın; arka desteği ve iki rafı yukarıdan geçirin.","Sağ paneli üstten kapatın, arada boşluk kalmayana kadar bastırın.","Gövdeyi sırtüstü yatırın. Kilitleri oku kenara bakacak şekilde takın, saat yönünde çeyrek tur çevirin.","Ayak vidalarını alt rafa yarısına kadar sıkın, ayakları üzerlerine çevirin.","Gövdeyi kaldırıp arkasını çevirin. Arka desteği üç vidayla üst rafa bağlayın.","Üst panelin altına dört mil vidalayın, yan panellerin üst kenarına dört kavela takın.","Üst paneli yerine indirin. Dört kilidi takıp saat yönünde çeyrek tur çevirin."], BOYLAR = {"ayakkabilik":"80 × 45 × 32 cm","ayakkabilik-a4":"80 × 45 × 32 cm","kurulum":"80 × 45 × 32 cm","vazo":"30 cm, çap 18 cm","vazo-dalli":"vazo 30, dallarla 70 cm","vazo-a4":"30 cm, çap 18 cm"};
  const iphone = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), android = /android/i.test(ua);
  const ar = (() => { const l = document.createElement('a').relList; return !!(l && l.supports && l.supports('ar')); })();
  // iPhone'da Chrome, Edge, Firefox ve DuckDuckGo modeli açabilir ama bunu bildirmez; başka uygulamaların iç tarayıcısı açamaz
  const bilinen = /CriOS\/|EdgiOS\/|FxiOS\/|DuckDuckGo\/|Ddg\//.test(ua), gomulu = !!(window.webkit && window.webkit.messageHandlers);
  const chrome = /Chrome\//.test(ua) && !/; wv\)|SamsungBrowser|OPR\/|EdgA\/|Instagram|FBAN|FBAV|musical_ly/.test(ua);
  let tur = iphone ? (bilinen || (ar && !gomulu) ? 'iphone' : 'iphone-yok') : android ? 'android-bekle' : 'bilgisayar';
  const adres = d => d.startsWith('blob:') ? d : new URL(d + '?v=' + SURUM, kok).href, temiz = () => location.href.split('#')[0];
  // Ürün sayfaları kendi ürününü tanitir: ad → {glb, usdz, yazi, adimlar, bitis}. Tanıtılmayan ad, bu klasördeki eski deneme dosyasıdır
  const TANIM = new Map(), ESKI = { kurulum: 'adimlar' };
  const tanim = ad => TANIM.get(ad) || { glb: (ESKI[ad] || ad) + '.glb', usdz: ad + '.usdz', yazi: BOYLAR[ad] ? 'boy/' + ad + '.html' : '', adimlar: ad === 'kurulum' ? ADIMLAR : null };
  const bekleyen = ad => !!document.body.dataset.sayfa && !TANIM.has(ad);      // mağaza sayfası ürünü daha tanıtmadı
  const kutu = () => document.querySelector('#uyari'), urunSayfasi = () => document.body.classList.contains('urun'), de = (siz, sen) => urunSayfasi() ? siz : sen, kilavuzVar = () => !!document.querySelector('a.oda');

  function sil() { const u = kutu(); if (!u) return; u.classList.remove('dolu'); u.querySelector('p').textContent = ''; u.querySelector('button').hidden = true; }
  function uyar(yazi, dugme = true) {
    const u = kutu(), d = u && u.querySelector('button'); if (!u) return;
    u.querySelector('p').textContent = yazi; d.textContent = 'Bağlantıyı kopyala'; d.hidden = !dugme; u.classList.add('dolu'); u.scrollIntoView({ block: 'nearest' });
  }
  function acilmadi() {
    const kilavuz = document.body.dataset.yedek ? ' ' + document.body.dataset.yedek : kilavuzVar() ? ' Ürünü yukarıdaki “Adım adım kılavuzu aç” düğmesinden çevirerek görebilirsiniz.' : '';
    if (tur === 'iphone-yok') uyar('Bu uygulamanın içinden kamera açılamıyor. Bağlantı kopyalanıp Safari’de açılınca çalışır.');
    else if (tur === 'android-yok') uyar('Bu tarayıcı kamerayla gösteremiyor. Bağlantı kopyalanıp Chrome’da açılınca çalışır.');
    else if (tur === 'android-eski') uyar('Bu telefon kamerayla gösterimi desteklemiyor.' + kilavuz, false);
    else if (tur === 'bilgisayar') uyar('Kamerayla görmek için bu sayfa telefonda açılmalı.' + (/Linux/.test(ua) && navigator.maxTouchPoints > 1 ? ' Zaten telefondaysa tarayıcının “Masaüstü sitesi” seçeneği kapatılmalı.' : ''));
    else uyar('Kamera açılamadı. Sayfa yenilenip yeniden denenebilir, izin sorulursa verilmeli. Yine açılmazsa bu telefon kamerayla gösterimi desteklemiyor olabilir.' + kilavuz, false);      // tarayıcı nedenini söylemez: izin verilmemiş ya da Play Store gerekli parçayı kurmamış olabilir
  }

  /* ---------- iPhone ---------- */
  // Görüntüleyici Apple'ın, üstüne canlı yazı konamaz. Yalnız ekranın altına, boyu söyleyen küçük bir sayfa verilebilir (custom); adres https olmalı
  function iphoneAc(ad) {
    const a = document.createElement('a'), t = tanim(ad), yazi = t.yazi && kok.protocol === 'https:' ? '&custom=' + new URL(t.yazi, kok).href + '&customHeight=small' : '';
    a.rel = 'ar'; if (t.usdz.startsWith('blob:')) a.download = 'urun.usdz'; a.appendChild(document.createElement('img')); a.href = adres(t.usdz) + '#allowsContentScaling=0' + yazi; a.click();
  }

  /* ---------- Android ---------- */
  // Dosya indikten sonra kütüphane kamera desteğini bir daha sorar, telefon hemen cevap vermeyebilir. O ana kadar kamera açılamaz
  const acilabilir = async (mv, sn) => { for (let i = 0; i < sn * 10 && !mv.canActivateAR; i++) await new Promise(r => setTimeout(r, 100)); return mv.canActivateAR; };
  const odalar = new Map(), sahibi = new WeakMap();
  const ENUZAK = 4, YAKIN = 1.5, EK = { dal: ['Dallı gör', 'Dalı çıkar'], kiyas_a4: ['A4 ile kıyasla', 'A4’ü kaldır'] };      // metre
  // Kütüphanenin iç parçası adıyla bulunur. Sürüm kilitli; bir gün bulunamazsa sınır ve uzaklık yazısı çıkmaz, ürün yine açılır
  const icten = (mv, ad) => { for (let n = mv; n; n = Object.getPrototypeOf(n)) { const s = Object.getOwnPropertySymbols(n).find(x => x.description === ad); if (s) return mv[s]; } };
  function sinirla(ar) {
    if (ar.odandaKur || typeof ar.processInput !== 'function' || !ar.goalPosition) return !!ar.odandaKur;
    const asil = ar.processInput; let ham = null, sinir = ENUZAK; ar.odandaKur = true;
    const goz = () => ar.presentedScene.getCamera().position, uzak = p => Math.hypot(p.x - goz().x, p.z - goz().z);
    ar.processInput = function (kare) {                                // her karede bir kez: parmağın istediği yer hesaplanır, sonra sınıra çekilir
      const h = this.goalPosition, surukle = this.isTranslating;
      if (surukle && ham) h.copy(ham); else if (surukle) sinir = Math.max(ENUZAK, uzak(h));      // geri yürüyüp uzaktan dokunursa ürün üstüne atlamasın
      asil.call(this, kare); let dayandi = false;
      if (surukle && this.isTranslating) { ham = h.clone(); const u = uzak(h); dayandi = u > sinir + .001; if (dayandi) { const g = goz(), k = sinir / u; h.x = g.x + (h.x - g.x) * k; h.z = g.z + (h.z - g.z) * k; } } else ham = null;
      const o = sahibi.get(this.presentedScene.element); if (o) o.kare(uzak(this.presentedScene.scenePivot.position), dayandi);
    };
    ar.yanima = () => {                                                // bakılan yöne, 1,5 metreye. Telefon dümdüz aşağı bakıyorsa ekranın üst yönü alınır
      const s = ar.presentedScene, e = s.getCamera().matrixWorld.elements, g = goz(); let x = -e[8], z = -e[10]; if (Math.hypot(x, z) < .3) { x = e[4]; z = e[6]; } const b = Math.hypot(x, z) || 1, m = Math.max(YAKIN, s.boundingSphere.radius + .8);
      ar.goalPosition.x = g.x + x / b * m; ar.goalPosition.z = g.z + z / b * m;
    };
    return true;
  }
  // Önce durdur: oynarken ad değişirse kütüphane iki adımı karıştırıyor, parçalar arada kalıyor
  async function oynat(mv, klip) { mv.pause(); if (mv.animationName === klip) mv.currentTime = 0; else { mv.animationName = klip; await mv.updateComplete; } mv.play({ repetitions: 1 }); }
  function odaKur(ad, baslik) {
    const mv = document.createElement('model-viewer'), t = tanim(ad), cumleler = t.adimlar || [], adimli = cumleler.length > 0, o = { mv, durum: 'bekle' };
    mv.innerHTML = `<button slot="exit-webxr-ar-button" class="ar-kapat">Kapat</button><div class="ar-ust"><b></b><small>Boy kilitli</small><p></p></div>` + (adimli ? `<div class="ar-alt"><small></small><p></p><div><button data-git="-1">Geri</button><button data-git="0">Tekrar</button><button data-git="1" class="ar-ileri">İleri</button></div></div>` : `<div class="ar-alt ar-arac" hidden><div></div></div>`);
    const ust = mv.querySelector('.ar-ust'), alt = mv.querySelector('.ar-alt'), ipucu = y => { const p = ust.querySelector('p'); if (p.textContent !== y) p.textContent = y; p.hidden = !y; }; ust.querySelector('b').textContent = adimli ? '' : baslik;
    const son = cumleler.length + 1; let adim = 0, yerde = false, sayac, son200 = 0, dayaniyor = false, genelIpucu = '';
    const KUCUK = 'En çok 4 metreye gider. Uzaklaştıkça küçük görünür, boyu değişmez.';
    async function goster(n) {
      adim = Math.min(son, Math.max(1, n)); alt.hidden = false;
      alt.querySelector('small').textContent = adim < son ? `Adım ${adim} / ${cumleler.length}` : 'Bitti'; alt.querySelector('p').textContent = adim < son ? cumleler[adim - 1] : t.bitis || 'Ürün odada böyle durur.';
      alt.querySelector('[data-git="-1"]').disabled = adim === 1; alt.querySelector('[data-git="1"]').disabled = adim === son;
      await oynat(mv, adim < son ? 'adim-' + adim : 'bitis');
    }
    // Kameradan ürünün ortasına, yerde ölçülen uzaklık; saniyede en çok 5 kez yazılır
    o.kare = (uzak, dayandi) => {
      if (!yerde) return; const s = performance.now(); if (dayandi !== dayaniyor) { dayaniyor = dayandi; if (dayandi) ipucu(KUCUK); } if (s - son200 < 200) return; son200 = s;
      const y = `Boy kilitli · ${uzak.toFixed(1).replace('.', ',')} m uzakta`, k = ust.querySelector('small'); if (k.textContent !== y) k.textContent = y;
    };
    const ekler = {}, ekAc = (ad, acik) => { const e = ekler[ad]; e.acik = acik; e.dugum.position.set(...(acik ? e.dugum.userData.yer : e.kapali)); e.dugum.scale.setScalar(acik ? 1 : e.olcek); e.dugme.textContent = EK[ad][+acik]; e.dugme.setAttribute('aria-pressed', acik); };
    function araclar() {                                               // ürün inince: iç parçalar bulunduysa düğmeler kurulur
      const r = icten(mv, 'renderer'), sahne = icten(mv, 'scene'); sahibi.set(mv, o); try { o.sinirli = !!(r && r.arRenderer && sinirla(r.arRenderer)); } catch { o.sinirli = false; }
      if (adimli) return; const yer = alt.querySelector('div'), dugme = (yazi, is) => { const d = document.createElement('button'); d.textContent = yazi; d.addEventListener('click', is); yer.append(d); return d; };
      if (o.sinirli) dugme('Yanıma getir', () => { r.arRenderer.yanima(); ipucu(genelIpucu); }).dataset.is = 'yanima';
      if (sahne) for (const ad of Object.keys(EK)) { let dugum; sahne.traverse(n => { if (n.name === ad && n.userData.yer) dugum = n; }); if (dugum) { ekler[ad] = { dugum, kapali: dugum.position.toArray(), olcek: dugum.scale.x }; ekler[ad].dugme = dugme('', () => ekAc(ad, !ekler[ad].acik)); ekler[ad].dugme.dataset.is = ad; ekAc(ad, false); } }
    }
    alt.hidden = true; if (adimli) alt.addEventListener('click', e => { const d = e.target.closest('[data-git]'); if (d) goster(adim + +d.dataset.git); });
    for (const [k, v] of Object.entries({ src: adres(t.glb), alt: baslik, ar: '', 'ar-modes': 'webxr', 'ar-scale': 'fixed', 'ar-placement': 'floor', 'xr-environment': '', loading: 'eager', 'shadow-intensity': '1', 'shadow-softness': ad === 'serit' ? '0' : '1', 'animation-crossfade-duration': '0', 'interaction-prompt': 'none' })) mv.setAttribute(k, v);
    // Şeritte yumuşak gölge yok: ucun nerede bittiğini örtüyordu
    mv.inert = true;                                                 // kamera kapalıyken ne görünür ne seçilir
    mv.addEventListener('load', async () => { await acilabilir(mv, 15); araclar(); o.durum = 'hazir'; yazilar(); sirada(); }); mv.addEventListener('error', () => { if (o.durum === 'bekle') { o.durum = 'hata'; yazilar(); sirada(); } });
    mv.addEventListener('ar-status', e => {
      const d = e.detail.status; clearTimeout(sayac);
      if (d === 'session-started') {
        mv.inert = false; yerde = false; dayaniyor = false; alt.hidden = true; ust.querySelector('small').textContent = 'Boy kilitli'; if (adimli) { mv.pause(); if (adim) { mv.animationName = 'bitis'; mv.updateComplete.then(() => { mv.currentTime = mv.duration; }); } }
        ipucu(de('Telefonu yere doğru tutun, yavaşça gezdirin.', 'Telefonu yere doğru tut, yavaşça gezdir.'));
        sayac = setTimeout(() => { if (!yerde) ipucu(de('Zemin bulunamadı. Işığı açın ya da deseni olan bir zemini deneyin.', 'Zemin bulunamadı. Işığı aç ya da deseni olan bir zemini dene.')); }, 12000);
      } else if (d === 'object-placed') {
        if (yerde) return; yerde = true;
        genelIpucu = adimli ? '' : de('Kaydırmak için bir parmağınızı, çevirmek için iki parmağınızı kullanın.', 'Kaydırmak için bir parmağını, çevirmek için iki parmağını kullan.'); ipucu(genelIpucu); if (adimli) goster(1); else alt.hidden = !alt.querySelector('button');
      } else if (d === 'not-presenting') mv.inert = true;
      else if (d === 'failed') { o.red = true; mv.inert = true; acilmadi(); }
    });
    document.body.appendChild(mv); return o;
  }
  const dugmeler = () => [...document.querySelectorAll('[data-model]:not([data-iphone])')].filter(d => !d.closest('[hidden]'));      // kapalı bölümün modeli inmez
  function sirada() { for (const d of dugmeler()) { const ad = d.dataset.model, o = odalar.get(ad); if (!o) { if (!bekleyen(ad)) odalar.set(ad, odaKur(ad, d.dataset.baslik)); return; } if (o.durum === 'bekle') return; } }      // teker teker iner: ilk düğme bekletilmesin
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
    kitaplik().catch(() => { for (const d of dugmeler()) odalar.set(d.dataset.model, { durum: 'hata' }); yazilar(); });
    sirada(); yazilar();
  }
  let inen;                                                           // sayfanın içinde çevrilen ürün de aynı kütüphaneyi kullanır, bir kez iner
  const kitaplik = () => inen ??= new Promise((tamam, ret) => { const b = document.createElement('script'); b.type = 'module'; b.src = adres('model-viewer.min.js'); b.onload = tamam; b.onerror = () => { b.remove(); inen = null; ret(new Error('model-viewer inmedi')); }; document.head.appendChild(b); });
  // Sayfadaki düğmeler değişince (başka ölçü seçildi, kurulum açıldı): artık düğmesi olmayan model bırakılır, yenisi iner
  function yenile() {
    if (tur !== 'android') return;
    const gereken = new Set(dugmeler().map(d => d.dataset.model));
    for (const [ad, o] of odalar) if (!gereken.has(ad)) { o.mv?.remove(); odalar.delete(ad); }
    sirada(); yazilar();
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
      e.preventDefault(); if (bekleyen(d.dataset.model)) return; sil(); if (!urunSayfasi() && kutu()) d.after(kutu());
      if (tur === 'iphone') iphoneAc(d.dataset.model); else if (tur === 'android') androidAc(d.dataset.model); else if (tur !== 'android-bekle') acilmadi();
      return;
    }
    if (e.target.closest('#adresKopya')) {
      const elle = () => uyar('Bağlantı: ' + temiz(), false);
      if (!navigator.clipboard) elle(); else navigator.clipboard.writeText(temiz()).then(() => { e.target.textContent = 'Kopyalandı'; }, elle);
    }
  });
  addEventListener('DOMContentLoaded', () => { document.documentElement.dataset.tur = tur; const k = document.querySelector('#telefon'); if (k) k.hidden = tur !== 'bilgisayar'; if (android && !iphone) androidBak(); });
  window.__oda = { get tur() { return tur; }, odalar, adres, kitaplik, oynat, yenile, tanit: (ad, t) => TANIM.set(ad, t) };
})();
