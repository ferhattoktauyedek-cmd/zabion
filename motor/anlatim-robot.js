// Anlatım robotu: Core'un Anlatım motorunu GitHub'da çalıştırır
const {chromium}=require('playwright');
const repo=process.env.GITHUB_REPOSITORY,[sahip,depo]=repo.split('/');
const git=(yol,govde)=>fetch(`https://api.github.com/repos/${repo}/${yol}`,{method:'POST',headers:{Authorization:'Bearer '+process.env.GITHUB_TOKEN,Accept:'application/vnd.github+json'},body:govde&&JSON.stringify(govde)});
(async()=>{
 if(!process.env.GEMINI_KEY)throw Error('GEMINI_KEY gizli anahtarı yok');
 const b=await chromium.launch(),p=await b.newPage();
 p.on('dialog',d=>d.dismiss());
 await p.addInitScript(([t,g])=>{localStorage.setItem('ght',t);localStorage.setItem('gmn',g);window.zbMuzede=true},[process.env.GITHUB_TOKEN,process.env.GEMINI_KEY]);
 await p.goto(`https://${sahip}.github.io/${depo}/core/core.html`);
 await p.evaluate(()=>anlatimMotoru());
 const son=Date.now()+300*60000;let hata=0,yapi=0,calis=true;
 while(Date.now()<son&&hata<3){
  const r=await p.evaluate(async()=>{
   const a=(await rOku('ayar/anlatim-robot.json',{})).v;if(!a.calis)return'dur';
   await bilgiOku();
   const d=await rOku('ayar/anlatim-durum.json',{});let bos=d.v.bos||[];
   const eksik=amHepsi().filter(n=>{const v=bilgi[n.id];return !v||!(v.surum>=3)&&String(v.yontem).startsWith('otomatik')});
   if(!eksik.length)return'bitti';
   let L=eksik.filter(n=>!bos.includes(n.id));
   if(!L.length){bos=[];L=eksik}
   /* önce sıraya alınanlar, sonra öteki bütün konular */
   const o=a.oncelik||[],n=o.map(id=>L.find(x=>x.id===id)).find(Boolean)||L[0],anahtar='zb-yarim-'+n.id;
   const y=await rOku('ayar/anlatim-yarim.json',{});if(y.v[n.id])localStorage.setItem(anahtar,y.v[n.id]);
   let ok=false,sorun='';
   try{ok=await amYaz(n)}catch(h){sorun=h.message}
   /* yarım kalan bölümler depoda saklanır, sonraki çalışma oradan sürer */
   const z=await rOku('ayar/anlatim-yarim.json',{}),par=localStorage.getItem(anahtar);
   if(par)z.v[n.id]=par;else delete z.v[n.id];
   await rYaz('ayar/anlatim-yarim.json',z.v,z.sha);
   if(sorun)return'hata: '+sorun;
   if(!ok)bos.push(n.id);
   const e=await rOku('ayar/anlatim-durum.json',{});
   await rYaz('ayar/anlatim-durum.json',{bos,son:Date.now(),konu:ok?amAd(n):e.v.konu},e.sha);
   return ok?'yazildi':'kaynak yok'}).catch(h=>'hata: '+h.message);
  console.log(r);
  if(r==='dur'||r==='bitti'){calis=false;break}
  if(/kullanım sınırı/.test(r)){calis=false;break} /* sınır dolu: saatlik zamanlama sürdürür */
  if(r.startsWith('hata'))hata++;else hata=0;
  if(r==='yazildi'&&Date.now()-yapi>15*60000){await git('pages/builds');yapi=Date.now()}
  await p.waitForTimeout(r.startsWith('hata')?60000:6000);
 }
 await git('pages/builds');
 /* süre dolduysa kendini yeniden başlatır */
 if(calis&&hata<3){const r=await git('actions/workflows/anlatim-robot.yml/dispatches',{ref:process.env.GITHUB_REF_NAME});console.log('devam',r.status)}
 await b.close();
})().catch(h=>{console.error(h.message);process.exit(1)});
