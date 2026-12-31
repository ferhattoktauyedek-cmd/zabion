// zb-yol: planlayici/motor.js
// zb-ne: Planlama motoru
// zb-degisiklik: Her güne boş zaman ayrılıyor (varsayılan 3 saat).
// Planlama motoru: arayüzden bağımsız, yapay zekâsız, aynı girdiye aynı sonuç.
(function (kok) {
const dk = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m };
const saat = n => String(Math.floor(n / 60) % 24).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');

// Boş aralıktan [b, s) kısmını çıkarır
const cikar = (bos, b, s) => bos.flatMap(([x, y]) =>
  s <= x || b >= y ? [[x, y]] : [[x, b], [s, y]].filter(([p, q]) => q > p));

// sure dakikalık ilk uygun başlangıç (en erken "en", en geç "bitis")
function yer(bos, sure, en = 0, bitis = 1e9) {
  for (const [x, y] of bos) {
    const b = Math.max(x, en);
    if (b + sure <= Math.min(y, bitis)) return b;
  }
  return null;
}

function planla(rutin, gorevler, simdi = new Date(), gunSayisi = 7) {
  const uyarilar = [], mola = Math.max(rutin.mola ?? 15, 15), EN = rutin.enAz ?? 60;
  const bugun = new Date(simdi); bugun.setHours(0, 0, 0, 0);

  // 1) Sabit işler, öğünler, duş
  const kabulDk = {};
  const gunler = Array.from({ length: gunSayisi }, (_, i) => {
    const t = new Date(bugun); t.setDate(t.getDate() + i);
    const gun = t.toLocaleDateString('sv');
    const kalk = dk(rutin.istisna?.[gun] || rutin.kalk);
    let yat = dk(rutin.yat); if (yat <= kalk) yat += 1440;
    const bas = i ? kalk : Math.max(kalk, Math.ceil((simdi - bugun) / 300000) * 5);
    let bos = bas < yat - 30 ? [[bas, yat - 30]] : [];
    const bloklar = [];
    const ekle = (ad, b, s, tur, ek = {}) => {
      bloklar.push({ ad, b, s, tur, ...ek });
      bos = cikar(bos, b - (ek.hazirlik || 0) - mola, s + mola);
    };
    for (const x of rutin.sabit || []) {
      if (x.atla?.includes(gun)) continue;
      if (!x.tarih && rutin.tatil?.includes(gun)) continue;
      if (x.tarih ? x.tarih !== gun : x.gunler && !x.gunler.includes(t.getDay())) continue;
      if (i || dk(x.son) > bas) ekle(x.ad, dk(x.bas), dk(x.son), 'sabit', { hazirlik: x.hazirlik || 0 });
    }
    // Onaylanan öneriler
    for (const x of rutin.kabul || []) if (x.tarih === gun && (i || dk(x.son) > bas)) {
      ekle(x.ad, dk(x.bas), dk(x.son), 'gorev', { id: x.id });
      kabulDk[x.id] = (kabulDk[x.id] || 0) + dk(x.son) - dk(x.bas);
    }
    // "Kahvaltıdan sonra" gibi bağlı işler, bağlandığı iş yerleştikten sonra konur
    for (const x of [...(rutin.esnek || [])].sort((a, c) => !!a.sonra - !!c.sonra)) {
      if (!x.sonra && !i && dk(x.gec) < bas) continue;
      if (x.aralik > 1 && Math.round((t - new Date(x.tbas + 'T00:00')) / 864e5) % x.aralik !== 0) continue;
      const once = x.sonra && bloklar.find(k => k.ad.toLocaleLowerCase('tr').startsWith(x.sonra.toLocaleLowerCase('tr')));
      if (x.sonra && !once) continue;
      // Önce istenen aralık; dolu ise aynı gün sonraki ilk boşluk
      const en = once ? once.s : dk(x.en);
      const b = yer(bos, x.sure, en, (once ? once.s + 90 : dk(x.gec)) + x.sure) ?? yer(bos, x.sure, en);
      if (b === null) uyarilar.push(`${t.toLocaleDateString('tr-TR')}: ${x.ad} için yer yok.`);
      else ekle(x.ad, b, b + x.sure, 'rutin');
    }
    // Uyku koruması: yatıştan önceki 1 saate ders ve Ar-Ge konmaz
    const cs = Math.min(dk(rutin.calSon || '22:00'), yat - 60);
    let argeDk = 0;
    // Ar-Ge: bölünmeyen tek blok
    const tatil = rutin.tatil?.includes(gun) || rutin.bosGun?.includes(t.getDay());
    const arge = tatil ? 0 : rutin.arge ?? 180;
    if (arge) {
      const b = yer(bos, arge, dk(rutin.calBas || '09:00'), cs);
      if (b !== null) { ekle('Araştırma-geliştirme', b, b + arge, 'arge'); argeDk = arge; }
      else if (i) uyarilar.push(`${t.toLocaleDateString('tr-TR')}: Ar-Ge için kesintisiz ${arge} dk yok.`);
    }
    // Günün boş süresinin en fazla %80'i doldurulur
    const serbest = bos.reduce((a, [x, y]) => a + y - x, 0);
    // Boş zaman ders ile doldurulmaz
    const kota = tatil || rutin.bosGun?.includes(t.getDay()) ? 0 : (rutin.hafif?.includes(gun) ? 0.4 : 1) * Math.max(0, Math.min(Math.floor(serbest * 0.8), serbest - (rutin.bos ?? 180)));
    return { t, kota, bloklar, ekle, cs, arge: argeDk, bos: () => bos };
  });

  const ufuk = new Date(bugun); ufuk.setDate(ufuk.getDate() + gunSayisi);
  // 2) Görevleri puanla: pay (boş vakit - kalan iş), öncelik, erteleme
  const isler = gorevler.filter(g => !g.bitti).map(g => {
    const son = g.son ? new Date(g.son) : null;
    const adet = g.tip === 'haftalik' ? Math.max(0, (g.kez || 1) - (g.yapilan || 0)) : 1;
    const kalan = Math.max(0, g.sure * (g.tip === 'haftalik' ? adet : 1) - (g.tip === 'tek' ? kabulDk[g.id] || 0 : 0));
    let pay = Infinity;
    if (son) {
      const bosVakit = gunler.reduce((a, d) => {
        const sinir = (son - d.t) / 60000;
        const serbest = d.bos().reduce((c, [x, y]) => c + Math.max(0, Math.min(y, sinir) - x), 0);
        return a + Math.min(serbest, d.kota);
      }, 0);
      // 7 günden uzak teslimler için kalan günleri de say
      const fazla = Math.max(0, (son - bugun) / 864e5 - gunSayisi);
      pay = bosVakit + fazla * (gunler[gunSayisi - 1]?.kota || 0) - kalan;
      if (son < simdi) uyarilar.push(`${g.ad}: teslim tarihi geçti.`);
    }
    const puan = (g.oncelik || 2) * 20 + Math.min(g.erteleme || 0, 5) * 4 +
      (son ? 100 / (Math.max(pay, 0) / 120 + 1) : 0) + (g.tip === 'gunluk' ? 10 : 0);
    const gunAdet = son ? gunler.filter(d => d.t < son && d.bos().length).length + Math.max(0, Math.floor((son - bugun) / 864e5) - gunSayisi) : 1;
    const tavan = son && g.tip === 'tek' ? Math.ceil(kalan / Math.max(1, gunAdet) / 10) * 10 : 1e9;
    // Teslim bu 7 günün ötesindeyse yalnız bu haftanın payı yerleştirilir, gerisi sonraki günlere kalır
    const simdilik = son && g.tip === 'tek' && son > ufuk
      ? Math.min(kalan, Math.max(30, Math.ceil(kalan * gunSayisi / Math.max(gunSayisi, gunAdet) / 10) * 10)) : kalan;
    return { ...g, son, kalan: simdilik, sonraya: kalan - simdilik, puan, tavan, gunluk_dk: {} };
  }).sort((a, b) => b.puan - a.puan || b.sure - a.sure || String(a.id).localeCompare(String(b.id)));

  // Uzak sınavların bu haftaki payı günlere eşit bölünür
  const hedef = Math.ceil(isler.filter(g => g.son > ufuk && g.tip === 'tek').reduce((a, g) => a + g.kalan, 0) / gunSayisi / 10) * 10;
  // 3) Yerleştir. Uzun işler 50 dakikalık parçalara bölünür.
  const AZAMI = rutin.azami || 240, TOPLAM = rutin.toplam || 360, calisma = {};
  gunler.forEach(d => { calisma[d.t.toLocaleDateString('sv')] = d.bloklar.reduce((a, b) => a + (b.tur === 'gorev' ? b.s - b.b : 0), 0) });
  const yerlestir = (d, ek) => {
    const koy = g => {
      const gunluk = g.tip === 'gunluk';
      const gun = d.t.toLocaleDateString('sv');
      if (g.yapildi === gun || g.ertelendi === gun) return false;
      let kalan = gunluk ? (g.gunKalan ??= g.sure) : g.kalan;
      if (kalan <= 0) return false;
      let parca = g.tip === 'haftalik' ? Math.min(g.sure, kalan)
        : kalan >= 2 * EN ? EN : kalan;
      if (g.son && g.tip === 'tek') {
        const hak = Math.min(Math.max(EN, g.tavan) + ek - (g.gunluk_dk[gun] || 0), Math.min(AZAMI, TOPLAM - d.arge, g.son > ufuk ? hedef + ek : AZAMI) - (calisma[gun] || 0));
        if (hak < Math.min(EN, kalan)) return false;
        parca = Math.min(parca, hak);
      }
      // 30 dakikadan kısa artık bırakma
      if (parca < kalan && kalan - parca < EN) { if (kalan >= 2 * EN) parca = kalan - EN; else if (g.son && g.tip === 'tek') return false; else parca = kalan; }
      const h = g.hazirlik || 0;
      const cb = dk(rutin.calBas || '09:00'), cs = d.cs;
      if (parca + h > d.kota) return false;
      if (g.tip === 'haftalik' && d.bloklar.some(x => x.id === g.id)) return false;
      const sinir = g.son && g.son > simdi ? (g.son - d.t) / 60000 : 1e9;
      // Yüksek öncelikli iş önce verimli saate denenir
      let b = rutin.verimli && g.oncelik === 3 ? yer(d.bos(), parca + h, Math.max(cb, rutin.verimli[0]), Math.min(sinir, cs, rutin.verimli[1])) : null;
      b ??= yer(d.bos(), parca + h, cb, Math.min(sinir, cs));
      if (b === null) return false;
      d.ekle(g.ad, b + h, b + h + parca, 'gorev', { id: g.id, hazirlik: h });
      d.kota -= parca + h;
      g.gunluk_dk[gun] = (g.gunluk_dk[gun] || 0) + parca;
      if (g.son && g.tip === 'tek') calisma[gun] = (calisma[gun] || 0) + parca;
      if (gunluk) g.gunKalan -= parca; else g.kalan -= parca;
      return true;
    };
    if (ek) { while (isler.filter(g => g.son && g.tip === 'tek').map(koy).includes(true)); return; }
    isler.forEach(g => { if (g.tip === 'gunluk') g.gunKalan = g.sure - (g.gunYapilan?.tarih === d.t.toLocaleDateString('sv') ? g.gunYapilan.dk : 0) });
    // Önce her işe bir parça, sonra günlük ve sıkışan işlere devam
    isler.forEach(koy);
    let ilerledi = true;
    while (ilerledi) {
      ilerledi = false;
      for (const g of isler) if ((g.tip === 'gunluk' || g.son) && koy(g)) ilerledi = true;
    }
  };
  for (let ek = 0; ek <= AZAMI; ek += 30) gunler.forEach(d => yerlestir(d, ek));

  // 4) Yetişmeyenleri söyle
  for (const g of isler)
    if (g.tip !== 'gunluk' && g.kalan > 0 && (!g.son || g.kalan + g.sonraya > Math.max(0, Math.floor((g.son - ufuk) / 864e5)) * AZAMI))
      uyarilar.push(`${g.ad}: ${g.kalan} dakikası ${g.son && g.son > simdi ? 'teslime yetişmiyor' : 'bu haftaya sığmadı'}.`);

  return {
    uyarilar,
    gunler: gunler.map(d => ({
      tarih: d.t.toLocaleDateString('sv'),
      bloklar: d.bloklar.sort((a, b) => a.b - b.b).map(x => ({
        ad: x.ad, tur: x.tur, id: x.id, bas: saat(x.b), son: saat(x.s), hazirlik: x.hazirlik || 0
      }))
    }))
  };
}
kok.planla = planla;
if (typeof module !== 'undefined') module.exports = planla;
})(globalThis);
