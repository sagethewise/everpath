# Living Atlas — uygulanan API geliştirmeleri

Everpath v2.11.0 · 13 Kasım 2026

Önceki değerlendirmedeki Living Atlas geliştirmeleri mevcut sekmelerin ayrıntı panellerine bağlandı. Yeni ana sekme eklenmedi. Geliştirme öncesindeki plan `API-PLAN-v2.9.md` dosyasında korunur.

| Alan | Uygulanan davranış | Kapsam sınırı |
| --- | --- | --- |
| Quest zinciri | Önceki/sonraki görev, ilişki türü, quest line bölümü; görev adına tıklayarak ayrıntıya geçiş | Alternatifler topluca zorunlu sayılmaz |
| Başlangıç / teslim | Ayrı konum düğmeleri; doğru bölgeye geçiş ve tek pin | Bilinen zone ve uyumlu açık koordinat gerekir; instance-local nokta outdoor haritaya taşınmaz |
| Vendor | Sayfalı envanter, paket/birim fiyatı, para/eşya maliyeti, sınırlı stok, reputation bağlamı | En fazla 510 satır; indirim tahmini yapılmaz |
| Fishing | Bölge skill'i, no-escape skill, catch ve pool listeleri | Genel pool kataloğu seçili bölgeye topluca atanmaz |
| Skinning | Yaratık seviyesi, skill ve çıkan malzemeler | Creature ID, material item ID yerine kullanılmaz |
| Gathering önerisi | Girilen skill'e uygun kaynak aralıkları; bölge bağlantıları | Dönen öneriler kapsamındadır; yoğunluk sayısı spawn pini olmaz |
| Trainer | Meslek rank/cap referansı; seçili trainer ile eşleşen tarifler | 100'lük sayfalar, en çok 2.100 taranmış satır; class / weapon trainer dizini değildir |
| Dungeon / raid | Boss ve notable loot ayrıntısı | Belgelenmiş kısa listedir; drop oranı veya tam loot garantisi değildir |
| Eşya / disenchant | Vendor ürünü, toplanan malzeme ve loot adından level/binding/stats ve mevcut disenchant çıktıları | Yalnızca kaynakta açık alanlar; sonuç yoksa disenchant edilemez denmez |
| Merchant's Favor | Kapalı rehber: sandıklar, gerekli malzemeler, vendor ödülleri ve Atlas araması | Canlı alt alan yapısı bu ortamda doğrulanmadı; desteklenmeyen cevap açıkça belirtilir |
| Bildirilen değişiklikler | Seçili kimliğin son dönen gözlemleri, sağlayıcı doğrulama durumu ve önce/sonra alanları | Son 100 kind kaydı; boş eşleşme hiç değişmediği anlamına gelmez |

v2.11’de bu tabloya Pets/Mounts ortak edinim paneli, öğretici eşya eşleştirmesi ve tam mount index yenilemesi eklendi. Ayrıntılar `SURUM-DURUMU.md` dosyasında.

Yeni ayrıntı istekleri yerel sunucudan gider. Anahtar tarayıcıya veya pakete yazılmaz. Yeni detail istemcisi beş dakikalık önbellek, eşzamanlı istek birleştirme, 20/dakika kendi bütçesi ve 402/429 sonrası bekleme uygular. Tüm yerel canlı ForeverDB servisleri ayrıca tek bir 25/dakika ve 4.500/UTC-gün güvenlik bütçesini paylaşır. Kısa önbellek ve eşzamanlı birleştirme vardır; 402/429 bekleme uygulanır. Hesaptaki diğer programların/cihazların kullanımı bu yerel sayaçta bilinmez. Çok sayıda ayrıntı gezilirken sınır mesajı görülebilir.

175 otomatik test ve build başarılı. Yeni etkileşimler tarayıcıda açıkça “synthetic test fixtures” etiketli test yanıtlarıyla kontrol edildi. Bu testler gerçek API'nin yeni canlı verisinin veya her alanının doluluğunun doğrulanması değildir. `.env` bu ortamda yoktur. Normal çalıştırma test verisi göstermez; yeni env alanı gerekmez.

## Kaynakların görevleri

- Blizzard Forever: mevcut ana kataloglar, desteklenen eşya/görsel ve AH bilgileri.
- Blizzard Classic: etiketli referans; Forever bilgisini ezmez.
- ForeverDB: görev, vendor, profession, gathering, instance ve belgelenmiş ek ayrıntılar.
- Level rozetleri: 13 Kasım tarihli yerel yayımlanmış rehber referansı; `/zones` API'sinden canlı level alanı gibi sunulmaz.

Tam genel NPC konuşmaları, bütün dünya servisleri, bütün pet/mount edinim noktaları ve bireysel herb/ore spawn koordinatları için önceki veri sınırları devam eder. Kişisel Battle.net görev/collection senkronizasyonu ve class/talent aracı ayrı kapsamdır.

Başvuru: [ForeverDB API](https://foreverdb.net/developers), projedeki `imports/staging/api-readiness` yapı raporları ve `VERI-KAPSAMI.md`.
