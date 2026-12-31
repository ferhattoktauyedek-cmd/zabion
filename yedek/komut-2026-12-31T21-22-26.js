// zb-yol: planlayici/komut.js
// zb-ne: İnternetsiz komutlar: taşıma, tatil, haftalık, yarım, soru
const gunEk=n=>gunu(new Date(Date.now()+n*864e5));
const GUNLER=['pazar','pazartesi','salı','çarşamba','perşembe','cuma','cumartesi'];
function gunBul(t){if(/yarın/.test(t))return gunEk(1);if(/bugün/.test(t))return gunu();
 for(let i=1;i<8;i++){const g=gunEk(i),a=GUNLER[new Date(g+'T12:00').getDay()];if(new RegExp(a+'(?![a-zçğıöşü])|'+a+'(ye|ya) ').test(t+' '))return g}return null}
function kayitBul(q){q=q.replace(/['’](\S*)/g,'').trim();const k=q.replace(/(y?[ıiuüea]|n[ıiuü]|n?[ıiuü]n)$/,'');
 return q?[...(V.etkinlik||[]).filter(e=>e.tarih>=gunu()),...V.gorevler.filter(g=>!g.bitti)].find(x=>kucuk(x.ad).includes(q)||k.length>2&&kucuk(x.ad).includes(k)):null}
function degistir(mesaj,yap){onceki=JSON.stringify({tam:1,g:V.gorevler,e:V.etkinlik||[],r:V.rutin});oncekiEsnek=null;yap();$('geri').hidden=false;degisti(mesaj);$('kocKart').textContent='✓ '+mesaj}
const yazSaat=n=>String(n/60|0).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
async function yerelKomut(c){const t=kucuk(c).trim().replace(/[.!?]+$/,'');let m;if(await window.haritaKomut?.(c)||await window.ekKomut?.(t))return true;const goster=x=>{$('kocKart').textContent=x;return true};
 if(/ne var|planım ne|programım/.test(t)){const g=gunBul(t)||gunu(),d=plan().gunler.find(d=>d.tarih===g);return goster(d?.bloklar.map(b=>b.bas+' '+b.ad).join('\n')||'Kayıt yok.')}
 if(/ne zaman boş|boş (saatim|vaktim)/.test(t)){const g=gunBul(t)||gunu(),d=plan().gunler.find(d=>d.tarih===g),n=new Date();let s=g===gunu()?n.getHours()*60+n.getMinutes():dak(V.rutin.kalk);const L=[];
  const son=dak(V.rutin.yat)<=dak(V.rutin.kalk)?1439:dak(V.rutin.yat);
  for(const b of [...d.bloklar,{bas:yazSaat(son),son:yazSaat(son),hazirlik:0}]){const x=Math.min(son,dak(b.bas)-b.hazirlik);if(x-s>=30)L.push(yazSaat(s)+'–'+yazSaat(x));s=Math.max(s,dak(b.son))}
  return goster(L.length?'Boş: '+L.join(', '):'30 dakikadan uzun boşluk yok.')}
 if(/(tatil|hastayım|izinliyim)/.test(t)&&gunBul(t)){const g=gunBul(t);if(await onayla(tarihli(g+'T12:00')+': ders ve çalışma boşaltılsın mı?'))degistir('Gün boşaltıldı',()=>V.rutin.tatil=[...(V.rutin.tatil||[]).filter(x=>x>=gunu()),g]);return true}
 // Makine işi: başında ve sonunda kısa iş, arası serbest
 if(/çamaşır|bulaşık/.test(t)){const u=t.replace(/\b(bir|iki|üç|dört)\b/g,x=>({bir:1,iki:2,'üç':3,'dört':4})[x]),h=u.match(/saat (\d{1,2})(?:[.:](\d\d))?/),s=u.match(/(\d) saat/),g=GUNLER.findIndex(a=>new RegExp('her '+a+'(?![a-zçğıöşü])').test(u)),tek=g<0?gunBul(u):null;
  if(h&&(g>=0||tek)){let a=+h[1];if(a>=1&&a<=6&&!/sabah|gece/.test(u))a+=12;const bas=a*60+(+h[2]||0),son=bas+(s?+s[1]*60:120),is=/çamaşır/.test(t)?'Çamaşır':'Bulaşık';if(son>1420)return false;
   if(await onayla(`${g>=0?'Her '+GUNLER[g]:tarihli(tek+'T12:00')}:\n${yazSaat(bas)} ${is} makinesini çalıştır\n${yazSaat(son)} ${is} makinesini boşalt\nAradaki süre sana kalır.`))
    degistir(is+' eklendi',()=>[[bas,'çalıştır'],[son,'boşalt']].forEach(([n,y])=>V.rutin.sabit.push({ad:is+' makinesini '+y,bas:yazSaat(n),son:yazSaat(n+15),hazirlik:0,...(g>=0?{gunler:[g]}:{tarih:tek})})));return true}}
 if(m=t.match(/^her (pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar)(?: günü)?(?: saat)? (\d{1,2})(?:[.:](\d\d))?(?:['’]?[dt][ea])? (.+?)(?: var| ekle)?$/)){const bas=(+m[2]>=1&&+m[2]<=6?+m[2]+12:+m[2])*60+(+m[3]||0),ad=m[4][0].toLocaleUpperCase('tr')+m[4].slice(1);if(bas>1380||ad.split(' ').length>4)return false;
  if(await onayla(`Her ${m[1]} ${yazSaat(bas)} ${ad}, 1 saat. Eklensin mi?`))degistir(ad+' haftalık eklendi',()=>V.rutin.sabit.push({ad,bas:yazSaat(bas),son:yazSaat(bas+60),gunler:[GUNLER.indexOf(m[1])],hazirlik:30}));return true}
 if(m=t.match(/^(.+?) yarısını (yaptım|bitirdim)$/)){const g=kayitBul(m[1]);if(!g?.sure)return false;
  if(g.tip==='haftalik')return goster('Haftalık işte yarım kayıt tutulmuyor. Bitince “Yaptım” de.');
  if(g.tip==='gunluk'){const y=g.gunYapilan?.tarih===gunu()?g.gunYapilan.dk:0;degistir(g.ad+': bugünkü kalan yarıya indi',()=>g.gunYapilan={tarih:gunu(),dk:y+Math.round(Math.max(0,g.sure-y)/2)});return true}
  degistir(g.ad+': kalan süre yarıya indi',()=>{g.sure=Math.max(10,Math.round(g.sure/2));g.kismi=true});return true}
 if(m=t.match(/^(.+?) (al|taşı|ertele|çek)$/)){let q=m[1];const g=gunBul(q),s=q.match(/(?:saat )?\b(\d{1,2})(?:[.:](\d\d))?(?:['’]?(?:e|a|ye|ya))?$/);
  if(s)q=q.replace(s[0],'');q=q.replace(/(yarın|bugün|pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar)(a|e|ya|ye)?(?![a-zçğıöşü])/g,'').trim();
  const x=kayitBul(q);if(!x||(!g&&!s))return false;
  if(x.tarih){let h=s?+s[1]:null;if(h>=1&&h<=6)h+=12;const bas=s?h*60+(+s[2]||0):dak(x.bas),sure=dak(x.son)-dak(x.bas),tarih=g||x.tarih;if(bas>1438)return false;
   if(await onayla(`${x.ad}: ${tarihli(tarih+'T12:00')} ${yazSaat(bas)} olsun mu?`))degistir(x.ad+' taşındı',()=>{const c=calismasi(x);Object.assign(x,{tarih,bas:yazSaat(bas),son:yazSaat(Math.min(1439,bas+sure))});if(c)c.son=tarih+'T'+x.bas})}
  else if(g&&!s&&g>gunu())degistir(x.ad+' ertelendi',()=>{x.ertelendi=gunu();if(!x.tip||x.tip==='tek')x.baslama=g});else return false;return true}
 return false}


