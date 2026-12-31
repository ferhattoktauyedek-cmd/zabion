// Anlatım robotu: Core'un Anlatım motorunu GitHub'da çalıştırır
const {chromium}=require('playwright');
const [sahip,depo]=process.env.GITHUB_REPOSITORY.split('/');
(async()=>{
 if(!process.env.GEMINI_KEY)throw Error('GEMINI_KEY gizli anahtarı yok');
 const b=await chromium.launch(),p=await b.newPage();
 await p.addInitScript(([t,g,q])=>{localStorage.setItem('ght',t);localStorage.setItem('gmn',g);localStorage.setItem('zb-groq',q);window.zbMuzede=true},[process.env.GITHUB_TOKEN,process.env.GEMINI_KEY,process.env.GROQ_KEY||'']);
 await p.goto(`https://${sahip}.github.io/${depo}/core/core.html`);
 const ids=await p.evaluate(async()=>{
  await anlatimMotoru();
  if(!(await rOku('ayar/anlatim-robot.json',{})).v.calis)return[];
  const atla=new Set((await rOku('ayar/anlatim-durum.json',{})).v.bos||[]);
  return amHepsi().filter(n=>{const v=bilgi[n.id];return !atla.has(n.id)&&(!v||v.onay===false&&!v.surum&&String(v.yontem).startsWith('otomatik'))}).map(n=>n.id)});
 const son=Date.now()+40*60000;let hata=0,yazilan=0;
 for(const id of ids){
  if(Date.now()>son||hata>=3)break;
  try{
   const r=await p.evaluate(async id=>{
    if(!(await rOku('ayar/anlatim-robot.json',{})).v.calis)return'dur';
    const n=amHepsi().find(x=>x.id===id),ok=await amYaz(n),d=await rOku('ayar/anlatim-durum.json',{}),bos=d.v.bos||[];
    if(!ok)bos.push(id);
    await rYaz('ayar/anlatim-durum.json',{bos,son:Date.now(),konu:ok?amAd(n):d.v.konu},d.sha);
    return ok?'yazildi':'kaynak yok'},id);
   console.log(id,r);if(r==='dur')break;if(r==='yazildi')yazilan++;hata=0;
  }catch(h){hata++;console.log(id,h.message)}
  await p.waitForTimeout(6000);
 }
 console.log('yazilan',yazilan,'sirada',ids.length);
 await b.close();
 if(hata>=3)process.exit(1);
})().catch(h=>{console.error(h.message);process.exit(1)});
