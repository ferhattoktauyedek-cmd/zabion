// zb-yol: planlayici/arayuz.js
// zb-ne: Tek giriş kutusu, sade ekran, görsel rutin ayarı
(()=>{
el('style',`#yenile,#cumle~#belge+x{display:none}#geri{position:fixed;bottom:108px;left:50%;transform:translateX(-50%);z-index:3;background:#62EBD3;color:#04181B;box-shadow:0 8px 24px #000a}#geri[hidden]{display:none}
#diger{background:none;border:0;padding:0}#diger>summary{color:var(--s);min-height:36px}.kart{background:var(--c);border:1px solid var(--y);border-radius:16px;padding:10px;margin:8px 0;display:flex;flex-wrap:wrap;gap:6px}.kart input{margin:0;flex:1}.kart input[type=text]{flex-basis:100%}.kart button{margin:0;min-width:40px;padding:6px}.kart button.acik{background:var(--v);color:#04181B}`,document.head);
const g=$('geri');document.body.append(g);let z;new MutationObserver(()=>{if(!g.hidden){clearTimeout(z);z=setTimeout(()=>g.hidden=true,12000)}}).observe(g,{attributes:true});
g.textContent='Geri al';$('koc').append($('anlasilan'));$('simdi').after($('koc'));
const d=el('details','');d.id='diger';const oz=el('summary','',d);$('koc').after(d);d.append($('uyari'),$('oneri'),$('sinavlar'));
const mo=new MutationObserver(()=>{const u=$('uyari').children.length;oz.textContent=(u?`${u} uyarı · `:'')+'Sınavlar ve öneriler';d.hidden=!d.querySelector('p,.satir')});['uyari','oneri','sinavlar'].forEach(i=>mo.observe($(i),{childList:true,subtree:true}));
document.querySelector('nav [data-s=ekle]').textContent='Dosya';
$('cumle').placeholder='Dosya için not (ör. 2. sınıf, B şubesi)';$('anla').textContent='Dosyayı oku';
// Tek kutu: komut → ekleme → yapay zekâ
const gonder=async()=>{const t=$('istek').value.trim();if(!t||!hazir||kocta)return;$('istek').value='';$('anlasilan').textContent='';de('Cümle okunuyor…');
 if(await silOku(t)||await yerelKomut(t))return de('Hazır.');
 const degisim=/(^| )(al|taşı|iptal|ertele|değiştir|kaydır|yok|koyma|mi|mı|mu|mü)( |\?|\.|$)/.test(kucuk(t));
 if(!degisim&&(cumleOku(t,new Date(),V.rutin.kalk)||sonraOku(t))&&!$('belge').files[0]){$('cumle').value=t;await $('anla').onclick();$('cumle').value=''}
 else{de('Yapay zekâya soruluyor…');await sor(t)}de('Hazır.')};
$('gonder').onclick=gonder;$('istek').onkeydown=e=>{if(e.key==='Enter')gonder()};window.zbSes=t=>{$('istek').value=t;gonder()};
$('istek').placeholder='Yaz ya da söyle…';
// Rutin: kod satırı yerine kartlar (metin kutusu arkada güncellenir)
function duzenle(id,baslik,desen,yeni,yap,gunlu){const ta=$(id),kutu=el('div','');ta.parentNode.hidden=true;ta.parentNode.before(kutu);let son;
 const ciz=()=>{son=ta.value;kutu.textContent='';el('h2',baslik,kutu);const S=son.split('\n').filter(Boolean);
  const yazS=()=>{ta.value=son=S.join('\n')};
  S.forEach((s,i)=>{const m=s.match(desen);if(!m)return;const v=m.slice(1),k=el('div','',kutu);k.className='kart';
   const guncel=()=>{S[i]=yap(v);yazS()};
   ['text','time','time','number'].forEach((tip,j)=>{const x=el('input','',k);x.type=tip;x.value=v[j]??'';x.title=['Ad','Başlangıç','Bitiş',gunlu?'':'Süre (dk)'][j];if(gunlu&&j===3){x.remove();return}x.oninput=()=>{v[j]=x.value;guncel()}});
   if(gunlu)['Pz','Pt','Sa','Ça','Pe','Cu','Ct'].forEach((a,n)=>{const b=el('button',a,k);b.type='button';b.className=v[3].includes(n)?'acik':'';b.onclick=()=>{v[3]=v[3].includes(n)?v[3].replace(n,''):v[3]+n;b.classList.toggle('acik');guncel()}});
   const sil=el('button','Sil',k);sil.type='button';sil.onclick=()=>{S.splice(i,1);yazS();ciz()}});
  const e=el('button','+ Ekle',kutu);e.type='button';e.onclick=()=>{S.push(yeni);yazS();ciz()}};
 ciz();setInterval(()=>{if(ta.value!==son)ciz()},1000)}
duzenle('sabit','Dersler ve dolu saatler',/^(.+?) +(\d\d:\d\d)-(\d\d:\d\d) +([0-6]*)(?: +(\d+))?$/,'Ders 09:00-10:00 12345 30',v=>`${v[0]||'Ders'} ${v[1]}-${v[2]} ${v[3]||'1'} ${v[4]||0}`,true);
duzenle('esnek','Öğün ve rutinler',/^(.+?) +(\d\d:\d\d)-(\d\d:\d\d) +(\d+)$/,'Rutin 09:00-20:00 30',v=>`${v[0]||'Rutin'} ${v[1]}-${v[2]} ${v[3]||30}`);
$('hazR').parentNode.firstChild.textContent='Randevudan önce ayır (dk)';$('hazS').parentNode.firstChild.textContent='Sınavdan önce ayır (dk)';
})();
// İptal, tercih ve soru komutları
window.ekKomut=async t=>{let m;const goster=x=>{$('kocKart').textContent=x;return true};
 if(m=t.match(/^(bu hafta|bugün|yarın|bu (?:pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar)) (.+?) (yok|iptal)$/)){
  const gunler=m[1]==='bu hafta'?[...Array(7).keys()].map(gunEk):[gunBul(m[1])],q=m[2].replace(/(dersim|dersi)$/,'ders').replace(/(ım|im|um|üm)$/,'').trim();
  const L=V.rutin.sabit.filter(x=>kucuk(x.ad).includes(q));if(!L.length)return false;
  if(await onayla(`${L.map(x=>x.ad).join(', ')}: ${m[1]} iptal edilsin mi?`))degistir('İptal edildi',()=>V.rutin={...V.rutin,sabit:V.rutin.sabit.map(x=>L.includes(x)?{...x,atla:[...(x.atla||[]).filter(g=>g>=gunu()),...gunler]}:x)});return true}
 if(m=t.match(/(\d{1,2})(?:[.:](\d\d))?['’]?(?:d[ea]n|t[ea]n) sonra (?:ders|çalışma) koyma/)){let h=+m[1];if(h<12)h+=12;const s=yazSaat(h*60+(+m[2]||0));degistir('Çalışma en geç '+s,()=>V.rutin={...V.rutin,calSon:s});return true}
 if(m=t.match(/^(pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar)(?: günü| günleri)? boş (?:kalsın|olsun)$/)){degistir(m[1]+' boş kalacak',()=>V.rutin={...V.rutin,bosGun:[...new Set([...(V.rutin.bosGun||[]),GUNLER.indexOf(m[1])])]});return true}
 if(/yorgunum|hafif (olsun|geçsin)/.test(t)){const g=gunBul(t)||gunu();degistir('Gün hafifletildi',()=>V.rutin={...V.rutin,hafif:[g]});return true}
 if(/kaç saat çalıştım/.test(t)){const n=V.kayit.filter(k=>k.sonuc==='yapildi'&&k.zaman>Date.now()-7*864e5).reduce((a,k)=>a+(k.gercek||0),0);return goster('Son 7 günde '+saatYaz(n)+' çalışma işaretledin.')}
 if(/neyi.*ertel/.test(t)){const L=V.gorevler.filter(g=>g.erteleme).sort((a,b)=>b.erteleme-a.erteleme).slice(0,3);return goster(L.map(g=>`${g.ad}: ${g.erteleme} kez`).join('\n')||'Ertelenen iş yok.')}
 if(/yetiş(ir|ecek) m/.test(t)){const u=plan().uyarilar.filter(u=>/yetiş|sığma|geçti/.test(u));return goster(u.join('\n')||'Şu anki plana göre hepsi yetişiyor.')}
 return false};

// Alarm: vakti gelen iş, onaylanana kadar titrer
(()=>{
const oku=()=>{try{return JSON.parse(al('pl-alarm'))||{}}catch(e){return{}}};
const yaz=(k,v)=>{const L=oku(),bugun=gunu(new Date(Date.now()-864e5));for(const a in L)if(a<bugun)delete L[a];L[k]=v;koy('pl-alarm',JSON.stringify(L))};
const etiket=el('label','Vakti gelince alarm çal (titreşim)'),kutu=el('input','',etiket);
kutu.type='checkbox';kutu.style.cssText='width:auto;margin-right:10px';etiket.prepend(kutu);kutu.checked=al('pl-alarm-kapali')!=='1';
kutu.onchange=()=>koy('pl-alarm-kapali',kutu.checked?'0':'1');$('s-ayar').prepend(etiket);
let acik=false;
function bak(){
 if(acik||!sonPlan||al('pl-alarm-kapali')==='1')return;
 const n=Date.now(),L=oku(),d=sonPlan.gunler[0];
 const b=[...JSON.parse(al('pl-izle')||'[]'),...d.bloklar.map(x=>({...x,tarih:d.tarih}))].find(x=>{const k=L[x.tarih+'|'+x.ad+'|'+x.bas];
  return k!==true&&!(k>n)&&an(x.tarih,x.bas)-(x.hazirlik||0)*60000<=n&&bitisAn(x)>n});
 if(b)cal(b)}
function cal(b){
 acik=true;const k=b.tarih+'|'+b.ad+'|'+b.bas,pencere_=el('dialog','',document.body);
 el('h2',b.ad,pencere_);el('p',`${b.bas} – ${b.son}`+(b.hazirlik?` · ${b.hazirlik} dk hazırlık`:''),pencere_);
 const s=el('div','',pencere_);s.className='dugmeler';
 const titre=()=>navigator.vibrate?.([700,300]);titre();const z=setInterval(titre,1000);
 const bitir=()=>{clearInterval(z);navigator.vibrate?.(0);pencere_.close();pencere_.remove();acik=false};
 const dugme=(ad,fn,c)=>{const d=el('button',ad,s);d.type='button';d.className=c||'';d.onclick=()=>{bitir();fn()}};
 const g=V.gorevler.find(g=>g.id===b.id);
 if(g)dugme('Bugün yapamam',()=>isaretle(g,'ertelendi',b),'sil');
 dugme('10 dk sonra',()=>yaz(k,Date.now()+6e5));
 dugme(g?'Başladım':'Tamam',()=>yaz(k,true),'ana');
 pencere_.oncancel=e=>e.preventDefault();
 pencere_.onclose=()=>{if(acik&&pencere_.isConnected)bitir()};
 pencere_.showModal();s.querySelector('.ana').focus()}
setInterval(bak,5000);
})();
