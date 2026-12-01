# Everpath v2.12 — Vercel yayını

Hedef: `everpath.zindangunlukleri.com`. Ana Dungeon Diaries projesi ayrı çalışır. Yeni domain satın alınmaz.

## Proje

- Vercel team: `reneeredbirds-projects`
- Proje: `everpath`
- Kaynak: `sagethewise/everpath`
- Framework: Vite; Node.js: 24.x
- Install: `npm ci`; build: `npm run build`; output: `dist`
- Tek API function: `api/everpath.mjs`; region: Frankfurt (`fra1`)

18 kaynak uç noktası aynı function içinde, mevcut servis normalleştiricileriyle çalışır. `vercel.json` API yönlendirmesini SPA fallback’inden önce uygular. Dosya adları, seçili item/quest/NPC kimlikleri ve kataloglar değiştirilmez. Yeni fonksiyon yalnızca aynı origin’den JSON POST kabul eder. GET `/__everpath/health` sadece sürüm ve bağlantı var/yok bayraklarını döndürür; anahtar değerlerini göstermez.

## API anahtarları

Vercel → Everpath → Settings → Environment Variables içinde **Production** hedefiyle şu üç Secret kaydını ekleyin:

| Name | Value |
| --- | --- |
| `BLIZZARD_CLIENT_ID` | Kendi yerel .env dosyanızdaki değer |
| `BLIZZARD_CLIENT_SECRET` | Kendi yerel .env dosyanızdaki değer |
| `FOREVERDB_API_KEY` | Everpath için onaylı anahtarınız |

Değer alanına `NAME=` kısmı veya satırın tamamı girilmez. Gerçek anahtarları GitHub’a, sohbet metnine, `VITE_` alanlarına veya örnek dosyalara yazmayın. Varsayılan Blizzard bölgesi `eu`, namespace `static-forever-eu`, locale `en_GB` kalır. Yeni Secret kayıtlarının kullanılabilmesi için ardından deployment oluşturulmalıdır.

ForeverDB geliştirici panelinde anahtarın kullanım adresini bu siteyle uyumlu tutun. Ana site başka bir ForeverDB anahtarı kullanacaksa sağlayıcının bir anahtar / bir website koşuluna göre ayrı yapılandırın. Uygulama hiçbir Origin/Referer başlığı taklit etmez; sunucu User-Agent’i Everpath’i ve gerçek hedef adresini belirtir. Eski kaynakta bulunan sabit `dev-0200` zorunluluğu kaldırılmıştır; istenirse kendi beklenen hesabınız için `FOREVERDB_DEVELOPER_ID` ayarlanabilir.

## DNS

1 Aralık 2026 kontrolünde apex domain’in yetkili DNS sunucuları `ns41.domaincontrol.com` / `ns42.domaincontrol.com` idi. Vercel domainin sahibi olduğunu doğruladı, fakat subdomain’in DNS yönlendirmesi ayrıca yapılmalıdır.

GoDaddy / yetkili DNS yönetiminde yalnızca şu CNAME kaydını ekleyin:

| Alan | Değer |
| --- | --- |
| Type | `CNAME` |
| Name / Host | `everpath` |
| Value / Target | `a072b2dc58b1c444.vercel-dns-017.com` |
| TTL | Varsayılan değer |

Bu hedef 1 Aralık’ta Vercel’in bu proje için döndürdüğü rank-1 değeridir. Gelecekte farklı değer gösterilirse Settings → Domains → ilgili domain için Vercel’in güncel önerisini kullanın. Ana domain, www, MX ve TXT kayıtlarını değiştirmeyin. DNS kaydının kabul edilmesi, yayılımın ve HTTPS’in hazır olduğu anlamına gelmez; ikisi ayrıca kontrol edilir.

## Ücretsiz kaynak kullanımı

Yerelde gün/sayaç diskte tutulur. Vercel’de dosya sistemi yazımı kapalıdır; 25/dakika ve 4.500/UTC gün koruması sıcak function süreci içindir. Bütün serverless instance’lar için atomik hesap sayacı olduğu iddia edilmez. Beş dakikalık, küçük public ForeverDB yanıtları ve 402/429 beklemesi Vercel Runtime Cache ile aynı bölgedeki instance’lar arasında paylaşılır. Cache bölgeseldir, geçicidir ve veritabanı değildir. Sağlayıcının gerçek hesap kotası ve Retry-After yanıtı esas alınır; ücretli API’ye otomatik geçiş yoktur.

Anahtarlar girilmeden kayıtlı kataloglar, referans konumlar ve haritalar çalışır. Bu durum canlı API entegrasyonunun doğrulandığı anlamına gelmez. Kullanıcıya eksik canlı bağlantı için uygun bilgi gösterilir. Ham auction listeleri ve OAuth token’ları paylaşılan cache’e yazılmaz. ForeverDB görünür kaynak linkleri korunur.

## Doğrulama

`npm run check`, eski veri/Atlas testlerine ek olarak production adapter, doğru origin, byte sınırı, JSON doğrulama, anahtarsız kayıtlı veri, bölgesel cache ve bekleme davranışını denetler. Gerçek API bağlantıları anahtarlar kaydedildikten sonra küçük, seçili sorgularla kontrol edilir; bütün veritabanı taranmaz. Yeni deploy ve domain hazır olduktan sonra ana sitedeki WoW sayfasına Everpath bağlantısı eklenebilir.
