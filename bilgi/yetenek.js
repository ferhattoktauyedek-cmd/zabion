async function coz(sorular, sor) {
  const metin = `Verilen notlar bağlamında her soruyu ve yazı isteğini dikkatlice analiz et.
Kurallar:
1. Bilgi soruları için adım adım akıl yürüt ve net sonuç ver.
2. Yazı (hikaye, makale, şiir vb.) istekleri için son derece akıcı, edebi ve doğal bir Türkçe kullan.
3. Yanıtını MUTLAKA şu JSON formatında ver, başka hiçbir metin veya açıklama ekleme:
{"cevaplar":["1. cevap", "2. cevap", ...]}

Notlar:
` + JSON.stringify(sorular);
  
  const yanit = await sor(metin);
  try {
    const temizYanit = yanit.trim().replace(/^```json\s*|^```\s*|\s*```$/g, '');
    const parsed = JSON.parse(temizYanit);
    return parsed.cevaplar || [];
  } catch (e) {
    return sorular.map(() => "Geçerli bir yanıt üretilemedi.");
  }
}