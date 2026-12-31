// zb-yol: planlayici/anlama.js
// zb-ne: İnternetsiz anlama ve kalemle düzenleme
(()=>{
const AD=['pazar','pazartesi','salı','çarşamba','perşembe','cuma','cumartesi'];
const HARF='a-zçğıöşü';
const gunSonra=(n,d=gunu())=>{const t=new Date(d+'T12:00');t.setDate(t.getDate()+n);return gunu(t)};
const haftaGunu=d=>new Date(d+'T12:00').getDay();
const sonraki=n=>gunSonra((n-haftaGunu(gunu())+7)%7);
const hm=n=>yazSaat(Math.min(1439,Math.max(0,n)));
const yeniId=(()=>{let n=0;return()=>Date.now()+ ++n})();
const buyuk=s=>s?s[0].toLocaleUpperCase('tr')+s.slice(1):s;
function duz(c){let s=' '+kucuk(c).replace(/['’]/g,' ').replace(/[!?,;]/g,' ').replace(/\.(?=\s|$)/g,' ')+' ';
 const N={bir:1,birer:1,iki:2,'üç':3,'dört':4,'beş':5,'altı':6,yedi:7};
 s=s.replace(/ (bir|birer|iki|üç|dört|beş|altı|yedi)(?= (buçuk )?(saat|dakika|dk|gün|görev|hafta|ay)\S*)/g,(_,x)=>' '+N[x]).replace(/ (\d+) buçuk /g,' $1.5 ').replace(/ yarım saat\S*/g,' 30 dakika');
 return s.replace(/\s+/g,' ')}
// Ad karşılaştırma: ekler yüzünden kayıt kaçmasın
const BOS=new Set('görev görevi görevimi görevini görevimde çalışma çalışmam çalışması çalışmasını çalışmamı ders dersi dersini dersimi sınav sınavı sınavını sınavımı sınavlar sınavlardan takvim takviminden listeden plandan programdan planladığım yarınki bugünkü yarın bugün saat lütfen rutini rutinini sil siler kaldır çıkar iptal et misin mi ve'.split(' '));
const kokler=q=>duz(q).trim().split(' ').filter(w=>w.length>1&&!BOS.has(w));
const ortak=(a,b)=>{let i=0;while(i<a.length&&a[i]===b[i])i++;return i===Math.min(a.length,b.length)&&i>1||i>=Math.max(4,Math.min(a.length,b.length)-2)};
const uyar=(q,ad)=>{const Q=kokler(q),A=duz(ad).trim().split(' ');return Q.length>0&&Q.every(w=>A.some(a=>ortak(w,a)))};
const tamAd=(q,ad)=>{const Q=kokler(q),A=kokler(ad);return Q.length===A.length&&uyar(q,ad)};
const tumKayit=()=>[...(V.etkinlik||[]).filter(e=>e.tarih>=gunu()).map(x=>({tur:'etkinlik',x})),...V.gorevler.filter(x=>!x.bitti).map(x=>({tur:'gorev',x})),...V.rutin.esnek.map(x=>({tur:'esnek',x})),...V.rutin.sabit.map(x=>({tur:'sabit',x}))];
function bul(q){const L=tumKayit().filter(k=>uyar(q,k.x.ad));
 // Tam ad önce gelir; sınav varsa ona ait çalışma da eklenir
 const tam=L.filter(k=>tamAd(q,k.x.ad)),M=tam.length?tam:L,s=M.filter(k=>k.tur==='etkinlik'&&sinavMi(k.x));
 if(s.length){const c=s.map(k=>calismasi(k.x)).filter(Boolean);return{L:[...s,...c.map(x=>({tur:'gorev',x}))],hazir:tam.length>0}}
 return{L:M,hazir:false}}
function secim(baslik,liste,etiket,isaretli=true,tamam='Onayla'){return new Promise(ok=>{
 const d=el('dialog','',document.body);el('h2',baslik,d).style.whiteSpace='pre-line';
 const C=liste.map(x=>{const l=el('label','',d),c=el('input','',l);c.type='checkbox';c.checked=typeof isaretli==='function'?isaretli(x):isaretli;c.style.cssText='display:inline;width:auto;min-height:0;margin-right:10px';l.append(etiket(x));return c});
 const s=el('div','',d);s.className='dugmeler';let son=null;
 const b=(y,c,fn)=>{const k=el('button',y,s);k.type='button';k.className=c;k.onclick=()=>{fn();d.close()}};
 b('Vazgeç','',()=>{});b(tamam,'ana',()=>son=liste.filter((x,i)=>C[i].checked));
 d.onclose=()=>{d.remove();ok(son)};d.showModal()})}
const bildir=m=>{$('kocKart').textContent=m;return true};
// Onay → uygula → geri alınabilir → yeni uyarıları söyle
async function yap(ozet,fn){if(!await onayla(ozet,'Onayla'))return true;const once=new Set(plan().uyarilar);
 degistir(ozet.split('\n')[0],fn);const u=plan().uyarilar.filter(x=>!once.has(x));
 bildir('✓ Uygulandı.'+(u.length?'\n⚠ '+u.join('\n⚠ '):''));return true}
const olay=(ad,tarih,bas,dk)=>{(V.etkinlik??=[]).push({id:yeniId(),ad,tarih,bas:hm(bas),son:hm(bas+dk),ozel:true,hazirlik:0})};
const gorev=(ad,sure,ek={})=>{const g={id:yeniId(),ad,sure,tip:'tek',oncelik:2,hazirlik:0,...ek};V.gorevler.push(g);return g};
const oGun=(ad,sure,t)=>gorev(ad,sure,{baslama:t,son:t+'T23:59'});
const rutinEkle=(ad,sure,ek={})=>{V.rutin.esnek=[...V.rutin.esnek.filter(x=>x.ad!==ad),{ad,sure,en:'09:00',gec:'20:00',aralik:1,tbas:gunu(),...ek}]};
const sabitEkle=(ad,bas,dk,ek={})=>{V.rutin.sabit=[...V.rutin.sabit,{ad,bas:hm(bas),son:hm(bas+dk),hazirlik:0,...ek}]};
const unut=()=>localStorage.removeItem('pl-onceki');
const tatil=t=>V.rutin.tatil=[...new Set([...(V.rutin.tatil||[]).filter(x=>x>=gunu()),t])];
const istisna=(t,s)=>{(V.istisna??={})[t]=s;unut()};
const gunPlani=t=>plan().gunler.find(d=>d.tarih===t)?.bloklar||[];
const gunGorevleri=t=>[...new Map(gunPlani(t).filter(b=>b.id&&b.tur==='gorev').map(b=>[b.id,V.gorevler.find(g=>g.id===b.id)])).values()].filter(Boolean);
const atla=(liste,ad,t)=>V.rutin[liste]=V.rutin[liste].map(x=>x.ad===ad?{...x,atla:[...(x.atla||[]),t]}:x);
// Bir bloğu yalnız o gün için başka saate taşı
function tasi(b,t,yeni){const sure=dak(b.son)-dak(b.bas);const e=(V.etkinlik||[]).find(e=>e.ad===b.ad&&e.tarih===t&&e.bas===b.bas);
 unut();
 if(e){const c=calismasi(e);Object.assign(e,{bas:hm(yeni),son:hm(yeni+sure)});if(c)c.son=t+'T'+e.bas}
 else if(b.id){V.kabul=[...(V.kabul||[]).filter(k=>!(k.id===b.id&&k.tarih===t)),{id:b.id,ad:b.ad,tarih:t,bas:hm(yeni),son:hm(yeni+sure)}]}
 else{atla(b.tur==='sabit'?'sabit':'esnek',b.ad,t);olay(b.ad,t,yeni,sure)}}
function sil(k){const x=k.x;
 if(k.tur==='etkinlik'){const c=calismasi(x);V.etkinlik=V.etkinlik.filter(y=>y!==x);if(c)V.gorevler=V.gorevler.filter(y=>y!==c)}
 else if(k.tur==='gorev')V.gorevler=V.gorevler.filter(y=>y!==x);
 else V.rutin[k.tur]=V.rutin[k.tur].filter(y=>y!==x)}
const tarifi=k=>k.x.ad+(k.x.tarih?' · '+tarihli(k.x.tarih+'T12:00'):'')+({gorev:' · görev',esnek:' · rutin',sabit:' · sabit',etkinlik:''})[k.tur];
async function silAkisi(q){const{L,hazir:sinav}=bul(q);
 if(!L.length)return bildir('Bu adda kayıt bulamadım: '+q.trim()+'. Hiçbir şey değişmedi.');
 const S=await secim('Hangileri silinsin?',L,tarifi,sinav||L.length===1,'Sil');
 if(!S?.length)return true;degistir(S.map(k=>k.x.ad).join(', ')+' silindi',()=>S.forEach(sil));return true}

window.akilliKomut=async c=>{
 const s=duz(c),bugun=gunu(),yarin=gunSonra(1);let m;
 const GUNLU=new RegExp(`(?<![${HARF}])(pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar)(?![${HARF}])`,'g');
 const gunler=[...s.matchAll(GUNLU)].map(x=>AD.indexOf(x[1]));
 const tarih=/ yarın/.test(s)?yarin:/ bugün/.test(s)?bugun:gunler.length===1&&!/ her /.test(s)?sonraki(gunler[0]):null;
 const zm=s.match(/ saat (\d{1,2})(?:[.:](\d\d))?(?!\d)/)||s.match(/ (\d{1,2})[.:](\d\d)(?= )/)||s.match(/ (\d{1,2})(?:[.:](\d\d))? (?:da|de|ta|te)(?= )/);
 const saat=zm&&+zm[1]<24?+zm[1]*60+(+zm[2]||0):null;
 const sureler=[...s.matchAll(/ (\d+(?:\.5)?) ?(saat|dakika|dk)\S*/g)].filter(x=>!(x[2]==='saat'&&s.slice(x.index+x[0].length).startsWith(' geç'))).map(x=>Math.round(+x[1]*(x[2]==='saat'?60:1)));
 const sure=sureler[0];
 const gunAdi=t=>tarihli(t+'T12:00');

 if(/sosyal medya/.test(s))return bildir('Bu uygulama telefondaki sosyal medya kullanımını ölçemez ve sınırlayamaz. Telefonunun “Dijital Denge” ayarından uygulama süresi sınırı koyabilirsin.');
 if(/ (haftalık|1 haftalık) program.*sil/.test(s)){const son=gunSonra(7),L=tumKayit().filter(k=>k.tur==='etkinlik'&&k.x.tarih<son||k.tur==='gorev'&&k.x.tip==='tek');
  const S=await secim('Bu haftadan neler silinsin? Rutinler ve alışkanlıklar kalır. Sınavlar işaretsiz gelir.',L,tarifi,k=>!/sınav|çalışması/i.test(k.x.ad),'Sil ve yeniden kur');
  if(S)degistir('Hafta yeniden kuruldu',()=>{S.forEach(sil);unut()});return true}
 if(/kalk/.test(s)&&/kademeli/.test(s)){const T=[...s.matchAll(/ (\d{1,2})[.:](\d\d)/g)].map(x=>+x[1]*60+ +x[2]);if(T.length<2)return bildir('Hedef saati ve şu an kalktığın saati yaz.');
  const[h,n]=T,adim=Math.ceil((n-h)/15);return yap(`Kalkış ${hm(n)} → ${hm(h)}: her gün 15 dk erken, ${adim} günde.`,()=>{for(let i=1;i<=adim;i++)istisna(gunSonra(i),hm(Math.max(h,n-15*i)));V.rutin.kalk=hm(h)})}
 if(/ her (sabah|gün)/.test(s)&&/uyan|kalk/.test(s)&&saat!==null)return yap(`Kalkış saati her gün ${hm(saat)} olacak.`,()=>{V.rutin.kalk=hm(saat);unut()});
 if(/ her (gece|akşam|gün)/.test(s)&&/uyu|yat/.test(s)&&saat!==null)return yap(`Yatış ${hm(saat)}; o saatte hatırlatacağım.`,()=>{V.rutin.yat=hm(saat);V.rutin.sabit=V.rutin.sabit.filter(x=>x.ad!=='Uyku vakti');sabitEkle('Uyku vakti',saat,5);unut()});
 if(/ geç uyandım| geç kalktım/.test(s)){const d=sure||60;return yap(`Bugünün başlangıcı ${d} dk ileri alınıp yeniden planlanacak.`,()=>istisna(bugun,hm(dak(V.istisna?.[bugun]||V.rutin.kalk)+d)))}
 if(/önce görev koyma/.test(s)&&saat!==null){const t=tarih||yarin;return yap(`${gunAdi(t)}: ${hm(saat)} öncesine görev konmayacak. Sabit dersler kalır.`,()=>istisna(t,hm(saat)))}
 if(/sonra (görev|ders|çalışma)? ?(planlama|koyma)/.test(s)){const h=saat??((m=s.match(/ (\d{1,2}) den sonra/))?(+m[1]<12?+m[1]+12:+m[1])*60:null);if(h!==null){const bitis=/bu hafta/.test(s)?sonraki(0):null;
  return yap(`${bitis?'Bu hafta':'Her gün'} ${hm(h)} sonrasına görev konmayacak.`,()=>{if(bitis)V.rutin.gecSinir={saat:hm(h),bitis};else V.rutin.calSon=hm(h);unut()})}}
 if(/hiçbir görev yapmak istemiyorum|müsait değilim/.test(s)){const t=tarih||bugun;return yap(`${gunAdi(t)}: görev ve ders konmayacak, gün dinlenmeye ayrılacak. Sınav ve randevular kalır.`,()=>{tatil(t);unut()})}
 if(/tamamlanmamış.*yarına|yarına (aktar|devret)/.test(s)){const L=gunGorevleri(bugun);if(!L.length)return bildir('Bugün bekleyen görev yok.');
  return yap('Yarına aktarılacak:\n'+L.map(g=>g.ad).join('\n'),()=>L.forEach(g=>{g.ertelendi=bugun;if(g.tip==='tek')g.baslama=yarin}))}
 if((m=s.match(/(\d+) görev\S* (?:yalnızca |sadece )?(\d+) tanesini/))||/ (1|bir) görevi tamamladım/.test(s)){const L=gunPlani(bugun).filter(b=>b.id&&V.gorevler.some(g=>g.id===b.id));if(!L.length)return bildir('Bugün planda görev yok.');
  const S=await secim('Hangilerini tamamladın?'+(m?' Kalanlar yarına geçer.':''),L,b=>b.bas+' '+b.ad,false);if(!S)return true;
  return degistir('Tamamlananlar işlendi',()=>{S.forEach(b=>{const g=V.gorevler.find(g=>g.id===b.id),d=dak(b.son)-dak(b.bas);V.kayit.push({id:g.id,ad:g.ad,sonuc:'yapildi',gercek:d,dk:d,gun:bugun,tam:false,saat:+b.bas.slice(0,2),zaman:Date.now()});
    if(g.tip==='tek'&&g.sure>d){g.sure-=d;g.kismi=true}else{g.yapildi=bugun;if(g.tip==='tek')g.bitti=true}});
   if(m)L.filter(b=>!S.includes(b)).forEach(b=>{const g=V.gorevler.find(g=>g.id===b.id);g.ertelendi=bugun;if(g.tip==='tek')g.baslama=yarin});unut()}),true}
 if(/önem sırasına/.test(s))return yap('Plan öncelik, son tarih ve süreye göre baştan dizilecek.',unut);
 if(/en düşük öncelikli.*sil/.test(s)){const t=tarih||yarin,L=gunGorevleri(t).sort((a,b)=>(a.oncelik||2)-(b.oncelik||2)||(b.son||'9').localeCompare(a.son||'9'));if(!L.length)return bildir(gunAdi(t)+' için görev yok.');
  const g=L[0],b=gunPlani(t).find(b=>b.id===g.id);return yap(`${g.ad} silinecek, yerine ${b.bas} saatinde ${sure||60} dk dinlenme konacak.`,()=>{sil({tur:'gorev',x:g});olay('Dinlenme',t,dak(b.bas),sure||60)})}
 // Saatle taşıma / erteleme
 if(saat!==null&&/görev\S*.*(taşı|ertele)/.test(s)){const t=tarih||bugun,b=gunPlani(t).find(b=>dak(b.bas)===saat);if(!b)return bildir(`${gunAdi(t)} ${hm(saat)} saatinde başlayan iş yok.`);
  const hedef=(m=s.match(/(\d{1,2})[.:](\d\d) (?:e|a|ye|ya)(?= )/))?+m[1]*60+ +m[2]:saat+(sure||60);return yap(`${b.ad}: ${hm(saat)} → ${hm(hedef)}`,()=>tasi(b,t,hedef))}
 if(/ (sil|siler misin|kaldır|çıkar)( |$)/.test(s)&&!/program/.test(s)){const q=s.replace(/ (sil|siler|kaldır|çıkar)( misin)?( lütfen)? .*$| (sil|kaldır|çıkar)( lütfen)? $/,' ');
  if(/ ve /.test(q)){for(const p of q.split(' ve '))await silAkisi(p);return true}return silAkisi(q)}
 if(/ (iptal( et)?|yapmayacağım) $/.test(s)){const q=s.replace(/ (iptal( et)?|yapmayacağım) $/,' ');
  if(tarih){const L=gunPlani(tarih).filter(b=>uyar(q,b.ad));if(!L.length)return bildir(`${gunAdi(tarih)} planında bu adda iş yok.`);
   const S=await secim(gunAdi(tarih)+': yalnız bu gün iptal edilsin',L,b=>b.bas+' '+b.ad,L.length===1);if(S?.length)degistir('İptal edildi',()=>{S.forEach(b=>{const g=V.gorevler.find(g=>g.id===b.id),e=(V.etkinlik||[]).find(e=>e.ad===b.ad&&e.tarih===tarih);if(g)g.ertelendi=tarih;else if(e)sil({tur:'etkinlik',x:e});else atla(b.tur==='sabit'?'sabit':'esnek',b.ad,tarih)});unut()});return true}
  return silAkisi(q)}
 if((m=s.match(/^ (.+?) (bitirdim|tamamladım|yaptım) $/))&&!/yarısını/.test(s)){const L=V.gorevler.filter(g=>!g.bitti&&uyar(m[1],g.ad));if(!L.length)return bildir('Bu adda görev bulamadım.');
  const S=await secim('Tamamlandı olarak işaretlensin',L,g=>g.ad,L.length===1);if(S?.length)degistir('Tamamlandı',()=>S.forEach(g=>{g.yapildi=bugun;if(g.tip==='tek')g.bitti=true}));return true}
 // Boş zamanı doldur
 if(/(en önemli|verimli)/.test(s)&&/boş zaman/.test(s)){const t=tarih||bugun;let kalan=sure||120;
  const G=V.gorevler.filter(g=>!g.bitti&&g.tip==='tek'&&!(g.baslama>t)).sort((a,b)=>(b.oncelik||2)-(a.oncelik||2)||(a.son||'9').localeCompare(b.son||'9'));
  const n=new Date();let bas=Math.max(t===bugun?Math.ceil((n.getHours()*60+n.getMinutes())/5)*5:0,dak(V.rutin.calBas||'09:00'));const E=[];
  const dolu=gunPlani(t).filter(b=>b.tur!=='gorev'&&b.tur!=='arge');
  for(const g of G){let d=Math.min(kalan,g.sure);if(d<15)continue;for(const b of dolu)if(bas<dak(b.son)+15&&bas+d+15>dak(b.bas)-b.hazirlik)bas=dak(b.son)+15;
   if(bas+d>dak(V.rutin.calSon||'22:00'))break;E.push({id:g.id,ad:g.ad,tarih:t,bas:hm(bas),son:hm(bas+d)});bas+=d+15;kalan-=d;if(kalan<15)break}
  if(!E.length)return bildir('Yerleştirilecek görev ya da boşluk yok.');return yap('Yerleştirilecek:\n'+E.map(e=>`${e.bas}–${e.son} ${e.ad}`).join('\n'),()=>{V.kabul=[...(V.kabul||[]),...E];unut()})}
 // Aylık
 if((m=s.match(/her ayın (ilk günü|\d{1,2})/))){const g=m[1]==='ilk günü'?1:+m[1],ad=/fatura/.test(s)?'Faturaları kontrol et':/bütçe/.test(s)?'Bütçeyi kontrol et':'Aylık hatırlatma';
  return yap(`${ad}: her ayın ${g}. günü ${hm(saat??540)}`,()=>sabitEkle(ad,saat??540,15,{ayinGunu:g}))}
 if(/2 litre su|su içme/.test(s))return yap('Su hatırlatması: her gün 10:00, 13:00, 16:00, 19:00 (her biri yarım litre).',()=>[600,780,960,1140].forEach(t=>sabitEkle('Su iç',t,5)));
 if(/haftalık değerlendirme/.test(s))return yap(`Haftalık değerlendirme: her pazar ${hm(saat??1080)}, 30 dk`,()=>sabitEkle('Haftalık değerlendirme',saat??1080,30,{gunler:[0]}));
 const isim=()=>buyuk(s.replace(GUNLU,' ').replace(/ saat \d{1,2}([.:]\d\d)?| \d{1,2}[.:]\d\d| \d+(\.5)? ?(saat|dakika|dk)\S*|haftada \d+ ?(gün|kez|kere)?|\d+ (gün|ay|hafta) boyunca/g,' ')
  .replace(new RegExp(` (yarın|bugün|her|bir|1|gün|sabah|akşam|gece|da|de|ta|te|boyunca|çalışmak|istiyorum|gerekiyor|yap|yapmayı|yapmamı|planla|ekle|koy|oluştur|hedefi|sürer|yaklaşık|başlayacak|şekilde|görevi|görev|etmemi|hatırlat|lazım|için|ve)(?![${HARF}])`,'g'),' ').replace(/\s+/g,' ').trim());
 // Birden çok iş
 const parcalar=[...s.matchAll(/ (\d+(?:\.5)?) (saat|dakika|dk)\S* ([^\d]+?)(?= \d| ve \d| ekle| planla| $)/g)];
 if(parcalar.length>1&&tarih){const L=parcalar.map(x=>({ad:buyuk(x[3].replace(/ (ve|ekle|planla)$/,'').replace(/ (hazırlığı|temizliği)$/,' $1').trim()),sure:Math.round(+x[1]*(x[2]==='saat'?60:1))}));
  return yap(`${gunAdi(tarih)}:\n`+L.map(x=>`${x.ad} ${x.sure} dk`).join('\n'),()=>L.forEach(x=>oGun(x.ad,x.sure,tarih)))}
 if(/önce (.+?) (yap )?sonra (.+?) (hazırla|yap)/.test(s))return yap('Araştırma (120 dk), ardından Rapor hazırlama (120 dk). Rapor, araştırma bitmeden planlanmaz. Süreleri kalemle değiştirebilirsin.',()=>{const a=gorev('Araştırma',120);gorev('Rapor hazırlama',120,{onkosul:a.id})});
 if(+(s.match(/(\d+) (farklı )?görev (ekle|oluştur)/)?.[1]||s.match(/(\d+) farklı görev/)?.[1]||0)>1){const n=Math.min(10,+s.match(/(\d+) (farklı )?görev/)[1]);
  const v=await pencere('Görevlerin adları',Array.from({length:n},(_,i)=>({ad:'g'+i,etiket:`${i+1}. görev (boş bırakılabilir)`})));if(!v)return true;
  const L=Object.values(v).filter(Boolean);if(!L.length)return true;const t=tarih||bugun;
  return yap(`${gunAdi(t)}: ${L.length} görev${saat!==null?', '+hm(saat)+' başlangıçlı, 60 dk':', 30 dk, günlük 6 saat sınırıyla'}`,()=>L.forEach((ad,i)=>saat!==null?olay(ad,t,saat+i*75,60):oGun(ad,30,t)))}
 if(/yemek hazırlama ve alışveriş/.test(s))return yap('7 gün boyunca her gün 45 dk yemek hazırlama, ayrıca 1 kez 60 dk alışveriş.',()=>{rutinEkle('Yemek hazırlama',45,{en:'17:00',gec:'19:00',bitis:gunSonra(6)});gorev('Alışveriş',60,{son:gunSonra(2)+'T23:59'})});
 if(/hafta ?sonu/.test(s)&&/ders|çalışma/.test(s))return yap(`Hafta sonuna ${(sure||300)/60} saat ders çalışma.`,()=>gorev('Ders çalışma',sure||300,{baslama:haftaGunu(bugun)===0?bugun:sonraki(6),son:sonraki(0)+'T23:59'}));
 if(/dengeli/.test(s)&&/30 gün|1 ay/.test(s))return yap('30 gün: Ders 120 dk, Spor 45 dk, Kişisel gelişim 30 dk. Aynı adlı rutinin varsa o kalır. Uyku kalkış/yatış saatlerinle korunur.',()=>[['Ders çalışma',120],['Spor',45],['Kişisel gelişim',30]].filter(([a])=>!V.rutin.esnek.some(x=>x.ad===a)).forEach(([a,d])=>rutinEkle(a,d,{gec:'21:00',bitis:gunSonra(29)})));
 if(/dengeli/.test(s)&&/spor/.test(s)){const t=tarih||yarin;return yap(`${gunAdi(t)}: Ders 120 dk, Spor 45 dk, Ev işleri 45 dk`,()=>{oGun('Ders çalışma',120,t);oGun('Spor',45,t);oGun('Ev işleri',45,t)})}
 if(/bütün günümü planla/.test(s)&&saat!==null){const t=tarih||yarin;return yap(`${gunAdi(t)} ${hm(saat)} saatinden başlayarak planlanacak.`,()=>istisna(t,hm(saat)))}
 if(/geriye dönük|teslim etmem gereken/.test(s)&&tarih){const son=tarih===bugun&&gunler.length?gunSonra(7):tarih,d=sure||await sureSor('Proje');return yap(`Proje: ${d/60} saat, ${gunAdi(son)} teslim. Günlere bölünecek.`,()=>gorev('Proje',d,{son:son+'T23:59',oncelik:3}))}
 // Tekrarlayanlar
 const bitis=(m=s.match(/(\d+) (gün|ay|hafta) boyunca/))?gunSonra(+m[1]*({gün:1,hafta:7,ay:30})[m[2]]-1):undefined;
 if((m=s.match(/haftada (\d) ?(gün|kez|kere)/))){const ad=isim();if(ad)return yap(`${ad}: haftada ${m[1]} kez, ${sure||60} dk`,()=>gorev(ad,sure||60,{tip:'haftalik',kez:+m[1]}))}
 if(/ her /.test(s)){const ad=isim(),G=gunler.length?gunler:undefined,d=sure||30;if(!ad)return false;
  if(saat!==null)return yap(`${ad}: ${G?G.map(g=>AD[g]).join(', '):'her gün'} ${hm(saat)}, ${d} dk`,()=>sabitEkle(ad,saat,d,{...(G&&{gunler:G}),...(bitis&&{bitis})}));
  if(sure)return yap(`${V.rutin.esnek.some(x=>x.ad===ad)?'(Mevcut rutinin yerine geçer) ':''}${ad}: ${G?G.map(g=>AD[g]).join(', '):'her gün'}, ${d} dk${bitis?', '+gunAdi(bitis)+' tarihine kadar':''}`,()=>rutinEkle(ad,d,{...(G&&{gunler:G}),...(bitis&&{bitis})}));return false}
 // Belirli gün
 if(tarih&&/(çalışmam gerekiyor|ekle|yap |planla|alışverişi)/.test(s)){const ad=isim();
  if(/toplantı|sınav|randevu/.test(s)&&saat===null)return false;
  if(ad&&saat!==null){const d=sure||60,mola=s.match(/(\d+) dakika mola/);
   return yap(`${ad}: ${gunAdi(tarih)} ${hm(saat)}, ${d} dk${mola?', ardından '+mola[1]+' dk mola':''}`,()=>{olay(mola?buyuk(ad.replace(/(^|\s)(ardından|sonra|mola).*$/i,''))||'Görev':ad,tarih,saat,d);if(mola)olay('Mola',tarih,saat+d,+mola[1])})}
  if(ad&&sure){const arali=/dinlenme/.test(s);return yap(`${arali?'Çalışma':ad}: ${gunAdi(tarih)}, ${sure} dk${arali?', aralarda en az 15 dk dinlenme':''}`,()=>oGun(arali?'Çalışma':ad,sure,tarih))}}
 if(/5 saatlik çalışma|çalışma hedefim/.test(s)&&sure){const t=tarih||yarin;return yap(`Çalışma: ${gunAdi(t)}, ${sure} dk, aralarda dinlenme`,()=>oGun('Çalışma',sure,t))}
 // Var olanı değiştir
 if((m=s.match(/^ (.+?) \d+(\.5)? (saat|dakika|dk) (sürecek|yap|olsun) $/))){const L=tumKayit().filter(k=>(k.tur==='gorev'||k.tur==='esnek')&&uyar(m[1],k.x.ad));
  if(L.length===1)return yap(`${L[0].x.ad}: süre ${sure} dk olacak.`,()=>{L[0].x.sure=sure;L[0].x.kismi=true})}
 if(/boş muyum/.test(s))return yerelKomut('boş saatim '+(tarih===yarin?'yarın':gunler.length?AD[gunler[0]]:'bugün'));
 if(/sınavım var mı/.test(s)){const L=siraliOlaylar().filter(e=>sinavMi(e)&&e.tarih<=gunSonra(6));return bildir(L.map(e=>`${e.ad}: ${gunAdi(e.tarih)} ${e.bas}`).join('\n')||'Bu hafta sınav yok.')}
 return false};

// Kalem: planda görünen her işi düzenle ya da sil
window.blokDuzenle=async(b,t)=>{
 const g=V.gorevler.find(g=>g.id===b.id),e=(V.etkinlik||[]).find(e=>e.ad===b.ad&&e.tarih===t&&e.bas===b.bas);
 const liste=b.tur==='sabit'?'sabit':'esnek',r=!g&&!e&&V.rutin[liste].find(x=>x.ad===b.ad);
 if(!g&&!e&&!r&&b.tur!=='arge')return;
 const uzun=(dak(b.son)-dak(b.bas)+1440)%1440;
 const v=await pencere(b.ad,[{ad:'ad',etiket:'Ad',deger:b.ad},{ad:'bas',etiket:'Başlangıç',type:'time',deger:b.bas},{ad:'sure',etiket:g?'Bu bloğun süresi (dk)':'Süre (dk)',type:'number',inputMode:'numeric',deger:uzun},
  ...(g?[{ad:'kalan',etiket:'Toplam kalan süre (dk)',type:'number',inputMode:'numeric',deger:g.sure},{ad:'son',etiket:'Son tarih (boş olabilir)',type:'datetime-local',deger:g.son||''}]:[])],
  {sil:b.tur!=='arge',denetle:v=>!v.ad?'Ad yaz.':!v.bas?'Saat seç.':!(+v.sure>0)?'Süre sıfırdan büyük olmalı.':g&&!(+v.kalan>0)?'Kalan süre sıfırdan büyük olmalı.':''});
 if(!v)return;
 let hep=!!(g||e);
 if(r&&!r.tarih){const k=await secim((v==='sil'?'Silme':'Değişiklik')+' hangi günler için? İşaretlemezsen yalnız bu gün.',['Her zaman'],x=>x,false,'Devam');if(!k)return;hep=k.length>0}
 if(v==='sil'){if((g||e)&&!await onayla(b.ad+' silinsin mi?','Sil'))return;
  return degistir(b.ad+' silindi',()=>{if(g)sil({tur:'gorev',x:g});else if(e)sil({tur:'etkinlik',x:e});else if(hep||r.tarih)sil({tur:liste,x:r});else atla(liste,r.ad,t);unut()})}
 const yeni=dak(v.bas),d=Math.round(+v.sure),degisti_=v.bas!==b.bas||d!==uzun;
 degistir(v.ad+' düzenlendi',()=>{unut();
  if(g){if(+v.kalan!==g.sure){g.sure=Math.round(+v.kalan);g.kismi=true}g.ad=v.ad;g.son=v.son||undefined;
   if(degisti_)V.kabul=[...(V.kabul||[]).filter(k=>!(k.id===g.id&&k.tarih===t)),{id:g.id,ad:v.ad,tarih:t,bas:v.bas,son:hm(yeni+d)}]}
  else if(e){const c=calismasi(e);Object.assign(e,{ad:v.ad,bas:v.bas,son:hm(yeni+d)});if(c){c.ad=temel(v.ad)+' çalışması';c.son=t+'T'+v.bas}}
  else if(b.tur==='arge')V.rutin.arge=d;
  else if(hep||r.tarih){Object.assign(r,{ad:v.ad},liste==='sabit'?{bas:v.bas,son:hm(yeni+d)}:{sure:d,...(v.bas!==b.bas&&{en:v.bas,gec:v.bas})})}
  else if(degisti_){atla(liste,r.ad,t);olay(v.ad,t,yeni,d)}})};
})();
