// Görsel robotu: Core'un kendi arama ve kayıt kodunu GitHub'da çalıştırır
const {chromium}=require('playwright');
const [sahip,depo]=process.env.GITHUB_REPOSITORY.split('/');
(async()=>{
 const b=await chromium.launch(),p=await b.newPage();
 await p.addInitScript(t=>{localStorage.setItem('ght',t);window.zbMuzede=true},process.env.GITHUB_TOKEN);
 await p.goto(`https://${sahip}.github.io/${depo}/core/core.html`);
 const {execSync}=require('child_process'),fs=require('fs');let bekleyen=0;
 await p.exposeFunction('diske',(ad,veri)=>{fs.mkdirSync('gorseller',{recursive:true});fs.writeFileSync('gorseller/'+ad,Buffer.from(veri,'base64'))});
 const bas=await p.evaluate(async()=>{
  await motorGorsel();
  const ayr=(await rOku('ayar/robot.json',{})).v;if(!ayr.calis)return null;window.zbTurler=ayr.turler||[];
  koy('core-red',(await rOku('ayar/red.json',[])).v);
  await liste();
  /* görseller tek tek API ile değil, diske yazılıp toplu gönderilir */
  window.zbToplu=true;window.rSayi=0;
  yaz=async(y,blob,kaynak)=>{blob=await svgCevir(y,blob);const uz=await gorselTuru(blob);if(!uz)throw Error('Desteklenmeyen dosya');
   await diske(y.k+'.'+uz,await b64(blob));await diske(y.k+'.txt',await b64(new Blob([kaynak])));R.var_.add(y.k);rSayi++};
  const A=agacKur(),kok=A.find(n=>n.id==='Canlılar Atlası'||n.ad==='Canlılar Atlası');
  window.R={L:duz(A).filter(n=>n.tur),atlas:new Set(kok?duz([kok]):[]),var_:new Set(dosya.map(f=>f.name.replace(/\.(jpg|png|webp)$/,''))),hata:[]};
  R.top=R.L.reduce((t,n)=>t+zbKac(n,R.var_),0);
  return{n:R.L.length,i:(await rOku('ayar/robot-durum.json',{i:0})).v.i||0}});
 if(!bas||!bas.n){console.log('Robot durdurulmuş ya da başlık yok.');return b.close()}
 const son=Date.now()+50*60000;let i=bas.i%bas.n,bakilan=0,onceki=0;
 const gonder=async()=>{
  const oto=await p.evaluate(()=>al('core-oto',{}));let eski={};
  try{eski=JSON.parse(fs.readFileSync('ayar/robot-oto.json','utf8'))}catch(h){}
  fs.mkdirSync('ayar',{recursive:true});fs.writeFileSync('ayar/robot-oto.json',JSON.stringify({...eski,...oto}));
  fs.writeFileSync('ayar/robot-durum.json',JSON.stringify({i,son:new Date().toISOString()}));
  execSync('git add ayar/robot-oto.json ayar/robot-durum.json && (test ! -d gorseller || git add gorseller)');
  execSync('git config user.name robot && git config user.email robot@users.noreply.github.com');
  execSync('git commit -m "Robot: toplu gorsel" || true');
  for(let d=1;;d++)try{execSync('git pull --rebase -X theirs && git push',{stdio:'inherit'});break}catch(h){if(d>=5)throw h}};
 let sonSayac=0,sonKayit=0;
 const sayac=async(kayit,bitti)=>{sonSayac=Date.now();try{await p.evaluate(async([kayit,bitti])=>{const yol='ayar/robot-sayac.json';if(!R.sha){const r=await gh(yol);if(r.ok)R.sha=(await r.json()).sha}
   const r=await gh(yol,{method:'PUT',body:JSON.stringify({message:'Robot: sayac',content:await b64(new Blob([JSON.stringify({bak:window.zbBak||0,top:R.top,yer:rSayi,kayit,bitti})])),sha:R.sha})});R.sha=r.ok?(await r.json()).content.sha:undefined},[kayit,bitti])}catch(h){console.log(h.message)}};
 await sayac(0);
 while(Date.now()<son&&bakilan<bas.n){
  const r=await p.evaluate(async i=>{
   const n=R.L[i];
   try{await zbMuze(n,R.atlas.has(n)?'atlas':undefined,k=>R.var_.has(k),()=>true,m=>R.hata.push(m));await zbBekle()}catch(h){R.hata.push(h.message)}
   return{say:rSayi,hata:R.hata.length,ad:n.ad}},i);
  console.log(i+1+'/'+bas.n,r.ad,'yerleşen',r.say,'hata',r.hata);
  i=(i+1)%bas.n;bakilan++;bekleyen=r.say-onceki;
  if(bekleyen>0&&Date.now()-sonKayit>10000){await gonder();sonKayit=Date.now();onceki=r.say;await sayac(onceki)}else if(Date.now()-sonSayac>15000)await sayac(onceki);
  if(r.hata>=50)break;
  if(bakilan%10===0&&!await p.evaluate(async()=>{const v=(await rOku('ayar/robot.json',{})).v;window.zbTurler=v.turler||[];return v.calis}))break;
 }
 console.log((await p.evaluate(()=>R.hata)).join("\n"));
 await gonder();
 await sayac(await p.evaluate(()=>rSayi),true);
 await b.close();
})().catch(h=>{console.error(h);process.exit(1)});
