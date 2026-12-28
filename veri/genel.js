// zb-yol: veri/genel.js
const KB={
mekanizmalar:['Mekanizma',`#Temel başlıklar|biological process
Hücresel mekanizmalar|Hücresel mekanizmalar|
Moleküler mekanizmalar|Moleküler mekanizmalar|
Genetik mekanizmalar|Genetik mekanizmalar|
Fizyolojik mekanizmalar|Fizyolojik mekanizmalar|
Gelişimsel mekanizmalar|Gelişimsel mekanizmalar|
#Hücre olayları|cell biology
Hücre bölünmesi|Hücre bölünmesi|
Hücre içi taşıma|Hücre içi taşıma|
Hücre sinyalleşmesi|Hücre sinyalleşmesi|
Hücre ölümü|Hücre ölümü|
Hücresel solunum|Hücresel solunum|
Fotosentez|photosynthesis|Işık enerjisiyle karbondioksit ve sudan organik madde üretimi
Enzimatik reaksiyonlar|Enzimatik reaksiyonlar|
#Genetik olaylar|genetics
DNA replikasyonu|DNA replication|DNA’nın yarı korunumlu olarak kopyalanması
Transkripsiyon|transcription genetics|DNA kalıbından RNA sentezlenmesi
Translasyon|translation biology|Ribozomda mRNA’ya göre protein sentezi
Protein sentezi|Protein sentezi|
DNA onarımı|DNA onarımı|
Mutasyon|mutation|DNA dizisindeki kalıcı değişiklik; yeni varyasyonun kaynağı
Rekombinasyon|Rekombinasyon|
#Fizyoloji ve gelişim|physiology
Sinir iletimi|Sinir iletimi|
Kas kasılması|Kas kasılması|
Homeostazi|Homeostazi|
Embriyonik gelişim|Embriyonik gelişim|`],
evrim:['Evrim',`#Evrimsel temeller|evolution
Doğal seçilim|natural selection|Kalıtsal özelliklerin üreme başarısına göre yaygınlaşması
Genetik sürüklenme|genetic drift|Alel sıklıklarının rastlantıyla değişmesi
Evrimde mutasyon|mutation|DNA dizisindeki kalıcı değişiklik; yeni varyasyonun kaynağı
Gen akışı|gene flow|Popülasyonlar arasında alel aktarımı
Adaptasyon|Adaptasyon|
Türleşme|Türleşme|
#Evrimsel tarih|history of life
Yaşamın kökeni|Yaşamın kökeni|
Jeolojik zaman çizelgesi|Jeolojik zaman çizelgesi|`],
'filogeni-agaci':['Filogeni',`#Filogeni|phylogenetics
Kladistik|cladistics|Paylaşılan türemiş özelliklere göre sınıflandırma
Ortak atalar|Ortak atalar|
Moleküler filogeni|molecular phylogenetics|Dizi verileriyle akrabalık çıkarımı`],
ekoloji:['Ekoloji',`#Ekolojik organizasyon|ecology
Birey|Birey|
Popülasyon|population ecology|Aynı alandaki aynı tür bireyler
Komünite|community ecology|Aynı alanda etkileşen popülasyonlar
Ekosistem|ecosystem|Canlılar ile cansız çevrenin oluşturduğu bütün
Biyom|biome|Benzer iklim ve canlı topluluklarına sahip geniş bölgeler
Biyosfer|Biyosfer|
#Ekolojik ilişkiler|biological interaction
Av-avcı ilişkisi|predation|Bir canlının diğerini besin olarak tüketmesi
Rekabet|competition biology|Sınırlı kaynak için yarışma
Mutualizm|mutualism biology|İki tarafın da yarar gördüğü ilişki
Kommensalizm|Kommensalizm|
Parazitizm|parasitism|Bir tarafın yarar, diğerinin zarar gördüğü ilişki
#Besin zincirleri|food web
Besin ağları|food web|Beslenme ilişkilerinin birbirine bağlı ağı
Enerji akışı|Enerji akışı|
Madde döngüleri|Madde döngüleri|
Biyoçeşitlilik|Biyoçeşitlilik|
Habitat kaybı|Habitat kaybı|
Koruma biyolojisi|Koruma biyolojisi|
İklim değişikliği|İklim değişikliği|`]};
const KALITE=`KALİTE: Ders kitabı düzeyinde, çok ayrıntılı ve güzel olsun. Basit küre ve küp yığını yapma; gerçek biçimi LatheGeometry, TubeGeometry, ExtrudeGeometry ve köşeleri kaydırılmış organik yüzeylerle kur. Bilinen her alt yapıyı ayrı parça olarak göster, sayıları ve konumları bilimsel olarak tutarlı olsun. MeshStandardMaterial, yumuşak üç yönlü ışık, yarı saydam zarlar, içini gösteren kesit kullan.
MEKANİZMA: Yapının çalışma mekanizmasını adım adım canlandır (hareket eden moleküller, oklar). Oynat, durdur, ileri ve geri düğmeleri olsun; her adımda kısa Türkçe açıklama görünsün.
ARAYÜZ: Renkler koyu zemin #021014, vurgu #4fd1c5. Parça listesi olsun; parçaya dokununca ya da listeden seçince vurgulansın, Türkçe adı ve görevi yazsın. Kesiti aç/kapat ve görünümü sıfırla düğmeleri olsun. Telefon ve tablette taşmasın.
ETİKET VE HAREKET: Parça adı ya da bilgi kutusu açılınca üzerinde ✕ olsun; ✕ ya da boşluğa dokunma kapatsın. Aynı anda tek bilgi kutusu açık olsun, altta dursun, ekranın en çok dörtte birini kaplasın. "Adları gizle/göster" düğmesi olsun. Parça listesi kapalı başlasın ve kapatılabilsin. Kutular modeli döndürmeyi ve yakınlaştırmayı engellemesin.
YERLEŞİM: Model tam ortada dursun: Box3 ile merkezini bul, modeli merkeze taşı, kamera uzaklığını ekran oranına göre hesaplayıp modelin ekranın yaklaşık %70’ini doldurmasını sağla; ekran boyutu değişince yeniden hesapla. OrbitControls hedefi model merkezi olsun, enableDamping açık olsun, kaydırma (pan) kapalı olsun. canvas için touch-action:none ver. Düğmeler tek satırlık bir araç çubuğunda en altta, başlık en üstte dursun; hiçbiri modelin üstünü kapatmasın. Düğmeler en az 40 px yüksekliğinde olsun.
GÖRSEL KALİTE: ACESFilmicToneMapping ve sRGBEncoding kullan, pixelRatio en çok 2 olsun. Dokuları CanvasTexture ile kodda üret. Seçilen parça parlasın, diğerleri soluklaşsın. Telefonda akıcı çalışsın.
SON KONTROL: Cevap vermeden önce kodu denetle: konsol hatası olmasın, her düğme çalışsın, model ilk açılışta tamamen görünsün.`;
