async function coz(sorular,sor){
  const r=await sor('Her maddeyi cevapla. Sonuç soruluyorsa adım adım düşün ama yalnız sonucu yaz; yazı isteniyorsa akıcı, doğal Türkçe yaz. Yalnızca JSON: {"cevaplar":[""]}\n'+JSON.stringify(sorular));
  return JSON.parse(r).cevaplar;
}