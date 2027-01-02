// zb-yol: planlayici/motor.js
// zb-ne: Planlama motoru
// zb-degisiklik: Öğün aralığı korunur, ileri güne erteleme ve hazırlık sırasında kararlılık.
// Planlama motoru: arayüzden bağımsız, yapay zekâsız, aynı girdiye aynı sonuç.
(function (kok) {
const dk = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m };
const saat = n => String(Math.floor(n / 60) % 24).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');

// Boş aralıktan [b, s) kısmını çıkarır
const cikar = (bos, b, s) => bos.flatMap(([x, y]) =>
  s <= x || b >= y ? [[x, y]] : [[x, b], [s, y]].filter(([p, q]) => q > p));

// Bozuk veriye karşı: geçerli saat mi, pozitif sayı mı
const saatMi = s => typeof s === 'string' && /^([01]?\d|2[0-3]):[0-5]\d$/.test(s);
const sayi = v => Number.isFinite(+v) && +v > 0 ? Math.round(+v) : 0;
// Bitişi başlangıçtan küçük olan iş gece yarısını aşar
const bit = x => dk(x.son) <= dk(x.bas) ? dk(x.son) + 1440 : dk(x.son);

// sure dakikalık ilk uygun başlangıç (en erken "en", en geç "bitis"). "tercih": önceki plandaki yeri
function yer(bos, sure, en = 0, bitis = 1e9, tercih) {
  if (tercih >= en && bos.some(([x, y]) => tercih >= x && tercih + sure <= Math.min(y, bitis))) return tercih;
  for (const [x, y] of bos) {
    const b = Math.max(x, en);
    if (b + sure <= Math.min(y, bitis)) return b;
  }
  return null;
}

function planla(rutin, gorevler, simdi = new Date(), gunSayisi = 7) {
  const uyarilar = []; let dunku = [];
  const es = (k, x) => k.tur === 'rutin' && (k.rid && x.id ? k.rid === x.id : k.ad === x.ad);
  // Girdi temizliği: bozuk kayıt atlanır ve söylenir, diğerleri planlanır
  const gecerli = (L, kosul, tur) => (Array.isArray(L) ? L : []).filter(x => {
    const tamam = !!x && kosul(x);
    if (!tamam) uyarilar.push(`${x?.ad || 'Adsız kayıt'}: ${tur} bilgisi eksik ya da hatalı, plana alınmadı.`);
    return tamam;
  });
  const saatli = x => !!x.ad && saatMi(x.bas) && saatMi(x.son);
  rutin = { ...rutin };
  for (const [k, v] of [['kalk', '07:00'], ['yat', '00:00']]) if (!saatMi(rutin[k])) rutin[k] = v;
  for (const k of ['calBas', 'calSon']) if (!saatMi(rutin[k])) delete rutin[k];
  rutin.sabit = gecerli(rutin.sabit, saatli, 'saat');
  rutin.kabul = gecerli(rutin.kabul, saatli, 'saat');
  rutin.esnek = gecerli(rutin.esnek, x => !!x.ad && sayi(x.sure) && (x.sonra || saatMi(x.en) && saatMi(x.gec)), 'rutin')
    .map(x => ({ ...x, sure: sayi(x.sure) }));
  gorevler = gecerli(gorevler, g => g.bitti || !!g.ad && sayi(g.sure), 'görev').map(g => {
    const son = g.son && !isNaN(new Date(g.son)) ? g.son : undefined;
    if (g.son && !son) uyarilar.push(`${g.ad}: son tarih okunamadı, tarihsiz sayıldı.`);
    return { ...g, sure: sayi(g.sure), son, hazirlik: sayi(g.hazirlik) };
  });
  const mola = Math.max(+rutin.mola || 0, 15), EN = sayi(rutin.enAz) || 60;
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
    // Önceki plan (rutin.onceki) varsa yerler korunur
    const eski = (rutin.onceki || []).find(o => o?.tarih === gun)?.bloklar?.filter(k => k && saatMi(k.bas) && saatMi(k.son)) || [];
    const eskiBas = k => dk(k.bas) < kalk ? dk(k.bas) + 1440 : dk(k.bas);
    const eskiSon = k => eskiBas(k) + bit(k) - dk(k.bas);
    const tercih = kosul => { const k = eski.find(kosul); return k && eskiBas(k) };
    // Blok, başka bir blokla ya da hazırlık süresiyle üst üste binmiyor mu
    const bosMu = (b, s) => !bloklar.some(k => b < k.s && s > k.b - (k.hazirlik || 0));
    const ekle = (ad, b, s, tur, ek = {}) => {
      bloklar.push({ ad, b, s, tur, ...ek });
      bos = cikar(bos, b - (ek.hazirlik || 0) - mola, s + mola);
    };
    for (const x of rutin.sabit || []) {
      if (x.atla?.includes(gun) || x.bitis < gun || x.ayinGunu && t.getDate() !== x.ayinGunu) continue;
      if (!x.tarih && rutin.tatil?.includes(gun)) continue;
      if (x.tarih ? x.tarih !== gun : x.gunler && !x.gunler.includes(t.getDay())) continue;
      if (i || bit(x) > bas) {
        const xb = dk(x.bas), xs = bit(x), h = sayi(x.hazirlik);
        for (const k of bloklar) if (k.tur === 'sabit' && xb - h < k.s && xs > k.b - (k.hazirlik || 0))
          uyarilar.push(`${t.toLocaleDateString('tr-TR')}: ÇAKIŞMA: ${k.ad} (${saat(k.b)}–${saat(k.s)}) ile ${x.ad} (${x.bas}–${x.son}) üst üste biniyor (hazırlık dahil). Birini değiştirmeden bu gün geçerli değil.`);
        for (const k of dunku) if (xb - h < k.s - 1440) uyarilar.push(`${t.toLocaleDateString('tr-TR')}: ÇAKIŞMA: gece süren ${k.ad} ile ${x.ad}.`);
        ekle(x.ad, xb, xs, 'sabit', { hazirlik: h });
      }
    }
    dunku = bloklar.filter(k => k.tur === 'sabit' && k.s > 1440);
    const acik = id => gorevler.find(g => g.id === id && !g.bitti && g.yapildi !== gun && g.ertelendi !== gun && !(g.baslama > gun));
    const sabitle = (ad, b, s, id, hazirlik = 0) => {
      ekle(ad, b, s, 'gorev', { id, hazirlik });
      kabulDk[id] = (kabulDk[id] || 0) + s - b;
    };
    // Başlamış ve süren işler yerinde kalır (sabit işle çakışmıyorsa)
    if (!i) for (const k of eski) {
      const b = eskiBas(k), s = eskiSon(k), h = sayi(k.hazirlik);
      if (b - h > bas || s <= bas || !bosMu(b - h, s)) continue;
      if (k.id !== undefined) { if (acik(k.id)) sabitle(k.ad, b, s, k.id, h) }
      else if (k.tur === 'arge' || k.tur === 'rutin' && rutin.esnek.some(x => x.ad === k.ad)) ekle(k.ad, b, s, k.tur, { rid: k.rid });
    }
    // Onaylanan öneriler: görev duruyorsa ve yeri hâlâ boşsa
    for (const x of rutin.kabul) if (x.tarih === gun && (i || bit(x) > bas) && acik(x.id) && !bloklar.some(k => k.id === x.id && k.b === dk(x.bas))) {
      if (bosMu(dk(x.bas), bit(x))) sabitle(x.ad, dk(x.bas), bit(x), x.id);
      else uyarilar.push(`${t.toLocaleDateString('tr-TR')}: onayladığın ${x.ad} saati artık dolu, yeniden planlandı.`);
    }
    // "Kahvaltıdan sonra" gibi bağlı işler, bağlandığı iş yerleştikten sonra konur
    for (const x of [...(rutin.esnek || [])].sort((a, c) => !!a.sonra - !!c.sonra)) {
      // Zaten yerinde olan ya da bugün geçip giden rutin ikinci kez konmaz
      if (bloklar.some(k => es(k, x))) continue;
      if (!i && eski.some(k => es(k, x) && eskiSon(k) <= bas)) continue;
      if (x.atla?.includes(gun) || x.bitis < gun || x.gunler && !x.gunler.includes(t.getDay())) continue;
      if (!x.sonra && !i && dk(x.gec) < bas) continue;
      if (x.aralik > 1 && x.tbas && Math.round((t - new Date(x.tbas + 'T00:00')) / 864e5) % x.aralik !== 0) continue;
      const once = x.sonra && bloklar.find(k => k.ad.toLocaleLowerCase('tr').startsWith(x.sonra.toLocaleLowerCase('tr')));
      if (x.sonra && !once) continue;
      // Önce istenen aralık; dolu ise aynı gün sonraki ilk boşluk
      const en = once ? once.s : dk(x.en);
      const son = (once ? once.s + 90 : dk(x.gec)) + x.sure, onceki = tercih(k => es(k, x));
      let sure = x.sure, b = yer(bos, sure, en, son, onceki);
      // Aralıkta yer yoksa süre en fazla %40 kısaltılır; aralık dışına taşınmaz
      const enKisa = Math.ceil(x.sure * 0.6 / 5) * 5;
      while (b === null && sure - 5 >= enKisa) { sure -= 5; b = yer(bos, sure, en, son - x.sure + sure) }
      if (b === null) uyarilar.push(`${t.toLocaleDateString('tr-TR')}: ${x.ad} kendi saat aralığına sığmadı.`);
      else {
        if (sure < x.sure) uyarilar.push(`${t.toLocaleDateString('tr-TR')}: ${x.ad} ${sure} dakikaya kısaltıldı.`);
        ekle(x.ad, b, b + sure, 'rutin', { rid: x.id });
      }
    }
    // Uyku koruması: yatıştan önceki 1 saate ders ve Ar-Ge konmaz
    const gs = rutin.gecSinir;
    const cs = Math.min(dk(rutin.calSon || '22:00'), yat - 60, gs && gun <= gs.bitis && saatMi(gs.saat) ? dk(gs.saat) : 1e9);
    let argeDk = 0;
    // Ar-Ge: bölünmeyen tek blok
    const tatil = rutin.tatil?.includes(gun) || rutin.bosGun?.includes(t.getDay());
    const arge = tatil ? 0 : rutin.arge ?? 180;
    if (bloklar.some(k => k.tur === 'arge')) argeDk = arge;
    else if (arge && !(!i && eski.some(k => k.tur === 'arge' && eskiSon(k) <= bas))) {
      const b = yer(bos, arge, dk(rutin.calBas || '09:00'), cs, tercih(k => k.tur === 'arge'));
      if (b !== null) { ekle('Araştırma-geliştirme', b, b + arge, 'arge'); argeDk = arge; }
      else if (i) uyarilar.push(`${t.toLocaleDateString('tr-TR')}: Ar-Ge için kesintisiz ${arge} dk yok.`);
    }
    // Günün boş süresinin en fazla %80'i doldurulur
    const serbest = bos.reduce((a, [x, y]) => a + y - x, 0);
    // Boş zaman ders ile doldurulmaz
    const kota = tatil || rutin.bosGun?.includes(t.getDay()) ? 0 : (rutin.hafif?.includes(gun) ? 0.4 : 1) * Math.max(0, Math.min(Math.floor(serbest * 0.8), serbest - (rutin.bos ?? 180)));
    return { t, kota, bloklar, ekle, cs, arge: argeDk, bos: () => bos, tercih,
      sabitDk: id => bloklar.reduce((a, k) => a + (k.id === id && k.tur === 'gorev' ? k.s - k.b : 0), 0) };
  });

  const ufuk = new Date(bugun); ufuk.setDate(ufuk.getDate() + gunSayisi);
  // 2) Görevleri puanla: pay (boş vakit - kalan iş), öncelik, erteleme
  const isler = gorevler.filter(g => !g.bitti).map(g => {
    const son = g.son ? new Date(g.son) : null;
    const adet = g.tip === 'haftalik' ? Math.max(0, (g.kez || 1) - (g.yapilan || 0)) : 1;
    const tek = !g.tip || g.tip === 'tek';
    const kalan = Math.max(0, g.sure * (g.tip === 'haftalik' ? adet : 1) - (g.tip !== 'gunluk' ? kabulDk[g.id] || 0 : 0));
    let pay = Infinity;
    if (son) {
      const bosVakit = gunler.reduce((a, d) => {
        const sinir = (son - d.t) / 60000;
        const serbest = d.bos().reduce((c, [x, y]) => c + Math.max(0, Math.min(y, sinir) - x), 0);
        return a + Math.min(serbest, d.kota, rutin.azami || 240);
      }, 0);
      // 7 günden uzak teslimler için kalan günleri de say
      const fazla = Math.max(0, (son - bugun) / 864e5 - gunSayisi);
      pay = bosVakit + fazla * (gunler[gunSayisi - 1]?.kota || 0) - kalan;
      if (son < simdi) uyarilar.push(`${g.ad}: teslim tarihi geçti.`);
    }
    const puan = (g.oncelik || 2) * 20 + Math.min(g.erteleme || 0, 5) * 4 +
      (son ? 100 / (Math.max(pay, 0) / 120 + 1) : 0) + (g.tip === 'gunluk' ? 10 : 0);
    const gunAdet = son ? gunler.filter(d => (son - d.t) / 60000 >= dk(rutin.calBas || '09:00') + 30 && d.bos().length).length + Math.max(0, Math.floor((son - bugun) / 864e5) - gunSayisi) : 1;
    const tavan = son && tek ? Math.ceil(kalan / Math.max(1, gunAdet) / 10) * 10 : 1e9;
    // Teslim bu 7 günün ötesindeyse yalnız bu haftanın payı yerleştirilir, gerisi sonraki günlere kalır
    const simdilik = son && tek && son > ufuk
      ? Math.min(kalan, Math.max(30, Math.ceil(kalan * gunSayisi / Math.max(gunSayisi, gunAdet) / 10) * 10)) : kalan;
    return { ...g, dar: tek && son && pay < 0, tip: tek ? 'tek' : g.tip, son, kalan: simdilik, sonraya: kalan - simdilik, puan, tavan, gunluk_dk: {} };
  }).sort((a, b) => b.puan - a.puan || (a.son || 8e15) - (b.son || 8e15) || (b.erteleme || 0) - (a.erteleme || 0) || String(a.olusturma || a.id).localeCompare(String(b.olusturma || b.id)) || b.sure - a.sure || String(a.id).localeCompare(String(b.id)));

  // Uzak sınavların bu haftaki payı günlere eşit bölünür
  const hedef = Math.ceil(isler.filter(g => g.son > ufuk && g.tip === 'tek').reduce((a, g) => a + g.kalan, 0) / gunSayisi / 10) * 10;
  // 3) Yerleştir. Uzun işler 50 dakikalık parçalara bölünür.
  const sikisik = isler.some(g => g.dar) || isler.reduce((a, g) => a + (g.son && g.tip === 'tek' ? g.kalan : 0), 0) > gunler.reduce((a, d) => a + Math.min(d.kota, rutin.azami || 240), 0);
  const AZAMI = rutin.azami || 240, TOPLAM = rutin.toplam || 360, calisma = {};
  gunler.forEach((d, i) => { calisma[d.t.toLocaleDateString('sv')] = d.bloklar.reduce((a, b) => a + (b.tur === 'gorev' ? b.s - b.b : 0), i ? 0 : sayi(rutin.yapilanDk)) });
  const yerlestir = (d, ek) => {
    const koy = g => {
      const gunluk = g.tip === 'gunluk';
      const gun = d.t.toLocaleDateString('sv');
      if (g.yapildi === gun || g.ertelendi === gun || g.baslama > gun) return false;
      let kalan = gunluk ? (g.gunKalan ??= g.sure) : g.kalan;
      const once = g.onkosul && isler.find(x => x.id === g.onkosul);
      if (once && (once.kalan > 0 || once.sonraya > 0 || once.bitisGun > gun)) return false;
      const enErken = once?.bitisGun === gun ? once.bitisDk + mola : 0;
      if (kalan <= 0) return false;
      // Sabitlenen parça o günün payından sayılır; tarihsiz işe aynı gün ikinci parça eklenmez
      if (g.tip === 'tek' && d.sabitDk(g.id)) { if (!g.son) return false; g.gunluk_dk[gun] ??= d.sabitDk(g.id) }
      let parca = g.tip === 'haftalik' ? Math.min(g.sure, kalan)
        : kalan >= 2 * EN ? EN : kalan;
      // Günlük çalışma üst sınırı bütün görev türleri için geçerli (Ar-Ge dahil)
      const sinirDk = Math.min(AZAMI, TOPLAM - d.arge) - (calisma[gun] || 0);
      if (g.son && g.tip === 'tek') {
        const hak = Math.min(Math.max(EN, g.tavan) + ek - (g.gunluk_dk[gun] || 0), sinirDk, g.son > ufuk ? hedef + ek - (calisma[gun] || 0) : AZAMI);
        if (hak < Math.min(EN, kalan)) return false;
        parca = Math.min(parca, hak);
      }
      // 30 dakikadan kısa artık bırakma
      if (parca < kalan && kalan - parca < EN) { if (kalan >= 2 * EN) parca = kalan - EN; else if (g.son && g.tip === 'tek') return false; else parca = kalan; }
      // Artık birleştirme parçayı büyütmüş olabilir: sınır burada yeniden bakılır
      if (parca > sinirDk) return false;
      const h = g.hazirlik || 0;
      const cb = Math.max(dk(rutin.calBas || '09:00'), enErken), cs = d.cs;
      if (parca + h > d.kota) return false;
      if (g.tip === 'haftalik' && d.bloklar.some(x => x.id === g.id)) return false;
      const sinir = g.son && g.son > simdi ? (g.son - d.t) / 60000 : 1e9;
      // Yüksek öncelikli iş önce verimli saate denenir
      const eskiYer = d.tercih(k => k.id === g.id && bit(k) - dk(k.bas) === parca);
      const onceki = eskiYer === undefined ? undefined : eskiYer - h;
      let b = rutin.verimli && g.oncelik === 3 ? yer(d.bos(), parca + h, Math.max(cb, rutin.verimli[0]), Math.min(sinir, cs, rutin.verimli[1]), onceki) : null;
      b ??= yer(d.bos(), parca + h, cb, Math.min(sinir, cs), onceki);
      if (b === null) return false;
      d.ekle(g.ad, b + h, b + h + parca, 'gorev', { id: g.id, hazirlik: h });
      d.kota -= parca + h;
      if (!(g.bitisGun > gun)) { g.bitisDk = g.bitisGun === gun ? Math.max(g.bitisDk, b + h + parca) : b + h + parca; g.bitisGun = gun }
      g.gunluk_dk[gun] = (g.gunluk_dk[gun] || 0) + parca;
      calisma[gun] = (calisma[gun] || 0) + parca;
      if (gunluk) g.gunKalan -= parca; else g.kalan -= parca;
      return true;
    };
    // Tarihsiz tek seferlik işler, teslimli işler yerleştikten sonra kalan yere girer
    const sonraya = g => g.tip === 'tek' && !g.son;
    if (ek === 'diger') { const L = isler.filter(g => !sonraya(g) && !(g.son && g.tip === 'tek')); while (L.map(koy).includes(true)); return; }
    if (ek === null) { isler.filter(sonraya).forEach(koy); return; }
    if (ek) { while (isler.filter(g => g.son && g.tip === 'tek').map(koy).includes(true)); return; }
    isler.forEach(g => { if (g.tip === 'gunluk') g.gunKalan = g.sure - (g.gunYapilan?.tarih === d.t.toLocaleDateString('sv') ? g.gunYapilan.dk : 0) - d.sabitDk(g.id) });
    // Yetişmesi tehlikedeki, teslimi 48 saatten yakın işler önce yerleşir
    isler.filter(g => g.tip === 'tek' && g.son > simdi && g.son - simdi < 1728e5).sort((a, b) => a.son - b.son).forEach(g => { while (koy(g)); });
    // Önce her işe bir parça, sonra günlük ve sıkışan işlere devam
    isler.filter(g => !sonraya(g) && (!sikisik || g.son && g.tip === 'tek')).forEach(koy);
    let ilerledi = true;
    while (ilerledi) {
      ilerledi = false;
      for (const g of isler) if ((g.tip === 'gunluk' || g.son) && (!sikisik || g.son && g.tip === 'tek') && koy(g)) ilerledi = true;
    }
  };
  for (let ek = 0; ek <= AZAMI; ek += 30) gunler.forEach(d => yerlestir(d, ek));
  if (sikisik) gunler.forEach(d => yerlestir(d, 'diger'));
  gunler.forEach(d => yerlestir(d, null));
  // Bugüne sığmayan günlük işler
  for (const g of isler) if (g.tip === 'gunluk') {
    const d = gunler[0], gun = d.t.toLocaleDateString('sv');
    const yapilan = g.gunYapilan?.tarih === gun ? g.gunYapilan.dk : 0;
    const eksik = g.sure - yapilan - (g.gunluk_dk[gun] || 0) - d.sabitDk(g.id);
    if (eksik > 0 && g.yapildi !== gun && g.ertelendi !== gun) uyarilar.push(`${g.ad}: bugün ${eksik} dakikası sığmadı.`);
  }

  // 4) Yetişmeyenleri söyle
  for (const g of isler)
    if (g.tip !== 'gunluk' && g.kalan > 0 && !(g.baslama > gunler[gunSayisi - 1].t.toLocaleDateString('sv')) && (!g.son || g.kalan + g.sonraya > Math.max(0, Math.floor((g.son - ufuk) / 864e5)) * AZAMI))
      uyarilar.push(`${g.ad}: ${g.kalan} dakikası ${g.son && g.son > simdi ? 'teslime yetişmiyor' : 'bu haftaya sığmadı'}.`);

  return {
    uyarilar,
    gunler: gunler.map(d => ({
      tarih: d.t.toLocaleDateString('sv'),
      bloklar: d.bloklar.sort((a, b) => a.b - b.b).map(x => ({
        ad: x.ad, tur: x.tur, id: x.id, rid: x.rid, bas: saat(x.b), son: saat(x.s), hazirlik: x.hazirlik || 0
      }))
    }))
  };
}
kok.planla = planla;
if (typeof module !== 'undefined') module.exports = planla;
})(globalThis);



