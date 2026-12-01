# Everpath v2.11.0 — teslim edilen kapsam

13 Kasım 2026 · Tam yerel proje. Patch değildir. Ücretli ForeverDB hesabı veya yeni env alanı gerekmez.

## Önceki ZIP’te ne vardı, şimdi ne tamamlandı?

| Alan | v2.10’daki durum | v2.11’deki son durum |
| --- | --- | --- |
| Quest zincirleri | Önceki/sonraki bağlantılar, ilişki türü, quest line bölümü uygulanmıştı | Korundu; doğru quest ID’siyle geçiş ve alternatif ilişki ayrımı tekrar test edildi |
| Başlangıç / teslim | Ayrı kişiler/konumlar ve tek pinle doğru bölgeye geçiş vardı | Korundu; örnek teslim noktası farklı bölgeye geçirilerek kontrol edildi |
| Fishing | Bölge skill’i, no-escape skill, avlar ve bölgeye bağlı havuzlar vardı | Liste / havuz ayrıntısı tekrar kontrol edildi |
| Skinning | Yaratık seviyesi, skill ve çıkan malzemeler vardı | Yaratık ID’si ile malzeme ID’sinin ayrı kaldığı tekrar kontrol edildi |
| Herbalism / Mining | Kaynağın bildirdiği bölge/kaynak/skill ilişkileri vardı | Korundu; eksik mining yanıtı “oyunda ore yok” diye sunulmaz |
| Vendor ayrıntıları | Paket/birim fiyatı, ek maliyet, stok ve sayfalama vardı | 35 kayıtlı örnekte ikinci sayfa; pet/mount eşya kimliği ile satıcı envanteri eşleşmesi kontrol edildi |
| Meslek trainer’ları | 12 meslek kaynağı, rank/cap ve trainer-ID bazlı tarif araması vardı | Rank ve seçili trainer’a ait tarif akışı tekrar kontrol edildi |
| Dungeon / raid | Bölge/tür dizini, boss ve notable loot ayrıntısı vardı | Korundu; sınırlı loot listesi tam drop tablosu gibi gösterilmez |
| Eşya / disenchant | Ürün adından küçük eşya ayrıntı paneli vardı | Korundu; edinim panelinde level/binding için de gerçek eşya alanları kullanılır |
| Pets başlığı | Companion Pets idi | Menü, ana sayfa, arama ve breadcrumb içinde **Pets** oldu |
| Pets edinimi | 26 konum ipucu vardı; genel kaynak paneli çoğunlukla boştu | Tek **How to obtain** paneli: kişi/bölge, öğretici eşya, yerel API kontrolü ve ayrı Atlas bağlantıları |
| Mounts edinimi | Genel kart ayrıntısı boştu; Swift örneği ayrıydı | Aynı panel tüm kartlara bağlandı; kaynaklı öğretici eşya / vendor / dungeon / quest ipuçları eklendi |
| Mount kataloğu | 141 keşfedilmişti; dosyada 75 kayıt vardı | **Refresh catalog** dönen tam Forever index’ini yükler; `api:mounts` ve `api:sync` kalıcı tam importu destekler |
| Ücretsiz API kullanımı | Servis başına ayrı önbellek / sınırlar vardı | Yerel servislerin ortak bütçesi, HTTP önbelleği, eşzamanlı birleştirme ve 402/429 bekleme eklendi |

“Uygulandı”, akışın kod ve arayüzde hazır olduğunu belirtir. Sağlayıcının her bölgede bütün alanları doldurduğu anlamına gelmez.

## Edinim için somut kapsam

- **110 pet** korunur. **26** pet için topluluk konum referansı vardır; **22** tanesi öğretici eşya ID’si ve doğru NPC/bölge çiftleriyle bağlandı. White Kitten için Lil Timmy / Stormwind ve Xaphod Bizznox / Stonetalon ayrı bağlantılardır.
- **75 kayıtlı mount** korunur. **61 öğretici eşya bağlantısı** ve **bir ilişkili class quest referansı** vardır. Bu referansların **40’ında vendor ipucu**, birinde dungeon-drop ipucu bulunur. Galestrider için önceki kaynaklı fiyat/level/binding örneği de korunur ve tam index’te karşılığı geldiğinde ortak panele bağlanır.
- Bu sayılar canlı Forever edinim doğrulaması değildir. Öğretici eşya bağlantısı, kaynakta satıcı/drop/görev bulunduğunu tek başına kanıtlamaz. Classic ve topluluk referansları ayrı etiketlidir. Aynı ada sahip farklı mount kimliklerine ad üzerinden kaynak atanmaz.
- Kaynak seçili pet/mount için Forever namespace detayıyla kontrol edilir. Açıkça bildirilen source kategorisi, açıklama, item ID, bölge ve şartlar korunur. İsim benzerliği bir item kimliğini doğrulamaz; eşleşmeyen kayıtlar kullanıcı seçimli öneri olarak kalır.
- Bir vendor’ın envanterinde **aynı item ID** olmadan canlı fiyat gösterilmez. Bilinen en çok iki kaynak kişisi, bildirilen ilişkilerle beraber en çok üç vendor ayrıntısı kontrol edilir. Bütün vendor’lar veya bütün eşya veritabanı taranmaz.
- `itemLevel` karakter level şartı, `sellPrice` satın alma fiyatı sayılmaz. Bilinmeyen ücret/koordinat boş kalır. Referans vendor kaydı yalnızca yol gösterir; rastgele harita pini oluşturulmaz.

## Nasıl kullanılır?

1. Pets / Mounts’ta bir kart açın. **How to obtain** içinde yöntem, kişi ve bölge görünür.
2. **Check current item sources**, bağlı eşyanın gereksinim ve mevcut kaynaklarını sorgular. Veri gelirse fiyat / stok / ek maliyet ve uygun Atlas bağlantısı eklenir.
3. Eşya bağı bilinmiyorsa **Find source items** öneriler verir. Seçim, bu eşyanın pet/mount’u öğrettiğini otomatik kanıtlamaz; ekranda açıkça yazılıdır.
4. **Find NPC in Atlas** bölge ve NPC aramasını birlikte açar. Quest bağlantısı gerçek quest ID’sini açar. Harita eşleşmesi veya koordinat yoksa pin uydurulmaz.
5. **Mounts → Refresh catalog** tam güncel Forever index’ini yükler. Kalıcı dosya güncellemesi için `npm run api:mounts` kullanılabilir. `npm run api:sync` buna da yer verir.

## Ücretsiz kullanım için eklenen sınır

Yerel Node sunucusundaki bütün canlı ForeverDB servisleri **25 istek/dakika** ve **4.500 istek/UTC gün** güvenlik bütçesini paylaşır. Aynı adres/anahtardaki eşzamanlı GET’ler birleştirilir; başarılı kısa yanıtlar beş dakika, sınırlı bellekte tutulur. Diskte yalnızca gün, sayaç ve bekleme zamanı vardır; API verisi ve anahtar yoktur. HTTP 429’da Retry-After, 402’de sonraki UTC sıfırlaması dikkate alınır. Otomatik tekrar döngüsü yoktur.

Bu yerel koruma, hesabın başka cihaz/uygulama/Node süreçlerindeki kullanımını ölçemez. Asıl hesap kotası sağlayıcıda geçerlidir. ForeverDB kaynak bağlantıları görünürdür. Blizzard istekleri bu ForeverDB sayacından düşülmez. Import ve çalışma zamanı önbellekleri dağıtılan ZIP’e alınmaz.

## Doğrulama ve açık veri sınırları

175 otomatik test ve TypeScript/Vite build kontrolü. Yeni testler kaynak/kimlik eşleşmesi, tam index yenileme, yanlış vendor/bölge, namespace sınırı, bilinmeyen edinim, aynı adlı farklı kimlikler ve ücretsiz bütçe davranışını kapsar. Mevcut quest / gathering / vendor / trainer / instance testleri korunur.

Tarayıcıda normal anahtarsız çalışma ile açıkça **SYNTHETIC TEST DATA · NOT LIVE API RESULTS** yazan örnek yanıtlar ayrı kontrol edildi. Örnek yanıt middleware’i dağıtıma dahil edilmez. Bu ortamda kullanıcının `.env` dosyası olmadığı için gerçek yetkili API yanıtları, 141 kaydın güncel tam listesi ve bütün canlı görseller doğrulanmış sayılmaz. Gerçek telefon ve hesap senkronizasyonu testi yapılmadı. Büyük tarif veri parçasına ait mevcut Vite boyut uyarısı sürer.

Tam NPC konuşmaları, API’nin bildirmediği pet/mount edinimleri, genel class/weapon trainer listesi, eksik mining bölge kapsamı ve bireysel herb/ore spawn noktaları veri sınırıdır. Arayüz bu boşlukları yeni ve kesin bilgi gibi doldurmaz. ForeverDB `/pets` Hunter pets içindir; buradaki pet koleksiyonuna eklenmez.

Kaynaklar: [ForeverDB API](https://foreverdb.net/developers), [Mount referansı](https://foreverdb.net/mounts), [topluluk pet rehberi](https://foreverbase.org/en/start/companion-pets/). Yayımlanmış referanslar 13 Kasım 2026’da gözden geçirildi.
