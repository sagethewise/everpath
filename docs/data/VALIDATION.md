# Data Completeness — doğrulama kaydı

## Yapılan

- Çalışma `feature/live-data-completeness` üzerinde; `main` ve sinematik tasarım branch’i değiştirilmedi.
- EG Link kaynağının `2a8e1ca08a230b202298e07fc6be4247e8e27ec8` revizyonundaki 10 canlı ürün build’i birleştirildi. Kaynak, build, lisans, tarih ve dönüşüm bilgileri korunuyor. Sıkıştırılmış kaynak anlık görüntüsü kayıpsızdır ve yalnızca sunucuda açılır.
- 2.557 gözlemlenmiş görev, 2.047 NPC kimliği / 2.075 NPC-bölge kaydı, 260 eğitmen, 576 vendor ve 8.168 envanter satırı erişilebilir hale getirildi.
- 57 adı bilinen uçuş master kaydı ile yalnızca rota kimliği bilinen 8 nokta toplam 65 uçuş noktası olarak listeleniyor. 713 yönlü rota varyantı korunuyor; durakları uç noktalarıyla çelişen 2 varyant planlamaya alınmıyor.
- 22 Hunter beast kaydı, 54 Beast Training kaydı ve açık kaynaklı gathering gözlemleri mevcut akışlara bağlandı.
- 51 bölge / 30 veri alanı için kaynak, içe aktarma, arayüze uygunluk, koordinat ve eksik veri denetimi eklendi. Sayılar tüm oyun evreninin tamamlandığı iddiası değildir.
- Vendor listelemesindeki eski 510 satırlık erişim sınırı kaldırıldı; kaynağın döndürdüğü tam liste sayfalanabiliyor. Kaynak seçiminde EG istenmişse başka sağlayıcıya sessizce geçilmiyor.

## Doğrulanan

- Başlangıç commit’i `e409b68`: Vercel READY; `tsc -b && vite build` başarılı. Önceki TS2345 hatası kapanmış.
- `npm run check`: **224 test başarılı, 0 başarısız**; TypeScript strict ve Vite build açık.
- Aynı origin gereksinimleri, bozuk istekleri reddetme, anahtar içermeyen hata yanıtları ve sağlayıcı kota korumaları test edildi.
- Vite yerel endpoint smoke: coverage (27 alan), Elwynn görevleri (102), tüm sınıf eğitmenleri (96), ulaşım (65 nokta), Hunter Pets (22) HTTP 200.
- Vercel preview’da kapsam panosu gerçek server function üzerinden yüklendi. TR / EN / DE pano başlıkları ve Horde teması doğrulandı.
- Elwynn Forest: 102 kayıt / 94 görev konumu; Wolves Across the Border başlangıç ve teslim noktaları, hedef tanımı, 33 ilerleme gözlemi ve aday ön koşul kanıtı açıldı.
- Sınıf filtresi 96; silah filtresi 8 eğitmen döndürdü. Zaldimar Wefhellt için 161 gözlemlenen eğitim sayfalanarak erişilebilir. İtibar seviyesinde görülmeyen fiyatlar bilinmiyor olarak kaldı.
- Stormwind Dungar Longdrink → Westfall Thor bağlantısı, Friendly örneğinde kaynakta gözlemlenen **110 bakır / 78 saniye** ile hesaplandı. Ters yön ve başka Frequent Flier rütbesi için ilişki uydurulmaması regresyonla test edildi.
- Brog Hamfist: EG kaynağında 12 envanter satırı, stack ve birim fiyatları gösterildi. Tüm büyük vendor sayfalarının erişilebilirliği ayrıca 650 satırlık anlamlı bir fixture ile test edildi.
- Ashenvale Herbalism: 9 bitki kaydı / 27 referans konumu gösterildi. Referans arama alanları kesin Forever spawn noktası olarak etiketlenmedi.
- Hunter Pets: 22 kayıt listelendi; Young Fleshripper ayrıntısında gözlemlenen tame, seviye, aile kimliği, beslenme, saldırı hızı ve yetenek kimlikleri gösterildi.
- Mevcut `public/maps` dizinindeki 62 WebP dosyası görüntü çözücüsünden geçti; 51 bölge haritasının dosya varlığı kapsam denetiminde ayrıca doğrulandı. Görsel hizalama bağımsız olarak doğrulanmış sayılmıyor.
- Atlas JS paketi yaklaşık 993 kB’den 403 kB’ye indi; ağır eğitmen anlık görüntüsü sunucuya taşındı. Mevcut 1.04 MB tarif paketi için Vite boyut uyarısı sürüyor; uyarı kapatılmadı.

## Eksik / engelli

- ForeverDB anahtarı preview’da yapılandırılmış görünüyor, ancak canlı metadata isteği **HTTP 403** ile reddediliyor. Yapılandırılmış olmak bağlantının çalıştığı anlamına gelmez. Görev/NPC görünümü bu sırada EG gözlemleriyle kullanılabilir; canlı ForeverDB kapsamı doğrulanmış sayılmıyor. Reddin izin, anahtar veya ağ/edge nedeni olduğu ayrıca doğrulanmalı; abonelik yükseltmesi yapılmadı.
- Gemi, zeplin, hava gemisi ve tramvay için 14 kaynak referansı bağlandı. Güncel sefer durumu, iskele koordinatları, ücret ve zaman çizelgeleri doğrulanmadı. Menethil–Auberdine eski doğrudan hattı ayrıca belirsiz olarak işaretli. Dört gözlemlenmiş mage portal büyüsü listeleniyor; sabit portal başlangıcı çıkarılmadı.
- Dungeon/raid girişleri, tüm gathering spawn’ları ve tüm edinme koşulları tamamlanmış değil. Mevcut canlı API ve referans akışları korunuyor.
- Altı eksik UI map kimliği eşlendi; Zephras Isle (world map 2991) ve Darkspear Islands (2997) açık dünya bağlamları ayrı doğrulandı. Eşlenmeyen 1414/1415 kıta koordinatları bölgelere taşınmıyor. Harita görseli kalibrasyonu bağımsız olarak doğrulanmış sayılmıyor.
- Ön koşul adayları istatistiksel ortak geçmiş kayıtlarıdır; kesin AND/OR bağımlılık grafiği değildir.
- EG yenilemesi sürümlü içe aktarmadır; otomatik zamanlanmış eşitleme kurulmadı.
- Gerçek dar mobil viewport testi bu ortamda tamamlanmadı. Masaüstü akışları ve iki tema korundu; yeni panonun responsive CSS’i mevcut.
- Bu çalışma production’a geçirilmedi. Canlı kaynak reddi ve eksik kapsam kayıtları açıkken tamamlanmış sürüm olarak sunulmuyor.

## 8 Aralık — bölge eşlemesi ve ulaşım denetimi

- Kök neden: Shen’Dralas, Hyjal, Riverglades ve Zephras UI map kimlikleri kaynak eşlemesinde yoktu. Ayrıca yalnızca fiziksel world map 0/1 kabul eden kontrol Zephras (2991) gözlemlerini eliyordu. `zone-identities.json` doğrulanmış UI map / world map / area kimliklerini kaynak URL ve build ile tutuyor. Farklı instance konumları kabul edilmiyor.
- Shen’Dralas: 8 NPC; 22 gözlemli görev ve yalnızca istemci tanımı bulunan 21 görev. Tanım-only kayıtlar erişilebilirlik doğrulanmadı etiketiyle, uydurma başlangıç/teslim/koordinat olmadan listeleniyor. Bölge toplamı 43; bu sayı mevcut görevlerin eksiksiz sayımı değildir.
- Zephras Isle: 110 NPC / 138 görev; Riverglades: 82 NPC / 188 görev; Mount Hyjal: 47 NPC / 163 görev. Bu sayılar bölge ilişkileridir; aynı görev birden fazla bölgede bulunabilir. Küresel 2.557 gözlemli görev korunuyor; 131 ayrı istemci tanımıyla toplam 2.688 kayıt var.
- Kaynak fiziksel harita bağlamı düzeltildiğinde 117 gathering gözlemi korunuyor. Bilinmeyen koordinat üretilmedi.
- Darkshore: Caylais Moonfeather, NPC 3841 / taxi node 26, 11 gözlemlenmiş kalkış. Listeler ve rota adımları bölgeyi NPC adıyla birlikte gösteriyor.
- Travel altında 8 gemi/feribot, 4 zeplin, 1 hava gemisi, 1 tramvay referansı; duraklar sıralı ve kaynak bağlantılı. Menethil → Southshore → Auberdine ara durağı korunuyor. Kaynak rapor sırası dönüş ayağı olarak çoğaltılmıyor. Belirsiz faction kayıtları filtrede görünür kalıyor.
- Dört mage portalı eğitmen büyülerinden türetiliyor: Undercity, Thunder Bluff, Orgrimmar, Stormwind. Oyuncunun büyüyü öğrendiği varsayılmıyor; başlangıç dinamik ve mage gerekli olarak sunuluyor.
- Yerel Vite HTTP kontrolleri dört yeni bölgenin görev/NPC akışlarını ve Travel 14 hat / 4 portal / Darkshore 11 kalkış sonucunu doğruladı. `npm test`: 224/224; `tsc -b && vite build`: başarılı. Mevcut tarif paketinin boyut uyarısı sürüyor.
- Shen’Dralas’ta kullanıcının belirttiği “kuş” uçuş görevlisi/noktası olarak netleşti; isim ve kaynak kaydı henüz eşlenmedi. EG gözlemlerinde bu bölgeye bağlı TaxiNode yok; bundan oyunda uçuş görevlisi olmadığı sonucu çıkarılmadı.

- Preview kontrolünde eksik durak zincirinin “−1 uçuş ayağı” göstermesi düzeltildi. Bu kayıtlar belirsiz olarak listeleniyor ve planlama düğmeleri kapalı; kaynak kanıtı silinmiyor.
- İlk preview’da TR/EN/DE ulaşım başlıkları, 14 hat / 4 portal, Southshore araması ve Shen’Dralas 22 gözlem / 21 istemci filtresi doğrulandı. Shen’Dralas 8 NPC / 22 konum ve Zephras 110 NPC / 317 konum arayüzde doğrulandı.

- Son preview (`92551c7`) Vercel READY ve sağlık HTTP 200; Darkshore → Ashenvale gözlem bağlantısı 176 saniye olarak açıldı, bilinmeyen fiyat bilinmiyor kaldı. Tek kontrollü metadata isteğinde ForeverDB yine HTTP 403 / HTML döndürdü. Kapsam panosundaki yeni ulaşım etiketleri TR/EN/DE tamamlandı; uçuş nokta sayısının 57 master + 8 adsız rota kimliği olduğu açıklandı.

## 8 Aralık — kalkış odaklı Travel

- Travel haritası, haritaya yönlendiren liman butonları ve üç kolonlu harita düzeni yerine kalkış rehberi geldi. Diğer Atlas modüllerinin haritaları korunuyor.
- Alliance + Menethil: kuzey iskele → Southshore, aynı gemide Auberdine; güney iskele → Theramore. Alliance + Auberdine: üç ayrı kalkış (Menethil, Stormwind Harbor, Rut’theran/Teldrassil). Auberdine → Southshore için önce Menethil durağı açıkça gösteriliyor.
- Mevcut kaynak kapsamındaki Stormwind gemi seçeneği Auberdine; kesin iskele/biniş numarası doğrulanmadı. İskele yönleri kaynak konumlarından türetilen göreli yönler olarak etiketleniyor.
- Yeni OpenMap MIT kaynağı: `17eda84a171a0a95f8f45e20aaaa919d231396e3`, 13 hizmet / 27 açık yönlü kalkış; 69 uçuş noktası kimliği. Kaynak lisansı veri dosyasında ve `docs/licenses/OpenMap.txt` içinde korunuyor. Önceki 14 kaynak referansı silinmedi.
- Kapsam panosu 31 alanı denetliyor. Güncel kalkış hizmetleri: 7 gemi/feribot, 3 zeplin, 2 hava gemisi, 1 tramvay. Mulgore–Zephras hizmeti OpenMap'in araç türü ve gerçek Mulgore biniş noktasıyla gösteriliyor.
- Yerel TypeScript strict / Vite build başarılı. 231 regresyon testi geçti: tek yönlü çevrim, aynı araçla devam, ters yön uydurmama, faction filtreleri, iskele ayrımı, Stormwind kapsamı, lisans ve kesin taxi-ID eşleşmeleri dahil.
- Bekleyen: canlı sefer saatleri/bekleme süreleri, tüm biniş noktaları ve kaynak dışı bağlantılar. ForeverDB canlı erişim engeli bu değişiklikte giderilmedi; yeni Travel akışı dış API kotası harcamıyor.

## 8 Aralık — kümülatif uçuş kapsamı

- Sekiz noktada mevcut EG kalkış gözlemi yoktu: Nethergarde Keep, Chillwind Camp, Light's Hope Chapel, Theramore, Talrendis Point, Talonbranch Glade, Cenarion Hold ve Everlook. Açık yönlü OpenMap istemci referanslarıyla bu boş listeler dolduruldu; gözlem-only modunda hâlâ dürüstçe boş kalıyorlar.
- 69 taxi kimliği / 290 istemci uçuş referansı içe aktarıldı. Tüm 713 EG rota varyantı ve iki eksik durak kaydı korundu. Genel dünya için 288 istemci yönü uygun; bunun ikisi Druid uçuşu. Savaş alanına ait iki yön normal rota planına alınmıyor.
- Auberdine: 9 doğrudan varış ve 2 kayıtlı ara noktalı bağlantı. Rut’theran bağlantısı eksik gözleme dayandırılmadan ayrı istemci referansı olarak kullanılabiliyor. Theramore 6, Nethergarde Keep 3, Everlook 4, Talrendis Point 6 ve Talonbranch Glade 4 istemci kalkışı sağlıyor.
- Druid seçimi Nighthaven uçuşlarını açıyor; taraf seçimi karşı tarafın uçuşlarını engelliyor. Tüm taraflar modunda bile taraflar nötr bir merkez üzerinden birbirine eklenmiyor. Karakterin keşfettiği noktalar okunmuyor.
- Kaynakta doğrudan tanımlı referans, başka duraklardan geçen bir gözlemin fiyatını/süresini/kanıt etiketini devralmıyor. Gözlemlenmiş toplam ücret ve süre için tüm plan ayaklarının kendi kanıtı gerekiyor; referans taban fiyatına itibar indirimi uygulanmıyor.
- 241 regresyon testi başarılı. Yeni testler sekiz boş nokta, yön, kaynak/rütbe filtreleri, fiyat-süre ayrımı, taraf uyumluluğu, Druid ve savaş alanı sınırları, sıfır dış API isteği ve istek doğrulamasını kapsıyor. TypeScript strict ve Vite build başarılı; mevcut tarif paketi boyut uyarısı korunuyor.
- Kapsam panosu 32 veri alanı gösteriyor. Uçuş kimlikleri: 69 içe aktarılan / sınıf seçenekleri dahil 67 normal dünya arayüz kaydı / 57 konumlu kayıt. Yeni noktalar için koordinat uydurulmadı.
- Gemi kalkış rehberi, ortak referans bandı, diğer Atlas haritaları ve önceki modüller korunuyor. Canlı ForeverDB erişimi, tüm iskele ve bekleme süreleri bu adımın dışında hâlâ açık.

## 8 Aralık — sade bölgesel uçuş görünümü

- Uçuş ekranı: taraf ve bölge seçimi, bölgedeki uçuş görevlileri, bölgeye göre gruplanmış ulaşılabilir varışlar. Tüm genel noktaların açık olduğu varsayımı ve taraf/kıta sınırı TR/EN/DE tek bilgi alanında açıklanıyor. Ana ekranda kaynak, rütbe, fiyat, süre ve sınıf kontrolleri bulunmuyor.
- Kaynak kıta kimlikleri korunuyor; yönlü erişilebilirlik hesabı kıta veya taraf değiştiren ara noktaları kabul etmiyor. Ortak Ratchet noktası Alliance için Orgrimmar'a bağlanmıyor; Horde için bağlanıyor. Auberdine 17 erişilebilir Kalimdor varışı gösteriyor, Stormwind uçuş varışı değil.
- 65 genel uçuş noktası; 286 uygun istemci yönü. 69 kimlik, 290 istemci yönü, 713 gözlem varyantı ve tüm ayrıntılı API alanları korunuyor. Sınıf/savaş alanı kayıtları genel uçuş listesine alınmıyor.
- `npm run check`: 247 test başarılı, 0 başarısız; strict TypeScript ve Vite build başarılı. Altı yeni test dolaylı erişim, ters yön uydurmama, kıta/ara durak sınırı, ortak nokta taraf ayrımı, sınıf/savaş alanı sınırı ve mevcut API verilerinin korunmasını kapsıyor. Mevcut tarif paketi boyut uyarısı sürüyor.
- Bu aşamanın preview arayüz kontrolü aşağıdaki GitHub PR doğrulama kaydında tamamlanır; production branch değiştirilmez.
