/*
 * Site içeriği burada. HTML'e dokunmadan duyuru ve etkinlik ekleyebilirsiniz.
 *
 * DUYURU alanları:
 *   tag      : Küçük etiket rozeti
 *   title    : Başlık
 *   text     : Açıklama metni
 *   image    : (opsiyonel) 16:9 (örn. 1920x1080) görsel yolu. Yatay vitrinde solda görsel, sağda metin yer alır.
 *   alt      : Görselin alternatif metni (ekran okuyucular ve görsel yüklenmezse için)
 *   link     : (opsiyonel) Tıklanınca gidilecek adres
 *   linkText : (opsiyonel) Bağlantı rozetinin yazısı
 *   startDate: (opsiyonel) Yayına giriş tarihi ("YYYY-AA-GG" veya "YYYY-AA-GGTSS:DD", dahil)
 *   endDate  : (opsiyonel) Yayından kalkış tarihi ("YYYY-AA-GG" veya "YYYY-AA-GGTSS:DD", gün sonuna kadar dahil)
 *
 * ETKİNLİK alanları:
 *   date          : "YYYY-AA-GG" ya da "YYYY-AA-GGTSS:DD" (örn. "2026-12-15T19:00")
 *   title, game, place : metin
 *   link          : (opsiyonel) kayıt/bilgi bağlantısı
 *   clubOrganized : (opsiyonel, boolean) true ise etkinlik Schema.org Event JSON-LD çıktısına eklenir
 *   endDate       : (opsiyonel) bitiş tarihi ("YYYY-AA-GG" veya "YYYY-AA-GGTSS:DD", JSON-LD)
 *   isFree        : (opsiyonel, boolean) true ise ücretsiz katılım bilgisi (JSON-LD offers) eklenir
 *   image         : (opsiyonel) etkinlik görsel yolu veya tam URL (JSON-LD; boşsa varsayılan görsel kullanılır)
 *   Etkinlik listesi boşsa "Etkinlikler" bölümü ve menü bağlantısı gizlenir.
 *
 * DÖNEMSEL TEMA (SEASONAL_THEME) — Ana site ve Player Pass (/pass) için ortak:
 *   "auto"       : Takvime göre otomatik çalışır.
 *                  1. Öncelik (Her zaman ezer): 10 Kasım, 29 Ekim (28-30 Eki),
 *                     19 Mayıs (18-20 May), 23 Nisan (22-24 Nis), 30 Ağustos (29-31 Ağu)
 *                  2. Öncelik: Final Haftası (4–15 Oca 2027, Kış temasını ezer),
 *                     Kış (24 Ara–7 Oca), Sakura (28 Mar–10 Nis),
 *                     Hoş Geldin Kampüs (15 Eyl–10 Eki),
 *                     Cadılar Bayramı (24 Eki–2 Kas, 28-30 Eki hariç)
 *   "finals"     : Final Haftası modu (4–15 Oca 2027 otomatik; diğer zamanlar manuel, Milli Bayramlar önceliklidir)
 *   "tournament" : Büyük Turnuva / Şampiyonluk modu (manuel; Milli Bayramlar yine önceliklidir)
 *   "winter" / "sakura" / "campus" / "halloween" / "oct29" / "may19" / "apr23" / "aug30" / "nov10"
 *   "none"       : Tüm dönemsel temaları kapatır
 *   Not: Canlıda herhangi bir temayı test etmek için adresin sonuna ?theme=winter veya ?theme=oct29 ekleyebilirsiniz.
 */
const SEASONAL_THEME = "auto";

// Turnuva modu ("tournament") aktifken navbar altında akan bant metinleri (İstediğiniz etkinliğe göre düzenleyebilirsiniz)
const TOURNAMENT_TICKER = [
  "WORLDS",
  "VCT CHAMPIONS",
  "LEAGUE OF LEGENDS",
  "VALORANT",
  "TEAMFIGHT TACTICS",
  "ESOGÜ E-SPOR"
];

const ANNOUNCEMENTS = [
  {
    tag: "Kayıtlar Açık",
    title: "Aktif Üye Alımları Açık",
    text: "League of Legends, VALORANT ve Teamfight Tactics turnuvalarımızda mücadele etmek veya topluluk etkinliklerimize katılmak için kayıt formunu doldur.",
    image: "img/duyurular/kayit.webp",
    width: 1920,
    height: 1080,
    alt: "ESOGÜ E-Spor Kulübü aktif üye alımları açık",
    link: "/kayit",
    linkText: "Kayıt Formu"
  },
  {
    tag: "Final Haftası",
    title: "Final Haftasında Başarılar — Bahar Sezonu Geliyor",
    text: "Tüm ESOGÜ öğrencilerine final sınavlarında başarılar! Sınavlar biter bitmez LoL, VALORANT ve TFT kulüp etkinlikleriyle geri dönüyoruz; duyurular için WhatsApp topluluğumuzda yerini al.",
    image: "img/duyurular/genelduyuru.webp",
    width: 1920,
    height: 1080,
    alt: "ESOGÜ E-Spor Kulübü Final Haftası Başarı Mesajı ve Bahar Sezonu Ön Duyurusu",
    link: "/whatsapp",
    linkText: "WhatsApp Topluluğu",
    startDate: "2027-01-04",
    endDate: "2027-01-15"
  }
];

const EVENTS = [];

const FAQS = [
  {
    q: "Kulübe katılmak için belirli bir rank veya seviye gerekiyor mu?",
    a: "Hayır. İster rekabetçi turnuvalarda mücadele etmek iste, ister haftalık topluluk lobilerinde keyifli vakit geçir; her seviyeden ESOGÜ öğrencisine kapımız açık."
  },
  {
    q: "Sadece Eskişehir Osmangazi Üniversitesi öğrencileri mi katılabilir?",
    a: "Resmi kulüp üyeliği ESOGÜ öğrencilerine yöneliktir. Ancak sesli iletişim kanalımızdaki topluluk sohbetlerine ve açık duyurularımıza oyun kültürünü paylaşan tüm arkadaşlarımız katılabilir."
  },
  {
    q: "LoL, VALORANT ve TFT dışında başka oyunlar da oynanıyor mu?",
    a: "Ana turnuva odağımız bu üç oyun olsa da sesli iletişim kanalımızda farklı oyunlar için de takım arkadaşları bulabilir, topluluk taleplerine göre düzenlenen özel etkinliklere katılabilirsin."
  },
  {
    q: "Oyuncu olmak dışında organizasyon, tasarım veya yayın ekibinde yer alabilir miyim?",
    a: "Kesinlikle! Yeni kurulan dinamik bir topluluk olarak grafik tasarım, sosyal medya, video kurgu, turnuva organizasyonu ve yayın alanlarında birlikte üretmek isteyen tüm arkadaşlarımızı bekliyoruz. Kayıt formunda ilgi alanını belirtmen yeterli."
  },
  {
    q: "Kulüp üyeliği ve etkinliklere katılım ücretli mi?",
    a: "Hayır, kulübümüze üyelik ve düzenlediğimiz topluluk etkinliklerine katılım tamamen ücretsizdir."
  },
  {
    q: "Turnuva ve topluluk etkinliklerinden nasıl haberdar olabilirim?",
    a: "Tüm güncel turnuva, buluşma ve duyurularımızı WhatsApp topluluğumuzdan, Instagram hesabımızdan ve web sitemizdeki Duyurular ile Takvim bölümlerinden anlık olarak paylaşıyoruz."
  }
];

/*
 * SPONSORLAR & ANLAŞMALI İŞLETMELER (sponsorlar.html):
 *   id          : Benzersiz kısa anahtar (örn. "leo-game-center")
 *   name        : Marka / işletme adı
 *   tier        : Ortaklık türü (varsayılan: "Anlaşmalı İşletme"; ileride gerekirse "Etkinlik Partneri" vb.)
 *   category    : Filtre kategorisi (önerilenler: "İnternet Kafe" | "Kafe" | "Yeme & İçme" | "Ekipman & Teknoloji")
 *                 2+ farklı kategori varsa filtre çubuğu otomatik görünür.
 *   perk        : Player Pass avantajları — tek metin veya madde dizisi: ["Yüklemelerde %20 indirim", "Turnuva odasında öncelik"]
 *   perkTitle   : (opsiyonel) Avantaj kutusu başlığı (varsayılan: fiziksel işletmelerde "Player Pass Avantajı", online kodlu markalarda "ESOGÜ Öğrenci Avantajı")
 *   promoCode   : (opsiyonel) Tek tıkla kopyalanabilir öne çıkan indirim kodu (örn. "ESOGUESPOR")
 *   description : Kısa tanıtım metni
 *   area        : Bölge filtresi için mahalle / konum grubu (örn. "Büyükdere" | "Eskibağlar" | "Yenibağlar" | "Tepebaşı" | "Adalar" | "Online")
 *   shortName   : (opsiyonel) Ana sayfa şeridi için kısa ad (yoksa name kullanılır)
 *   location    : Semt / adres bilgisi
 *   mapUrl      : (opsiyonel) Google Maps bağlantısı
 *   url         : (opsiyonel) Web sitesi veya Instagram bağlantısı
 *   logo        : (opsiyonel) Varsayılan / açık mod görsel yolu (örn. "img/sponsors/mcy-color.svg"); boşsa monogram gösterilir
 *   logoDark    : (opsiyonel) Koyu mod için ayrı logo yolu (örn. "img/sponsors/mcy-white.svg")
 *   logoBg      : (opsiyonel) "light" (koyu yazılı şeffaf logolar için açık zemin) | "dark" (beyaz logolar için koyu zemin)
 *   featured    : (opsiyonel, boolean) Varsayılan false — tüm partnerler eşit görünür
 */
// Sponsorluk sunum dosyası hazır olduğunda PDF yolunu buraya yazın (boşken buton gizlenir)
const SPONSORSHIP_DECK_URL = "dosyalar/esogu-espor-sponsorluk-dosyasi.pdf";

const sponsors = [
  {
    id: "wraith-esports",
    name: "Wraith Esports",
    shortName: "Wraith Esports",
    tier: "Anlaşmalı Marka",
    category: "Ekipman & Teknoloji",
    perkTitle: "ESOGÜ Öğrenci Avantajı",
    perk: [
      "ogu.edu.tr öğrenci maili ile kayıt olanlara ESOGUESPOR indirim koduyla %10 indirim"
    ],
    promoCode: "ESOGUESPOR",
    description: "Oyuncu faresi, klavye, mousepad, kulaklık ve çeşitli espor ekipmanlarında kendi özgün ürünlerinin yanı sıra dünyaca ünlü markaları da oyuncularla buluşturan ekipman mağazası.",
    area: "Online",
    location: "Online Mağaza (wraithesports.com)",
    url: "https://wraithesports.com",
    logo: "img/sponsors/wraith_esports_logo.svg",
    featured: true
  },
  {
    id: "leo-game-center",
    name: "Leo Game Center E-Spor & İnternet",
    shortName: "Leo Game Center",
    tier: "Anlaşmalı İşletme",
    category: "İnternet Kafe",
    perk: [
      "Yüklemelerde %20 indirim",
      "İlk üyelikte 200 TL yüklemeye 100 TL bonus",
      "5 kişilik gruplara önceden yer ayırtma imkânı"
    ],
    description: "Kampüse yakın konumu, yüksek performanslı sistemleri ve oyuncu ekipmanlarıyla konforlu bir oyun ortamı sunuyor.",
    area: "Büyükdere",
    location: "OGÜ Tramvay Durağı'na ~3 dk yürüme mesafesinde (Barış Manço Parkı yanı)",
    mapUrl: "https://maps.app.goo.gl/pLUo6HTbgL7AMqkZA",
    url: "https://www.instagram.com/leogameespor/",
    logo: "img/sponsors/leo-light.svg",
    logoDark: "img/sponsors/leo-dark.svg",
    featured: false
  },
  {
    id: "meeple-boardgame",
    name: "Meeple Board Game & Cafe",
    shortName: "Meeple",
    tier: "Anlaşmalı İşletme",
    category: "Kafe",
    perk: [
      "Tüm siparişlerde %10 indirim"
    ],
    description: "Geniş kutu oyunu koleksiyonu ve samimi atmosferiyle arkadaş grubunla keyifli vakit geçirebileceğin oyun kafesi.",
    area: "Adalar",
    location: "Es-Es Tramvay Durağı'na ~4 dk yürüme mesafesinde (Adalar)",
    mapUrl: "https://maps.app.goo.gl/jux8SJcLsKTCix996",
    url: "https://www.instagram.com/meepleboardgamecafe/",
    logo: "img/sponsors/meeple_logo.svg",
    logoDark: "img/sponsors/meeple_logo-dark.svg",
    featured: false
  },
  {
    id: "mcy-espor",
    name: "MCY E-Spor",
    shortName: "MCY E-Spor",
    tier: "Anlaşmalı İşletme",
    category: "İnternet Kafe",
    perk: [
      "Yüklemelerde %25 indirim"
    ],
    description: "Merkezi konumu, ilgili ekibi ve rahat ortamıyla hem bireysel oyun seansları hem de takım buluşmaları için kolay ulaşılabilir bir durak sunuyor.",
    area: "Yenibağlar",
    location: "Anadolu Üni. Tramvay Durağı'na ~3 dk, Espark'a ~7 dk yürüme mesafesinde (Eti Cd.)",
    mapUrl: "https://maps.app.goo.gl/2UEf1bvgTjZJKhNy7",
    url: "https://www.instagram.com/mcyespor/",
    logo: "img/sponsors/mcy-color.svg",
    logoDark: "img/sponsors/mcy-white.svg",
    featured: false
  },
  {
    id: "frystop",
    name: "Fry Stop Eskişehir",
    shortName: "Fry Stop",
    tier: "Anlaşmalı İşletme",
    category: "Yeme & İçme",
    perk: [
      "Tüm menülerde %15 indirim"
    ],
    description: "Taze hazırlanan çıtır atıştırmalıkları ve pratik menüleriyle gün içinde hızlı, lezzetli bir yemek molası sunuyor.",
    area: "Eskibağlar",
    location: "Bağlar Tramvay Durağı yanı (Yılmaz Büyükerşen Blv.)",
    mapUrl: "https://maps.app.goo.gl/bWemJRs5iDMYUPBZ6",
    url: "https://www.instagram.com/frystop.eskisehir/",
    logo: "img/sponsors/frystop_logo.svg",
    logoDark: "img/sponsors/frystop_logo-dark.svg",
    featured: false
  },
  {
    id: "pizzamax",
    name: "PizzaMax Eskişehir",
    shortName: "PizzaMax",
    tier: "Anlaşmalı İşletme",
    category: "Yeme & İçme",
    perk: [
      "Tüm menülerde %10 indirim"
    ],
    description: "Sınırsız pizza konsepti ve zengin çeşitleriyle özellikle turnuva sonrası kalabalık arkadaş buluşmaları için doyurucu bir seçenek.",
    area: "Yenibağlar",
    location: "Bağlar Tramvay Durağı'na ~2 dk, Espark'a 4–5 dk yürüme mesafesinde (Yılmaz Büyükerşen Blv.)",
    mapUrl: "https://maps.app.goo.gl/XFoT8DhAJ8mQ1ZNb7",
    url: "https://www.instagram.com/pizzamaxeskisehir/",
    logo: "img/sponsors/pizzamax_logo.svg",
    featured: false
  },
  {
    id: "pibox-cafe",
    name: "Pi Box Cafe",
    shortName: "Pi Box Cafe",
    tier: "Anlaşmalı İşletme",
    category: "Kafe",
    perk: [
      "Tüm ürünlerde %10 indirim"
    ],
    description: "Sıcak ortamı ve zengin içecek seçenekleriyle gün içinde arkadaşlarınla buluşup dinlenebileceğin samimi bir kafe.",
    area: "Yenibağlar",
    location: "Anadolu Üni. Tramvay Durağı'na ~3 dk, Bağlar'a ~5 dk yürüme mesafesinde (Yılmaz Büyükerşen Blv.)",
    mapUrl: "https://maps.app.goo.gl/VGbbXJUjZDzNG5X26",
    url: "https://www.instagram.com/piboxcafe/",
    logo: "img/sponsors/pibox_logo.svg",
    featured: false
  },
  {
    id: "serdivan-waffle",
    name: "Serdivan Waffle",
    shortName: "Serdivan Waffle",
    tier: "Anlaşmalı İşletme",
    category: "Yeme & İçme",
    perk: [
      "Tüm ürünlerde %10 indirim"
    ],
    description: "Taze hazırlanan waffle hamuru ve bol malzeme seçenekleriyle günün her saatinde tatlı bir mola sunuyor.",
    area: "Eskibağlar",
    location: "Anadolu Üni. Tramvay Durağı'na ~2 dk, Bağlar'a ~5 dk yürüme mesafesinde (Yılmaz Büyükerşen Blv.)",
    mapUrl: "https://maps.app.goo.gl/z1s1pyafWVYCj1RH8",
    url: "https://www.instagram.com/serdivanwaffle/",
    logo: "img/sponsors/serdivan_logo.svg",
    featured: false
  },
  /*{
    id: "ferro-coffee",
    name: "Ferro Coffee",
    shortName: "Ferro Coffee",
    tier: "Anlaşmalı İşletme",
    category: "Kafe",
    perk: [
      "Tüm ürünlerde %20 indirim"
    ],
    description: "Nitelikli kahve çeşitleri ve modern tasarımıyla ders aralarında veya çalışma molalarında soluklanabileceğin sakin bir kahve durağı.",
    area: "Yenibağlar",
    location: "Bağlar ve Anadolu Üni. Tramvay Durakları'na 2–5 dk yürüme mesafesinde (Yılmaz Büyükerşen Blv.)",
    mapUrl: "https://maps.app.goo.gl/snnFDEXuBwFgZjgg9",
    url: "https://www.instagram.com/ferrocoffee.co/",
    logo: "img/sponsors/ferro_logo.svg",
    logoDark: "img/sponsors/ferro_logo-dark.svg",
    featured: false
  }*/
];
