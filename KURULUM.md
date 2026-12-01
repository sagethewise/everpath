# Everpath v2.11.0 — Tam proje / yerel kurulum

Bu ZIP **tam projedir, patch değildir**. Önceki geliştirmeler aynı pakette yer alır. v1.5, v2.7 veya v2.8 klasörünün içine parçalar halinde eklemeyin; yeni klasöre çıkarıp mevcut `.env` dosyanızı yeni `package.json` yanına kopyalayın. Veritabanı, Supabase, domain veya yeni env değişkeni gerekmez.

## Çalıştırma

1. Önceki sunucuyu terminalinde `Ctrl+C` ile kapatın.
2. Paketi yeni klasöre çıkarın ve kendi `.env` dosyanızı `package.json` yanına koyun.
3. Bu klasörde terminal açın. Node.js 24 önerilir:

```powershell
npm ci
npm run dev
```

Terminalin verdiği yerel adresi açın. Aynı tarayıcı/profil ve portla devam etmek mevcut yerel kayıtlarınıza erişmek için önemlidir. ZIP kişisel koleksiyonunuzu veya API anahtarlarınızı içermez.

### npm ile npm.cmd farkı

Bu proje de React + Vite projesidir. `npm.cmd`, Windows'ta aynı npm komutunun CMD girişidir; farklı kod veya farklı çalışma sistemi değildir. Önceden `npm run dev` kullanabiliyorsanız aynısını kullanın. Yalnızca PowerShell `npm.ps1` çalıştırma izni hatası verirse `npm.cmd ci` ve `npm.cmd run dev` aynı işi yapar. Bunun için proje kodunu veya env dosyasını değiştirmeniz gerekmez.

Mevcut `BLIZZARD_CLIENT_ID`, `BLIZZARD_CLIENT_SECRET`, `BLIZZARD_REGION`, `FOREVERDB_API_KEY` kullanılır. AH varsayılanları `EVERPATH_AH_RULESET_ID` / `EVERPATH_AH_HOUSE_ID` ile belirlenir. Anahtarları `VITE_` önekli alanlara taşımayın. Canlı yerel uçlar `npm run dev` içindir; statik build/preview aynı Node middleware uçlarını sağlamaz.

## v2.8 akışları

- **Azeroth:** Living Atlas'ın ilk sekmesi. Önceki onaylı pinli dünya haritası ve 48 bölge merkezi korunur. Bir bölge pinine tıklamak doğrudan o bölgenin Quests görünümünü açar.
- **Kıta / dünya seçimi:** Zone dropdown'unda Azeroth, Kalimdor ve Eastern Kingdoms seçilebilir. Kıta görünümü mevcut onaylı dünya görselinin ilgili kısmını gösterir; bölge pinleri buna göre yerleşir. Ayrı ve yeni bir coğrafi harita varmış gibi sunulmaz. Pin olmayan adalar listeden seçilebilir.
- **Temalar:** Atlas'ın kendi mavi renk tanımları paylaşılan faction renklerini bastırmıyor. Horde'da arka plan ve paneller bordo/kırmızıya, Alliance'da kendi paletine geçer. Harita görseli recolor edilmez.
- **Tarif maliyeti:** Recipe penceresi içinde craft adedi, buna göre malzeme miktarları, AH seçimi, satır bazında satın alma tahmini ve genel toplam vardır. Calculate material cost sayfadan çıkmadan hesaplar. Market/alışveriş sepeti ayrıntısına geçiş ek seçenek olarak kalır. Bid-only hariç tutulur; bütün lot satın alma ve fazla miktar hesabı korunur. Anahtar yoksa fiyat uydurulmaz.
- **Recipe scroll kaynakları:** ForeverDB How to learn paneli, eğitmenler ile tarif eşyasının satıcı/görev/drop kaynaklarını varsa gösterir. Açıkça verilen scroll item ID'leri ayrı tutulur; crafted item ID scroll ID sayılmaz. Bölgeyle verilen NPC/görev kaydından Atlas aramasına geçilebilir. Kaynak API yanıtında yoksa eksik olduğu belirtilir.
- **Mount görselleri:** Ekrana yaklaşan kartlar kendi yerel Blizzard bağlantınızla görsel ister. Önce mount detayı, sonra `creature_displays` referansındaki `/media/creature-display/{id}` okunur. Eski `/media/mount` yolu kaldırıldı. Forever kaydı sunulmazsa shared Classic/Retail görünümü yalnızca mount ID'si VE adı birlikte eşleşirse kullanılabilir; bu sadece görünüm referansıdır, Forever edinim kanıtı değildir. Batches en çok 8 mount, en çok 2 eşzamanlı çözümleme; sonuçlar önbellektedir. `Refresh mount images` görünür kayıtları tekrar ister. API görsel sağlamazsa yanlış mount resmi konmaz. Bu pakette hesap anahtarı bulunmadığından görsellerin tamamı burada indirilemedi/doğrulanamadı.
- **AH ikonları:** 30×30 alan yalnızca görsel içerir. İsim yanındaki metindedir; ikon içindeki `sr-only` isim kaldırıldı. Görsel yoksa/bozulursa alan boş kalır.
- **AH kimliği / şehirler:** Tekrarlanan adlar `Alliance market · #ID` gibi ayrılır. Seçili piyasada gelen city alanı varsa gösterilir; yoksa geleneksel şehir erişim referansları sunulur. Bu referans şehirler aynı ID'nin veya realm'in kesin eşlemesi değildir. Yanlış biçimde beş Alliance piyasasını beş farklı şehre atamıyoruz.
- **Story:** Everpath'in özellikle roleplay hazırlığı, karakterin keşifleri ve kişisel RP günlükleri için tasarlandığı açıklanır.

Önceki NPC tür/renk filtreleri, meslek trainer'ları, dungeon/raid dizini, tek-pin seçimi, 2.494 tarif, 110 pet, 75 mount, kaynaklı referanslar ve yerel kayıt anahtarları korunur.

## Kapsam ve kontroller

```powershell
npm run check
npm run api:atlas
```

İlk komut test ve derlemeyi çalıştırır. İkinci komut kendi anahtarınızla mining/trainer/dungeon kapsam raporu üretir; anahtar ve ham yanıtları yazmaz. Yeni görsellerin gerçekten erişilebilirliğini ölçen bir canlı testin yerine geçmez. Bu ortamda yeni kimlik doğrulamalı yanıtlar denenmedi.

175 otomatik test ve TypeScript/Vite build başarılı. Masaüstü tarayıcıda Azeroth/kıta seçimi, bölge pini → Quests geçişi, Horde arka planı, tarifte adet değişimi ve RP Story metni kontrol edildi. Gerçek telefon, kimlik doğrulamalı AH hesabı ve tüm canlı mount görselleri burada doğrulanmadı. Büyük tarif veri parçası için mevcut Vite boyut uyarısı sürer.

## v2.9: tıklamadan görünen level bilgisi

Azeroth ve kıtalarda level rozetleri sürekli görünür. Bölgeye girildiğinde de haritanın üstündeki level özeti Quests, NPCs, Trainers ve Gathering arasında korunur. Zephras Isle ve Darkspear Islands için ana harita üstünde ayrı bağlantılar vardır. `?` bilinmeyen level, `City` başkent demektir. Aralıklar giriş şartı değil, önerilen karakter seviyesidir. Kaynak tarihi görünür; yeni env değişkeni veya veri senkronizasyonu gerekmez.

API'den daha hangi bilgilerin kullanılabileceği ve mevcut adaptörlerde nelerin kaybolduğu `API-OLANAKLARI.md` içinde listelenmiştir. Uygulanan akışlar ve veri sınırları SURUM-DURUMU.md içinde tek tabloda listelenir.

## v2.10: yeni ayrıntıları nerede açacağım?

- **Quests:** bir görev seçin. Kayıtlı starter görünümündeyseniz sağdaki görev adına tıklayın. “Quest journey” içinde önceki/sonraki görevler ve başlangıç/teslim bağlantıları açılır. “Show turn-in…” uygun bölge haritasına geçer.
- **NPCs:** vendor seçip “What does this vendor sell?” düğmesini açın. “More items” sonraki envanter sayfasını getirir. Ürün adına tıklamak eşya ayrıntısını açar.
- **Gathering:** profession ve skill seçin. “Suggested zones…” önerileri açar. Fishing waters / Skinning wildlife bölge özetidir; kaynak satırını seçmek yaratık, havuz ve malzeme ayrıntılarını gösterir.
- **Trainers:** trainer seçip “Find recipes taught by this trainer” düğmesini açın. Tarifler 100'lük kaynak sayfalarında, trainer ID'sine göre eşleştirilir. İlk sayfanın boş olması trainer'ın hiçbir şey öğretmediği anlamına gelmez.
- **Dungeons & raids:** bir instance seçip “Load bosses and notable loot” düğmesini açın.
- **Merchant's Favor:** Gathering sol panelindeki başlığı açın. Kaynağın verdiği sandık/teslim malzemeleri ve vendor bilgileri burada görünür.
- **Reported changes:** uygun seçimin sağ panelindeki kapalı başlığı açın; yalnızca son dönen örnekte ilgili kimliğe eşleşen bildirimler gösterilir.

Normal uygulama test/demo verisi göstermez. Yerel API anahtarınız eksikse ilgili ayrıntıda bunu belirten mesaj çıkar; kayıtlı kataloglar ve haritalar çalışır. Kaynakta bulunmayan alanlar doldurulmaz. Mevcut env dosyanızı kullanmanız yeterlidir.

## v2.11: Pets ve Mounts edinimi

- Menüde **Pets** adını göreceksiniz. Mevcut koleksiyon ve wishlist anahtarları değişmedi.
- Bir pet/mount açın; **How to obtain** alanında kaynak yöntemi, kişi ve bölgeyi inceleyin. **Check current item sources** seçili öğretici eşyanın kaynaklarını sorgular. Ücret yalnızca envanterde aynı item ID ile eşleşirse gösterilir.
- Eşya kimliği bilinmiyorsa **Find source items** arama önerileri verir. Seçtiğiniz sonuç pet/mount eşleşmesini otomatik doğrulamaz; bu ayrım ekranda yazılıdır.
- Classic / community referansları canlı Forever kanıtı olarak sunulmaz. Kaynakta satıcı/drop/quest ilişkisi yoksa bunu üretemeyiz.
- **Mounts → Refresh catalog**, mevcut Blizzard bağlantınızla tam Forever index’ini getirir. ZIP’teki 75 kayıt silinmez; bağlantı hata verirse görünür katalog korunur. Yeni index kayıtları seçildikçe detay ve görsel çözülür.

Kataloğu proje dosyasına kalıcı olarak güncellemek için:

```powershell
npm run api:mounts
```

Bu komut Blizzard içindir; ForeverDB veritabanını taramaz. `npm run api:sync` artık mountları da kapsar. Bu ortamda `.env` olmadığı için ZIP’e 141 kaydın tamamı indirilmiş gibi sunulmaz. Mevcut tam index kaç kayıt döndürüyorsa o sayı kullanılır.

Ücretsiz ForeverDB için yerel sunucuda ortak istek bütçesi, önbellek ve 402/429 bekleme vardır. `imports/runtime/forever-usage.json` sadece gün/sayaç/bekleme zamanını saklar. Anahtar veya API kaydı yazmaz. Sayaç tek yerel Node sürecini kapsar; hesaba bağlı başka programların/anahtarların kullanımını ölçemez. Kaynak linkleri görünür kalır.
