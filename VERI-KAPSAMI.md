# Everpath v2.11.0 — Hangi bilgiyi gösterebiliyoruz?

Kontrol tarihi: 13 Kasım 2026.

Bu sürüm üç kaynağı ayırır: sağlayıcının belgelenmiş API'si, projeyle verilen önceki API yapı raporları ve kaynak bağlantısı eklenmiş küçük web referansları. Bu ortamda `.env` yoktur; yeni kimlik doğrulamalı API sonuçları ölçülmüş gibi sunulmaz.

| Oyuncunun ihtiyacı | Kaynak ve mevcut kanıt | Bu sürümdeki davranış | Sınır |
| --- | --- | --- | --- |
| Bölgede hangi herb/vein var? | ForeverDB `/gathering/{slug}`; projedeki v2.3.13 canlı yapı raporunda `nodes`, `zones[].nodes`, `skill`, `spawnPoints`, `bestZones` görülmüş | Bölge ile kaynak ilişkisi korunur. Kaynak adı, skill, varsa referans yoğunluğu ve ilgili tarifler gösterilir | Genel node listesindeki her malzeme seçili bölgeye atanmaz |
| Herb/ore'un tek tek kesin konumu | İncelenen belgelenmiş gathering endpoint'i özet/yoğunluk sunuyor | Kaynaklara tahmini pin konmaz; sağlayıcının kendi gathering haritasına bağlantı verilir | Web sayfasındaki interaktif pin veri kümesinin aynı API ile sunulduğu doğrulanmadı. Spawn sayısı koordinat değildir |
| Mount eşyasının seviyesi, bağlanması, yeniliği | ForeverDB `/items/{id}` ve ilgili sağlayıcı sayfası | API'nin döndürdüğü açık alanlar okunur. Swift Empyrean Galestrider için ayrıca kaynaklı kayıtlı rehber bulunur | Bütün mountlar için ayrı, belgelenmiş bir ForeverDB mount endpoint'i listelenmiyor. Mevcut Blizzard mount index'i tek başına tam edinim rehberi değildir |
| Mount satıcısı ve fiyatı | `/vendors`, `/vendors/{id}`; v2.3.13 yapı raporu `sells[].itemId`, `price`, `stack`, `pricePerItem`, `seenInForever` alanlarını gösteriyor | Bilinen satıcı veya item yanıtındaki satıcı referansları üzerinden sınırlı sorgu yapılır; envanterde tam item ID eşleşmesi gerekir | Rastgele mount için satıcı bağlantısı item yanıtında bulunmayabilir. Tüm satıcı envanterleri taranmaz. `sellPrice`, satın alma fiyatı yerine kullanılmaz |
| Companion pet edinim konumu | Mevcut Blizzard pet dosyasında çoğu edinim/konum alanı boş; incelenen ForeverDB dokümanında ayrı companion edinim endpoint'i yok. Ek referans: foreverbase companion guide (13 Kasım incelemesi) | 110 pet korunur. 26 kayıt için elle incelenmiş topluluk konum referansı gösterilir; diğerlerinde açıkça Not documented yazar. Pet, bölge veya contact aranabilir; NPC araması Living Atlas'a açılır | ForeverDB'nin `/pets` web sayfası Hunter pet'leri içindir. Bu veri, companion kataloglarıyla isim benzerliğinden eşleştirilmez |
| Quest ve NPC keşfi | ForeverDB `/quests`, `/vendors`, seçilen satıcı için `/vendors/{id}` | Bölgeye göre canlı quest listesi, görev başlangıç/teslim kişileri; NPC rolü ve satıcı unvanı/isteğe bağlı envanteri. Seçim yalnızca ilgili pini gösterir | Her endpoint en çok 200 kayıt, NPC görünümü en çok 140 kayıt; eksiklik belirtilir. Gossip bilgisi bilinmiyorsa konuşabiliyor diye etiketlenmez. Başka bölgedeki starter koordinatları seçili bölgeye taşınmaz |
| AH eksik item isimleri | Blizzard `/data/wow/item/{id}` static-forever namespace; ForeverDB `/items/{id}` yedek | Görünür sayfa için tam item ID eşleşmesi, en çok 3 eşzamanlı işlem ve önbellek. İkonlar 30×30 | ForeverDB yedeği en çok 6/dakika; çözülemeyen isimler açıkça işaretlenir, ID/fiyat tutulur. Pet/mount ID'leri item ID sayılmaz |
| Auction House fiyatı ve miktarı | Projedeki Blizzard `dynamic-forever` ruleset/AH entegrasyonu | Arama, ilan ayrıntısı ve miktarlı alışveriş sepeti. Crafting malzemeleri seçilen AH'da birlikte fiyatlanır | Fiyatlar aktif ilan fiyatıdır. Gerçekleşmiş satış/historik fiyat veya garantili en ucuz satın alma kombinasyonu değildir; realm-AH eşlemesi oyuncu tarafından kontrol edilir |

## Tek Atlas ve katalog kapsamı

Gathering Atlas artık ayrı bir navigasyon değildir. Living Atlas → Gathering aynı bölge haritasını, gerekli skill puanlarını ve kaynak/recipe ilişkilerini sunar. 75 mount doğrudan ana listede görünür; tek Galestrider rehberi tüm katalog yerine geçmez. Darkspear Islands ve Zephras Isle bölge seçicisindedir.

26 pet konum referansı `src/data/pet-location-reference.json` dosyasında ID ve tam katalog adı birlikte kontrol edilerek eşlenmiştir. Kaynak https://foreverbase.org/en/start/companion-pets/ ; bunlar topluluk referansıdır. Koordinat, fiyat veya doğrulanmış oyun içi bulunabilirlik iddiası yoktur.

## Anahtarsız görünen somut içerik

- Mounts sayfasında **Swift Empyrean Galestrider** için bir kaynaklı referans: item 269671, level 60, Binds when picked up, New in Forever, Genn Fairweather, Zephras Isle, 200g. Bu tek rehber, tüm mount kataloğunun tamamlandığı anlamına gelmez. Kaynak: https://foreverdb.net/item/269671
- Gathering'de **Teldrassil ve Durotar** için Peacebloom, Silverleaf, Earthroot ve Mageroyal'in kaynaklı skill/bölge referansları bulunur. Bu yalnızca iki bölge/dört herb kapsamındadır; örneğin Feralas için kayıtlı liste yoksa genel malzeme kataloğu onun yerine gösterilmez. Kaynak: https://foreverdb.net/profession/herbalism/nodes
- Bu referanslar `saved-reference` olarak etiketlenir. Canlı API yanıtı veya oyun içi bağımsız doğrulama gibi gösterilmez.
- AH için örnek fiyat eklenmedi. Anahtar olmadan sepet hazırlanabilir; fiyat karşılaştırması bağlantı gerektirir.

## Kendi anahtarınızla alanları kontrol etme

`.env` dosyanız proje kökündeyken:

```powershell
npm.cmd run api:player-data
```

Sonuç: `imports/player-data-capabilities-v2.5.json`.

Komut item 269671, Teldrassil gathering verisi ve Genn Fairweather satıcısının API yapılarını kontrol eder. Uygun satıcı kaydı bulunursa envanterini de inceler. En çok dört istek yapar; kota/abonelik yanıtında durur. Raporda anahtar veya tam API yanıtı bulunmaz. Item alanlarının ve satıcı bağlantılarının sizin erişiminizde gerçekten sunulup sunulmadığını bu raporla görebiliriz. Anahtar eklenmemişse ağ isteği yapılmaz.

Bu kontrolün varlığı canlı testin yapılmış olduğu anlamına gelmez; bu teslimatta yeni entegrasyonlar yanıt örneklerini taklit eden testlerle ve gerçek yerel arayüz akışlarıyla sınandı.

## Neden veritabanı gerekmiyor?

Yerel Vite sunucusu anahtarlarla sağlayıcıya bağlanır ve yanıtları kısa süre bellekte tutar. Kişisel günlük, sepet ve koleksiyonlar tarayıcıda kalır. Bu veri eksikliği Supabase veya domain yokluğundan kaynaklanmıyor; asıl konu kaynak alanlarının gerçekten mevcut olması ve doğru ilişkilendirilmesi.

## Kaynaklar

- ForeverDB API dokümanı: https://foreverdb.net/developers
- Mount listesi: https://foreverdb.net/mounts
- Swift Empyrean Galestrider: https://foreverdb.net/item/269671
- Herbalism haritası: https://foreverdb.net/profession/herbalism/nodes
- Hunter pets: https://foreverdb.net/pets
- Projeyle gelen API yapı kanıtı: `imports/staging/api-readiness/external-api-coverage-v2313.json`

## v2.7 kapsam ekleri

| İhtiyaç | Bağlanan kaynak | Açık sınır |
| --- | --- | --- |
| Sabit NPC türleri/renkleri | Dönen vendor unvanı, açık service alanı ve quest rolleri | Sınıflama bilgi üretmez; örneğin Armor → Repair çıkarımı yapılmaz |
| Meslek eğitmenleri | `/professions/{slug}` içindeki trainer listeleri, 12 meslek | Sadece ilgili trainer alanları; bütün recipe/vendor envanterleri taranmaz. Eksik kaynaklar partial gösterilir |
| Class/weapon trainer | Sağlayıcının açık `/trainers` dizinine bağlantı | Belgelenmiş ayrı API yok; tüm isim/konum listesi uygulamada varmış gibi gösterilmez |
| Innkeeper / auctioneer / şehir hizmetleri | Vendor unvanında/rolünde açıkça geçen kayıtlar; önceki audit'te kaydedilmiş innkeeper fallback'i | Tam auctioneer/banker/flight-master konum dizini bulunmuş değil. AH market bilgisi NPC konumu sayılmaz |
| Dungeon / raid | `/dungeons` ve tek seçimde `/dungeons/{id}` | Tür, bölge, seviye, kapasite ve boss isimleri yalnızca dönerse. Tam giriş koordinatı yoksa bölge/listeden keşif devam eder |
| Teldrassil mining | Açık mining sayfası + kullanıcının yerel `/gathering/mining?zone=...` sorgusu | 13 Kasım açık liste Teldrassil'i içermiyor. Bu oyunda bulunmadığına kanıt değildir. Yeni normalizer alternatif açık ilişkileri korur; gerçek API yanıtı `api:atlas` ile raporlanabilir |

Kaynaklar: https://foreverdb.net/developers ; https://foreverdb.net/trainers ; https://foreverdb.net/dungeons ; https://foreverdb.net/profession/mining/nodes ; https://foreverdb.net/profession/herbalism ; https://foreverdb.net/profession/mining

Anahtarsız referanslar: 6 trainer, 4 eski API-audit innkeeper kaydı, 10 dungeon/raid. Bunlar tam canlı dizin değildir. Sabit kataloglar ve önceki kullanıcı yerel depolama anahtarları korunur. Kaynak noktasının konum etiketi API ve açık sayfa ayrımını genel “Source position” ifadesiyle korur.

## v2.8 kapsam ekleri

| İhtiyaç | Uygulama | Sınır |
| --- | --- | --- |
| Azeroth / kıta pinleri | Önceki onaylı görselin bölge merkezleri; pin → bölgenin Quests modu | Bunlar NPC veya spawn konumu değildir. Kıta görünümü mevcut görselin crop'udur |
| Mount resmi | Blizzard mount detayı → creature display media; shared namespace yalnızca ID ve ad eşleşirse | Yeni canlı hesap sonuçları bu ortamda doğrulanmadı. Shared görünüm edinim/availability kanıtı değildir |
| Tarif scroll'u | ForeverDB learnedFrom.sources ve varsa açık recipe item kimlikleri | Crafted item scroll yerine kullanılmaz; API sunmuyorsa edinim konumu üretilemez |
| AH şehir bilgisi | API city alanı varsa gerçek alan; aksi halde etiketli klasik şehir erişim referansı | Tekrarlanan house ID'leri şehir veya realm diye tahmin edilmez |
| Yerinde malzeme maliyeti | Aynı AH quote motoru, craft adedine göre tam malzeme miktarları | Aktif buyout tahmini; bid-only hariç, bütün lotlar ve eksik stok açık |

AH şehir referansı: https://foreverdb.net/guide/making-money . Blizzard'ın Forever AH yanıtlarındaki tekrar eden house adları/kimlikleri için birincil gözlem: https://us.forums.blizzard.com/en/blizzard/t/wow-forever-api-what-works-so-far-plus-a-ts-client/60334 . Creature display medya ilişkisi örneği: https://us.forums.blizzard.com/en/blizzard/t/is-there-any-way-to-get-a-mounts-item-id-using-the-new-api/5598 . Bu kaynaklar güncel hesabınızın API sonucunu ölçmüş gibi kullanılmaz.

## v2.9: level görünürlüğü ve API değerlendirmesi

Yerel level referansındaki 41 aralık, 13 Kasım tarihli ForeverDB Zones rehberinden yenilendi; kaynak build'i 1.60.1.70938. `/zones` için projede kayıtlı alan listesi level içermediğinden bu veri canlı API level alanı gibi sunulmaz. Genel öneri aralıklarıdır; faction'a özel görev aralıkları aynı olmak zorunda değildir. Darkspear Islands, Mount Hyjal, Riverglades ve Shen’Dralas için bilinmeyen aralık korunur. Şehirler adventuring level aralığına zorlanmaz.

48 onaylı dünya navigasyon noktasının koordinatları ve harita dosyaları değişmedi. Zephras Isle / Darkspear Islands ana haritada tahmini konuma pinlenmedi; görünür bölge bağlantılarında level durumu sunulur. Kıtalar aynı resmi kırpar. Dar ekranda harita içi yatay kaydırma kullanılabilir; sayfa bütünü taşırılmaz.

`API-OLANAKLARI.md`, hem mevcut kullanım hem eklenebilir alanlar hem de API'nin sağlamadığı/kapsamı doğrulanmamış verileri listeler. Özellikle quest zinciri, teslim konumu, vendor envanter ayrıntıları, fishing pool/no-escape skill ve skinning seviyeleri mevcut adapter/arayüz sınırlarıyla değerlendirilmiştir. Bu akışlar v2.10 ile uygulandı. Kapsam, API’nin döndürdüğü alanlarla sınırlıdır; güncel durum SURUM-DURUMU.md içinde listelenir.

## v2.10: ayrıntı entegrasyonları

Quest detail ve chain, önceki/sonraki ilişki türlerini korur. Başlangıç ve teslim kişisinin zone / UiMap / koordinatı ayrı tutulur. Açık instance konumları outdoor haritaya taşınmaz. Aynı NPC'nin ID'si, verdiği quest'in ID'si değildir; snapshot içindeki görev bağlantısı seçilerek quest detayı açılır.

Vendor listesi 30'luk sayfalarla, en çok 510 ham envanter satırına kadar gezilir; fazlası için kaynak bağlantısı ve kapsam notu kalır. Paket fiyatı, birim fiyat ve altın dışı maliyet ayrı gösterilir. Reputation indirimi otomatik hesaplanmaz. Normalleştirici bilinmeyen envanter yapısını boş envanter diye sunmaz.

Fishing'de yalnızca seçili bölgenin catch / pool ilişkileri taşınır. Kaynak bir balığa ayrı şart vermiyorsa bölgenin skill'i “Zone skill” etiketiyle kullanılır. Skinning'de creature ID ve elde edilen material item ID ayrı alanlardır. Spawn/ref sayısı koordinat değildir. Skill önerileri mevcut bölge haritasına gider; profession ve skill korunur.

Trainer tarif taraması 100'lük kaynak sayfalarıyla, 2.100 taranmış satıra kadar ilerler. Trainer ID'si ve bildirilen bölge eşleşmesi aranır; mesleğin tüm tarifleri seçili trainer'a atanmaz. Rank bilgisi meslek çapında bir referans olarak etiketlidir. Genel class / weapon trainer kapsamı genişlemiş sayılmaz.

Dungeon detayları notable loot alanını; vendor/material/loot isimlerinden açılan eşya paneli level, binding, temel stats ve bildirilen disenchant malzemelerini korur. Disenchant tablo/oranı üretilmez. Merchant's Favor sınırlı sandık/vendor alanlarını okur; son değişiklikler son 100 kind bildirimi içinde tam entity ID ile süzülür. Olay ID'si entity ID sanılmaz. Bilinmeyen yanıt şeması ile eşleşmeyen sonuç ayrı belirtilir.

Bu ortamda `.env` yoktur. 175 otomatik test, TypeScript/Vite build ve açıkça etiketli sentetik yanıtlarla tarayıcı akışları doğrulandı; yeni kimlik doğrulamalı gerçek API yanıtları bu çalışmada ölçülmedi. Özellikle Merchant's Favor / değişiklik / item alt alanlarının gerçek yanıtlarda doluluğu ancak kullanıcının yerel anahtarıyla görülebilir. Bu sınır sentetik test başarısıyla gizlenmez.

## v2.11: edinim bilgisi ve tamamlanan işler

Arayüzde Companion Pets → Pets değiştirildi. 110 pet ve 75 kayıtlı mount korunur. 26 pet konum referansının 22’si öğretici eşya ve ayrı NPC/bölge eşleşmeleriyle genişletildi. 61 mount öğretici eşya bağlantısı ve bir ilişkili class quest referansı vardır; 40 vendor ipucu, bir dungeon-drop ipucu bulunur. Bunlar küçük, kaynaklı çapraz başvurulardır; tam veritabanı kopyası değildir. Bütün kayıtların ediniminin doğrulandığı anlamına gelmez.

Seçili kaydın Forever namespace detayı kaynak kategorisi, açık item kimliği, koşul ve bölgeyi korur. Exact item ID envanterde bulunmadan canlı satıcı/fiyat gösterilmez. Classic ve community bağları etiketli kalır. Aynı ada sahip farklı mount ID’leri otomatik eşleştirilmez. Gereksinim itemLevel’dan, satın alma fiyatı sellPrice’dan çıkarılmaz.

Tam index yenileme düğmesi ve `npm run api:mounts` eklendi. Bu ortama gerçek anahtar verilmediği için 75 kayıtlı mount sayısını uydurma 141 kayda tamamlamadık. Arayüz kendi Blizzard bağlantınızla dönen tüm index kayıtlarını yükler. Medya ve kaynak detayları yalnızca seçili/görünür kayıtlar için alınır.

Ücretsiz ForeverDB güvenlik bütçesi bütün yerel canlı servislerde ortaktır: 25/dakika, 4.500/UTC gün; HTTP cache, eşzamanlı birleştirme ve 402/429 sonrası bekleme. Bu, sağlayıcının hesap çapındaki sayacının yerine geçmez. Normal dağıtımda test fixture middleware’i veya import/runtime cache’i yoktur. Görev zinciri/teslim, fishing/skinning, vendor, trainer, loot ve item panelleri önceki sürümden korunup tekrar kontrol edildi. Tam durum tablosu `SURUM-DURUMU.md` içindedir.
