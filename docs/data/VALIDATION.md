# Data Completeness — doğrulama kaydı

## Yapılan

- Çalışma `feature/live-data-completeness` üzerinde; `main` ve sinematik tasarım branch’i değiştirilmedi.
- EG Link kaynağının `2a8e1ca08a230b202298e07fc6be4247e8e27ec8` revizyonundaki 10 canlı ürün build’i birleştirildi. Kaynak, build, lisans, tarih ve dönüşüm bilgileri korunuyor. Sıkıştırılmış kaynak anlık görüntüsü kayıpsızdır ve yalnızca sunucuda açılır.
- 2.557 gözlemlenmiş görev, 2.047 NPC kimliği / 2.073 NPC-bölge kaydı, 260 eğitmen, 576 vendor ve 8.168 envanter satırı erişilebilir hale getirildi.
- 57 adı bilinen uçuş master kaydı ile yalnızca rota kimliği bilinen 8 nokta toplam 65 uçuş noktası olarak listeleniyor. 713 yönlü rota varyantı korunuyor; durakları uç noktalarıyla çelişen 2 varyant planlamaya alınmıyor.
- 22 Hunter beast kaydı, 54 Beast Training kaydı ve açık kaynaklı gathering gözlemleri mevcut akışlara bağlandı.
- 51 bölge / 27 veri alanı için kaynak, içe aktarma, arayüze uygunluk, koordinat ve eksik veri denetimi eklendi. Sayılar tüm oyun evreninin tamamlandığı iddiası değildir.
- Vendor listelemesindeki eski 510 satırlık erişim sınırı kaldırıldı; kaynağın döndürdüğü tam liste sayfalanabiliyor. Kaynak seçiminde EG istenmişse başka sağlayıcıya sessizce geçilmiyor.

## Doğrulanan

- Başlangıç commit’i `e409b68`: Vercel READY; `tsc -b && vite build` başarılı. Önceki TS2345 hatası kapanmış.
- `npm run check`: **219 test başarılı, 0 başarısız**; TypeScript strict ve Vite build açık.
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
- Gemi/zeplin hatları ve kalkış çevrimleri için izinli doğrulanmış kaynak bağlı değil. Teleport gözlemleri yalnızca varış konumları sağlıyor; portal başlangıç bağlantıları çıkarılmadı.
- Dungeon/raid girişleri, tüm gathering spawn’ları ve tüm edinme koşulları tamamlanmış değil. Mevcut canlı API ve referans akışları korunuyor.
- Altı bölge varlığı için güvenilir UI map eşlemesi eksik. Kıta/instance konumları bölge üzerine taşınmıyor.
- Ön koşul adayları istatistiksel ortak geçmiş kayıtlarıdır; kesin AND/OR bağımlılık grafiği değildir.
- EG yenilemesi sürümlü içe aktarmadır; otomatik zamanlanmış eşitleme kurulmadı.
- Gerçek dar mobil viewport testi bu ortamda tamamlanmadı. Masaüstü akışları ve iki tema korundu; yeni panonun responsive CSS’i mevcut.
- Bu çalışma production’a geçirilmedi. Canlı kaynak reddi ve eksik kapsam kayıtları açıkken tamamlanmış sürüm olarak sunulmuyor.
