async function coz(sorular, sor) {
  const prompt = "Verilen notlar bağlamında her soruyu dikkatlice analiz et. Bir sonuç veya değer soruluyorsa adım adım akıl yürüt ve yalnızca nihai sonucu yaz; yaratıcı bir yazı, açıklama veya makale isteniyorsa akıcı, edebi ve son derece doğal bir Türkçe kullan. İstekleri eksiksiz karşıla. Yalnızca geçerli bir JSON formatında yanıt ver, başka hiçbir metin ekleme: {\"cevaplar\":[\"...\"]}\n" + JSON.stringify(sorular);
  const yanit = await sor(prompt);
  try {
    const parsed = JSON.parse(yanit);
    return parsed.cevaplar || [];
  } catch (e) {
    return [];
  }
}