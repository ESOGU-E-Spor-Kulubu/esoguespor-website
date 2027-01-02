# ESOGÜ E-Spor Kulübü — Resmi Web Sitesi

[![Vercel](https://img.shields.io/badge/Hosted%20on-Vercel-000000?logo=vercel&logoColor=white)](https://esoguespor.org/)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](https://github.com/ESOGU-E-Spor-Kulubu/esoguespor-website)
[![Tech Stack](https://img.shields.io/badge/stack-HTML5%20%7C%20CSS3%20%7C%20Vanilla%20JS-orange)](https://github.com/ESOGU-E-Spor-Kulubu/esoguespor-website)
[![License: MIT](https://img.shields.io/badge/License-MIT%20%2B%20Brand%20Reserved-blue.svg)](LICENSE)

Eskişehir Osmangazi Üniversitesi E-Spor Kulübü'nün resmi web sitesi. **League of Legends**, **VALORANT** ve **Teamfight Tactics** odaklı rekabetçi oyuncu topluluğumuzu, turnuvalarımızı, duyurularımızı ve kurumsal iş birliklerimizi tek bir modern merkezde buluşturur.

Ağır framework'ler veya derleme (build) bağımlılıkları yerine; **saf HTML5, modern CSS3 ve Vanilla ES6+ JavaScript** mimarisiyle, en yüksek performans ve erişilebilirlik standartlarında geliştirilmiştir. [Vercel](https://vercel.com/) üzerinde statik olarak yayınlanır: **[esoguespor.org](https://esoguespor.org/)**

> Kulüp yönetimi değişirken ya da bir hesaba erişim gerektiğinde önce **[DEVIR.md](DEVIR.md)** dosyasına bakın.

---

## ✨ Öne Çıkan Özellikler

### 🎨 Tasarım & Espor Kimliği
- **Mimari Renk Paleti:** Resmi kulüp kimliğine dayanan Gece Laciverti (`#090c19`), Kulüp Mavisi (`#19256E`), Buz Turkuazı (`#68B6BA`) ve Enerjik Turuncu (`#F4A261`).
- **3D Taktil Push Butonlar:** Gerçek fizik mekanizması hissi veren basılabilir katmanlı 3D şasili butonlar (`.btn-3d`).
- **Sonsuz Parallax Izgara:** Sayfa kaydırıldıkça donanım hızlandırmalı yumuşak bir derinlik sunan ve sayfa altında asla kesilmeyen ızgara katmanı (`.bg-grid-parallax`).

### 🕹️ Mikro Etkileşimler & Animasyonlar
- **3D Hero Logo Tilt:** En üstteki kulüp logosunun imleç hareketini 3 boyutlu derinlikle takip etmesi.
- **Manyetik Buton (Magnetic Pull):** "Aramıza Katıl" butonunun fare imlecini fiziksel olarak kendine doğru çekmesi.
- **Ritmik Text Scramble (Şifre Çözücü):** Bölüm başlıkları ekrana girdiğinde harflerin soldan sağa dalga halinde şifreli gibi çözülerek açılması.
- **Spotlight Kartlar:** Kart ve paneller üzerinde gezinen imleci takip eden fütüristik radyal ışık hüzmesi (Linear / Vercel tarzı).
- **Akıcı Duyuru Slider'ı:** Dokunmatik kaydırma (touch swipe), klavye gezintisi ve otomatik geçiş destekli slider.

### 🔤 Çok Katmanlı Tipografi
Tüm yazı tipleri harici CDN gecikmelerini önlemek amacıyla yerel `.woff2` olarak sunulur:
- **Marka & Hero Başlığı:** `Archivo` 800, geniş kesim (%118) (Cesur ve heykelsi stüdyo kimliği)
- **Bölüm Başlıkları & 3D Butonlar:** `Archivo` 800 (bölüm başlıkları geniş kesim; kart başlıkları ve arayüz yazıları aynı dosyanın normal genişlik kesimi)
- **Teknik HUD, Sayılar & Etiketler:** `Space Mono` (`// 01`, `Kayıtlar Açık`, tarih kutuları)
- **Gövde & Okuma Metinleri:** `Plus Jakarta Sans` (Yüksek okunabilirlik ve modern geometrik anatomi)

### 🚀 SEO, Güvenlik & Performans
- **Sıfır Bağımlılık (Zero Dependencies):** Paket yöneticisi (`npm`/`yarn`) veya `node_modules` yok. Sunucu fonksiyonları da yalnızca Node.js'in yerleşik modüllerini kullanır (Upstash'e REST ile bağlanılır).
- **Sosyal Medya & SEO:** Open Graph (`og:image`, `og:title`), Twitter Card (`summary_large_image`), `sitemap.xml`, `robots.txt` ve Schema.org JSON-LD arama motoru yapısal verisi.
- **Güvenlik Başlıkları:** `vercel.json` içindeki `headers` bölümüyle CSP (satır içi betik/stil yok), HSTS, X-Frame-Options, Referrer-Policy ve statik dosya önbellekleme.
- **Otomatik Sürümleme:** CSS/JS dosyaları 1 yıl önbelleklenir; `?v=` değerlerini commit sırasında `scripts/bump-versions.js` (pre-commit hook'u) dosya içeriğinden üretir. Yeni bilgisayarda bir kez `git config core.hooksPath .githooks` çalıştırın. Ayrıntı: [DEVIR.md](DEVIR.md).
- **Erişilebilirlik (a11y):** Ekran okuyucu etiketleri (`aria-*`), atlama bağlantısı (`skip to content`) ve tam klavye kontrolü.

---

## 📁 Proje Yapısı

```
.
├── vercel.json         # Vercel dağıtım, güvenlik başlıkları ve yönlendirme ayarları
├── .gitignore          # Beyaz liste: yalnızca site/, api/, scripts/, partials/ ve ana belgeler repoya girer
├── README.md           # Proje dokümantasyonu
├── DEVIR.md            # Servisler, gizli değerlerin yeri, dönem takvimi ve yönetim devri
├── LICENSE             # Telif ve lisans bilgileri
├── .githooks/
│   └── pre-commit      # Commit öncesi ortak blokları yazar (sync-partials.js) ve ?v= sürümlerini günceller (bump-versions.js)
├── api/
│   ├── pass.js         # Player Pass doğrulama API'si (hash'li PIN, QR doğrulama, deneme sınırı)
│   ├── whatsapp.js     # /whatsapp → WHATSAPP_URL yönlendirmesi
│   └── sesli-kanal.js  # /sesli-kanal → VOICE_CHANNEL_URL yönlendirmesi
├── partials/           # Ortak bloklar: ikon seti, üst menü, iletişim çekmecesi, alt bilgi (yayınlanmaz)
├── scripts/
│   ├── player-pass-apps-script.gs  # Google E-Tablo'daki Apps Script'in kaynağı (gizli değer içermez)
│   ├── generate-qr-set.js          # Baskı için logolu QR seti üreteci (yerelde çalışır)
│   ├── sync-partials.js            # partials/ bloklarını index, hakkimizda, sponsorlar ve etkinlikler sayfalarına yazar
│   └── bump-versions.js            # CSS/JS ?v= değerlerini dosya içeriğinden üretir
└── site/               # Canlıya çıkan üretim dizini
    ├── index.html      # Ana sayfa (Semantik HTML5 & SEO)
    ├── hakkimizda.html, sponsorlar.html, etkinlikler.html, linkler.html, kvkk.html
    ├── pass.html       # Dijital Player Pass (pass.js, pass.css, qr.js)
    ├── style.css       # Tasarım sistemi, CSS değişkenleri ve animasyonlar
    ├── script.js       # Mikro etkileşimler, slider ve animasyon motoru
    ├── assistant.js    # Tarayıcıda çalışan, sunucuya veri göndermeyen Kulüp Asistanı
    ├── themes.js       # Dönemsel temalar (tarihler: DEVIR.md > Dönem Takvimi)
    ├── data.js         # Duyurular, etkinlikler, SSS, katılım bağlantıları, yönetim kurulu
    ├── 404.html        # Özel 404 sayfası
    ├── robots.txt      # Arama motoru indeksleme rehberi
    ├── sitemap.xml     # Site haritası
    ├── fonts/          # Yerel font dosyaları (.woff2)
    └── img/            # Optimize görseller (marka/, oyunlar/, duyurular/, ikonlar/)
```

---

## 💻 Yerelde Çalıştırma

Projede derleme adımı yoktur. Doğrudan `site/index.html` dosyasını çift tıklayarak tarayıcınızda açabilirsiniz.

Yerel bir web sunucusuyla çalıştırmak isterseniz:

```bash
# Node.js ile
npx serve site

# veya Python 3 ile
python -m http.server 8000 --directory site
```

---

## ✍️ İçerik Nasıl Güncellenir?

Duyurular ve etkinlikler tek bir merkezden, `site/data.js` dosyasından yönetilir. **HTML koduna dokunmanıza gerek yoktur.**

### Yeni Duyuru Eklemek (`ANNOUNCEMENTS`)

`site/data.js` dosyasındaki diziye yeni bir nesne eklemeniz yeterlidir:

```javascript
{
  tag: "Kayıtlar Açık",                       // Rozet etiketi
  title: "Aktif üye alımları başladı!",       // Duyuru başlığı
  text: "Aramıza katılmak için formu doldur.", // Açıklama metni
  image: "img/duyurular/kayit.webp",          // Önerilen boyut: 1920x1080 px (16:9)
  alt: "Duyuru görseli açıklaması",
  link: "https://forms.gle/...",              // Tıklama linki (opsiyonel)
  linkText: "Forma Git"                       // 3D buton metni (opsiyonel)
}
```

> **Görsel İpucu:** Duyuru görsellerini `site/img/duyurular/` klasörüne ekleyin. Dosya adlarında boşluk ve Türkçe karakter kullanmamaya özen gösterin.

### Yeni Etkinlik Eklemek (`EVENTS`)

```javascript
{
  date: "2027-03-15T19:00",
  title: "Kampüs İçi VALORANT Turnuvası",
  game: "VALORANT",
  gameCode: "val",            // lol | val | tft | genel (takvim filtresi)
  place: "Online // Sesli İletişim Kanalı",
  link: "/sesli-kanal",
  clubOrganized: true         // Sadece kulübün kendi düzenlediği etkinliklerde; arama motorlarına Event olarak bildirilir
  // organizer: "optimi.gg"   // Partner etkinliğinde kartta "Düzenleyen: ..." satırı çıkar
}
```

*Not: Takvim ayrı bir sayfadadır (`/etkinlikler`, `site/etkinlikler.html`) ve her zaman görünür; ana sayfada yalnızca yaklaşan etkinlik varken hero'da "Sıradaki etkinlik" kartı çıkar. Tarihi geçen etkinlikler silinmek zorunda değildir: "Geçmiş Etkinlikler" başlığı altında, kayıt butonu olmadan ve "Etkinlik Sayfası" bağlantısıyla gösterilir. Yaklaşan etkinlik yoksa listenin başında kısa bir bilgi kutusu çıkar. Alanların tamamı `site/data.js` içindeki açıklamada yer alır.*

### Asistanın Yanıtları (`KNOWLEDGE`)

Sağ alttaki Kulüp Asistanı, `site/data.js` sonundaki `KNOWLEDGE` listesinden yanıt verir. Yeni bir soru eklemek için ilgili konuya bir nesne ekleyin:

```javascript
{
  q: ["Kulüp odası hangi gün açık?", "odaya ne zaman gelebilirim"], // İlki başlık olur, ötekiler aynı sorunun farklı soruluşları
  keys: ["oda açık"],                                              // (opsiyonel) Bu sözcüklerin hepsi geçerse yanıt öne çıkar
  a: "Yanıt metni.",
  links: ["takvim", "eposta"]                                       // (opsiyonel) Yanıtın altındaki düğmeler
}
```

*Not: Yanıtlar "siz" diliyle ve resmi bir üslupla yazılır. İşletme, etkinlik ve duyuru yanıtları ilgili listelerden kendiliğinden güncellenir. Bir bilgi netleşince ("henüz açıklamadık" yazan yanıtlar) buradan değiştirin. Alanların tamamı dosyadaki açıklamada yer alır.*

### Katılım Bağlantıları ve Yönetim Kurulu

- `MEMBER_SIGNUP_URL`: Üye kaydı formu hazır olduğunda adresini buraya yazın. Boş kaldığı sürece "Üye Kaydı" butonları gizlenir ve yerine "yakında" notu görünür.
- `TEAM_APPLY_URL`: Ekip başvuru formu (varsayılan `/kayit`).
- `BOARD`: Hakkımızda sayfasındaki Yönetim Kurulu bölümü. Liste boşken bölüm gizlidir. Fotoğraf ve isim eklemeden önce kişilerin yazılı onayını alın.

---

## 🚀 Canlıya Alma (Vercel Deployment)

Depo doğrudan Vercel CI/CD hattına bağlıdır. `main` dalına push edilen her commit saniyeler içinde otomatik olarak yayınlanır:

```bash
git add site/ README.md
git commit -m "feat: yeni duyuru ve etkinlikler eklendi"
git push origin main
```

**Vercel Dağıtım Parametreleri (`vercel.json`):**
- **Production branch:** `main`
- **Output directory:** `site`
- **Bağlantı Yönlendirmeleri:** `/whatsapp` (`WHATSAPP_URL`) ve `/sesli-kanal` (`VOICE_CHANNEL_URL`) hedefleri Vercel Environment Variables'ta tutulur. Amaç bağlantıyı koda yazmadan tek yerden değiştirebilmektir; adresi açan herkes davet bağlantısına ulaşır, yani bu bağlantılar gizli değildir. Davet bağlantısı sızarsa WhatsApp'tan sıfırlayıp yeni adresi Vercel'e yazın.

**Player Pass API'si (`api/pass.js`) ortam değişkenleri:**

| Değişken | Gerekli mi | Açıklama |
|---|---|---|
| `PASS_SHEET_CSV_URL` | Evet | Apps Script web uygulamasının `/exec` adresi (önerilen) ya da eski kurulumda **yalnızca "API" sekmesinin** "Web'de yayınla" CSV adresi. Sayfa1 asla yayınlanmaz. |
| `PASS_SHEET_KEY` | Önerilir | Tanımlıysa API sekmesi Apps Script web uygulamasından bu anahtarla (istek gövdesinde) okunur ve tablo herkese açık yayınlanmaz. Kurulum: `DEVIR.md` §2. |
| `PASS_PIN_PEPPER` | Evet | PIN hash'i ve oturum anahtarları için uzun rastgele gizli değer. Apps Script'teki `PASS_PIN_PEPPER` ile birebir aynı olmalı. Değiştirilirse tüm PIN'ler ve kayıtlı cihaz oturumları geçersiz olur. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Önerilir | Hatalı deneme sınırlarını kalıcı tutar (aynı IP'den aynı koda 24 saatte 10, tüm IP'lerden aynı koda 24 saatte 100 hatalı PIN; IP başına 10 dakikada 20 hata). Tanımlı değilse sunucu belleğine düşer. Vercel KV adları (`KV_REST_API_URL`, `KV_REST_API_TOKEN`) da kabul edilir. Paket gerekmez, REST ile çağrılır. |
| `PASS_ALLOW_PLAIN_PIN` | Hayır | Tüm kartlar yeni sisteme geçince `0` yapın; düz PIN sütunu artık kabul edilmez. |

API, tabloda düz PIN, düz token veya tam öğrenci numarası beklemez: `TokenHash`, `PinHash` (`h1:` + HMAC-SHA256), `VerifyToken` ve maskeli öğrenci numarası okur. Eski formatlı tablolar (düz `Token` / `PIN` sütunları) geçiş süresince çalışmaya devam eder. İşletme QR'ı yalnızca `VerifyToken` taşır ve doğrulama yanıtında giriş anahtarı, üye kodu veya tam öğrenci numarası yer almaz.

---

## 📚 Kullanılan Kaynaklar

- **Yazı Tipleri:**
  - [Archivo](https://fonts.google.com/specimen/Archivo) (Omnibus-Type)
  - [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) (Tokotype)
  - [Space Mono](https://fonts.google.com/specimen/Space+Mono) (Colophon Foundry)
  - Lisans metinleri `site/fonts/` içinde: üç font da SIL Open Font License 1.1 (`*-OFL.txt`). Font dosyaları bu
    lisansa tabidir; depodaki MIT lisansı fontları kapsamaz. Depo herkese açık olduğu için yalnızca açık lisanslı
    (OFL) font eklenmelidir: Fontshare/ITF gibi "yeniden dağıtılamaz" lisanslı fontlar repoya konmaz.
- **İkonlar:** [Lucide Icons](https://lucide.dev/) (ISC Lisansı)
- **Oyun Markaları:** League of Legends, VALORANT ve Teamfight Tactics, Riot Games, Inc. şirketinin tescilli ticari markalarıdır.

---

## 📄 Lisans & Telif Hakları

- **Kaynak Kodlar:** Kaynak kod altyapısı [MIT Lisansı](LICENSE) kapsamında korunmaktadır.
- **Marka & Medya:** ESOGÜ E-Spor Kulübü logosu, üniversiteye ait isimler, görsel tasarımlar ve metin içerikleri ESOGÜ E-Spor Kulübü'ne aittir; izinsiz kopyalanamaz ve ticari amaçla kullanılamaz.

---

## 📬 İletişim & Topluluk

- **Resmi E-Posta:** [iletisim@esoguespor.org](mailto:iletisim@esoguespor.org)
- **Instagram:** [@esogu_espor](https://www.instagram.com/esogu_espor/)
- **LinkedIn:** [ESOGÜ E-Spor Kulübü](https://www.linkedin.com/company/esoguespor/)
- **Üniversite:** Eskişehir Osmangazi Üniversitesi (ESOGÜ), Eskişehir / Türkiye
