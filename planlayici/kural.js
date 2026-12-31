// zb-yol: planlayici/kural.js
// Serbest cümleyi yapay zekâsız okur. Anlamazsa null döner.
(function (kok) {
const GUN = ['pazar', 'pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi'];
const AY = ['ocak','şubat','mart','nisan','mayıs','haziran','temmuz','ağustos','eylül','ekim','kasım','aralık'];
const iki = n => String(n).padStart(2, '0');
const hm = m => iki(Math.floor(m / 60) % 24) + ':' + iki(m % 60);

function oku(cumle, simdi = new Date(), kalk = '07:00') {
  let s = ' ' + cumle.toLocaleLowerCase('tr').replace(/[’',!?]/g, ' ').replace(/akşma|aksam/g, 'akşam').replace(/her ?g[uü]n(?![a-zçğıöşü])/g, 'her gün').replace(/\s+/g, ' ').replace(/bir buçuk saat/g, '90 dakika').replace(/yarım saat(lik)?/g, '30 dakika').replace(/(\d)(de|da|te|ta)(?= |$)/g, '$1').trim() + ' ';
  let m, tarih = null, dakika = null;
  const al = re => { const x = s.match(re); if (x) s = s.replace(x[0], ' '); return x };
  const gunEkle = n => { const d = new Date(simdi); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d };

  const aksam = / (akşam|gece|öğleden sonra) /.test(s);
  s = s.replace(' öğleden sonra ', ' ');
  // Her gün tekrarlanan rutin: "her gün güne başlarken yarım saat koşu"
  const ogun = s.match(/ öğün sayı\S* (\d) | (\d) öğün /);
  if (ogun) return { tur: 'ogun', sayi: +(ogun[1] || ogun[2]) };
  const VAKIT = [[/ (güne başlarken|güne başlayınca|uyanınca|kalkınca|sabahları|sabah) /, '05:00', '11:00'], [/ (öğlen|öğle arası) /, '12:00', '14:00'],
    [/ (akşamları|akşam) /, '18:00', '21:00'], [/ (yatmadan önce|yatmadan|geceleri|gece) /, '21:00', '23:30']];
  const SAYI = { bir: 1, iki: 2, 'üç': 3, 'dört': 4 };
  let t = s.replace(/ (bir|iki|üç|dört)(?= (buçuk )?(saat|günde))/g, (_, x) => ' ' + SAYI[x]).replace(/ (\d) buçuk /, ' $1.5 ').replace(/ gün ?aşırı /, ' 2 günde 1 ');
  const n = t.match(/ (\d+) günde (?:1|bir) /), hg = / her ?gün /.test(t), bos = /boş(luk| zaman| vakit)/.test(t);
  const v = VAKIT.find(x => x[0].test(t));
  if ((n || (hg && (v || bos))) && !/ saat \d{1,2}[ :.]/.test(t)) {
    let sure = 30, x;
    if (n) t = t.replace(n[0], ' ');
    t = t.replace(/ her ?gün /, ' ');
    if ((x = t.match(/ yarım saat(?:lik)? /))) sure = 30;
    else if ((x = t.match(/ (\d+(?:[.,]5)?) saat(?:lik)? /))) sure = Math.round(parseFloat(x[1].replace(',', '.')) * 60);
    else if ((x = t.match(/ (\d+) ?(?:dk|dakika)(?:lık)? /))) sure = +x[1];
    if (x) t = t.replace(x[0], ' ');
    if (v) t = t.replace(v[0], ' ');
    t = t.replace(/ (vakitlerinde|vakti|saatlerinde|yapacağım|yapmak|istiyorum|olacak|olsun|yarat|bırak|ayır|var|da|de|falan)(?= )/g, '').trim();
    const ad = bos ? 'Boş zaman' : t && t[0].toLocaleUpperCase('tr') + t.slice(1);
    if (ad) return { tur: 'rutin', ad, en: v ? v[1] : '09:00', gec: v ? v[2] : '20:00', sure, aralik: n ? +n[1] : 1 };
  }
  const sik = al(/ haftada (\d) ?(gün|kez|kere|defa)? /), herGun = al(/ her ?gün /);
  const zaman = al(/ saat (\d{1,2})(?:[.:](\d\d))?(?: ?(?:de|da|te|ta|e|a|ye|ya))?(?= )/) || al(/ (\d{1,2})[.:](\d\d)(?: ?(?:de|da|te|ta))?(?= )/)
    || al(/ (?:akşam|gece) (\d{1,2})()(?: (?:de|da|te|ta|e|a|ye|ya))?(?= )(?! (?:saat|dk|dakika))/);
  const sureS = al(/ (\d+(?:[.,]5)?) saat(?:lik)? /), sureD = al(/ (\d+) ?(?:dk|dakika)(?:lık)? /);
  if (zaman) {
    let h = +zaman[1]; if (aksam && h < 12) h += 12;
    if (h >= 1 && h <= 6 && !/ (sabah|gece) /.test(s)) h += 12;
    if (h < 24) dakika = h * 60 + (+zaman[2] || 0);
  }
  if ((m = al(/ ayın (\d{1,2})(?: ?(?:inde|ında|unda|ünde|i|ı|sinde|sında))?(?= )/))) {
    tarih = gunEkle(0); if (+m[1] < tarih.getDate()) tarih.setMonth(tarih.getMonth() + 1, 1); tarih.setDate(+m[1]);
  } else if ((m = al(new RegExp(` (\\d{1,2}) (${AY.join('|')})(?:ta|da|te|de)?(?= )`)))) {
    tarih = new Date(simdi.getFullYear(), AY.indexOf(m[2]), +m[1]); if (tarih < gunEkle(0)) tarih.setFullYear(tarih.getFullYear() + 1);
  } else if ((m = al(new RegExp(` (haftaya |gelecek hafta )?(pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar)(?: günü)?(?= )`)))) {
    const n = (GUN.indexOf(m[2]) - simdi.getDay() + 7) % 7;
    tarih = gunEkle(n + (m[1] ? 7 : 0));
  } else if (al(/ hafta ?sonu(nda)? /)) tarih = gunEkle((6 - simdi.getDay() + 7) % 7);
  else if (al(/ ay ?sonu(nda)? /)) tarih = new Date(simdi.getFullYear(), simdi.getMonth() + 1, 0);
  else if ((m = al(/ (\d{1,2}|bir|iki|üç) saat sonra /))) { const d = new Date(+simdi + ({ bir: 1, iki: 2, 'üç': 3 }[m[1]] || +m[1]) * 36e5); dakika = d.getHours() * 60 + d.getMinutes(); tarih = new Date(d); tarih.setHours(0, 0, 0, 0); }
  else if (al(/ (öbür|ertesi) gün /)) tarih = gunEkle(2);
  else if ((m = al(/ (\d{1,2}) gün sonra /))) tarih = gunEkle(+m[1]);
  else if (al(/ yarın /)) tarih = gunEkle(1);
  else if (al(/ bugün /)) tarih = gunEkle(0);
  else if (aksam) tarih = gunEkle(0);
  const gunAdi = d => d.toLocaleDateString('sv');

  if (/ (uyan|kalk)/.test(s)) {
    const d = tarih || gunEkle(1), [h, dk] = kalk.split(':').map(Number);
    let t = dakika ?? h * 60 + dk + (/ geç/.test(s) ? 90 : / erken/.test(s) ? -60 : 0);
    return { tur: 'uyanma', tarih: gunAdi(d), saat: hm(t) };
  }
  al(/ (akşam|sabah|gece|öğlen)(?= )/);
  let ad = s.replace(/ (teslim|etmem|etmeliyim|gerek|gerekiyor|lazım|var|yapmam|yapmak|istiyorum|hazırlamam|bitirmem|kadar|saat|günü|de|da)(?= )/g, '')
    .replace(/\s+/g, ' ').trim().replace(/(sınav|randevu|toplantı)(ım|um|m)(?= |$)/, '$1').replace(/(çalışma)m(?= |$)/, '$1');
  ad = ad.replace(/(ma|me)m$/, '$1');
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
