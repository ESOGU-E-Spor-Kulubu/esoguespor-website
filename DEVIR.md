# ESOGÜ E-Spor Kulübü — Teknik Devir ve İşletme Rehberi

Bu belge, kulübün web sitesi, Player Pass ve e-posta altyapısının **kimde, nerede ve nasıl** yönetildiğini anlatır.
Yönetim değiştiğinde ya da bir hesaba erişim gerektiğinde ilk bakılacak yer burasıdır.

> **Bu repo herkese açıktır.** Bu belgeye şifre, API anahtarı, kişisel e-posta adresi veya telefon yazmayın.
> Kimin hangi hesapta yetkili olduğunu gösteren **erişim listesi**, kulübün ortak Google Drive'ında
> yalnızca yönetim kuruluyla paylaşılan bir belgede tutulur (bkz. [Erişim listesi şablonu](#erişim-listesi-şablonu)).

---

## 1. Servis Haritası

| Servis | Ne için kullanılıyor | Nerede yönetilir | Olması gereken sahiplik |
| --- | --- | --- | --- |
| **GitHub** | Sitenin kaynak kodu. `main` dalına gönderilen her değişiklik otomatik yayına çıkar. | github.com → repo | Kulüp adına bir **GitHub organizasyonu**; en az 2 yönetici |
| **Vercel** | Sitenin barındırılması, sunucu fonksiyonları (`api/`), ortam değişkenleri, Web Analytics | vercel.com → proje | Bir **Vercel takımı** ya da projede en az 2 yetkili |
| **Squarespace Domains** | `esoguespor.org` alan adı kaydı **ve DNS kayıtları** (MX, SPF, DKIM, DMARC) | Squarespace → Domains | Kulübün ortak hesabı; **otomatik yenileme açık**; en az 2 yönetici |
| **ImprovMX** | `@esoguespor.org` adreslerine gelen e-postaları kulübün Gmail kutusuna yönlendirir | improvmx.com | Kulübün ortak Google hesabıyla |
| **Resend** | Player Pass (`pass@`) ve toplu duyuru (`duyuru@`) e-postalarını gönderir | resend.com | Kulübün ortak Google hesabıyla |
| **Google (kulüp hesabı)** | Ekip Başvuru Formu, Üye Kayıt Formu, Player Pass tablosu, Apps Script, Gmail kutusu, iş birliği görüşmesi randevu sayfası | Google Drive / Forms / Sheets / Takvim | **Kulübün ortak hesabı sahip olmalı**, kişisel hesaplar düzenleyici |
| **Upstash Redis** | Player Pass hatalı giriş denemesi sınırları | console.upstash.com veya Vercel → Storage | Vercel projesine bağlı |
| **WhatsApp Topluluğu** | Üye iletişimi (`/whatsapp` adresi buraya yönlenir) | WhatsApp | En az 2 yönetici |
| **Instagram, LinkedIn, X** | Sosyal medya | İlgili uygulamalar | Kulübün ortak e-postasıyla, en az 2 yetkili |

**Temel kural:** Hiçbir servis tek bir kişinin kişisel hesabına bağlı kalmamalı. O kişi mezun olduğunda kulüp
alan adını, siteyi veya üye listesini kaybedebilir.

---

## 2. Gizli Değerler Nerede Durur?

Gizli değerler **asla koda veya bu belgeye** yazılmaz. Yalnızca aşağıdaki yerlerde tutulur.

### Vercel → Settings → Environment Variables

| Değişken | Ne işe yarar |
| --- | --- |
| `PASS_SHEET_CSV_URL` | Apps Script web uygulamasının `/exec` adresi (önerilen) ya da eski kurulumda "API" sekmesinin "Web'de yayınla" CSV adresi |
| `PASS_SHEET_KEY` | Apps Script'teki `PASS_SHEET_KEY` ile aynı değer. Tanımlıysa tablo anahtarla okunur, "Web'de yayınla" gerekmez |
| `PASS_PIN_PEPPER` | PIN hash'i ve kayıtlı cihaz oturumları için gizli değer. Apps Script'tekiyle **birebir aynı** olmalı |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (ya da `KV_REST_API_URL`, `KV_REST_API_TOKEN`) | Kalıcı deneme sınırı |
| `PASS_ALLOW_PLAIN_PIN` | `0` ise tablodaki düz PIN'ler kabul edilmez (geçiş bittikten sonra) |
| `WHATSAPP_URL` | `/whatsapp` adresinin yönlendiği WhatsApp topluluğu davet bağlantısı |
| `VOICE_CHANNEL_URL` | `/sesli-kanal` adresinin yönlendiği sesli kanal bağlantısı |

Ortam değişkeni değiştirildikten sonra **Deployments → ⋯ → Redeploy** yapılmadan yeni değer devreye girmez.

### Apps Script → Proje Ayarları → Komut Dosyası Özellikleri

| Özellik | Ne işe yarar |
| --- | --- |
| `RESEND_API_KEY` | Resend üzerinden e-posta gönderimi |
| `PASS_PIN_PEPPER` | Vercel'deki ile aynı değer |
| `PASS_SHEET_KEY` | Menüdeki "🔑 Gizli API Anahtarı Oluştur" ile üretilir; Vercel'deki ile aynı değer |

#### API sekmesini herkese açık yayından çıkarma (bir kerelik)

1. E-tabloda **Player Pass Yönetimi → 🔑 Gizli API Anahtarı Oluştur**. Çıkan değeri kopyalayın.
2. Apps Script'te **Dağıt → Yeni dağıtım → Web uygulaması**: "Şu kullanıcı olarak çalıştır: **Ben**", "Erişimi olanlar: **Herkes**".
   Çıkan `/exec` ile biten adresi kopyalayın. (Herkes yazsa da anahtar olmadan yalnızca `DENIED` döner.)
3. Vercel'de `PASS_SHEET_CSV_URL` = `/exec` adresi, `PASS_SHEET_KEY` = 1. adımdaki değer; ardından **Redeploy**.
4. Sitede bir kartla Üye Kodu + PIN girişini deneyin. Çalışıyorsa E-tabloda **Dosya → Paylaş → Web'de yayınla →
   Yayınlamayı durdur**.

Apps Script kodunu sonradan değiştirirseniz web uygulaması eski sürümde kalır: **Dağıt → Dağıtımları yönet → Düzenle →
Sürüm: Yeni sürüm**. Adres değişmez.

Apps Script'in kaynak kodu repoda `scripts/player-pass-apps-script.gs` olarak durur. E-tablodaki kod değiştirilirse
bu dosya da güncellenmeli (ya da tersi); ikisi farklılaşırsa bir sonraki kişi yanlış kodu yapıştırabilir.

### Player Pass tablosu

| Sekme | İçerik | Yayınlanır mı? |
| --- | --- | --- |
| `Sayfa1` | Yönetimin çalıştığı ana tablo: düz PIN, kart linki, e-posta, izinler | **Asla** |
| `API` | Script'in otomatik ürettiği kopya: yalnızca hash'ler ve maskeli öğrenci no | **Evet, yalnızca bu** |
| `Form Yanıtları 1` | Ekip Başvuru Formu yanıtları | Hayır |
| `Form Yanıtları 2` | Üye Kayıt Formu yanıtları | Hayır |
| `Duyuru` | Toplu duyuru taslağı ve gönderim kaydı | Hayır |

`API` sekmesine elle dokunmayın; her düzenlemede Sayfa1'den yeniden üretilir.

Tablodaki script, `scripts/player-pass-apps-script.gs` dosyasının kopyasıdır ve **kendiliğinden güncellenmez**. Dosya değişince
Uzantılar → Apps Script'te tüm kodu yenisiyle değiştirip kaydedin (Komut Dosyası Özellikleri ve tetikleyiciler korunur).

`site/pass.html` sayfasına analitik ya da başka bir izleme kodu eklemeyin: kart linki (`/pass/<TOKEN>`) giriş anahtarını içerir.

---

## 3. Rutin İşler

### Yeni üye / ekip üyesi onayı

1. Form yanıtı `Sayfa1`'e **PASİF** olarak düşer.
2. Öğrenci numarasının ESOGÜ formatında olduğunu kontrol edin.
3. `Durum` sütununu **AKTİF** yapın. Player Pass e-postası otomatik gider.

### Üye Kartı sahibi ekibe başvurdu

`Statü` hücresi **sarı** olur ve hücreye başvuru tarihi not olarak düşer. Kabul edilirse Statü'yü
`Ekip Üyesi` yapın ve sarı rengi kaldırın; reddedilirse yalnızca rengi ve notu kaldırın.

### Kart iptali (ayrılma, mezuniyet, kötüye kullanım)

`Durum` → **PASİF**. API sekmesi hemen güncellenir. Site, kartların hızlı açılması için tablonun kopyasını
en fazla **5 dakika** tutar (sunucu belleğinde ve Upstash'te şifreli). Yani iptal en geç 5 dakika içinde
işletme doğrulamasına yansır. Yeni onaylanan üye ise beklemez: kopyada bulunamayan kart için tablo hemen yeniden okunur.

### Telefonunu kaybeden ya da linki sızan üye

1. O satırdaki `Token`, `PIN` ve `VerifyToken` hücrelerini silin. Script yenilerini otomatik üretir.
2. Satırı seçip **⚡ ESOGÜ Pass → Seçili Satıra Maili Tekrar Gönder**.
Eski link, PIN ve QR hemen geçersiz olur.

### Silme talebi (KVKK)

Kartı PASİF yapın ve en geç **30 gün** içinde `Sayfa1` ile ilgili `Form Yanıtları` sekmesindeki satırı silin.
Talebe yanıt süresi en fazla 30 gündür (`/kvkk`, 6. bölüm).

### Toplu duyuru

**⚡ ESOGÜ Pass → Duyuru Sekmesini Hazırla**, ardından önce **Test Alıcısına Gönder**, sonra **Duyuruyu Gönder**.
Duyuru yalnızca `Duyuru İzni` sütunu **EVET** olan AKTİF kartlara gider; ekip üyeleri de izin vermediyse almaz.
Ekip içi görev yazışmaları için bu menüyü değil, ekip kanallarını kullanın.
Bu sütunu elle doldurmayın; izin yalnızca formdan gelmelidir.

Her duyurunun altında "listeden çık" bağlantısı vardır. `iletisim@` adresine **"Listeden çık"** konulu bir
e-posta gelirse o kişinin `Duyuru İzni` hücresini boşaltın (izni geri almak elle yapılır).

### Etkinlik fotoğrafı paylaşmadan önce

Fotoğraftaki kişilerin `Fotoğraf İzni` sütununun **EVET** olduğunu kontrol edin.

### Site içeriği (duyuru, etkinlik, SSS, yönetim kurulu)

Tamamı `site/data.js` dosyasından yönetilir. Ayrıntı: [README.md](README.md) içindeki "İçerik Nasıl Güncellenir?" bölümü.

### Menü, iletişim penceresi, alt bilgi ve ikonlar

Birden çok sayfada ortaktır ve tek kaynaktan gelir: `partials/` klasörü (`sprite`, `header`, `menu`, `contact`, `footer`).
Sayfalarda `<!-- @partial:header -->` ile `<!-- @end:header -->` gibi işaretlerin arası **elle düzenlenmez**; her commit'te
`scripts/sync-partials.js` bu araları `partials/` içeriğiyle yeniden yazar. Menüye bağlantı eklerken hem
`partials/header.html` (bilgisayar) hem `partials/menu.html` (telefon) dosyasını, alt bilgi için `partials/footer.html`
dosyasını düzenleyin.

- **Elle çalıştırmak için:** `node scripts/sync-partials.js` · kontrol için `node scripts/sync-partials.js --check`
- Hangi sayfada hangi blokların olduğu betiğin başındaki `PAGES` tablosundadır.

### Dönemsel tema renkleri

`site/themes.css` **elle düzenlenmez**: `scripts/build-themes.js` öteki CSS dosyalarındaki renkleri her tema için yeniden
hesaplayıp yazar ve commit sırasında kendiliğinden çalışır. Temalara özel ek kurallar `scripts/themes-extra.css` içindedir.

### Sürüm numaraları (`?v=`)

CSS ve JS dosyaları tarayıcıda **1 yıl** önbelleklenir; güncellemenin ziyaretçiye ulaşması bağlantılardaki `?v=` değerine bağlıdır.
Bu değeri elle yazmayın: commit sırasında `.githooks/pre-commit` hook'u `scripts/bump-versions.js` betiğini çalıştırır ve
her `?v=` değerini dosya içeriğinin kısa özetiyle (hash) günceller.

- **Yeni bir bilgisayarda bir kez:** `git config core.hooksPath .githooks` (Node.js kurulu olmalı)
- **Elle çalıştırmak için:** `node scripts/bump-versions.js` · kontrol için `node scripts/bump-versions.js --check`
- **Yeni bir CSS/JS dosyası eklerseniz** bağlantısına `?v=1` yazın; betik doğru değeri kendisi koyar. `?v=` olmayan bağlantılar için uyarı verir.
- GitHub'ın web arayüzünden yapılan düzenlemelerde hook çalışmaz; CSS/JS'i web'den değiştirdiyseniz sonraki ilk yerel commit'te sürümler düzelir. Acil durumda betiği yerelde çalıştırıp gönderin.

---

## 4. Dönem Takvimi

| Ne zaman | Ne yapılır | Nerede |
| --- | --- | --- |
| **Her Eylül (yeni akademik yıl)** | Yenilenmeyen kartları PASİF yapın; 30 gün içinde silin | `Sayfa1` |
| | Yeni dönem adını yazın (ör. `2027-2028`) | Apps Script → `CONFIG.DEFAULT_TERM` (+ `scripts/` kopyası) |
| | Form yanıt sekmelerini temizleyin (Sayfa1'e aktarılmış olanlar) | `Form Yanıtları 1` ve `2` |
| | Yönetim kurulu değiştiyse Bölüm 5'i uygulayın | |
| **Her Aralık** | Final haftası tarihlerini yeni yıl için güncelleyin (şu an yalnızca **4–15 Ocak 2027** tanımlı) | `site/theme-boot.js` başındaki `FINAL_ILK` ve `FINAL_SON` |
| **Her dönem sonu** | Reddedilen ekip başvurularını silin (değerlendirmeden en geç 3 ay sonra) | `Sayfa1`, `Form Yanıtları 1` |
| **Alan adı yenileme tarihinden 1 ay önce** | Otomatik yenilemenin açık ve ödeme yönteminin geçerli olduğunu kontrol edin | Squarespace → Domains |
| **Yılda bir** | Erişim listesini gözden geçirin; ayrılanların yetkisini kaldırın | Tüm servisler |
| **Yılda bir** | Geçmiş iş birliği randevularını silin (KVKK metninde en geç 1 yıl yazıyor) | Google Takvim |
| **Yılda bir** | KVKK metnini uygulamayla karşılaştırın; değiştiyse "Son güncelleme" tarihini yenileyin | `site/kvkk.html` |

Diğer dönemsel temalar (kış, sakura, milli bayramlar vb.) her yıl aynı tarihlerde kendiliğinden çalışır;
takvimi ve elle açma ayarı (`AYAR`) `site/theme-boot.js` başındadır.

---

## 5. Yönetim Değişimi (Devir Günü Kontrol Listesi)

Giden ve gelen sorumlu **birlikte** yapar.

- [ ] Gelen kişi her servise (Bölüm 1) **kendi hesabıyla** yönetici olarak eklendi ve girişi denedi.
- [ ] Giden kişinin yetkisi kaldırıldı (GitHub, Vercel, Squarespace, Google dosyaları, ImprovMX, Resend, Upstash, WhatsApp, sosyal medya).
- [ ] Giden kişinin erişimi olan gizli değerler yenilendi:
  - [ ] **Resend API anahtarı:** Resend'de yeni anahtar oluşturun, Apps Script'e yazın, eskisini silin.
  - [ ] **Upstash token:** Upstash'te yenileyin, Vercel'e yazın, Redeploy.
  - [ ] **WhatsApp davet bağlantısı** (gerekirse): WhatsApp'ta sıfırlayın, `WHATSAPP_URL`'yi güncelleyin.
  - [ ] **`PASS_PIN_PEPPER`** yalnızca sızdığından şüpheleniliyorsa değiştirilir. Değişirse Vercel ve Apps Script'te aynı anda güncelleyin, ardından **🔐 Güvenlik Yükseltmesi: Tüm PIN ve Linkleri Yenile** ve **Onaylı (AKTİF) Üyelere Mail Gönder**.
- [ ] `site/data.js` → `BOARD` listesi güncellendi (yeni üyelerin yazılı onayıyla).
- [ ] KVKK metnindeki iletişim bilgisi hâlâ doğru.
- [ ] Erişim listesi belgesi güncellendi.

---

## 6. Bir Şey Bozulursa

| Belirti | Önce buna bakın |
| --- | --- |
| Site açılmıyor ya da son değişiklik bir şeyi bozdu | Vercel → Deployments → çalışan son sürümün **⋯ → Promote to Production** (anında geri alır) |
| Player Pass "Doğrulama servisi hatası" | Vercel'de `PASS_SHEET_CSV_URL` doğru mu? Anahtarlı kurulumda `PASS_SHEET_KEY` Apps Script'tekiyle aynı mı, web uygulaması dağıtımı duruyor mu? Eski kurulumda `API` sekmesi hâlâ yayında mı? |
| Kod + PIN ile giriş "yapılandırılıyor" hatası veriyor | Vercel'de `PASS_PIN_PEPPER` eksik; ekleyip Redeploy |
| Kod + PIN hep "hatalı" | Vercel ile Apps Script'teki `PASS_PIN_PEPPER` farklı. Aynı yapın, ardından menüden **🔐 API Sayfasını Güncelle** |
| Üye "Çok Fazla Deneme" görüyor | Aynı bağlantıdan aynı koda 24 saatte 10 hatalı PIN girilmiş. Üye e-postasındaki kart linkiyle (IP sınırı dolduysa 10 dakika sonra) ya da mobil veri gibi başka bir ağdan girebilir |
| Player Pass e-postası gitmiyor | Satırda e-posta var mı (`Mail Durumu` = "E-POSTA YOK")? Resend panelinde hata var mı? `RESEND_API_KEY` geçerli mi? |
| `@esoguespor.org` adresine gelen e-posta düşmüyor | ImprovMX panelindeki kayıtlar; Squarespace DNS'te MX kayıtları silinmiş mi? |
| E-postalarımız spam'e düşüyor | Squarespace DNS'te SPF, Resend DKIM ve DMARC kayıtları yerinde mi? |

---

## 7. E-posta Doğrulama (DNS) Kayıtları

Squarespace → Domains → `esoguespor.org` → DNS bölümünde şunlar bulunmalı:

| Kayıt | Amaç |
| --- | --- |
| ImprovMX **MX** kayıtları | Gelen e-postanın yönlendirilmesi |
| **SPF** (TXT, `v=spf1 ...`) | Hangi sunucuların adımıza e-posta gönderebileceği |
| Resend **DKIM** kayıtları | Gönderilen e-postaların imzası |
| **DMARC** (TXT, ad `_dmarc`) | Sahte e-postalara karşı politika. Başlangıç değeri: `v=DMARC1; p=none; rua=mailto:iletisim@esoguespor.org`. Birkaç hafta sorun görülmezse `p=quarantine` yapılır. |

Bu kayıtları silmeyin veya değiştirmeyin; değiştirmeniz gerekirse önce ilgili servisin (ImprovMX, Resend) panelindeki güncel değerleri kontrol edin.

---

## Erişim Listesi Şablonu

Aşağıdaki tabloyu **bu repoya değil**, kulübün ortak Google Drive'ında yalnızca yönetim kuruluyla paylaşılan bir belgeye kopyalayıp doldurun.

| Servis | Hesap (hangi e-postayla açıldı) | Yöneticiler (ad, görev) | Son kontrol tarihi | Notlar (yenileme tarihi, plan) |
| --- | --- | --- | --- | --- |
| GitHub | | | | |
| Vercel | | | | |
| Squarespace Domains | | | | Yenileme tarihi: November 20, 2027 for TRY 540 |
| ImprovMX | | | | |
| Resend | | | | |
| Google (Form, Tablo, Script, Gmail) | | | | |
| Upstash | | | | |
| WhatsApp Topluluğu | | | | |
| Instagram / LinkedIn / X | | | | |
