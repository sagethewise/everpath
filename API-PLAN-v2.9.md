# Living Atlas: hangi verileri daha kullanabiliriz?

13 Kasım 2026 · Everpath v2.9.0

Bu değerlendirme, mevcut uygulama kodunu, ZIP'teki 12 Kasım tarihli API yapı raporlarını ve sağlayıcıların güncel açık belgelerini karşılaştırır. Burada `.env` bulunmadığından bu çalışma yeni bir kimlik doğrulamalı uçtan uca API testi değildir. “Belgelenmiş” alanlar her kayıtta dolu oldukları anlamına gelmez. Öneriler aşağıdadır; v2.9'da bunların tamamı uygulanmış değildir.

## Üç kaynağın görevi

| Kaynak | Projede kanıtlanan kullanım | Atlas için doğru görev |
| --- | --- | --- |
| Blizzard `static-forever-eu` | 2.494 tarif, 110 companion pet, 75 mount katalogları; malzeme/eşya kimlikleri ve desteklenen görseller | Forever içeriğinin ana kataloğu. İsim, ID, malzeme ve görünüm eşleştirmesi |
| Blizzard `dynamic-forever-eu` | Ruleset ve AH bağlantısı; kayıtlı denetimde 15 AH kimliği | Malzeme/sepet fiyatı. Aktif ilan bilgisi; şehirdeki auctioneer'ın konumu değildir |
| Blizzard `static-classic1x-eu` | Kayıtlı denetimde sınıf/ırk listeleri, örnek eşya ve eşya görseli istekleri başarılı | Açıkça etiketlenmiş Classic referansı. Forever'a özgü bir bilgiyi ezmez |
| ForeverDB `/api/v1` | Quest, vendor, profession, gathering ve zone yanıtlarının yapı raporları var | Dünya içindeki ilişkiler: kişi, görev, satın alma, öğrenme ve toplama |

Classic ve Forever namespace'leri iki eksiksiz dünya haritası değildir. Kayıtlı Classic creature örneği 404 dönmüş; buradan genel NPC konumu, konuşma veya servis envanteri çıkarılamaz. Bir ID'nin iki kaynakta bulunması da Forever'daki edinim koşulunun aynı olduğunu kanıtlamaz.

## Bölge seviyeleri

v2.9'da 41 yayımlanmış aralık hem listede hem ilgili harita noktalarında görünür; seçilen bölgenin üstünde de açıklama bulunur. Kaynak, ForeverDB'nin [bölge rehberinin](https://foreverdb.net/zones) 13 Kasım 2026 / 1.60.1.70938 anlık referansıdır. Zephras Isle 1–12, Teldrassil 4–10. Bilinmeyenlere sayı verilmez; başkentler ayrı etiketlenir.

Bu aralıklar giriş zorunluluğu veya profession skill puanı değildir. Mevcut `/zones` yapı raporunda level alanı yok: `id`, `name`, `parentId`, `type`, `newInForever`, `url` var. Dolayısıyla yayımlanmış rehber referansı, API'den canlı gelen level alanı gibi gösterilmez. Sağlayıcının Maps ve Zones sayfalarında bazı tahminler farklı; bu sürüm tarihli Zones rehberini esas alır. Otomatik güncellendiği iddia edilmez.

Onaylı ana haritanın 48 bölge noktası korunur. Zephras Isle / Darkspear Islands konumları bu resimde kalibre edilmediği için görünür ayrı bağlantıları vardır; bu iki adanın yerini tahmin eden dünya pini yoktur.

## Öncelikli geliştirme listesi

Aşağıdaki “bugün” sütunu mevcut kodun incelenmesine dayanır. “Eklenebilir” sütunu öneridir.

| Öncelik | Bilgi ve kaynak | Bugün ne kullanıyoruz? | Eklenebilir / sınır |
| --- | --- | --- | --- |
| 1 | Görev zinciri — `/quests/{id}`: `chain` | Başlangıç/teslim isimleri, bölge ve seviyeler | Ayrıntıda önceki/sonraki adımlar; alternatifleri zorunlu görev sanmadan. Liste adaptörü şu an zinciri taşımıyor |
| 1 | Teslim noktası — quest `ends.location` | Quest pini başlangıç konumuna odaklı | Seçilen görevde Başlangıç / Teslim anahtarı. Farklı bölgeye teslim varsa doğru haritayı açar; aynı koordinat kopyalanmaz |
| 1 | Vendor ayrıntıları — `/vendors/{id}` | En çok 12 ürün adı ve temel bakır fiyatı | Kayıtlı yanıt örneğinde bulunan `stack`, `pricePerItem`, `limitedStockCount`, `reputationFaction` korunmalı. Mevcut adaptör bunları düşürüyor; kalan ürünler “devamını göster” ile açılabilir |
| 1 | Fishing — `/gathering/fishing` | Genel kaynak listesine indirgenmiş | Kayıtlı şemadaki `skill`, `noEscapeSkill`, `loot`, `pools` ayrı küçük bölümler olur. Şu an pool/no-escape ayrıntısı korunmuyor |
| 1 | Skinning — `/gathering/skinning?zone=…` | Yaratıklar genel toplama satırlarına dönüyor | Kayıtlı şemada `beasts`, `levels`, `skill` var. Yaratık seviyesi ve çıkan malzeme ilişkisi ayrıntıda tutulmalı; bilinmeyen koordinat boş kalır |
| 1 | Herbalism/mining — `/gathering/{slug}` | Bölgeye bağlı node, gereken skill ve referans sayısı | Kayıtlı `bestZones` skill aralıklarıyla “skill'im için neresi?” filtresi. Sayılar yalnızca karşılaştırma içindir; düğüm sayısından spawn pini üretilmez |
| 2 | Profession trainer — `/professions/{slug}` | 12 mesleğin trainer listesi ve bölge filtresi | Rank/skill cap, ilgili öğrenilebilir tarifler ve fiyatı ayrıntıda birleştirme. Normalizer bugünkü rank bilgisini eksik taşıyabilir |
| 2 | Tarif öğrenme — profession `learnedFrom` | Explore Recipes'te kaynak paneli ve Atlas bağlantısı | Atlas'ta seçili vendor/trainer ile eşleşen tarifleri aynı ID'lerle gösterme. Üretilen eşyanın ID'si, tarif scroll ID'si değildir |
| 2 | Dungeon/raid — `/dungeons/{id}` | Liste, bölge, level/grup ve boss isimleri | Belgelenmiş notable loot alanını koruyup isteğe bağlı gösterme. Mevcut instance normalizer loot'u taşımıyor. Giriş pini ancak açık konum ve doğru harita eşleşmesiyle |
| 2 | Eşya bilgisi — Blizzard item + ForeverDB item | AH'da isim/görsel; tarifte reagent ID eşleşmesi | Haritadaki vendor ürününden küçük eşya özeti açma. İlgili item cevabında olmayan edinim bilgisi doldurulmaz |
| 3 | Yeni/değişen içerik — `/changes-seen`, `/builds` | Atlas'ta kullanılmıyor | Yalnızca ilgili ayrıntıda değişiklik işareti. Haritaya bütün güncelleme akışını yüklemeye gerek yok |
| 3 | Merchant's Favor — `/merchants-favor` | Atlas'ta kullanılmıyor | Meslek yolculuğuna bağlı teslim/alışveriş bilgisi. Önce gerçek yanıt şeması ve NPC eşleşmesi denetlenmeli |
| 3 | Disenchant — `/disenchant` | Atlas'ta kullanılmıyor | Seçilen eşyada malzeme adayı; kayıtlı sonuçların kesinlik kapsamını koruyarak. Enchanting ayrıntısına daha uygun |
| Daha sonra | Class/talent — `/classes/{name}`, spell ayrıntısı | Atlas'ta kullanılmıyor | Ayrı karakter referansı. Genel haritayı kalabalıklaştırmaması için mevcut Atlas filtrelerine eklenmemeli |
| Ayrı kapsam | Blizzard karakter/profile verileri | Yerel journal/collection Battle.net ile eşitlenmiyor | “Yaptığım görevleri gizle” gibi kişisel işlevler için ayrı profile uç testi ve uygun yetkilendirme gerekir; app token her kişisel veriye erişim sağlamaz |

İlk iki öncelikteki maddeleri mevcut sekmelerin ayrıntı panellerine yerleştirmek en sade çözüm. Yeni ana sekmeler açmak yerine oyuncu seçtiği görev, NPC veya kaynağın işine yarayan bilgiyi görür. Benim önerim: **görev zinciri + başlangıç/teslim**, ardından **fishing/skinning ayrıntıları**, sonra **vendor fiyat/ürün ayrıntıları**.

## Şu an vaat edemeyeceğimiz bilgiler

| İstek | Somut sınır / uygulanabilir yaklaşım |
| --- | --- |
| Tüm herb/ore spawn noktaları | Projedeki canlı yapı raporunda gathering node/zone satırlarının koordinat alanı yok. Sağlayıcının web haritasındaki pinlerin aynı API'den geldiği doğrulanmış değil. Açık bölge koordinatı dönerse mevcut Atlas bunu işleyebilir |
| Bütün NPC'ler konuşabiliyor mu? | Quest veya vendor rolü genel gossip menüsünü kanıtlamaz. Bütün diyalog metinleri ve conversation menülerinin belgelenmiş tam akışı yok |
| Tüm class/weapon trainer, banker, mailbox, flight master, auctioneer pinleri | İncelenen geliştirici dokümanında bunlar için eksiksiz bağımsız bir dünya servis endpoint'i listelenmiyor. Bazıları quest/vendor olarak gelebilir; bu bütünlüğü kanıtlamaz |
| Uçuş/tekne/zeppelin rotası ve süreleri | Web sitesinde bir harita/planlayıcı bulunması, bunun geliştirici API'sinde açık bir rota sözleşmesi olduğu anlamına gelmez. Yeni kaynak veya ayrı doğrulama gerekir |
| Bütün companion pet ve mount edinim noktaları | Blizzard katalogları kimlik/görsel sağlayabilir; bölge, satıcı, fiyat ve drop her kayıtta yok. Projedeki pet konum referansları ayrı etiketli. Hunter pet listesi companion pet kataloğu değildir |
| AH ID'sinin şehri | Mevcut yanıtlar tekrar eden faction adları ve ID'ler içeriyor. Bir ID'ye Stormwind/Orgrimmar ismi uydurulmaz. Şehir erişim rehberi ile piyasa kimliği ayrı gösterilir |
| Leyline, etkinlik, RP lore noktaları | ForeverDB Maps sayfasında ek noktalar var; belgelenmiş geliştirici endpoint'iyle eşleşmesi teyit edilmedi. Uygun kaynak sözleşmesi gelmeden otomatik veri gibi taşınmamalı |
| Kesin drop oranı veya gerçekleşmiş AH satışları | Veri açıkça ölçümü sağlamadıkça oran/geçmiş fiyat hesaplanmaz. Gözlenen sayı, evrensel drop oranı değildir |

## Uygulama yöntemi

Level referansı yerel çalışır. Canlı ayrıntılar yalnızca ilgili seçimde, sunucudaki anahtarla ve mevcut önbellekle okunmalı. Böylece bir bölge açılırken bütün vendor, trainer, dungeon ve quest ayrıntıları yeniden indirilmez. Eksik veri, boş sonuç ve API hatası ayrı kalmalı; “bilgi yok” sonucu “oyunda yok” şeklinde çevrilmemeli.

Kaynak etiketi de korunmalı: Forever istemcisi, Forever'da gözlem, Classic referansı ve yayımlanmış tahmin aynı kesinlikte değildir. İki API arasında birleştirme yalnızca uygun türde ID ve bölge eşleşmesiyle yapılmalı.

## Kanıtlar ve başvuru

Projeyle gelen raporlar (bu çalışmada tekrar canlı çalıştırılmadı):

- `imports/staging/api-readiness/external-api-coverage-v2313.json`: alan adları, örnek yanıt yapıları, gathering/quest/vendor kapsamı.
- `imports/staging/api-readiness/data-coverage-v231.json`: katalog sayıları, joins ve koordinat kapsamı.
- `imports/staging/api-readiness/blizzard-source-integration-v236.json` ve `classic-era-compatibility.json`: namespace ayrımı ve sınırlı probe sonuçları.
- `scripts/zone-npcs.mjs`, `scripts/gathering-normalize.mjs`, `scripts/world-atlas.mjs`, `scripts/foreverdb-live.mjs`: arayüze taşınan ve düşen alanların mevcut uygulaması.

Güncel açık birincil kaynaklar:

- [ForeverDB API belgeleri](https://foreverdb.net/developers): geliştiricilere sunulan sözleşme. Web sitesindeki her özellik API özelliği değildir.
- [Bölge seviyesi rehberi](https://foreverdb.net/zones) ve [Maps](https://foreverdb.net/maps).
- [Vendor dizini](https://foreverdb.net/vendors), [Professions](https://foreverdb.net/professions), [Dungeons](https://foreverdb.net/dungeons).
- [Blizzard Game Data API](https://community.developer.battle.net/documentation/world-of-warcraft/game-data-apis).
- [Forever API probe'larını yayımlayan geliştiricinin Blizzard forum yazısı](https://us.forums.blizzard.com/en/blizzard/t/wow-forever-api-what-works-so-far-plus-a-ts-client/60334): resmi ürün taahhüdü değil, değişebilen ilk el teknik gözlemler.
