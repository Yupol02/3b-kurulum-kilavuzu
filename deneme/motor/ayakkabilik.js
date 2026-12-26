// Örnek ayakkabılık: parçaları, bağları ve elle yazılmış kurulum hareketi. Ölçüler mm.
// Hareket yalnız adıma (s) ve zamana (t) bağlıdır. İlk hâli kaynak/kilavuz-20261224.html sayfasından alındı.
// Parçalar ve bağlar urunler/ornek-ev/ayakkabilik.json dosyasında da yazar; ikisinin aynı olduğunu test/urunler.test.mjs denetler.
import { cekirdek, delikYeri, DELIK_KESITI, KILIT, PI, VIDALANMA, kis, kar, yum, gecis } from './cekirdek.js';

const TOPLAM = 9;
const BITIS = 10;

// b: x,y,z ölçüsü · c: kurulu haldeki merkez · damar: ahşap damarının ekseni
// adim: tezgâha geldiği adım · kur: yerine takıldığı adım
const ANA = [
  { id: 'sol', tip: 'yan', b: [18, 372, 320], c: [-391, 246, 0], damar: 1, adim: 1, kur: 3 },
  { id: 'sag', tip: 'yan', b: [18, 372, 320], c: [391, 246, 0], damar: 1, adim: 1, kur: 4 },
  { id: 'altRaf', tip: 'raf', b: [764, 18, 300], c: [0, 69, 8], damar: 0, adim: 3, kur: 3 },
  { id: 'ustRaf', tip: 'raf', b: [764, 18, 300], c: [0, 255, 8], damar: 0, adim: 3, kur: 3 },
  { id: 'arka', tip: 'arka', b: [764, 120, 18], c: [0, 291, -151], damar: 0, adim: 3, kur: 3 },
  { id: 'ust', tip: 'ust', b: [800, 18, 320], c: [0, 441, 0], damar: 0, adim: 8, kur: 9 },
];
const MINDER = { id: 'minder', tip: 'minder', b: [780, 40, 300], c: [0, 470, 0], adim: BITIS };
const ALYAN = { id: 'alyan', tip: 'alyan', adimlar: [1, 5, 6, 7, 8, 9] };
const TIP_SIRA = ['yan', 'ust', 'raf', 'arka', 'ayak', 'minder', 'kavela', 'mil', 'kilit', 'vida', 'ayakVidasi', 'alyan'];

const topla = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const eksi = a => a.map(v => -v);

// Küçük parçalar ve panellere açılan delikler
function baglariKur() {
  const KUCUK = [];
  const DELIK = Object.fromEntries(ANA.map(a => [a.id, []]));

  // nokta: panel yüzeyindeki delik ağzı · yon: o yüzeyin dışa bakan normali
  function del(id, nokta, yon, profil, ek) {
    DELIK[id].push(delikYeri(ANA.find(a => a.id === id).c, nokta, yon, profil, ek));
  }

  // P: takılı hâldeki yeri · out: dışarı bakan yönü · tasiyici: takıldığı panel · karsi: bağladığı öteki panel
  function parca(tip, P, out, tasiyici, karsi, adim, ek = {}) {
    const sira = KUCUK.filter(k => k.tip === tip).length + 1;
    KUCUK.push({ id: tip + '-' + sira, tip, P, out, tasiyici, karsi, adim, ...ek });
  }

  // Kavela 30 mm: "gomme" kadarı ilk panele, kalanı karşı panele girer
  function kavelaBagla(tas, kar, n, out, gomme, adim) {
    del(tas, n, out, DELIK_KESITI.kavela(gomme));
    del(kar, n, eksi(out), DELIK_KESITI.kavela(30 - gomme));
    parca('kavela', topla(n, out, 15 - gomme), out, tas, kar, adim, { gomme });
  }

  // Mil bir panele vidalanır; başı karşı panelin kenarından girip 34 mm içerideki kilidin ortasına gelir
  function minifiksBagla(tas, kar, n, out, yuz, adimMil, adimKilit) {
    del(tas, n, out, DELIK_KESITI.mil);
    del(kar, n, eksi(out), DELIK_KESITI.milYolu, { acik: true });
    parca('mil', n, out, tas, kar, adimMil);
    const agiz = topla(topla(n, out, KILIT.mesafe), yuz, 9);
    del(kar, agiz, yuz, DELIK_KESITI.kilit);
    parca('kilit', agiz, yuz, kar, tas, adimKilit, { kenar: eksi(out) });
  }

  for (const [raf, y] of [['altRaf', 69], ['ustRaf', 255]]) {
    for (const [pan, sx] of [['sol', -1], ['sag', 1]]) {
      for (const z of [70, -54]) minifiksBagla(pan, raf, [sx * 382, y, z], [-sx, 0, 0], [0, -1, 0], 1, 5);
      for (const z of [108, -92]) kavelaBagla(pan, raf, [sx * 382, y, z], [-sx, 0, 0], 10, 2);
    }
  }
  for (const [pan, sx] of [['sol', -1], ['sag', 1]]) {
    for (const y of [261, 321]) kavelaBagla(pan, 'arka', [sx * 382, y, -151], [-sx, 0, 0], 10, 2);
    for (const z of [80, -80]) minifiksBagla('ust', pan, [sx * 391, 432, z], [0, -1, 0], [-sx, 0, 0], 8, 9);
    for (const z of [120, -120]) kavelaBagla(pan, 'ust', [sx * 391, 432, z], [0, 1, 0], 20, 8);
  }
  for (const x of [0, -250, 250]) {                           // vida: 18 mm arka destek + 32 mm üst raf kenarı = 50 mm
    del('arka', [x, 255, -160], [0, 0, -1], DELIK_KESITI.vidaBasi, { tam: true });
    del('ustRaf', [x, 255, -142], [0, 0, -1], DELIK_KESITI.vidaUcu);
    parca('vida', [x, 255, -160], [0, 0, -1], 'arka', 'ustRaf', 7);
  }
  for (const x of [352, -352]) {
    for (const z of [126, -110]) {                            // ayak vidası: 15 mm rafta, 15 mm ayakta
      del('altRaf', [x, 60, z], [0, -1, 0], DELIK_KESITI.ayakVidasi);
      parca('ayakVidasi', [x, 60, z], [0, -1, 0], 'altRaf', null, 6);
      parca('ayak', [x, 60, z], [0, -1, 0], 'altRaf', null, 6);
    }
  }
  return { KUCUK, DELIK };
}

export function ayakkabilik(THREE, { renk = 'mese' } = {}) {
const { V, Y, I, donQ, panelGeo, minderGeo, ORTAK, malzemeler } = cekirdek(THREE);
const { MAL, TIPMAL } = malzemeler(renk);
const { KUCUK, DELIK } = baglariKur();
const PARCALAR = [...ANA, MINDER, ...KUCUK, ALYAN];
const LISTE = Object.fromEntries(TIP_SIRA.map(tip => [tip, PARCALAR.filter(p => p.tip === tip).length]));

const A = {};
for (const p of ANA) A[p.id] = { ...p, C: V(...p.c), h: p.b.map(v => v / 2) };

const GEO = {};
PARCALAR.forEach((p, i) => {
  if (p.tip === 'minder') GEO[p.id] = minderGeo(p.b);
  else GEO[p.id] = p.b ? panelGeo(p.b, DELIK[p.id], p.damar, i) : ORTAK[p.tip];
});

// Küçük parçanın kurulu hâldeki yeri ve dönüşü. Kilidin oku panelin kenarına bakar
const K3 = new Map(KUCUK.map(p => {
  const o = V(...p.out);
  const Q = new THREE.Quaternion();
  if (p.kenar) Q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(...p.kenar), o, V(...p.kenar).cross(o)));
  else Q.setFromUnitVectors(Y, o);
  return [p.id, { P: V(...p.P), o, Q }];
}));

// Aşağıdaki hareket elle ayarlandı ve kare kare denetlendi; biçimi de bu yüzden ilk hâlindeki gibi bırakıldı.
/* ---------- Duruşlar. D = {q,p}: kurulu ölçüdeki x noktası → q·x + p ---------- */
const QY={yan:donQ(0,0,1,PI/2), sagYatik:donQ(0,1,0,PI).multiply(donQ(0,0,1,-PI/2)), sirt:donQ(1,0,0,-PI/2), arka:donQ(0,1,0,PI), ters:donQ(1,0,0,PI)};
const nokta=(D,v)=>v.clone().applyQuaternion(D.q).add(D.p);
const merkezle=(q,C,h)=>({q:q.clone(),p:h.clone().sub(C.clone().applyQuaternion(q))});
const gQ=s=>s<=4?QY.yan:s<=6?QY.sirt:s===7?QY.arka:I, gZ=()=>0, gAlt=s=>s<=6?60:0;
// Gövdeyi verilen dönüşte tezgâhın üstüne oturtur (tabanı y=0)
function oturt(q,z,altM,altT){
  let mn=Infinity; for(const x of [-400,400])for(const y of [altT,432])for(const k of [-160,160]) mn=Math.min(mn,V(x,y,k).applyQuaternion(q).y);
  const c=V(0,(altM+432)/2,0).applyQuaternion(q); return {q:q.clone(),p:V(-c.x,-mn,-c.z+z)};
}
const govde=s=>oturt(gQ(s),gZ(s),gAlt(s),gAlt(s));
function govdeGecis(s,e){
  let q; if(s===5||s===7) q=e<.5?gQ(s-1).clone().slerp(I,yum(e*2)):I.clone().slerp(gQ(s),yum(e*2-1)); else q=gQ(s-1).clone().slerp(gQ(s),yum(e));
  return oturt(q,kar(gZ(s-1),gZ(s),yum(e)),kar(gAlt(s-1),gAlt(s),yum(e)),gAlt(s));
}
function duranD(id,s){                        // s. adımın sonundaki duruş
  const a=A[id]; if(s>=a.kur) return govde(s);
  if(id==='sol') return merkezle(QY.yan,a.C,V(0,9,180));
  if(id==='sag') return merkezle(QY.sagYatik,a.C,V(0,9,s<3?-180:-420));
  return merkezle(QY.ters,a.C,V(0,9,430));    // üst panel, delikli yüzü yukarıda
}
const YIGIN={altRaf:[I,9],ustRaf:[I,27],arka:[QY.sirt,45]};
const baslangicD=(id,s)=>YIGIN[id]?merkezle(YIGIN[id][0],A[id].C,V(0,YIGIN[id][1],370)):duranD(id,s-1);
function yariY(q,h){const {x,y,z,w}=q;return Math.abs(2*(x*y+z*w))*h[0]+Math.abs(1-2*(x*x+z*z))*h[1]+Math.abs(2*(y*z-x*w))*h[2];}

function anaD(id,s,t){
  const a=A[id], pl=PLAN[s]; if(s<a.adim) return null;
  if(s===BITIS) return govde(s);
  const h=pl.har[id];
  if(h){
    const u=t-h.t0, D0=baslangicD(id,s); if(u<=0) return D0;
    const D1=govde(s); if(u>=h.a+h.b+h.c) return D1;
    const c0=nokta(D0,a.C), c1=nokta(D1,a.C), pay=(id==='ust'?V(0,110,0):V(140,0,0)).applyQuaternion(D1.q), c2=c1.clone().add(pay);
    const e1=yum(u/h.a), e2=yum((u-h.a)/h.b), e3=yum((u-h.a-h.b)/h.c), q=D0.q.clone().slerp(D1.q,e1);
    const c=V(kar(c0.x,c2.x,e1), Math.max(kar(c0.y,c2.y,e1),yariY(q,a.h)+(YIGIN[id]&&s===3?YIGIN[id][1]-9:0)), kar(c0.z,c2.z,e2)); c.lerp(c1,e3);
    return merkezle(q,a.C,c);
  }
  const e=id==='ust'&&s===8?Math.max(0,t-pl.tg)/.6:t/pl.tg; if(e>=1) return duranD(id,s);
  if(a.adim===s){const D=duranD(id,s), k=1-yum(e); if(s===1) D.p.x+=(id==='sol'?-1:1)*90*k; else D.p.z+=200*k; return D;}
  if(s-1>=a.kur) return govdeGecis(s,e);
  const D0=duranD(id,s-1), D1=duranD(id,s), q=D0.q.clone().slerp(D1.q,yum(e));
  return merkezle(q,a.C,nokta(D0,a.C).lerp(nokta(D1,a.C),yum(e)));
}

/* ---------- Adım planları: kim, ne zaman, nereden ---------- */
const TEZ_Z={1:410,2:410,5:275,6:275,7:265,8:650,9:660}, ARALIK={mil:26,kavela:24,kilit:26,vida:34,ayakVidasi:34,ayak:62};
const YAKLAS={mil:62,kavela:45,kilit:60,vida:75,ayakVidasi:60,ayak:60}, YUVA_Y={mil:36,vida:0,ayakVidasi:15,kilit:0};
const YATIK=donQ(1,0,0,PI/2);
const KAHRAMAN={1:p=>p.tasiyici==='sol'&&p.P[1]===255&&p.P[2]===70, 2:p=>p.tasiyici==='sol'&&p.P[1]===69&&p.P[2]===108, 5:p=>p.tasiyici==='altRaf'&&p.P[0]>0&&p.P[2]===70,
  6:p=>p.P[0]>0&&p.P[2]===126, 7:p=>p.P[0]===0, 8:p=>p.P[0]>0&&(p.tip==='mil'?p.P[2]===-80:p.P[2]===120), 9:p=>p.tasiyici==='sol'&&p.P[2]===80};
// Kamera kadrajları: A başlangıç, K yakın çekim, B adım sonu (kutular mm)
const KAM={
  1:{A:{k:[[-200,0,-345],[200,40,480]],az:.32,el:.98},K:{az:.5,el:.55,r:85},B:{k:[[-200,0,-345],[200,45,345]],az:.28,el:.92}},
  2:{A:{k:[[-200,0,-345],[200,45,480]],az:.28,el:.96},K:{az:.5,el:.55,r:85},B:{k:[[-200,0,-345],[200,45,345]],az:.24,el:.9}},
  3:{A:{k:[[-390,0,-200],[390,700,520]],az:.45,el:.42},B:{k:[[-190,0,-165],[190,800,165]],az:.6,el:.3}},
  4:{A:{k:[[-190,0,-720],[190,900,165]],az:.62,el:.36},B:{k:[[-190,0,-165],[190,800,165]],az:.5,el:.26}},
  5:{A:{k:[[-400,0,-190],[400,320,300]],az:.3,el:.55},K:{az:.34,el:.42,r:75},B:{k:[[-400,0,-190],[400,320,190]],az:.35,el:.68}},
  6:{A:{k:[[-400,0,-190],[400,320,390]],az:.32,el:.5},K:{az:.34,el:.42,r:80},B:{k:[[-400,0,-190],[400,320,250]],az:.42,el:.42}},
  7:{A:{k:[[-400,0,-160],[400,440,300]],az:.35,el:.32},K:{az:.45,el:.25,r:80},B:{k:[[-400,0,-160],[400,440,160]],az:.4,el:.28}},
  8:{A:{k:[[-400,0,-360],[400,470,530]],az:.32,el:.6},K:{az:.4,el:.5,r:85},B:{k:[[-400,0,-360],[400,455,390]],az:.36,el:.56}},
  9:{A:{k:[[-400,0,-360],[400,600,480]],az:.4,el:.4},K:{az:.7,el:.02,r:75},B:{k:[[-400,0,-360],[400,455,-40]],az:.45,el:.24}},
  10:{A:{k:[[-440,0,-160],[440,760,160]],az:.52,el:.24},B:{k:[[-425,0,-160],[425,600,160]],az:.3,el:.14}},
};
const PLAN={}, gel=s=>s===8?PLAN[s].tg+.6:0;
function planYap(s){
  const pl=PLAN[s]={tg:s===5||s===7?2:s===8?1.7:s===1?.9:s===BITIS?.4:1.1,har:{},ol:new Map(),kahraman:null,son:0,kam:[]};
  let t=pl.tg+(s===8?1.1:.35);
  if(s===3) for(const id of ['arka','ustRaf','altRaf']){pl.har[id]={t0:t,a:1.05,b:.6,c:.65};t+=2.05;}
  if(s===4){pl.har.sag={t0:t,a:1.4,b:.8,c:.9};t+=3;}
  if(s===9){pl.har.ust={t0:t,a:1.3,b:.8,c:.8};t+=2.8;}
  const gr=TIP_SIRA.map(tip=>KUCUK.filter(k=>k.adim===s&&k.tip===tip)).filter(g=>g.length).sort((a,b)=>['mil','kavela','kilit','vida','ayakVidasi','ayak'].indexOf(a[0].tip)-['mil','kavela','kilit','vida','ayakVidasi','ayak'].indexOf(b[0].tip));
  gr.forEach((g,gi)=>{
    const tip=g[0].tip,i0=Math.max(0,g.findIndex(KAHRAMAN[s])),dizi=[g[i0],...g.filter((_,i)=>i!==i0)],kilit=tip==='kilit',vid=!!VIDALANMA[tip];
    dizi.forEach((p,i)=>{
      const x=(i-(dizi.length-1)/2)*ARALIK[tip], z=TEZ_Z[s]+gi*78;
      p.tez=tip==='kilit'?{p:V(x,13.7,z),q:I}:tip==='ayak'?{p:V(x,60,z),q:QY.ters}:{p:V(x,4.6,z),q:YATIK};
      p.via=tip==='kilit'?(s===9?'on':p.tasiyici==='ustRaf'?'ust':null):null;
      const ev=i===0?{t0:t,g:1.15,d:vid?2.7:.75,w:kilit?.45:0,k:kilit?1.4:0}:{t0:t+(i-1)*.17,g:p.via?1.3:.95,d:vid?1.7:.55,w:0,k:kilit?.6:0};
      ev.bit=ev.t0+ev.g+ev.d+ev.w+ev.k; pl.ol.set(p.id,ev);
      if(i===0){ if(gi===0) pl.kahraman={p,ev}; t=ev.bit+(gi===0?.55:.1); }
    });
    t=Math.max(...dizi.map(p=>pl.ol.get(p.id).bit))+.2;
  });
  if(s===BITIS) t=6.4;
  pl.son=t+.35;
  if(ALYAN.adimlar.includes(s)&&pl.kahraman){
    const {p,ev}=pl.kahraman; pl.alyan={p,t1:ev.t0+ev.g+(p.tip==='kilit'?ev.d+ev.w:0),t2:ev.bit};
  }
  const {A:kA,K:kK,B:kB}=KAM[s];
  if(pl.kahraman){
    const {p,ev}=pl.kahraman,k=K3.get(p.id),D=anaD(p.tasiyici,s,ev.t0),o=k.o.clone().applyQuaternion(D.q),c=nokta(D,k.P).addScaledVector(o,s===9?8:24),r=kK.r;
    const yak={k:[[c.x-r,c.y-r,c.z-r*.5],[c.x+r,c.y+r,c.z+r*.5]],az:kK.az,el:kK.el};
    pl.kam=[{t:0,...kA},{t:ev.t0+.1,...kA},{t:ev.t0+ev.g,...yak},{t:ev.bit+.1,...yak},{t:ev.bit+1.1,...(s===6||s===8?kA:kB)},{t:Math.max(ev.bit+1.2,pl.son),...kB}];
  } else pl.kam=[{t:0,...kA},{t:pl.son*(s===BITIS?.15:.45),...kA},{t:pl.son*(s===BITIS?1:.85),...kB}];
}

/* ---------- Bir küçük parçanın t anındaki yeri ---------- */
const AC=-PI/2;                               // kilit: dışarıdan bakınca saat yönünde çeyrek tur
function kucukYer(p,s,t,Ds){
  const D=Ds[p.tasiyici]; if(p.adim>s||!D) return null;
  const k=K3.get(p.id), out=k.o.clone().applyQuaternion(D.q), son=nokta(D,k.P), qs=D.q.clone().multiply(k.Q), kilit=p.tip==='kilit';
  const dq=a=>qs.clone().multiply(donQ(0,1,0,a)), ev=p.adim===s?PLAN[s].ol.get(p.id):null;
  if(!ev||t>=ev.bit) return {p:son,q:dq(kilit?AC:0),b:1};
  const L=YAKLAS[p.tip], v=VIDALANMA[p.tip], aci=o=>v?Math.min(o,v.l)/v.h*2*PI:0;
  let u=t-ev.t0;
  if(u<=0) return {p:p.tez.p.clone(),q:p.tez.q.clone(),b:gecis(gel(s),gel(s)+.35,t)};
  if(u<ev.g){
    const e=yum(u/ev.g), yk=son.clone().addScaledVector(out,L), q1=dq(aci(L)), P=p.tez.p.clone(); let q,x;
    if(p.via){
      const ara=yk.clone(); if(p.via==='ust') ara.y=440; else ara.z=60;
      if(e<.6){const f=e/.6;x=P.lerp(ara,f);x.y+=Math.sin(PI*f)*(p.via==='ust'?150:60);q=p.tez.q.clone().slerp(q1,yum(f*1.2));}
      else{x=ara.lerp(yk,(e-.6)/.4);q=q1;}
    } else {x=P.lerp(yk,e);x.y+=Math.sin(PI*e)*90;q=p.tez.q.clone().slerp(q1,yum(e*1.25));}
    return {p:x,q,b:1};
  }
  u-=ev.g;
  if(u<ev.d){
    const x=u/ev.d, o=v?(x<.2?kar(L,v.l,yum(x/.2)):v.l*(1-(x-.2)/.8)):L*(1-yum(x));
    return {p:son.addScaledVector(out,o),q:dq(aci(o)),b:1};
  }
  u-=ev.d+ev.w; return {p:son,q:dq(ev.k?AC*yum(u/ev.k):0),b:1};
}
for(let s=1;s<=BITIS;s++) planYap(s);

/* s. adımın t anında bütün parçaların duruşu: {id: {p,q,b} | null}. null = henüz sahnede değil. */
function durus(s,t){
  const Ds={}, D={}, pl=PLAN[s];
  for(const a of ANA){
    const d=Ds[a.id]=anaD(a.id,s,t), yeni=a.adim===s, t0=yeni&&(pl.har[a.id]||s===8)?pl.tg:0;      // yeni gelen parça büyüyerek belirir; yığın, yer açılınca
    D[a.id]=d&&(!yeni||t>t0)?{p:nokta(d,A[a.id].C),q:d.q.clone(),b:yeni?gecis(t0,t0+.35,t):1}:null;
  }
  for(const p of KUCUK) D[p.id]=kucukYer(p,s,t,Ds);
  D.alyan=null;
  if(pl.alyan){
    const {p,t1,t2}=pl.alyan,h=D[p.id],kilit=p.tip==='kilit',din={p:V(kilit||s===1?145:150,2.6,TEZ_Z[s]-6),q:YATIK};
    const giris=gecis(t1-(kilit?1.25:1.15),t1-.2,t),cikis=gecis(t2+.15,t2+1,t),e=yum(giris)*(1-yum(cikis));
    const ust=YUVA_Y[p.tip]-1.8+34*(1-gecis(t1-.2,t1,t)+gecis(t2,t2+.15,t));
    const hq=h.q.clone().multiply(donQ(0,1,0,kilit?PI:PI/3)), hp=V(0,ust,0).applyQuaternion(h.q).add(h.p);
    const x=din.p.clone().lerp(hp,e); x.y+=Math.sin(PI*e)*70;
    D.alyan={p:x,q:din.q.clone().slerp(hq,e),b:gecis(gel(s),gel(s)+.35,t)};
  }
  D.minder=s===BITIS?{p:V(MINDER.c[0],MINDER.c[1]+280*(1-yum((t-.5)/1.4)),MINDER.c[2]),q:new THREE.Quaternion(),b:1}:null;
  return D;
}

// Filmde adımlar kısalır: gövdenin dönmesi ve ilk parçadan önceki bekleme (saniye)
const FILM = { hazirlik: { 5: 1.4, 7: 2, 8: 1.3 }, bekleme: { 3: .4, 8: 1 } };

return { TOPLAM, BITIS, ANA, KUCUK, PARCALAR, LISTE, GEO, TIPMAL, MAL, PLAN, VIDALANMA, TIP_SIRA, KAHRAMAN, FILM, durus };
}
