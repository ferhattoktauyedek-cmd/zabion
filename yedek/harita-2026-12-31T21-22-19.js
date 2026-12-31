// zb-yol: planlayici/harita.js
// zb-ne: Harita, rota, canlı koşu takibi
(()=>{
let M,cizgi,rotaCiz,ben,izle,sayac,iz=[],rota=null,basla=0,secim=[],D,bilgi,dugme;
const km=(a,b)=>{const r=Math.PI/180,x=(b[1]-a[1])*r*Math.cos((a[0]+b[0])*r/2),y=(b[0]-a[0])*r;return Math.hypot(x,y)*6371};
const konum=()=>new Promise((ok,no)=>navigator.geolocation.getCurrentPosition(p=>ok([p.coords.latitude,p.coords.longitude]),()=>no(Error('Konum alınamadı. Konum iznini ve GPS’i aç.')),{enableHighAccuracy:true,timeout:15000}));
const yaz=t=>bilgi.textContent=t;
const kutuphane=()=>window.L?Promise.resolve():new Promise(ok=>{const c=el('link','',document.head);c.rel='stylesheet';c.href='https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css';const s=el('script','',document.head);s.src='https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js';s.onload=ok;s.onerror=()=>{s.remove();ok()}});
async function ac(){
 if(!D){D=el('dialog','',document.body);D.style.cssText='width:96vw;max-width:640px;padding:12px';const h=el('div','',D);h.id='harita';h.style.cssText='height:55vh;border-radius:16px';bilgi=el('p','',D);
  const s=el('div','',D);s.className='dugmeler';dugme=el('button','Başla',s);dugme.className='ana';dugme.onclick=()=>basla?bitir():baslat();el('button','Kapat',s).onclick=()=>D.close()}
 D.showModal();yaz('Harita yükleniyor…');await kutuphane();
 if(!window.L)return yaz('İnternet yok: harita çizilemiyor, takip yine çalışır.');
 if(!M){M=L.map('harita').setView([39,35],6);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(M);cizgi=L.polyline([],{color:'#00a698',weight:6}).addTo(M);
  M.on('click',async e=>{if(basla)return;secim.push([e.latlng.lat,e.latlng.lng]);if(secim.length<2)return yaz('Şimdi bitiş noktasına dokun.');try{await yol(...secim)}catch(x){yaz(x.message)}secim=[]})}
 setTimeout(()=>M.invalidateSize(),100);yaz('Başlangıç ve bitişe dokun ya da doğrudan Başla’ya bas.');
 konum().then(k=>{M.setView(k,16);ben??=L.circleMarker(k,{radius:8}).addTo(M)}).catch(e=>yaz(e.message))}
async function yol(a,b,ad=''){yaz('Rota çiziliyor…');
 const r=await(await fetch(`https://routing.openstreetmap.de/routed-foot/route/v1/driving/${a[1]},${a[0]};${b[1]},${b[0]}?overview=full&geometries=geojson`)).json(),y=r.routes?.[0];if(!y)throw Error('Rota bulunamadı.');
 const u=y.distance/1000;rota={ad,km:u,kos:Math.ceil(u*6.5),yuru:Math.ceil(y.duration/60)};
 if(M){rotaCiz?.remove();rotaCiz=L.polyline(y.geometry.coordinates.map(c=>[c[1],c[0]]),{dashArray:'8 8'}).addTo(M);M.fitBounds(rotaCiz.getBounds())}
 yaz(`${u.toFixed(2)} km · koşarak yaklaşık ${rota.kos} dk · yürüyerek ${rota.yuru} dk`)}
async function yer(q){if(/^(burası|buradan|konumum)/.test(q))return konum();const k=await konum().catch(()=>null),v=k?`&viewbox=${k[1]-.2},${k[0]+.2},${k[1]+.2},${k[0]-.2}`:'';
 const r=await(await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1'+v+'&q='+encodeURIComponent(q))).json();if(!r[0])throw Error(`“${q}” haritada bulunamadı. Daha açık yaz ya da haritaya dokun.`);return[+r[0].lat,+r[0].lon]}
function ekle(nokta){const son=iz.at(-1);if(son){const d=km(son,nokta),s=(nokta[2]-son[2])/3600000;if(d<.004||d/s>25)return}iz.push(nokta);cizgi?.addLatLng([nokta[0],nokta[1]]);ben?.setLatLng([nokta[0],nokta[1]])}
const toplam=()=>iz.reduce((t,p,i)=>i?t+km(iz[i-1],p):0,0);
function guncelle(){
 if(window.ZB?.takipOku)for(const s of ZB.takipOku().split('\n')){const[a,b,t]=s.split(',').map(Number);if(t&&t>(iz.at(-1)?.[2]||0))ekle([a,b,t])}
 const k=toplam(),sn=(Date.now()-basla)/1000|0,tempo=k>.05?sn/60/k:0;yaz(`${k.toFixed(2)} km · ${sn/60|0}:${String(sn%60).padStart(2,'0')}`+(tempo?` · ${tempo.toFixed(1)} dk/km`:' · GPS bekleniyor'))}
function baslat(){
 if(window.ZB){if(!ZB.takipBasla)return yaz('Takip için APK’yı güncelle.');if(!ZB.takipBasla())return yaz('Konum iznini verip Başla’ya tekrar bas.')}
 else izle=navigator.geolocation.watchPosition(p=>{if(p.coords.accuracy<=30)ekle([p.coords.latitude,p.coords.longitude,p.timestamp])},()=>yaz('Konum alınamadı.'),{enableHighAccuracy:true});
 iz=[];cizgi?.setLatLngs([]);basla=Date.now();koy('pl-kosu',basla);dugme.textContent='Bitir';sayac=setInterval(guncelle,2000)}
function bitir(){guncelle();clearInterval(sayac);window.ZB?.takipDur?.();if(izle!==undefined)navigator.geolocation.clearWatch(izle);
 const k=toplam(),dk=Math.round((Date.now()-basla)/60000);basla=0;localStorage.removeItem('pl-kosu');dugme.textContent='Başla';
 if(k<.05)return yaz('Kayda değer yol yok, kaydedilmedi.');
 V.kosu=[...(V.kosu||[]),{zaman:Date.now(),km:+k.toFixed(2),dk,iz:iz.filter((x,i)=>i%Math.ceil(iz.length/200)===0).map(p=>[+p[0].toFixed(5),+p[1].toFixed(5)])}].slice(-50);if(hazir)kaydet();
 yaz(`Kaydedildi: ${k.toFixed(2)} km, ${dk} dk.`)}
// Uygulama kapanıp açıldıysa süren koşuya dön
addEventListener('load',async()=>{const t=+al('pl-kosu');if(!t||!window.ZB?.takipOku)return;await ac();basla=t;dugme.textContent='Bitir';sayac=setInterval(guncelle,2000)});
window.haritaKomut=async c=>{const t=kucuk(c).trim().replace(/[.!?]+$/,'');let m;
 try{
  if(m=t.match(/^(.+?)['’]?(?:dan|den|tan|ten) (.+?)['’]?(?:ya|ye|a|e) (?:kadar |doğru )?(koş|yürü|gid)\S*$/)){await ac();await yol(await yer(m[1]),await yer(m[2]),m[1]+' → '+m[2]);
   const sure=m[3]==='koş'?rota.kos:rota.yuru,ad=(m[3]==='koş'?'Koşu: ':'Yol: ')+rota.ad;D.close();
   if(await onayla(`${ad}\n${rota.km.toFixed(2)} km, ${sure} dk. Bugünün planına eklensin mi?`,'Ekle','Yalnız haritada gör'))degistir(ad+' eklendi',()=>V.gorevler.push({id:Date.now(),ad,sure,tip:'tek',son:gunu()+'T23:59',oncelik:3,hazirlik:0}));else await ac();return true}
  if(/^(harita(yı)?( aç| göster)?|neredeyim|konumum|koşuya başla|koşu başlat)$/.test(t)){await ac();if(/başla/.test(t)&&!basla)baslat();return true}
  if(basla&&/^(koşuyu )?(bitir|durdur)$/.test(t)){await ac();bitir();return true}
 }catch(e){yaz(e.message);return true}
 return false};
const b=el('button','🗺',document.querySelector('.soyle'));b.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/></svg>';b.type='button';b.setAttribute('aria-label','Haritayı aç');b.onclick=ac;
})();


