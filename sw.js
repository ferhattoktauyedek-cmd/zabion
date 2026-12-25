/* Zabion kayıt sistemi: bir kez inen dosya cihazdan açılır */
const AD='zabion-v2',SINIR=800;
const DIS=/(^|\.)(wikimedia\.org|wikipedia\.org|wikidata\.org|gbif\.org|inaturalist\.org|inaturalist-open-data\.s3\.amazonaws\.com|ncbi\.nlm\.nih\.gov|githubusercontent\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==AD).map(x=>caches.delete(x)))).then(()=>clients.claim())));
const sakla=async(c,q,r)=>{if(!r.ok)return;try{await c.put(q,r);const k=await c.keys();for(const x of k.slice(0,Math.max(0,k.length-SINIR)))await c.delete(x)}catch(e){}};
const indir=async(c,q,e,tazele)=>{let r;try{r=await fetch(q.url,{mode:'cors',credentials:'omit',cache:tazele?'no-cache':'default'})}catch(x){return fetch(q)}e.waitUntil(sakla(c,q.url,r.clone()));return r};
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);
 if(q.method!=='GET'||q.headers.has('authorization')||q.headers.has('range'))return;
 const bizim=u.origin===location.origin,gh=u.hostname==='api.github.com';
 if(!bizim&&!gh&&!DIS.test(u.hostname))return;
 if(u.pathname.includes('/ayar/'))return;
 e.respondWith((async()=>{const c=await caches.open(AD);
  /* bizim dosyalar: önce internet (değişmediyse hızlıca onaylanır), yenisi eskisinin üstüne yazılır; internet yoksa kayıt */
  if(gh||bizim||u.hostname.endsWith('githubusercontent.com')){try{const r=await fetch(q,{cache:'no-cache'});if(r.status===404)await c.delete(q.url);else e.waitUntil(sakla(c,q.url,r.clone()));return r}catch(x){return(await c.match(q.url))||Response.error()}}
  return(await c.match(q.url))||indir(c,q,e)})())});
