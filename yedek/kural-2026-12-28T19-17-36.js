// zb-yol: planlayici/kural.js
// Serbest cümleyi yapay zekâsız okur. Anlamazsa null döner.
(function (kok) {
const GUN = ['pazar', 'pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi'];
const AY = ['ocak','şubat','mart','nisan','mayıs','haziran','temmuz','ağustos','eylül','ekim','kasım','aralık'];
const iki = n => String(n).padStart(2, '0');
const hm = m => iki(Math.floor(m / 60) % 24) + ':' + iki(m % 60);

function oku(cumle, simdi = new Date(), kalk = '07:00') {
  let s = ' ' + cumle.toLocaleLowerCase('tr').replace(/[’',!?]/g, ' ').replace(/akşma|aksam/g, 'akşam').replace(/\s+/g, ' ').trim() + ' ';
  let m, tarih = null, dakika = null;
  const al = re => { const x = s.match(re); if (x) s = s.replace(x[0], ' '); return x };
  const gunEkle = n => { const d = new Date(simdi); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d };

  const aksam = / (akşam|gece) /.test(s);
  const sik = al(/ haftada (\d) ?(gün|kez|kere|defa)? /), herGun = al(/ her ?gün /);
  const zaman = al(/ saat (\d{1,2})(?:[.:](\d\d))?(?: ?(?:de|da|te|ta|e|a|ye|ya))?(?= )/) || al(/ (\d{1,2})[.:](\d\d)(?: ?(?:de|da|te|ta))?(?= )/)
    || al(/ (?:akşam|gece) (\d{1,2})()(?: (?:de|da|te|ta|e|a|ye|ya))?(?= )(?! (?:saat|dk|dakika))/);
  const sureS = al(/ (\d+(?:[.,]5)?) saat(?:lik)? /), sureD = al(/ (\d+) ?(?:dk|dakika)(?:lık)? /);
  if (zaman) {
    let h = +zaman[1]; if (aksam && h < 12) h += 12;
    if (h < 24) dakika = h * 60 + (+zaman[2] || 0);
  }
  if ((m = al(/ ayın (\d{1,2})(?: ?(?:inde|ında|unda|ünde|i|ı|sinde|sında))?(?= )/))) {
    tarih = gunEkle(0); if (+m[1] < tarih.getDate()) tarih.setMonth(tarih.getMonth() + 1, 1); tarih.setDate(+m[1]);
  } else if ((m = al(new RegExp(` (\\d{1,2}) (${AY.join('|')})(?:ta|da|te|de)?(?= )`)))) {
    tarih = new Date(simdi.getFullYear(), AY.indexOf(m[2]), +m[1]); if (tarih < gunEkle(0)) tarih.setFullYear(tarih.getFullYear() + 1);
  } else if ((m = al(new RegExp(` (haftaya |gelecek hafta )?(pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar)(?: günü)?(?= )`)))) {
    const n = (GUN.indexOf(m[2]) - simdi.getDay() + 7) % 7;
    tarih = gunEkle(n + (m[1] ? 7 : 0));
  } else if (al(/ yarın /)) tarih = gunEkle(1);
  else if (al(/ bugün /)) tarih = gunEkle(0);
  else if (aksam) tarih = gunEkle(0);
  const gunAdi = d => d.toLocaleDateString('sv');

  if (/ (uyan|kalk)/.test(s)) {
    const d = tarih || gunEkle(1), [h, dk] = kalk.split(':').map(Number);
    let t = dakika ?? h * 60 + dk + (/ geç/.test(s) ? 90 : / erken/.test(s) ? -60 : 0);
    return { tur: 'uyanma', tarih: gunAdi(d), saat: hm(t) };
  }
  al(/ (akşam|sabah|gece|öğlen)(?= )/);
  const ad = s.replace(/ (teslim|etmem|etmeliyim|gerek|gerekiyor|lazım|var|yapmam|yapmak|istiyorum|hazırlamam|bitirmem|kadar|saat|günü|de|da)(?= )/g, '')
    .replace(/\s+/g, ' ').trim().replace(/(sınav|randevu|toplantı)(ım|um|m)(?= |$)/, '$1').replace(/(çalışma)m(?= |$)/, '$1');
  if (!ad) return null;
  const Ad = ad[0].toLocaleUpperCase('tr') + ad.slice(1);
  const sure = sureS ? Math.round(parseFloat(sureS[1].replace(',', '.')) * 60) : sureD ? +sureD[1] : null;

  const etkinlik = /(sınav|randevu|toplantı|görüşme|buluşma)/.test(ad) && !/ (teslim|çalış)/.test(cumle.toLocaleLowerCase('tr'));
  if (etkinlik && dakika !== null) {
    let d = tarih;
    if (!d) d = gunEkle(dakika > simdi.getHours() * 60 + simdi.getMinutes() ? 0 : 1);
    return { tur: 'etkinlik', ad: Ad, tarih: gunAdi(d), bas: hm(dakika), son: hm(Math.min(dakika + (sure || (/sınav/.test(ad) ? 120 : 60)), 1439)), hazirlik: /sınav/.test(ad) ? 60 : 30, sinav: /sınav/.test(ad) };
  }
  if (!tarih && !sure && !sik && !herGun && !/(ödev|rapor|proje|çalış|spor|ara)/.test(ad)) return null;
  return {
    tur: 'gorev', ad: Ad,
    sure: sure || (/ödev|rapor|proje/.test(ad) ? 180 : 60),
    tip: herGun ? 'gunluk' : sik ? 'haftalik' : 'tek',
    kez: sik ? +sik[1] : undefined,
    son: tarih ? gunAdi(tarih) + 'T' + hm(dakika ?? 1439) : undefined,
    oncelik: tarih ? 3 : 2
  };
}
kok.cumleOku = oku;
if (typeof module !== 'undefined') module.exports = oku;
})(globalThis);
