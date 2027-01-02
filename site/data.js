/*
 * Site içeriği burada. HTML'e dokunmadan duyuru ve etkinlik ekleyebilirsiniz.
 *
 * DUYURU alanları:
 *   tag      : Küçük etiket rozeti
 *   title    : Başlık
 *   text     : Açıklama metni
 *   image    : (opsiyonel) 16:9 (örn. 1920x1080) görsel yolu. Yatay vitrinde solda görsel, sağda metin yer alır.
 *   alt      : Görselin alternatif metni (ekran okuyucular ve görsel yüklenmezse için)
 *   visual   : (opsiyonel) image yerine HTML/CSS ile çizilen hazır görsel: "member" (üye kaydı), "team" (ekip başvurusu).
 *              Verilirse image yok sayılır. Yeni görsel eklemek için script.js > SLIDE_VISUALS.
 *   link     : (opsiyonel) Tıklanınca gidilecek adres
 *   linkText : (opsiyonel) Bağlantı rozetinin yazısı
 *   startDate: (opsiyonel) Yayına giriş tarihi ("YYYY-AA-GG" veya "YYYY-AA-GGTSS:DD", dahil)
 *   endDate  : (opsiyonel) Yayından kalkış tarihi ("YYYY-AA-GG" veya "YYYY-AA-GGTSS:DD", gün sonuna kadar dahil)
 *
 * ETKİNLİK alanları:
 *   date          : "YYYY-AA-GG" ya da "YYYY-AA-GGTSS:DD" (örn. "2026-12-15T19:00")
 *   title, game, place : metin
 *   gameCode      : (opsiyonel) takvim rengi ve filtresi: "lol" | "val" | "tft" | "gen" (varsayılan "gen")
 *   placeLink     : (opsiyonel) mekânın harita bağlantısı
 *   link          : (opsiyonel) kayıt/bilgi bağlantısı
 *   linkText      : (opsiyonel) yaklaşan etkinlikte kayıt butonunun yazısı (varsayılan "Kayıt Ol")
 *   pastLinkText  : (opsiyonel) geçmiş etkinlikte link yazısı (varsayılan "Etkinlik Sayfası")
 *   organizer     : (opsiyonel) etkinliği kulüp dışında biri düzenlediyse adı (örn. "optimi.gg");
 *                   kartta "Düzenleyen: ..." olarak görünür. Kulübün kendi etkinliğinde boş bırakın.
 *   clubOrganized : (opsiyonel, boolean) true ise etkinlik Schema.org Event JSON-LD çıktısına eklenir
 *                   (yalnızca kulübün kendi düzenlediği etkinliklerde true yapın)
 *   endDate       : (opsiyonel) bitiş tarihi ("YYYY-AA-GG" veya "YYYY-AA-GGTSS:DD", JSON-LD)
 *   isFree        : (opsiyonel, boolean) true ise ücretsiz katılım bilgisi (JSON-LD offers) eklenir
 *   image         : (opsiyonel) etkinlik görsel yolu veya tam URL (JSON-LD; boşsa varsayılan görsel kullanılır)
 *   Geçmiş etkinlikler silinmez: takvimde "Tamamlandı" rozetiyle, listede "Geçmiş Etkinlikler" altında görünür.
 *   Yaklaşan etkinlik yokken liste bunu söyler ve geçmiş etkinlikleri gösterir.
 *   Liste tamamen boşsa takvim yine görünür ve "planlı etkinlik yok" mesajı verir.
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

/*
 * KATILIM BAĞLANTILARI
 *   MEMBER_SIGNUP_URL : Herkese açık, kısa "Üye Kaydı" formu (Player Pass Üye Kartı için).
 *                       Boşken sitedeki "Üye Kaydı" butonları gizlenir ve "yakında" notu görünür.
 *                       Form hazır olunca Google Forms bağlantısını buraya yapıştırın.
 *   TEAM_APPLY_URL    : Kurucu / aktif ekip başvuru formu (görev almak isteyenler, Ekip Kartı).
 */
const MEMBER_SIGNUP_URL = "https://forms.gle/5mpoU2U3f4v8swqAA";
const TEAM_APPLY_URL = "/kayit";

const ANNOUNCEMENTS = [
  {
    tag: "Üye Kaydı Açık",
    title: "Üye Ol, İndirim Kartın E-postana Gelsin",
    text: "Kısa üye kaydı açıldı. ESOGÜ öğrencisiysen kaydını yap; onaylanınca anlaşmalı işletmelerde indirim kazandıran Player Pass Üye Kartın e-postana gelsin.",
    visual: "member",
    link: MEMBER_SIGNUP_URL,
    linkText: "Üye Ol"
  },
  {
    tag: "Başvurular Açık",
    title: "Kurucu Ekibimizi Kuruyoruz",
    text: "Kulübü birlikte büyütmek, organizasyon, sosyal medya veya sponsorluk alanlarında düzenli görev almak istiyorsan ekip başvurusu yap.",
    visual: "team",
    link: "/#ekip",
    linkText: "Nasıl Başvururum?"
  },
  {
    tag: "Final Haftası",
    title: "Final Haftasında Başarılar — Bahar Dönemi Geliyor",
    text: "Tüm ESOGÜ öğrencilerine final sınavlarında başarılar! Bahar döneminde ilk kulüp etkinliklerimizle karşınızda olacağız; duyurular için WhatsApp topluluğumuzda yerini al.",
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

const EVENTS = [
  {
    date: "2026-12-19T11:00",
    title: "Eskişehir LoL Kafe Kupası Elemesi — MCY E-Spor",
    game: "League of Legends",
    gameCode: "lol",
    place: "MCY E-Spor internet kafe",
    placeLink: "https://maps.app.goo.gl/2UEf1bvgTjZJKhNy7",
    organizer: "optimi.gg",
    link: "https://optimi.gg/eskisehir---lol-kafe-kupasi-elemesi---mcy-espor"
  },
  {
    date: "2026-12-20T11:00",
    title: "Eskişehir LoL Kafe Kupası Elemesi — LEO Game Center",
    game: "League of Legends",
    gameCode: "lol",
    place: "LEO Game Center internet kafe",
    placeLink: "https://maps.app.goo.gl/pLUo6HTbgL7AMqkZA",
    organizer: "optimi.gg",
    link: "https://optimi.gg/eskisehir---lol-kafe-kupasi-elemesi---leo-game-center"
  }
];

const FAQS = [
  {
    q: "Topluluğa katılmak ile ekibe katılmak arasındaki fark ne?",
    a: "Topluluk herkese açık ve ücretsizdir; oyun oynamak, takım arkadaşı bulmak ve etkinlikleri takip etmek için WhatsApp topluluğumuza katılmanız yeterlidir. Anlaşmalı işletmelerde indirim sağlayan Player Pass Üye Kartı için kısa üye kaydı formunu doldurabilirsiniz. Ekip ise kulübün işleyişinde düzenli görev almak isteyenler içindir; organizasyon, sosyal medya ve tasarım ya da sponsorluk alanlarında çalışmak için ekip başvuru formunu doldurabilirsiniz."
  },
  {
    q: "Player Pass nedir, nasıl alırım?",
    a: "Player Pass, anlaşmalı işletmelerde gösterilen QR doğrulamalı dijital üye kartıdır. Kısa üye kaydını dolduran ESOGÜ öğrencilerine Üye Kartı, kulüpte görev alan ekip üyelerine Ekip Kartı verilir. Üye kaydı formunu doldurmanızın ardından kaydınız onaylandığında kartınız e-posta adresinize gönderilir."
  },
  {
    q: "Kulübe katılmak için belirli bir rank veya seviye gerekiyor mu?",
    a: "Hayır. Kulübümüz her seviyeden oyuncuya açıktır; turnuvalarda yarışmak isteyenler de yalnızca keyif için oynayanlar da katılabilir."
  },
  {
    q: "Sadece Eskişehir Osmangazi Üniversitesi öğrencileri mi katılabilir?",
    a: "Kulüp üyeliği, ekip başvurusu ve Player Pass ESOGÜ öğrencilerine yöneliktir. WhatsApp topluluğumuz ve sesli iletişim kanalımız ise herkese açıktır."
  },
  {
    q: "LoL, VALORANT ve TFT dışında başka oyunlar da oynanıyor mu?",
    a: "Ana odağımız bu üç oyundur. Sesli iletişim kanalımızda farklı oyunlar için de takım arkadaşı bulabilirsiniz. Topluluktan gelen taleplere göre başka oyunlarda da etkinlik düzenlenebilir."
  },
  {
    q: "Oyuncu olmak dışında organizasyon, tasarım veya sponsorluk ekibinde yer alabilir miyim?",
    a: "Evet. Yeni kurulan kulübümüzün ilk ekibi oluşturulmaktadır. Organizasyon ve saha, sosyal medya ve tasarım ya da sponsorluk ve kurumsal iletişim alanlarında görev almak için ekip başvuru formunu doldurabilirsiniz."
  },
  {
    q: "Kulüp üyeliği ve etkinliklere katılım ücretli mi?",
    a: "Hayır. Kulüp üyeliği ve düzenlediğimiz topluluk etkinliklerine katılım ücretsizdir."
  },
  {
    q: "Turnuva ve topluluk etkinliklerinden nasıl haberdar olabilirim?",
    a: "Güncel turnuva, buluşma ve duyurularımız WhatsApp topluluğumuzda, Instagram hesabımızda ve sitemizin Duyurular ile Takvim bölümlerinde paylaşılmaktadır."
  }
];

/*
 * YÖNETİM KURULU (hakkimizda.html "Ekibimiz" bölümü)
 *   name  : Ad Soyad
 *   role  : Görev (örn. "Başkan", "Sponsorluk Sorumlusu")
 *   image : (opsiyonel) kare fotoğraf yolu (örn. "img/ekip/ad-soyad.webp"); boşsa baş harfler gösterilir
 *   link  : (opsiyonel) LinkedIn vb. profil bağlantısı
 * Liste boşken bölüm gizlenir. Sitede görünecek herkesin yazılı onayını alın.
 */
const BOARD = [];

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
    description: "Geniş kutu oyunu koleksiyonu ve samimi atmosferiyle arkadaş gruplarının keyifli vakit geçirebileceği bir oyun kafesi.",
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
    description: "Sıcak ortamı ve zengin içecek seçenekleriyle gün içinde buluşmak ve dinlenmek için samimi bir kafe.",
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

/*
 * BİLGİ BANKASI (KNOWLEDGE): Kulüp Asistanı'nın yanıtları
 *   topic : Konu başlığı ("Neler sorabilirim?" yanıtında görünür)
 *   items : Soru–yanıt listesi
 *     q     : Aynı sorunun farklı soruluş biçimleri. İlki başlık ve öneri düğmesi olarak görünür.
 *             Ne kadar çok biçim yazarsanız asistan soruyu o kadar iyi tanır. Büyük/küçük harf, Türkçe karakter,
 *             ekler (üye, üyelik, üyeyim) ve küçük yazım hataları için ayrıca biçim eklemeniz gerekmez.
 *     keys  : (opsiyonel) Anahtar sözcükler. Bir anahtardaki sözcüklerin hepsi soruda geçiyorsa bu yanıt öne çıkar
 *             (örn. "ekip başvur" → "ekip için nereye başvuruyoruz?"). Çok sözcüklü anahtar tek sözcüklüden güçlüdür.
 *     a     : Yanıt. Şu alanlar "sponsors" listesinden kendiliğinden dolar:
 *             {isletme} tüm işletme ve marka sayısı · {passIsletme} Player Pass geçen işletme sayısı · {oran} indirim aralığı
 *     links : (opsiyonel) Yanıtın altındaki düğmeler. Anahtarlar: uye, ekip, katil, whatsapp, sesli, instagram, x,
 *             linkedin, eposta, iletisim, pass, isletmeler, isbirligi, takvim, duyurular, oyunlar, hakkimizda, sss,
 *             linkler, kvkk, dosya, optimi (tanımları assistant.js > LINKS)
 *     live  : (opsiyonel) Yanıtı bu dosyadaki güncel listeden üretir: "events", "past", "announcements", "partners",
 *             "best", "codes", "sponsorship", "topics", "category:<kategori>", "partner:<id>".
 *             Liste boşsa "a" metni gösterilir.
 *
 *   Yalnızca doğru ve herkese açık bilgiyi yazın. Kesinleşmemiş tarih, sayı veya söz eklemeyin; bilinmeyen bir şeyi
 *   "henüz açıklamadık" diye yazmak uydurmaktan iyidir. Bu dosya herkese açıktır: telefon, kişisel e-posta, üye adı yazmayın.
 *   FAQS listesi Hakkımızda sayfasında da görünür; buradakileri yalnızca asistan kullanır.
 */
const KNOWLEDGE = [
  {
    topic: "Kulüp",
    items: [
      {
        q: ["Bu kulüp nedir?", "siz nesiniz", "bu site ne sitesi", "bu site kimin", "sizi tanımak istiyorum", "bu topluluk ne", "kulübü anlat", "nasıl bir kulüpsünüz", "ESOGÜ E-Spor Kulübü nedir", "siz kimsiniz", "kulüp hakkında bilgi", "kulübü tanıt", "hakkınızda", "burası neresi", "ESOGÜ E-Spor ne"],
        keys: ["kulüp nedir", "kulüp tanıt", "kendinizden bahset", "kulüp hakkında bilgi"],
        a: "ESOGÜ E-Spor Kulübü, Eskişehir Osmangazi Üniversitesi öğrencileri tarafından kurulan ve SKS'ye bağlı olarak faaliyet gösteren bir öğrenci topluluğudur. Amacımız oyun kültürünü, rekabeti ve kampüs içi sosyalleşmeyi tek çatı altında buluşturmaktır. Yeni kurulan kulübümüzün ilk ekibi oluşturulmaktadır.",
        links: ["hakkimizda", "katil"]
      },
      {
        q: ["Kulüpte neler yapılıyor?", "hangi faaliyetler var", "ne yapıyorsunuz", "kulüp ne işe yarar", "faaliyetleriniz neler", "kulüpte neler var", "kulübün çalışmaları", "planlarınız neler"],
        keys: ["faaliyet var", "faaliyet", "kulüp ne yap", "kulüp vakit"],
        a: "League of Legends, VALORANT ve TFT odağında turnuvalar, izleme partileri, buluşmalar ve sektörden konuklarla söyleşiler planlanmaktadır. Hâlihazırda WhatsApp topluluğumuzda ve sesli kanalımızda oyun arkadaşı bulabilir, Player Pass ile {passIsletme} anlaşmalı işletmede indirimden yararlanabilirsiniz.",
        links: ["hakkimizda", "takvim"]
      },
      {
        q: ["Kulübün amacı ne?", "neden kuruldunuz", "hedefiniz ne", "vizyonunuz misyonunuz", "kulübün hedefi"],
        keys: ["amaç", "hedefiniz", "vizyon", "misyon"],
        a: "Amacımız, yalnızca ekran başında buluşan bir topluluk olmanın ötesine geçerek turnuva organizasyonundan içerik üretimine kadar öğrencilerin birlikte öğrendiği, ürettiği ve eğlendiği kalıcı bir kulüp kültürü oluşturmaktır.",
        links: ["hakkimizda"]
      },
      {
        q: ["Kulüp ne zaman kuruldu?", "kaç yılında kuruldunuz", "kuruluş tarihi", "ne zamandır varsınız", "kulüp yeni mi", "kulüp kaç yıllık"],
        keys: ["ne zaman kuruldu", "kuruluş", "kulüp yeni mi"],
        a: "Kulübümüz Aralık 2026'da kurulmuştur. İlk ekibimiz 2026–2027 döneminde oluşturulmaktadır.",
        links: ["hakkimizda"]
      },
      {
        q: ["Kulüp resmi mi?", "okul bu kulübü tanıyor mu", "üniversitenin onayladığı kulüp mü", "üniversiteye bağlı mı", "SKS onaylı mı", "okulun resmi kulübü mü", "SKS'ye bağlı mısınız", "gerçek kulüp mü", "güvenilir mi"],
        keys: ["resmi kulüp", "kulüp onaylı", "üniversite bağlı"],
        a: "Evet. ESOGÜ E-Spor Kulübü, üniversitemizin Sağlık, Kültür ve Spor Daire Başkanlığı'na (SKS) bağlı, onaylı bir öğrenci topluluğudur.",
        links: ["hakkimizda"]
      },
      {
        q: ["SKS nedir?", "SKS ne demek", "SKS açılımı"],
        keys: ["sks nedir", "sks açılım"],
        a: "SKS, Sağlık, Kültür ve Spor Daire Başkanlığı'nın kısaltmasıdır. Üniversitedeki öğrenci toplulukları bu birime bağlı olarak çalışır; kulübümüz de bu topluluklardan biridir."
      },
      {
        q: ["Kulüp başkanı kim?", "başkan", "yönetim", "başkanla konuşmak istiyorum", "yönetim kurulunda kimler var", "yöneticiler kim", "kulübü kim yönetiyor", "başkanın adı ne", "danışman hoca kim", "akademik danışman", "kurucular kim"],
        keys: ["başkan", "yönetim kim", "danışman", "kulüp başında kim", "yönetici kim", "kulüp kim yönet"],
        a: "Yönetim kurulu ve danışman isimleri sitemizde yayınlanmamaktadır. Yönetimle görüşmek için iletisim@esoguespor.org adresine yazabilirsiniz; mesajınız doğrudan kulüp ekibine ulaşır.",
        links: ["eposta", "iletisim"]
      },
      {
        q: ["Kulüpte kaç üye var?", "toplam kaç öğrenci var", "üye sayısı", "kaç kişisiniz", "topluluk kaç kişi", "kalabalık mısınız"],
        keys: ["üye sayısı", "kaç üye", "kaç kişi kulüp", "kulüp kalabalık"],
        a: "Üye sayımızı paylaşmıyoruz. Kulübümüz yeni kurulduğu için bu dönemde katılanlar ilk üyelerimiz arasında yer alacaktır.",
        links: ["uye", "whatsapp"]
      },
      {
        q: ["Kulübün yeri nerede?", "konum", "nerede", "adres", "kulübün konumu", "kulüp merkezi", "hangi binadasınız", "Meşelik kampüsünde misiniz", "nerede buluşuyorsunuz", "sizi kampüste nasıl bulurum", "nereye gelmem lazım", "kulüp odası var mı", "adresiniz ne", "kampüste neredesiniz", "ofisiniz nerede", "kulüp binası", "sizi nerede bulabilirim", "nerede toplanıyorsunuz"],
        keys: ["kulüp konum nerede", "kulüp konumu nerede", "kulüp nerede", "kulüp oda", "kulüp konum", "kulüp merkez", "buluşma yeri", "kulüp bina", "kulüp yer"],
        a: "Kulübümüz ESOGÜ Meşelik Kampüsü'nde faaliyet göstermektedir; kulüp odamız veya sabit bir buluşma yerimiz bulunmamaktadır. Buluşma yerleri her etkinliğin duyurusunda paylaşılır. Çevrimiçi buluşma yerimiz sesli iletişim kanalımızdır.",
        links: ["sesli", "takvim"]
      },
      {
        q: ["Toplantılar ne zaman?", "ne zaman toplanıyorsunuz", "ne zaman buluşuyorsunuz", "haftalık toplantı var mı", "hangi gün buluşuyorsunuz", "düzenli buluşma var mı", "tanışma toplantısı ne zaman"],
        keys: ["toplantı"],
        a: "Düzenli bir toplantı günümüz bulunmamaktadır. Buluşma planlandığında tarih ve yer bilgisi WhatsApp topluluğunda ve etkinlik takviminde duyurulur.",
        links: ["whatsapp", "takvim"]
      },
      {
        q: ["Kampüste stant açacak mısınız?", "standınız var mı", "stand ne zaman", "stant nerede", "tanıtım standı"],
        keys: ["stant", "stand"],
        a: "Kampüste stant çalışmaları planlanmaktadır; ancak açıklanmış bir tarih veya yer henüz yoktur. Ayrıntılar netleştiğinde WhatsApp topluluğundan ve Instagram hesabımızdan duyurulacaktır.",
        links: ["whatsapp", "instagram"]
      },
      {
        q: ["E-spor nedir?", "espor ne demek", "elektronik spor nedir", "e-spor spor mudur"],
        keys: ["espor nedir", "espor ne demek"],
        a: "E-spor, video oyunlarının kuralları belirlenmiş, takımlı veya bireysel karşılaşmalarla rekabetçi biçimde oynanmasıdır. Oyunculuğun yanı sıra yayıncılık, hakemlik, organizasyon ve içerik üretimi gibi birçok alanı da kapsar.",
        links: ["oyunlar"]
      },
      {
        q: ["Riot Games ile bağlantınız var mı?", "Riot destekliyor mu", "Riot sponsorunuz mu", "Riot ile ortak mısınız"],
        keys: ["riot"],
        a: "Hayır. ESOGÜ E-Spor Kulübü, Riot Games tarafından desteklenmemektedir ve Riot Games'in görüşlerini yansıtmaz. League of Legends, VALORANT ve Teamfight Tactics, Riot Games'in markalarıdır."
      },
      {
        q: ["Ders, sınav veya yemekhane bilgisi var mı?", "yemekhane", "yemekhane menüsü", "vize tarihleri", "final sınavları ne zaman", "vizeler ne zaman", "yemekhanede bugün ne var", "ders programı nerede", "harç ücreti", "kütüphane kaçta kapanıyor", "akademik takvim", "öğrenci belgesi nasıl alınır", "ders kaydı", "öğrenci işleri", "yurt", "not ortalaması", "büt ne zaman"],
        keys: ["yemekhane", "vize", "final", "harç", "kütüphane", "ders program", "ders kayıt", "büt ne zaman", "akademik takvim", "öğrenci işleri", "sınav", "final ne zaman", "vize ne zaman", "yurt"],
        a: "Ders, sınav, harç, yemekhane, kütüphane ve öğrenci işleriyle ilgili bilgiler bu asistanda bulunmamaktadır. Bu konular için üniversitenin resmi sitesine (ogu.edu.tr) veya bölümünüze başvurmanızı öneririz. Asistan yalnızca E-Spor Kulübü ile ilgili soruları yanıtlar."
      },
      {
        q: ["Kulübün logosunu kullanabilir miyim?", "logo dosyası", "haber yapmak istiyoruz", "röportaj yapmak istiyorum", "basın iletişim", "kulübün adını kullanmak"],
        keys: ["logo", "röportaj", "basın"],
        a: "Logo, röportaj, haber veya kulüp adının kullanımıyla ilgili taleplerinizi iletisim@esoguespor.org adresine iletebilirsiniz. Mesajınızda kullanım yerini ve amacını belirtmenizi rica ederiz.",
        links: ["eposta"]
      },
      {
        q: ["Başka kulüplerle ortak etkinlik yapıyor musunuz?", "kulübümüzle ortak çalışmak ister misiniz", "öğrenci topluluğu iş birliği", "başka üniversitenin espor kulübüyüz", "ortak etkinlik teklifi"],
        keys: ["ortak etkinlik", "başka kulüp ortak"],
        a: "Ortak etkinlik önerilerine açığız. Kulübünüzün adını, önerinizi ve düşündüğünüz tarihi iletisim@esoguespor.org adresine yazabilirsiniz.",
        links: ["eposta"]
      }
    ]
  },
  {
    topic: "Üyelik",
    items: [
      {
        q: ["Nasıl üye olurum?", "form", "kayıt formu", "üyelik", "yeni üye alıyor musunuz", "kulübe dahil olmak istiyorum", "üyelik başvurusu", "kulübe yazılmak istiyorum", "aranıza katılmak istiyorum", "nasıl üye olabilirim", "üye olmak için ne yapmalıyım", "kayıt linki", "kulübe girmek istiyorum", "kulübe nasıl girerim", "kayıt olmak istiyorum", "nasıl katılabilirim", "kulübe nasıl katılırım", "üye olmak istiyorum", "nasıl kayıt olurum", "aranıza nasıl girerim", "kayıt formu nerede", "üyelik formu", "başvuru nasıl yapılır", "kulübe katılmak istiyorum"],
        keys: ["nasıl üye", "üye olmak istiyorum", "üye form", "kulüp kayıt", "kulüp katıl", "aranıza katıl", "kayıt ol", "üye başvur", "kulüp nasıl katıl", "üyelik link", "kulüp gir"],
        a: "Üye kaydı formunu doldurmanız yeterlidir; kaydınız kulüp ekibi tarafından onaylandığında Player Pass Üye Kartınız e-posta adresinize gönderilir. Yalnızca oyun oynamak ve duyuruları takip etmek için üyelik gerekmez, WhatsApp topluluğuna katılabilirsiniz. Kulüpte görev almak için ekip başvurusu yapabilirsiniz. Bunların tamamı ücretsizdir.",
        links: ["uye", "whatsapp", "ekip"]
      },
      {
        q: ["Topluluk, üyelik ve ekip arasındaki fark ne?", "Topluluğa katılmak ile ekibe katılmak arasındaki fark ne?", "toplulukla üyelik aynı mı", "topluluğa katılmak ile üye olmak arasındaki fark", "üye ile ekip üyesi farkı", "hangisine katılmalıyım", "ekip mi üye mi"],
        keys: ["üye ekip fark", "topluluk üye fark", "topluluk üyelik aynı"],
        a: "Topluluk herkese açıktır: WhatsApp ve sesli kanal üzerinden oyun arkadaşı bulabilir, duyuruları takip edebilirsiniz. Üyelik ESOGÜ öğrencilerine özeldir: kısa formu dolduran öğrenciler, indirim sağlayan Player Pass Üye Kartı'nı alır. Ekip ise organizasyon, sosyal medya ve tasarım ya da sponsorluk alanında düzenli görev almak isteyenler içindir; ekip üyelerine Ekip Kartı verilir.",
        links: ["katil"]
      },
      {
        q: ["Üyelik ücretli mi?", "Kulüp üyeliği ve etkinliklere katılım ücretli mi?", "üyelik kaç lira", "kulübe girmek ücretli mi", "kart ücretli mi", "üyelik için para ödüyor muyuz", "üye olmak kaç para", "aidat var mı", "para ödeyecek miyim", "bedava mı", "ücret alıyor musunuz", "üyelik ücreti ne kadar"],
        keys: ["ücret", "üye ücret", "üye para", "aidat", "kulüp ücret", "kulüp para", "kart ücret", "kart para", "pass ücret"],
        a: "Hayır. Üyelik, Player Pass ve kulübümüzün düzenlediği topluluk etkinlikleri ücretsizdir; aidat alınmamaktadır.",
        links: ["uye"]
      },
      {
        q: ["Kimler üye olabilir?", "Sadece Eskişehir Osmangazi Üniversitesi öğrencileri mi katılabilir?", "üyelik şartları neler", "üye olmak için ne gerekiyor", "üyelik koşulları", "sadece ESOGÜ öğrencileri mi katılabilir"],
        keys: ["kulüp kimler gir", "kulüp kimler katıl", "kimler üye", "herkes üye", "üyelik şart", "üye olmak şart var", "kimler katıl", "kulüp kimler", "herkes katıl"],
        a: "Üyelik, Player Pass ve ekip başvurusu ESOGÜ öğrencilerine açıktır. Rank, bölüm veya sınıf şartı aranmaz. WhatsApp topluluğuna ve sesli kanala ESOGÜ öğrencisi olmayanlar da katılabilir.",
        links: ["uye", "whatsapp"]
      },
      {
        q: ["Rank veya seviye şartı var mı?", "Kulübe katılmak için belirli bir rank veya seviye gerekiyor mu?", "oyunda iyi değilim", "oyunda kötüyüm", "hangi rank olmam lazım", "iyi oynamıyorum katılabilir miyim", "acemiyim", "yeni başladım oyuna sorun olur mu", "elo şartı", "demir rankım", "çok kötü oynuyorum", "profesyonel olmam gerekiyor mu"],
        keys: ["rank", "elo", "acemi", "kötü oyna", "oyun yeni", "rank şart", "silver", "gold", "bronz", "demir katıl", "yeni başla oyun", "seviye"],
        a: "Hayır, kulübümüz her seviyeden oyuncuya açıktır. Turnuvalarda yarışmak isteyenler de yalnızca keyif için oynayanlar da oyuna yeni başlayanlar da katılabilir.",
        links: ["uye", "whatsapp"]
      },
      {
        q: ["Başka üniversitede okuyorum, katılabilir miyim?", "başka üniversiteden etkinliğe gelebilir miyim", "ESOGÜ'de okumuyorum", "başka okuldan katılmak", "Anadolu Üniversitesi öğrencisiyim", "Eskişehir Teknik öğrencisiyim", "ESTÜ", "ESOGÜ öğrencisi değilim", "dışarıdan katılabilir miyim", "farklı okuldan geliyorum", "öğrenci olmayanlar katılabilir mi"],
        keys: ["esogü dışı", "başka üniversite etkinlik", "başka üniversite turnuva", "estü okuyorum", "anadolu okuyorum kulüp gir", "estü okuyorum kulüp katıl", "başka üniversite", "başka okul", "farklı üniversite", "anadolu üniversite", "anadolu oku", "estü", "eskişehir teknik", "esogü öğrencisi değil", "esogülü değil"],
        a: "WhatsApp topluluğumuz ve sesli kanalımız herkese açıktır; her ikisine de katılabilirsiniz. Bazı etkinliklerimize ESOGÜ dışından da katılım mümkün olacaktır; bu bilgi ilgili etkinliğin duyurusunda belirtilir. Üyelik, Player Pass ve ekip başvurusu ise yalnızca ESOGÜ öğrencilerine yöneliktir.",
        links: ["whatsapp", "sesli"]
      },
      {
        q: ["Mezunum, üye olabilir miyim?", "mezun oldum kulübe girebilir miyim", "mezun olunca ne oluyor", "mezunlar katılabilir mi", "mezuniyetten sonra kartım", "okulu bitirdim"],
        keys: ["mezun oldum kulüp gir", "mezun katıl", "mezun"],
        a: "Üyelik ve Player Pass aktif ESOGÜ öğrencilerine yöneliktir; mezuniyet sonrasında kart pasife alınır. WhatsApp topluluğuna ve sesli kanala mezun olarak da katılabilirsiniz.",
        links: ["whatsapp", "sesli"]
      },
      {
        q: ["Hazırlık veya yüksek lisans öğrencisi üye olabilir mi?", "mühendislik okuyorum katılabilir miyim", "hazırlıktayım", "yüksek lisans yapıyorum", "doktora öğrencisiyim", "birinci sınıfım", "son sınıfım", "bölümüm farklı", "hangi bölümler katılabilir", "tıp fakültesindeyim", "açıköğretim", "ön lisans meslek yüksekokulu"],
        keys: ["hazırlık", "yüksek lisans", "doktora", "hangi bölüm"],
        a: "Bölüm, sınıf veya öğrenim düzeyi için ayrı bir şart bulunmamaktadır. ESOGÜ öğrencisi olmanız ve kayıt sırasında öğrenci numaranızı belirtmeniz yeterlidir.",
        links: ["uye"]
      },
      {
        q: ["Uluslararası öğrenciler katılabilir mi?", "yabancı öğrenciyim", "Erasmus öğrencisiyim", "international student", "can I join", "Türkçe bilmiyorum"],
        keys: ["erasmus", "international", "foreign", "yabancı öğrenci", "english"],
        a: "Evet, ESOGÜ öğrenci numaranız varsa üye olabilirsiniz. Topluluk kanallarımız üyelik gerektirmeden herkese açıktır. (International ESOGÜ students are welcome: please fill in the membership form with your student number.)",
        links: ["uye", "whatsapp"]
      },
      {
        q: ["18 yaşından küçüğüm, katılabilir miyim?", "yaş", "yaşım küçük", "yaşındayım", "lise öğrencisiyim", "yaş sınırı var mı", "kaç yaşında olmam lazım", "liseliyim"],
        keys: ["lise", "yaş sınır", "kaç yaş", "yaşındayım"],
        a: "Üyelik ESOGÜ öğrencilerine yönelik olduğundan lise öğrencileri üye olarak kaydedilememektedir; topluluk sohbetleri ise herkese açıktır. Üniversite öğrencileri için belirlenmiş ayrı bir yaş sınırı yoktur. Oyunların ve turnuvaların kendi yaş kuralları olabilir.",
        links: ["whatsapp"]
      },
      {
        q: ["Üniversite personeli katılabilir mi?", "akademisyenim", "öğretim görevlisiyim", "okulda çalışıyorum", "hocalar üye olabilir mi"],
        keys: ["akademisyen", "öğretim görevlisi", "personel üye"],
        a: "Üyelik ve Player Pass öğrencilere yöneliktir. Topluluk kanallarımız ise herkese açıktır. Söyleşi, destek veya ortak çalışma önerilerinizi e-posta ile iletebilirsiniz.",
        links: ["whatsapp", "eposta"]
      },
      {
        q: ["Kadın oyuncular da katılabilir mi?", "kız öğrenciler var mı", "kızlar katılabilir mi", "kadın takımı var mı", "cinsiyet şartı"],
        keys: ["kadın", "kızlar"],
        a: "Evet, kulübümüz tüm ESOGÜ öğrencilerine açıktır. Şu anda duyurulmuş ayrı bir kadın takımı veya turnuvası bulunmamaktadır. Bu yöndeki önerilerinizi bize iletebilirsiniz.",
        links: ["uye", "iletisim"]
      },
      {
        q: ["Bilgisayarım yok, yine de katılabilir miyim?", "laptopum oyun açmıyor", "bilgisayarım kötü", "evde bilgisayarım yok nasıl oynarım", "pc olmadan olur mu"],
        keys: ["bilgisayar yok", "bilgisayar değil", "bilgisayar kötü", "bilgisayar olmadan"],
        a: "Evet, kendinize ait bir bilgisayarınızın olması gerekmez. Anlaşmalı internet kafelerimiz Leo Game Center ve MCY E-Spor'da Player Pass indiriminden yararlanabilirsiniz. TFT telefondan da oynanabilmektedir.",
        links: ["isletmeler", "uye"]
      },
      {
        q: ["Kimseyi tanımıyorum, tek başıma gelebilir miyim?", "tek başıma gelsem olur mu", "tek başımayım", "yalnız katılabilir miyim", "çekingenim", "arkadaşım yok kulüpte", "yeni insanlarla tanışmak istiyorum"],
        keys: ["kimse tanımıyorum", "tek başıma gel", "yalnız gel", "yalnız katıl", "arkadaşım yok"],
        a: "Evet, tek başınıza katılabilirsiniz; kulübümüz öğrencilerin birbiriyle tanışmasını da amaçlar. WhatsApp topluluğunda kendinizi kısaca tanıtıp oynadığınız oyunu belirterek veya sesli kanalımıza katılarak başlayabilirsiniz.",
        links: ["whatsapp", "sesli"]
      },
      {
        q: ["Oyun oynamıyorum, katılabilir miyim?", "sadece izlemeyi seviyorum", "oyuncu değilim", "oyun oynamayı bilmiyorum", "sadece takip etmek istiyorum"],
        keys: ["oyun oynamıyorum", "oyun bilmiyorum", "oyuncu değil"],
        a: "Evet, katılabilirsiniz. Planlanan izleme partilerine ve buluşmalara oyuncu olmayanlar da katılabilir. Organizasyon, tasarım veya sponsorluk alanlarıyla ilgileniyorsanız ekip başvurusu yapabilirsiniz.",
        links: ["whatsapp", "ekip"]
      },
      {
        q: ["Üyeliğin faydası ne?", "üye olursam ne elde ederim", "üyelere özel ne var", "üyeliğin getirisi ne", "üye olmak ne işime yarar", "üyelere ne veriyorsunuz", "neden üye olmalıyım", "üyelik ne işe yarar", "üye olmanın faydası", "üye olunca ne kazanırım", "neden üye olayım", "üye olmanın avantajları", "üye olursam ne olacak", "üyelik bana ne sağlar"],
        keys: ["üye özel ne", "üye elde et", "üye fayda", "üye avantaj", "üye ayrıcalık", "üye katkı ne", "neden üye", "üye ne kazan", "üyelik ne işe yara"],
        a: "Üyelere QR doğrulamalı Player Pass Üye Kartı verilir; bu kartla {passIsletme} anlaşmalı işletmede {oran} indirimden yararlanabilirsiniz. Formda izin vermeniz hâlinde etkinlik duyuruları e-posta adresinize de gönderilir.",
        links: ["uye", "isletmeler"]
      },
      {
        q: ["Kayıt formunda hangi bilgiler isteniyor?", "üye formunda hangi bilgiler isteniyor", "formda ne soruyorlar", "hangi bilgileri vermem gerekiyor", "TC kimlik istiyor musunuz", "formu doldurmak ne kadar sürer"],
        keys: ["form bilgi", "form ne iste", "tc kimlik"],
        a: "Ad soyad, öğrenci numarası ve e-posta adresi zorunludur. Fakülte, oynadığınız oyunlar ve duyuru e-postası tercihi isteğe bağlıdır. TC kimlik numarası istenmemektedir.",
        links: ["uye", "kvkk"]
      },
      {
        q: ["Kaydım ne zaman onaylanır?", "kaydımın onaylanması kaç gün sürer", "üyelik onayı ne kadar sürer", "formu doldurdum şimdi ne olacak", "kaydım onaylanmadı", "hâlâ onaylanmadı", "üyeliğim ne zaman onaylanacak", "onay ne kadar sürer", "formu doldurdum ne zaman dönersiniz", "başvurum onaylandı mı", "üyeliğim onaylanmadı", "kaç günde onaylanıyor", "kayıt oldum ama ses çıkmadı", "üyelik durumumu nasıl öğrenirim"],
        keys: ["kayıt onay gün sür", "kayıt onay kaç gün", "kayıt onay ne kadar", "başvuru ne durumda", "başvuru onay", "onay", "kayıt onay", "üye onay", "kayıt bekle", "kayıt yaptım ne kadar", "ne zaman onay"],
        a: "Belirli bir onay süresi yoktur; kayıtlar kulüp ekibi tarafından tek tek incelenir. Onayın ardından kartınız e-posta adresinize otomatik olarak gönderilir. Uzun süre yanıt alamazsanız önce spam klasörünüzü kontrol etmenizi, ardından ad soyadınızla iletisim@esoguespor.org adresine yazmanızı rica ederiz.",
        links: ["eposta"]
      },
      {
        q: ["Kayıtların son tarihi var mı?", "üye alımı devam ediyor mu", "kayıtlar açık mı", "üye kaydı ne zaman kapanıyor", "geç kaldım mı", "dönem ortasında üye olabilir miyim"],
        keys: ["kayıt açık", "kayıt son", "başvuru son tarih", "üye alım", "kayıt kapan"],
        a: "Üye kayıtları açıktır ve duyurulmuş bir kapanış tarihi yoktur. Dönem ortasında da kayıt olabilirsiniz.",
        links: ["uye"]
      },
      {
        q: ["Formu yanlış doldurdum, ne yapmalıyım?", "e-postamı yanlış yazdım", "öğrenci numaramı yanlış girdim", "bilgilerimi düzeltmek istiyorum", "adım yanlış yazılmış", "e-posta adresimi değiştirmek istiyorum", "bilgilerimi güncelle"],
        keys: ["form yanlış", "yanlış yazdım", "yanlış girdim", "bilgi düzelt", "eposta değiştir"],
        a: "Ad soyadınızı ve düzeltilmesini istediğiniz bilgiyi iletisim@esoguespor.org adresine iletmeniz yeterlidir. Kaydınız ekibimiz tarafından düzeltilir; formu yeniden doldurmanız gerekmez.",
        links: ["eposta"]
      },
      {
        q: ["Formu iki kez doldurdum, sorun olur mu?", "iki defa kayıt oldum", "tekrar form doldurabilir miyim", "çift kayıt"],
        keys: ["form iki", "iki kez kayıt", "iki defa kayıt"],
        a: "Aynı e-posta adresini kullandıysanız ikinci bir kayıt oluşturulmaz. Farklı adresler kullandıysanız hangisinin geçerli olacağını iletisim@esoguespor.org adresine bildirmenizi rica ederiz.",
        links: ["eposta"]
      },
      {
        q: ["Üyelik ne kadar geçerli?", "üyeliğimi nasıl yenilerim", "kartımı nasıl yenilerim", "seneye tekrar form dolduracak mıyım", "üyeliğim ne zaman biter", "her yıl yenilemem gerekiyor mu", "üyelik yenileme", "kartın süresi ne kadar", "kart ne zamana kadar geçerli"],
        keys: ["kart yenile", "nasıl yenile", "seneye form", "üye süre", "üye geçerli", "üye yenile", "kart süre", "kart kadar geçerli", "üye seneye", "üye kaç yıl", "üye bit"],
        a: "Üyelik ve kart, akademik dönem boyunca geçerlidir; içinde bulunulan dönem 2026–2027'dir. Yeni dönemde üyeliğinizi sürdürmek için üye kaydı formunu yeniden doldurmanız gerekir. Yenilenmeyen kartlar Eylül ayında pasife alınır.",
        links: ["whatsapp"]
      },
      {
        q: ["Üyelikten nasıl ayrılırım?", "üyeliğimi sildirmek istiyorum", "kulübü bırakmak istiyorum", "üyeliğimi iptal etmek istiyorum", "kulüpten çıkmak istiyorum", "kaydımı silin", "üyeliği sonlandırmak", "ayrılmak istiyorum"],
        keys: ["üyelik sil", "üyelik sildir", "üyelik iptal", "üyelik çık", "kulüp ayrıl", "kulüp bırak", "kulüpten çık", "üyelik ayrıl", "kayıt sil"],
        a: "Kayıtta kullandığınız e-posta adresiyle iletisim@esoguespor.org adresine yazmanız yeterlidir. Kartınız hemen pasife alınır, kayıtlarınız en geç 30 gün içinde silinir. WhatsApp topluluğundan dilediğiniz zaman ayrılabilirsiniz.",
        links: ["eposta", "kvkk"]
      },
      {
        q: ["Etkinliklere katılmak zorunlu mu?", "derslerim yoğun vakit ayıramam", "her hafta gelmem gerekiyor mu", "devam zorunluluğu var mı", "ne kadar zaman ayırmalıyım"],
        keys: ["zorunlu", "etkinlik zorunda", "vakit yok"],
        a: "Hayır, üyeler için katılım zorunluluğu yoktur; dilediğiniz etkinliğe katılabilirsiniz. Düzenli zaman ayırmaları yalnızca ekipte görev alanlardan beklenir.",
        links: ["uye"]
      },
      {
        q: ["Başka kulübe üyeyim, size de üye olabilir miyim?", "iki kulübe aynı anda üye olmak", "birden fazla kulüp"],
        a: "Evet. Başka bir öğrenci topluluğuna üye olmanız, kulübümüze üye olmanıza engel değildir.",
        links: ["uye"]
      }
    ]
  },
  {
    topic: "Ekip",
    items: [
      {
        q: ["Ekibe nasıl başvururum?", "ekip", "ekip üyesi", "ekibe alım var mı", "organizasyonlarda çalışmak istiyorum", "kulüpte aktif rol almak istiyorum", "ekibinize katılabilir miyim", "size yardımcı olmak istiyorum", "ekibe nasıl girerim", "ekip başvurusu nasıl yapılır", "ekibe girmek istiyorum", "kulüpte görev almak istiyorum", "ekibe katılmak istiyorum", "gönüllü olmak istiyorum", "size yardım etmek istiyorum", "ekip başvuru formu", "kulüpte çalışmak istiyorum", "aktif üye olmak istiyorum"],
        keys: ["ekip alım", "aktif rol", "rol al", "ekip başvur", "ekip katıl", "ekip gir", "ekip form", "gönüllü", "görev al", "ekip yer al", "kulüp katkı sağla", "kulüp yardım", "ekip link"],
        a: "Ekip başvuru formunu doldurmanız yeterlidir; bu işlem yaklaşık 3 dakika sürer. Organizasyon ve saha, sosyal medya ve tasarım ya da sponsorluk ve kurumsal iletişim alanlarından birini seçebilirsiniz. Ekip üyelerine Player Pass Ekip Kartı verilir.",
        links: ["ekip"]
      },
      {
        q: ["Ekipte hangi görevler var?", "Oyuncu olmak dışında organizasyon, tasarım veya sponsorluk ekibinde yer alabilir miyim?", "ekipte neler yapılıyor", "hangi birimler var", "ekip alanları neler", "departmanlar", "görev dağılımı", "ekipte ne yapacağım"],
        keys: ["ekip görev", "ekip birim", "ekip alan", "departman", "ekip neler"],
        a: "Üç çalışma alanımız vardır: organizasyon ve saha, sosyal medya ve tasarım, sponsorluk ve kurumsal iletişim. Yer almak istediğiniz alanı başvuru formunda seçebilirsiniz.",
        links: ["ekip"]
      },
      {
        q: ["Tasarım veya video işlerinde yer alabilir miyim?", "afiş tasarlayabilirim", "grafik tasarım yapıyorum", "photoshop biliyorum", "video kurgu yapıyorum", "sosyal medya ekibi", "içerik üretmek istiyorum", "fotoğraf çekiyorum", "instagram hesabını yönetmek"],
        keys: ["tasarım", "grafik", "photoshop", "video", "kurgu", "afiş", "içerik üret", "sosyal medya ekip", "fotoğraf çekiyorum", "tasarım ekip gir"],
        a: "Evet, sosyal medya ve tasarım ekibine başvurabilirsiniz. Daha önceki çalışmalarınız varsa başvuru formunda kısaca belirtmenizi öneririz.",
        links: ["ekip"]
      },
      {
        q: ["Turnuva organizasyonunda görev alabilir miyim?", "organizasyon ekibi", "hakem olmak istiyorum", "etkinlik düzenlemek istiyorum", "saha ekibi", "turnuva hakemi"],
        keys: ["hakem", "organizasyon ekip", "organizasyon görev"],
        a: "Evet, organizasyon ve saha ekibine başvurabilirsiniz. Hakemlik veya turnuva deneyiminiz varsa başvuru formunda belirtmenizi öneririz.",
        links: ["ekip"]
      },
      {
        q: ["Yayıncı, spiker veya koç olarak katılabilir miyim?", "yayın yapmak istiyorum", "caster olmak istiyorum", "spikerlik", "koçluk yapabilirim", "analist olmak istiyorum", "yazılım biliyorum", "web sitesine yardım edebilirim", "twitch yayıncısıyım"],
        keys: ["caster", "spiker", "koç olmak", "yayıncı", "yazılım biliyorum", "yayın yapmak"],
        a: "Bu görevler için duyurulmuş ayrı bir ekip bulunmamaktadır; ancak farklı becerilere açığız. Ekip başvuru formunda size en yakın alanı seçerek deneyiminizi belirtebilirsiniz.",
        links: ["ekip"]
      },
      {
        q: ["Ekip için deneyim gerekiyor mu?", "tecrübem yok ekibe girebilir miyim", "hiç görev almadım", "ekibe kabul şartları", "birinci sınıf ekibe girebilir mi"],
        keys: ["deneyim", "tecrübe", "ekip deneyim", "ekip şart"],
        a: "Hayır, deneyim şartı aranmamaktadır. ESOGÜ öğrencisi olmanız ve düzenli görev almak istemeniz yeterlidir. Formda katılma nedeninizi ve katkı sunabileceğiniz konuları belirtebilirsiniz.",
        links: ["ekip"]
      },
      {
        q: ["Ekip başvuru formunda ne soruluyor?", "ekip formunda hangi bilgiler isteniyor", "ekip formunda telefon zorunlu mu"],
        keys: ["ekip form ne sor", "ekip form bilgi"],
        a: "Formda ad soyad, öğrenci numarası, e-posta, bölüm, sınıf ve görev almak istediğiniz alan sorulur; ayrıca kendinizi tanıtabileceğiniz kısa bir bölüm yer alır. Telefon numarası isteğe bağlıdır.",
        links: ["ekip", "kvkk"]
      },
      {
        q: ["Ekip başvurum ne zaman sonuçlanır?", "ekip için mülakat var mı", "ekip için görüşme yapılıyor mu", "ekibe başvurdum ses çıkmadı", "mülakat yapıyor musunuz", "ekibe başvurdum cevap gelmedi", "ekip başvurum kabul edildi mi", "mülakat var mı", "başvuru sonucu"],
        keys: ["ekip görüşme", "mülakat", "ekip başvuru sonuç", "ekip başvurdum", "ekip kabul"],
        a: "Belirli bir değerlendirme süresi yoktur. Mülakat yapılmamakta, başvurular formdaki bilgilere göre değerlendirilmektedir. Başvurunuzun durumunu öğrenmek için ad soyadınızla iletisim@esoguespor.org adresine yazabilirsiniz.",
        links: ["eposta"]
      },
      {
        q: ["Üye kartım var, ekibe de başvurabilir miyim?", "üyeyim ekibe geçmek istiyorum", "üye kartı ekip kartına dönüşür mü", "hem üye hem ekip"],
        keys: ["üye kartım var ekip", "üyeyim ekip"],
        a: "Evet. Üye kaydında kullandığınız e-posta adresiyle ekip formunu doldurabilirsiniz. Başvurunuz kabul edildiğinde mevcut kartınızın statüsü Ekip Üyesi olarak güncellenir; yeni bir kayıt gerekmez.",
        links: ["ekip"]
      },
      {
        q: ["Ekip görevleri ücretli mi?", "ekipte çalışınca para alıyor muyuz", "maaş var mı", "para kazanabilir miyim", "staj imkanı var mı", "iş ilanı", "staj yapabilir miyim", "burs veriyor musunuz"],
        keys: ["maaş", "staj", "burs", "ekip ücret", "ekip para"],
        a: "Ekip, kulüpte görev alan öğrencilerden oluşmaktadır. Duyurulmuş ücretli bir görev, staj veya burs bulunmamaktadır.",
        links: ["ekip"]
      },
      {
        q: ["Katılım belgesi veya sertifika veriyor musunuz?", "sertifika var mı", "belge alabilir miyim", "AKTS kazandırıyor mu", "not ortalamasına etkisi var mı", "sosyal transkript", "CV'ye yazabilir miyim", "referans mektubu"],
        keys: ["referans", "sertifika al", "sertifika ver", "görev sertifika", "sertifika", "katılım belgesi", "akts", "belge ver", "transkript"],
        a: "Hayır. Üyelere veya ekipte görev alanlara sertifika, katılım belgesi ya da referans mektubu verilmemektedir. Duyurulmuş bir AKTS karşılığı da bulunmamaktadır.",
        links: ["eposta"]
      },
      {
        q: ["Yönetim kuruluna nasıl girerim?", "başkan olmak istiyorum", "yönetime girmek istiyorum", "seçim ne zaman", "genel kurul", "yönetici olabilir miyim"],
        keys: ["başkan olmak", "yönetim gir", "genel kurul", "başkan seçim"],
        a: "Yönetim için sitemizde açık bir başvuru veya duyurulmuş bir seçim tarihi bulunmamaktadır. Kulübün işleyişinde yer almak için ekip başvurusu yapabilirsiniz.",
        links: ["ekip", "eposta"]
      }
    ]
  },
  {
    topic: "Oyunlar",
    items: [
      {
        q: ["Hangi oyunlar var?", "hangi oyunları oynuyorsunuz", "odak oyunlarınız neler", "kulüpte ne oynanıyor", "oyun listesi"],
        keys: ["kulüp hangi oyun oyna", "hangi oyun oyna", "hangi oyun", "oyunlar neler", "ne oynuyorsunuz", "odak oyun"],
        a: "Ana odağımız League of Legends, VALORANT ve Teamfight Tactics (TFT) oyunlarıdır. Diğer oyunlar için sesli kanalımızda ve WhatsApp topluluğunda oyun arkadaşı arayabilirsiniz.",
        links: ["oyunlar", "sesli"]
      },
      {
        q: ["LoL için neler var?", "League of Legends oynuyor musunuz", "lol turnuvası", "lol oynayan var mı", "5v5 lol", "ARAM"],
        keys: ["lol", "lol oyna", "lol turnuva"],
        a: "League of Legends için kampüs içi 5v5 turnuvalar, üniversiteler arası maçlar ve eğlence modu etkinlikleri planlanmaktadır. Takım kurmak isteyen her seviyeden oyuncu katılabilir.",
        links: ["whatsapp", "takvim"]
      },
      {
        q: ["VALORANT için neler var?", "valorant oynuyor musunuz", "valo turnuvası", "valorant oynayan var mı", "valorant takımı"],
        keys: ["valorant", "valorant oyna", "valorant turnuva"],
        a: "VALORANT için antrenman maçları (scrim), dereceli oyun arkadaşlıkları ve kampüs içi turnuvalar aracılığıyla oyuncuları bir araya getirmeyi hedefliyoruz.",
        links: ["whatsapp", "takvim"]
      },
      {
        q: ["TFT için neler var?", "Teamfight Tactics oynuyor musunuz", "tft turnuvası", "tft oynayan var mı", "tft lobisi"],
        keys: ["tft", "tft oyna", "tft turnuva"],
        a: "TFT için topluluk lobileri, meta ve yama sohbetleri ile bireysel turnuvalar planlanmaktadır. Takım gerekmez; bireysel olarak katılabilirsiniz.",
        links: ["whatsapp", "takvim"]
      },
      {
        q: ["Başka oyunlar da oynanıyor mu?", "LoL, VALORANT ve TFT dışında başka oyunlar da oynanıyor mu?", "sadece riot oyunları mı var", "CS2 var mı", "counter strike", "EA FC FIFA turnuvası", "PUBG", "Rocket League", "Fortnite", "Minecraft", "Overwatch", "Dota", "Mobile Legends", "mobil oyun", "PlayStation konsol oyunu", "satranç", "Tekken", "GTA"],
        keys: ["sadece riot oyun", "fc turnuva", "fc oyna", "apex oyna", "apex turnuva", "dota turnuva", "minecraft turnuva", "cs2", "fifa", "ea fc", "pubg", "rocket league", "fortnite", "minecraft", "overwatch", "dota", "apex", "siege", "r6", "brawl stars", "clash royale", "mobil oyun", "konsol", "satranç", "başka oyun", "fortnite turnuva", "cs2 turnuva", "fifa turnuva", "pubg turnuva", "deadlock", "marvel rivals"],
        a: "Ana odağımız League of Legends, VALORANT ve TFT oyunlarıdır. Talep olması hâlinde CS2 takımı kurulması da değerlendirilmektedir. Diğer oyunlar için duyurulmuş bir turnuva bulunmamakla birlikte sesli kanalda ve WhatsApp topluluğunda oyun arkadaşı arayabilirsiniz.",
        links: ["sesli", "whatsapp"]
      },
      {
        q: ["Takım arkadaşı nasıl bulurum?", "takım kurmak istiyorum", "birlikte oynayacak arkadaş", "beraber oynayalım", "oynayacak kişi arıyorum", "duo arıyorum", "takım arıyorum", "5 kişi tamamlamak istiyorum", "premade bulmak", "ekip arkadaşı arıyorum oyun için", "birlikte oynayacak birileri", "oyun arkadaşı"],
        keys: ["takım kur", "takım arkadaş", "duo", "duo valorant", "duo lol", "oyun arkadaş", "takım arıyorum", "oynayacak kişi", "oynayacak kimse yok", "ranked atacak", "adc arıyorum", "support arıyorum", "jungle arıyorum", "beraber oyna", "birlikte oyna", "takım bul"],
        a: "WhatsApp topluluğunda oynadığınız oyunu, rolünüzü ve genellikle hangi saatlerde oynadığınızı paylaşabilir, sesli kanaldaki oyun lobilerine katılabilirsiniz. Bunun için üyelik gerekmez.",
        links: ["whatsapp", "sesli"]
      },
      {
        q: ["Kulübün resmi takımı var mı?", "valorant takımınız var mı", "lol takımınız var mı", "CS2 takımı kuracak mısınız", "seçmelere nasıl katılırım", "okulun valorant takımı", "takıma seçilmek", "espor takımınıza girmek istiyorum", "takımınıza katılmak", "okul takımına nasıl girerim", "takım seçmeleri ne zaman", "kulüp takımında oynamak istiyorum", "roster", "üniversite takımı", "espor takımı seçmesi", "kadroya girmek"],
        keys: ["cs2 takım", "lol takım", "valorant takım", "lol seçme", "valorant seçme", "cs2 seçme", "seçmeler", "üniversite takım", "üniversite lol takım", "üniversite valorant takım", "takım girmek", "kulüp takım", "okul takım", "resmi takım", "okul takım valorant", "okul takım lol", "resmi takım lol", "resmi takım valorant", "takım seçme", "roster", "kadro", "takım seçil", "espor takım gir"],
        a: "Kulübümüzün henüz resmi bir takımı yoktur; ancak kurulması planlanmaktadır. League of Legends ve VALORANT için takım ve seçme planımız bulunmaktadır; talep olması hâlinde CS2 takımı da kurulabilir. Tarihler netleştiğinde WhatsApp topluluğundan ve etkinlik takviminden duyurulacaktır.",
        links: ["whatsapp", "takvim"]
      },
      {
        q: ["Hazır takımımız var, kulübü temsil edebilir miyiz?", "takım olarak katılmak istiyoruz", "takımımızla turnuvaya girmek", "okulu temsil etmek istiyoruz", "üniversiteler arası turnuvaya katılmak istiyoruz"],
        keys: ["hazır takım", "temsil", "takımımız var"],
        a: "Takımınızın oynadığı oyunu, oyuncuların rollerini ve katılmak istediğiniz turnuvayı iletisim@esoguespor.org adresine iletebilirsiniz. Kulüp adına katılım için önceden ekibimizle görüşmeniz gerekmektedir.",
        links: ["eposta"]
      },
      {
        q: ["Oyun öğrenmek istiyorum, yardımcı olur musunuz?", "LoL nasıl oynanır", "valorant öğrenmek istiyorum", "nasıl daha iyi oynarım", "rank atlamak istiyorum", "eğitim veriyor musunuz", "koçluk var mı", "yeni başlayanlar için"],
        keys: ["oyun öğren", "lol öğren", "valorant öğren", "koçluk", "rank atla", "oyun eğitim"],
        a: "Duyurulmuş bir eğitim veya koçluk programımız bulunmamaktadır. WhatsApp topluluğunda oyuna yeni başladığınızı belirterek birlikte oynayabileceğiniz kişiler arayabilirsiniz.",
        links: ["whatsapp", "sesli"]
      },
      {
        q: ["LoL, VALORANT ve TFT ücretsiz mi?", "oyunlar paralı mı", "oyunu satın almam gerekiyor mu", "oyunları nereden indiririm"],
        keys: ["oyun ücret", "oyun satın al", "lol ücret", "valorant ücret", "tft ücret"],
        a: "Evet, üç oyun da ücretsizdir. Riot Games'in resmi sitesinden indirebilirsiniz; TFT mobil cihazlarda da oynanabilmektedir."
      },
      {
        q: ["Scrim veya antrenman yapılıyor mu?", "antrenman maçı", "scrim arıyoruz", "antrenman günleri"],
        keys: ["scrim", "antrenman"],
        a: "Duyurulmuş düzenli bir antrenman takvimi bulunmamaktadır. Takımınız için scrim arıyorsanız WhatsApp topluluğunda oyunu, seviyenizi ve uygun saatlerinizi paylaşabilirsiniz.",
        links: ["whatsapp", "sesli"]
      }
    ]
  },
  {
    topic: "Etkinlikler",
    items: [
      {
        live: "events",
        q: ["Yaklaşan etkinlik var mı?", "etkinlik", "etkinlikler", "turnuva", "planlanan etkinlikler", "önümüzdeki etkinlik", "turnuva ne zaman", "sıradaki etkinlik ne", "bu hafta etkinlik var mı", "etkinlik takvimi", "ilk etkinliğiniz ne zaman", "yakında turnuva var mı", "bu ay ne var", "bahar döneminde ne yapacaksınız", "etkinlikler ne zaman başlıyor", "bugün etkinlik var mı"],
        keys: ["ne zaman buluşma", "valorant turnuva ne zaman", "lol turnuva ne zaman", "tft turnuva ne zaman", "etkinlik var mı", "etkinlik ne zaman", "turnuva ne zaman", "turnuva olacak", "turnuva yapacak", "turnuva tarih", "etkinlik tarih", "yaklaşan etkinlik", "yeni turnuva", "yeni etkinlik", "takvim", "ilk etkinlik", "ilk turnuva", "turnuva var mı", "etkinlik", "turnuva", "bahar dönem", "etkinlik olacak"],
        a: "Takvimde şu anda yaklaşan bir etkinlik bulunmamaktadır. İlk kulüp etkinliklerimiz bahar döneminde planlanmaktadır; oyun ve tarih bilgisi henüz netleşmemiştir. Kesinleştiğinde etkinlik takviminde, WhatsApp topluluğunda ve Instagram hesabımızda duyurulacaktır.",
        links: ["takvim", "whatsapp", "instagram"]
      },
      {
        live: "past",
        q: ["Geçmiş etkinlikler neler?", "daha önce ne yaptınız", "eski turnuvalar", "biten etkinlikler", "şimdiye kadar hangi etkinlikler oldu", "geçen turnuva"],
        keys: ["geçmiş etkinlik", "geçmiş turnuva", "eski etkinlik", "eski turnuva", "daha önce etkinlik", "daha önce turnuva"],
        a: "Takvimde henüz geçmiş bir etkinlik bulunmamaktadır.",
        links: ["takvim"]
      },
      {
        q: ["LoL Kafe Kupası Elemesi'ni kim düzenledi?", "leo turnuvasının sonucu", "turnuva sonuçları", "kafe kupası", "19 aralık turnuvası", "20 aralık turnuvası", "MCY turnuvası", "LEO turnuvası", "internet kafe elemesi", "turnuvanın sonucu ne oldu", "elemeyi kim kazandı"],
        keys: ["mcy turnuva kim kazan", "leo turnuva kim kazan", "kafe kupası", "turnuva sonuç", "turnuva kim kazan", "eleme", "mcy turnuva", "leo turnuva", "19 aralık", "20 aralık"],
        a: "19 Aralık'ta MCY E-Spor'da ve 20 Aralık'ta LEO Game Center'da yapılan elemeler optimi.gg tarafından düzenlenmiştir; kulübümüz etkinliği topluluğuna duyurmuştur. Sonuçlar tarafımızca yayınlanmamaktadır. Ayrıntılar için optimi.gg üzerindeki etkinlik sayfalarını inceleyebilirsiniz.",
        links: ["takvim", "optimi"]
      },
      {
        q: ["optimi.gg nedir?", "optimi kim", "optimi ile ilişkiniz ne"],
        keys: ["optimi"],
        a: "optimi.gg, Eskişehir LoL Kafe Kupası Elemelerini düzenleyen turnuva platformudur. Kulübümüzden ayrı bir kuruluştur; düzenlediği elemeler topluluğumuza duyurulmuştur.",
        links: ["optimi"]
      },
      {
        q: ["Etkinliklere nasıl kayıt olurum?", "turnuvaya nasıl katılırım", "turnuva kaydı", "etkinliğe katılmak istiyorum", "turnuvaya başvuru", "turnuva kayıt linki nerede"],
        keys: ["turnuva kayıt", "etkinlik kayıt", "turnuva katıl", "etkinlik katıl", "turnuva nasıl katıl", "turnuva başvur", "turnuva kayıt nasıl"],
        a: "Kayıt gerektiren etkinliklerin bağlantısı, takvimdeki etkinlik kartına eklenir. Kayıtlar açıldığında WhatsApp topluluğundan da duyurulur.",
        links: ["takvim", "whatsapp"]
      },
      {
        q: ["Etkinlikler ücretli mi?", "etkinliğe giriş ücretli mi", "etkinliğe katılım ücretli mi", "turnuvaya katılım ücreti var mı", "giriş ücreti", "bilet var mı", "etkinliğe para veriyor muyuz"],
        keys: ["etkinlik ücret", "turnuva ücret", "turnuva para", "etkinlik para", "bilet", "giriş ücret", "turnuva katılım ücret"],
        a: "Kulübümüzün düzenlediği topluluk etkinliklerine katılım ücretsizdir. Başka kurumların düzenlediği etkinliklerde koşulları düzenleyen kurum belirler; düzenleyenin adı duyuruda belirtilir.",
        links: ["takvim"]
      },
      {
        q: ["Etkinliğe katılmak için üye olmam şart mı?", "üye olmadan turnuvaya katılabilir miyim", "üye değilim etkinliğe gelebilir miyim", "arkadaşımı getirebilir miyim", "etkinliğe misafir getirmek"],
        keys: ["üye olmadan etkinlik", "üye olmadan turnuva", "üye değilim etkinlik", "üye değilim turnuva", "üye değil turnuva katıl", "arkadaşımı getir", "misafir"],
        a: "Bu durum etkinliğe göre değişir. Bazı etkinliklerimize ESOGÜ dışından da katılım mümkün olacaktır; katılım koşulları her etkinliğin duyurusunda belirtilir. Topluluk sohbetleri için üyelik gerekmez.",
        links: ["takvim", "uye"]
      },
      {
        q: ["Turnuvada ödül var mı?", "ödül ne", "ödül havuzu", "kazanan ne alıyor", "para ödülü", "RP ödülü"],
        keys: ["ödül", "turnuva ödül", "turnuva ne kazan", "turnuva kazanan ne"],
        a: "Ödüller turnuvaya göre değişir ve ilgili turnuvanın duyurusunda belirtilir. Şu anda duyurulmuş bir kulüp turnuvası veya ödül bulunmamaktadır.",
        links: ["takvim"]
      },
      {
        q: ["Turnuva kuralları ve formatı ne?", "turnuva nasıl oynanıyor", "kurallar nerede", "kaç kişilik takım", "BO3 mü", "yedek oyuncu", "turnuva formatı", "turnuvada rank sınırı var mı"],
        keys: ["turnuva kural", "turnuva format", "turnuva kaç kişi", "turnuva kaça kaç", "yedek oyuncu", "turnuva nasıl oyna"],
        a: "Format, takım büyüklüğü ve kurallar turnuvaya göre değişir; kayıtlar açıldığında duyuruda paylaşılır. Şu anda kuralları yayınlanmış bir kulüp turnuvası bulunmamaktadır.",
        links: ["takvim"]
      },
      {
        q: ["Takımım yok, turnuvaya katılabilir miyim?", "turnuvaya tek başıma katılmak", "turnuva için takım bulmak", "bireysel katılım"],
        keys: ["takım yok turnuva", "tek başıma turnuva", "bireysel katıl"],
        a: "TFT bireysel olarak oynanmaktadır. Takım oyunları için WhatsApp topluluğunda rolünüzü belirterek takım arayabilirsiniz. Bireysel kayıt alınıp alınmadığı ilgili turnuvanın duyurusunda belirtilir.",
        links: ["whatsapp", "takvim"]
      },
      {
        q: ["Turnuvalar çevrimiçi mi yüz yüze mi?", "online mı olacak", "turnuva nerede yapılıyor", "etkinlikler nerede", "kampüste mi", "LAN turnuvası"],
        keys: ["turnuva online", "etkinlik online", "turnuva nerede", "etkinlik nerede", "yüz yüze", "lan turnuva", "turnuva çevrimiçi"],
        a: "Hem çevrimiçi turnuvalar hem de kampüste veya şehirde yüz yüze buluşmalar planlanmaktadır. Her etkinliğin yeri takvimdeki etkinlik kartında belirtilir.",
        links: ["takvim"]
      },
      {
        q: ["İzleme partisi olacak mı?", "beraber maç izleyecek miyiz", "watchparty", "maç izleme etkinliği", "Worlds izleme", "VCT izleme", "birlikte maç izlemek"],
        keys: ["watchparty", "izleme", "maç izle", "maç izle beraber", "worlds", "vct"],
        a: "İzleme partileri planlanmaktadır; ancak duyurulmuş bir tarih henüz yoktur. Tarih netleştiğinde etkinlik takviminde ve WhatsApp topluluğunda paylaşılacaktır.",
        links: ["takvim", "whatsapp"]
      },
      {
        q: ["Söyleşi veya kariyer etkinliği olacak mı?", "konuk gelecek mi", "seminer", "oyun sektöründe kariyer", "workshop atölye", "oyun geliştirme etkinliği"],
        keys: ["söyleşi", "konuk", "seminer", "kariyer", "workshop", "atölye"],
        a: "Oyun geliştirme, yayıncılık ve e-spor alanında çalışan konuklarla söyleşiler düzenlemeyi hedefliyoruz. Duyurulmuş bir konuk veya tarih henüz bulunmamaktadır. Konuk önerilerinizi bize iletebilirsiniz.",
        links: ["takvim", "eposta"]
      },
      {
        q: ["Etkinliklerden nasıl haberdar olurum?", "Turnuva ve topluluk etkinliklerinden nasıl haberdar olabilirim?", "etkinlik olunca haberim olsun", "duyuruları nereden takip ederim", "bildirim almak istiyorum", "haberleri nerede paylaşıyorsunuz", "etkinliği kaçırmak istemiyorum"],
        keys: ["haberdar", "haberim ol", "bildirim", "duyuru takip", "etkinlik haber", "duyuru nereden"],
        a: "Duyurulara en hızlı WhatsApp topluluğumuzdan ulaşabilirsiniz. Etkinlikler Instagram hesabımızda ve sitemizdeki takvimde de paylaşılır. Üye formunda duyuru iznini işaretlerseniz e-posta ile de bilgilendirilirsiniz.",
        links: ["whatsapp", "instagram", "takvim"]
      },
      {
        q: ["Etkinlik önerim var, kime söyleyeyim?", "öneri", "şu etkinliği yapın", "turnuva önerisi", "fikrim var", "öneride bulunmak istiyorum", "neden etkinlik yapmıyorsunuz"],
        keys: ["önerim var", "etkinlik öneri", "turnuva öneri", "fikrim var"],
        a: "Önerinizi iletisim@esoguespor.org adresine veya WhatsApp topluluğuna iletebilirsiniz. Oyunu, tahmini katılımcı sayısını ve etkinliğin çevrimiçi mi yüz yüze mi olacağını belirtmeniz değerlendirmemizi kolaylaştırır.",
        links: ["eposta", "whatsapp"]
      },
      {
        q: ["Etkinlik fotoğrafları nerede?", "fotoğraf galerisi", "etkinlikten fotoğraflar", "videolar nerede"],
        keys: ["etkinlik fotoğraf", "galeri"],
        a: "Kulübümüz yeni kurulduğu için yayınlanmış bir etkinlik fotoğrafı bulunmamaktadır. Etkinliklerin ardından Instagram hesabımızı inceleyebilirsiniz. Kişilerin tanınabildiği fotoğraflar yalnızca ilgili kişilerin izniyle paylaşılır.",
        links: ["instagram"]
      },
      {
        live: "announcements",
        q: ["Güncel duyurular neler?", "son duyuru", "yeni haber var mı", "duyurular", "son gelişmeler"],
        keys: ["duyuru", "son duyuru", "güncel haber", "yeni haber"],
        a: "Şu anda yayında bir duyuru bulunmamaktadır. Yeni gelişmeleri WhatsApp topluluğumuzdan takip edebilirsiniz.",
        links: ["duyurular", "whatsapp"]
      }
    ]
  },
  {
    topic: "Player Pass",
    items: [
      {
        q: ["Player Pass nedir?", "kart", "kartım", "player pass ne işe yarıyor", "dijital kart nedir", "üye kartı nedir", "player pass ne işe yarar", "indirim kartı nedir", "kulüp kartı", "kartla ne yapabilirim"],
        keys: ["pass nedir", "pass ne", "pass ne işe yara", "üye kart nedir", "üye kartı ne işe yara", "dijital kart", "indirim kartı nedir", "pass"],
        a: "Player Pass, telefonunuzdan açabileceğiniz QR doğrulamalı dijital üye kartıdır. Anlaşmalı işletmelerde ödemeden önce göstererek {passIsletme} işletmede {oran} indirimden yararlanabilirsiniz. Kulüp etkinliklerinde üyeliğin doğrulanması için de kullanılır.",
        links: ["uye", "pass", "isletmeler"]
      },
      {
        q: ["Player Pass nasıl alırım?", "Player Pass nedir, nasıl alırım?", "player pass için nereye başvuruyorum", "player pass istiyorum", "indirim kartına sahip olmak", "kart nasıl alınır", "player pass nasıl alınır", "kartı nasıl alabilirim", "üye kartı almak istiyorum", "indirim kartını nereden alırım", "kart çıkarmak", "kart başvurusu"],
        keys: ["pass başvur", "pass istiyorum", "indirim kart sahip", "pass nasıl al", "kart nasıl al", "pass almak", "üye kart al", "indirim kart al", "kart çıkart", "pass nereden al", "kart nereden al", "indirim kart nasıl al"],
        a: "Üye kaydı formunu doldurmanız yeterlidir. Kaydınız kulüp ekibi tarafından onaylandığında kart bağlantınız, üye kodunuz ve 6 haneli PIN'iniz tek bir e-postayla gönderilir. Player Pass ücretsizdir ve ESOGÜ öğrencilerine özeldir.",
        links: ["uye"]
      },
      {
        q: ["Kartım ne zaman gelir?", "kartım ne zaman gelecek", "kartım gelmedi", "player pass gelmedi", "kart e-postası gelmedi", "mail gelmedi", "kartım hâlâ yok", "onaylandım ama kart yok", "kart maili spam"],
        keys: ["pass eposta", "kart eposta düşmedi", "pass eposta ulaşmadı", "kart gelmedi", "kart ne zaman gel", "eposta gelmedi", "pass gelmedi", "kart eposta", "kart eposta ne zaman", "kart eposta gelmedi"],
        a: "Kartınız, kaydınız onaylandığında pass@esoguespor.org adresinden otomatik olarak gönderilir. Ulaşmadıysa spam ve tanıtımlar klasörlerinizi kontrol etmenizi rica ederiz. E-postayı bulamazsanız ad soyadınızla iletisim@esoguespor.org adresine yazabilirsiniz; kart e-postanız yeniden gönderilebilir.",
        links: ["eposta"]
      },
      {
        q: ["Kartımı nasıl açarım?", "player pass girişi nerede", "karta nasıl giriyorum", "kartımı nereden açacağım", "karta nasıl girerim", "player pass nasıl kullanılır", "karta nasıl giriş yaparım", "kartıma nereden bakarım", "player pass giriş", "kart nerede"],
        keys: ["kart nasıl ulaşırım", "pass kart nasıl aç", "pass nasıl giriş", "kart nasıl aç", "kart giriş", "pass giriş", "kart ulaş", "kart nerede aç", "pass nasıl gir", "kart nasıl ulaş", "pass nasıl kullan"],
        a: "E-postanızdaki kart bağlantısını telefonunuzda bir kez açmanız yeterlidir. Kart o cihaza kaydedilir ve sonrasında esoguespor.org/pass adresinden doğrudan açılır. Dilerseniz aynı sayfada üye kodunuz ve 6 haneli PIN'inizle de giriş yapabilirsiniz.",
        links: ["pass"]
      },
      {
        q: ["İndirimi nasıl kullanırım?", "işletmede ne göstermem lazım", "kasada nasıl göstereceğim", "kasada ne yapmalıyım", "kartı ne zaman göstermeliyim", "indirim nasıl alınıyor", "kartı nasıl okutuyorum", "indirimden nasıl yararlanırım"],
        keys: ["indirim almak kart göster", "indirim kart nasıl göster", "indirim nasıl kullan", "indirim nasıl al", "indirim almak ne yap", "kasa göster", "kart nasıl göster", "kart göster", "indirim yararlan"],
        a: "Ödemeden önce Player Pass kartınızı açarak görevliye göstermeniz yeterlidir. Görevli dilerse QR kodu telefonunun kamerasıyla okutarak kartın aktif olduğunu doğrulayabilir. Online markalarda ise indirim kodu kullanılır.",
        links: ["pass", "isletmeler"]
      },
      {
        q: ["Üye kodum nedir, nerede yazar?", "üye kodu", "üye kodumu nereden bulurum", "üye kodumu bilmiyorum", "üye kodumu unuttum", "ESOGU-001", "üye numaram ne", "kodum nerede"],
        keys: ["üye kod", "üye kod nerede", "üye kod unut"],
        a: "Üye kodu, ESOGU-001 biçiminde ve size özel bir koddur. Kartınızın üzerinde ve pass@esoguespor.org adresinden gönderilen e-postada yer alır. Bulamazsanız ad soyadınızla iletisim@esoguespor.org adresine yazabilirsiniz.",
        links: ["eposta"]
      },
      {
        q: ["PIN'imi unuttum, ne yapmalıyım?", "pin kodumu hatırlamıyorum", "pinimi kaybettim", "şifremi unuttum", "pin nerede", "pin değiştirmek istiyorum", "6 haneli kod nedir", "parolamı bilmiyorum"],
        keys: ["pin", "pin unut", "pin kaybet", "pin bilmiyorum", "pin hatırlamıyorum", "pin değiştir", "pin sıfırla", "pin bulamıyorum"],
        a: "6 haneli PIN'iniz kart e-postanızda yer alır. E-postadaki kart bağlantısıyla PIN girmeden de kartınızı açabilirsiniz. E-postayı bulamıyorsanız veya PIN'inizin yenilenmesini istiyorsanız iletisim@esoguespor.org adresine yazabilirsiniz. PIN'inizi bu sohbet dâhil hiçbir yerde paylaşmamanızı önemle rica ederiz.",
        links: ["eposta", "pass"]
      },
      {
        q: ["Üye kodu veya PIN hatalı uyarısı alıyorum", "Üye kodu veya PIN hatalı diyor", "kodu giriyorum olmuyor", "giriş yapamıyorum", "giriş başarısız", "karta giremiyorum", "pin kabul etmiyor", "kart bulunamadı hatası", "player pass açılmıyor", "kartım açılmıyor"],
        keys: ["pin hatalı", "pin yanlış", "kod hatalı", "giriş yapamıyorum", "kart giremiyorum", "pass açılmıyor", "kart açılmıyor", "kart bulunamadı", "giriş başarısız", "pass giriş yapamıyorum", "pin kabul etmiyor"],
        a: "Öncelikle kodu ESOGU-001 biçiminde, PIN'i 6 rakam olarak girdiğinizi kontrol ediniz. Sorun devam ederse e-postanızdaki kart bağlantısını kullanabilirsiniz; bağlantı kod ve PIN istemez. Onaylanmamış kayıtların kartı açılmaz. Sorun sürerse PIN'iniz görünmeyecek şekilde bir ekran görüntüsüyle bize yazabilirsiniz.",
        links: ["pass", "eposta"]
      },
      {
        q: ["Çok fazla deneme uyarısı alıyorum", "Çok fazla deneme yaptın diyor", "çok fazla deneme", "hesabım kilitlendi", "deneme sınırı", "kaç kere yanlış girebilirim", "ne kadar beklemeliyim"],
        keys: ["fazla deneme", "deneme sınır"],
        a: "Güvenlik nedeniyle hatalı deneme sayısı sınırlıdır. Bir süre bekledikten sonra yeniden deneyebilir veya e-postanızdaki kart bağlantısını kullanabilirsiniz. PIN'inizi hatırlamıyorsanız iletisim@esoguespor.org adresine yazabilirsiniz.",
        links: ["pass"]
      },
      {
        q: ["Telefonumu kaybettim, kartım ne olacak?", "kart linkimi yanlışlıkla attım", "kart bağlantım başkasında", "telefonum çalındı", "kart linkim başkasının eline geçti", "kart bağlantımı yanlışlıkla paylaştım", "kartımı başkası kullanıyor", "kart linkini iptal et"],
        keys: ["telefon kaybet", "telefon kayboldu", "telefon çal", "kart link paylaştım", "kart link attım", "telefon kayboldu kart"],
        a: "En kısa sürede ad soyadınızla iletisim@esoguespor.org adresine yazmanızı rica ederiz. PIN'iniz, kart bağlantınız ve QR kodunuz yenilenir; eski bilgiler geçersiz olur ve yeni bilgiler e-posta adresinize gönderilir.",
        links: ["eposta"]
      },
      {
        q: ["Yeni telefonuma kartı nasıl aktarırım?", "yeni telefon aldım", "kartı başka telefonda açabilir miyim", "telefon değiştirdim", "kartı başka cihazda açmak", "iki telefonda kullanabilir miyim", "bilgisayardan açılır mı", "tablette açmak"],
        keys: ["telefon değiş", "yeni telefon", "başka telefon", "başka cihaz", "yeni telefon kart", "başka telefon kart", "kart bilgisayardan"],
        a: "E-postanızdaki kart bağlantısını yeni cihazınızda açabilir veya esoguespor.org/pass adresinde üye kodunuz ve PIN'inizle giriş yapabilirsiniz. Kart birden fazla cihazda açılabilir; kullanmadığınız cihazda \"Çıkış Yap / Farklı Kart\" düğmesiyle çıkış yapmanızı öneririz.",
        links: ["pass"]
      },
      {
        q: ["Karttan nasıl çıkış yaparım?", "kartı bu cihazdan silmek", "player pass çıkış", "başkasının telefonunda açtım", "farklı kartla girmek"],
        keys: ["kart çıkış", "pass çıkış", "kart telefondan sil", "farklı kart"],
        a: "Kartın altındaki \"Çıkış Yap / Farklı Kart\" düğmesine dokunup işlemi onaylamanız yeterlidir. Kart yalnızca o cihazdan kaldırılır; üyeliğiniz devam eder.",
        links: ["pass"]
      },
      {
        q: ["Player Pass uygulaması var mı?", "app store'da var mı", "google play'den indir", "uygulama indirmem gerekiyor mu", "ana ekrana eklemek", "android iphone uygulaması"],
        keys: ["uygulama var", "uygulama indir", "app store", "play store", "google play", "ana ekran", "telefon uygulama indir"],
        a: "İndirilmesi gereken bir uygulama yoktur; kart tarayıcıda açılır. Hızlı erişim için kartınız açıkken tarayıcı menüsünden \"Ana ekrana ekle\" seçeneğini kullanabilirsiniz.",
        links: ["pass"]
      },
      {
        q: ["Kart Apple Wallet veya Google Cüzdan'a eklenir mi?", "apple wallet", "google wallet", "cüzdana ekleme"],
        keys: ["wallet", "cüzdan"],
        a: "Hayır, şu anda böyle bir özellik bulunmamaktadır. Kartınızı tarayıcıdan açabilir, dilerseniz sayfayı telefonunuzun ana ekranına ekleyebilirsiniz.",
        links: ["pass"]
      },
      {
        q: ["İnternet olmadan kart açılır mı?", "çevrimdışı kullanım", "internetim yok kasada", "offline çalışır mı"],
        keys: ["internet yok kart", "internet olmadan", "çevrimdışı", "offline"],
        a: "Hayır. Kartın güncel durumu sunucudan doğrulandığı için internet bağlantısı gereklidir. İşletmeye girmeden önce kartınızı açarak bağlantınızı kontrol etmenizi öneririz.",
        links: ["pass"]
      },
      {
        q: ["Ekran görüntüsü geçerli mi?", "kartın fotosunu göstersem", "kartın ss'ini göstersem olur mu", "screenshot", "kartın fotoğrafı yeter mi"],
        keys: ["kart foto göster", "ekran görüntüsü", "kart ekran görüntüsü"],
        a: "Hayır, kartın canlı olarak açılıp gösterilmesi gerekir. Canlı kartta saat ilerler; ekran görüntüsünde sabit kaldığı için işletme aradaki farkı görebilir.",
        links: ["pass"]
      },
      {
        q: ["Kartımı arkadaşım kullanabilir mi?", "başkasının kartını kullanmak", "kardeşim benim kartımla", "kartı başkasına vermek", "arkadaşımın kartıyla indirim", "kartı paylaşabilir miyim", "sevgilim kullanabilir mi"],
        keys: ["kardeşim kart indirim al", "başkasının kart kullan", "kardeş kart indirim", "başkası kart indirim", "arkadaş kart", "başkasının kart", "kart arkadaş kullan", "kart başkası kullan", "kardeş kart", "arkadaş kart indirim", "kart ortak kullan"],
        a: "Hayır, kart kişiye özeldir. İşletme, karttaki ad soyadı ve öğrenci numarasının son 4 hanesini öğrenci kimliğiyle karşılaştırabilir. ESOGÜ öğrencisi olan arkadaşınız kendi kartını ücretsiz olarak alabilir.",
        links: ["uye"]
      },
      {
        q: ["Öğrenci kimliğim yanımda olmalı mı?", "öğrenci kimliği göstermem gerekiyor mu", "kimlik soruyorlar mı", "öğrenci kartı gerekli mi", "işletme kimlik istedi"],
        keys: ["öğrenci kimlik", "kimlik sor", "kimlik göster"],
        a: "Yanınızda bulundurmanızı öneririz. İşletme, indirimden önce karttaki ad soyadı ve öğrenci numarasının son 4 hanesini öğrenci kimliğinizle karşılaştırabilir."
      },
      {
        q: ["Üye Kartı ile Ekip Kartı farkı ne?", "ekip kartı nedir", "kart türleri", "hangi kart daha iyi", "ekip kartında indirim daha mı fazla"],
        keys: ["ekip kart", "üye kart ekip kart fark"],
        a: "Üye Kartı kayıtlı tüm üyelere, Ekip Kartı ise kulüpte görev alanlara verilir. Anlaşmalı işletmelerdeki indirimler her iki kartta da aynıdır; aktif kartınızı göstermeniz yeterlidir.",
        links: ["isletmeler"]
      },
      {
        q: ["QR kod ne işe yarıyor?", "qr kodu okutunca ne görünüyor", "işletme hangi bilgilerimi görüyor", "qr nasıl çalışıyor", "QR okutulunca ne oluyor"],
        keys: ["qr", "qr okut", "qr ne"],
        a: "QR kod, kartın o anda aktif olduğunu doğrulayan sayfayı açar. İşletme yalnızca ad soyadınızı, statünüzü, döneminizi, kartın aktif olup olmadığını ve öğrenci numaranızın son 4 hanesini görür.",
        links: ["kvkk"]
      },
      {
        q: ["Kartım neden pasif görünüyor?", "pasif kart", "geçersiz kart yazıyor", "kartım iptal mi oldu", "kartım çalışmıyor pasif"],
        keys: ["pasif", "kart pasif", "kart aktif değil", "kart geçersiz"],
        a: "Kaydınız henüz onaylanmamış, döneminiz sona ermiş veya üyeliğiniz sonlandırılmış olabilir. Bir yanlışlık olduğunu düşünüyorsanız üye kodunuzla birlikte iletisim@esoguespor.org adresine yazabilirsiniz.",
        links: ["eposta"]
      },
      {
        q: ["İşletme indirimi uygulamadı, ne yapmalıyım?", "gittiğim yer kartı tanımadı", "kartı kabul etmediler", "indirim yapmadılar", "işletme kartı tanımıyor", "görevli bilmiyor kartı", "işletmeyi şikayet etmek"],
        keys: ["işletme indirim yapmadı", "kafe indirim kabul etmedi", "indirim kabul etmedi", "indirim yapmadı", "indirim uygulamadı", "indirim vermedi", "kart kabul etmedi", "indirim reddetti", "kart tanımadı", "indirim yapmayı reddet", "kart göster indirim yapmadı"],
        a: "Öncelikle görevliden karttaki QR kodu okutmasını isteyebilir ve sitemizdeki işletme sayfasını gösterebilirsiniz. İndirim yine uygulanmazsa işletmenin adını, tarihi ve yaşanan durumu iletisim@esoguespor.org adresine iletmenizi rica ederiz; kulübümüz işletmeyle görüşecektir.",
        links: ["isletmeler", "eposta"]
      },
      {
        q: ["İndirimi kaç kez kullanabilirim?", "kullanım sınırı var mı", "her gün kullanabilir miyim", "başka kampanyalarla birleşir mi", "indirim tek seferlik mi", "öğrenci menüsünde geçerli mi"],
        keys: ["indirim kaç kez", "indirim kaç kere", "indirim kaç defa", "indirim her gün", "indirim sınır", "kampanya birleş"],
        a: "Sitemizde belirtilen bir kullanım sınırı bulunmamaktadır. İndirimin başka kampanyalarla birleşip birleşmediğini ve hangi ürünlerde geçerli olduğunu işletme belirler; ödemeden önce işletmeye danışmanızı öneririz.",
        links: ["isletmeler"]
      },
      {
        q: ["Arkadaş grubumun hesabına da indirim uygulanır mı?", "tüm masaya indirim", "ortak hesapta indirim", "kaç kişiye geçerli"],
        keys: ["masa indirim", "ortak hesap indirim", "grup hesap indirim"],
        a: "Kart kişiye özeldir. Ortak hesapta indirimin nasıl uygulanacağına işletme karar verir; siparişten önce danışmanızı öneririz. ESOGÜ öğrencisi olan her arkadaşınız kendi kartını alabilir.",
        links: ["uye"]
      },
      {
        q: ["Plastik kart veriyor musunuz?", "fiziksel kart var mı", "basılı kart", "kartı elden teslim"],
        keys: ["plastik kart", "fiziksel kart", "basılı kart"],
        a: "Hayır, Player Pass yalnızca dijital olarak sunulmaktadır; kartınızı telefonunuzdan açmanız yeterlidir.",
        links: ["pass"]
      },
      {
        q: ["Doğrulama servisi hatası alıyorum", "doğrulama servisine ulaşılamıyor", "player pass bakımda", "sunucu hatası", "site hata veriyor kartta"],
        keys: ["doğrulama servis", "sunucu hata", "doğrulama hata"],
        a: "Bu hata genellikle geçicidir. İnternet bağlantınızı kontrol edip birkaç dakika sonra yeniden deneyebilirsiniz. Sorun devam ederse saati ve ekrandaki mesajı iletisim@esoguespor.org adresine iletmenizi rica ederiz.",
        links: ["pass", "eposta"]
      }
    ]
  },
  {
    topic: "İndirimler",
    items: [
      {
        live: "partners",
        q: ["Anlaşmalı işletmeler hangileri?", "kampanya", "sponsorlar", "hangi sponsorlar var", "anlaşmalı işletmeler", "anlaşmalı işletme", "işletmeler", "bu kart nerede işe yarıyor", "anlaştığınız yerler", "indirimli yerler", "öğrenciye indirim yapan yerler", "anlaşmalı yerler nereler", "indirimler", "anlaşmalı işletmeler & indirimler", "tüm anlaşmalı işletmeler", "nerelerde indirim var", "indirim listesi", "hangi mekanlar anlaşmalı", "indirimler neler", "sponsorlarınız kimler", "kart nerelerde geçiyor", "öğrenci indirimi nerede var", "partnerleriniz"],
        keys: ["işletme geçerli", "hangi işletme geçerli", "kart hangi işletme", "anlaşmalı", "indirim", "indirim liste", "kart nerede geç", "kart nerede kullan", "hangi işletme", "anlaşmalı işletme", "indirim yerler", "indirim hangi yer", "partner", "sponsorlarınız"],
        a: "Anlaşmalı işletme listemiz güncellenmektedir.",
        links: ["isletmeler"]
      },
      {
        live: "best",
        q: ["En yüksek indirim nerede?", "en çok indirim nerede", "en iyi indirim", "en çok indirim yapan yer", "en büyük indirim hangisi"],
        keys: ["fazla indirim", "en fazla indirim işletme", "yüksek indirim", "en çok indirim", "en iyi indirim"],
        a: "Güncel indirimleri İşletmeler sayfasında inceleyebilirsiniz.",
        links: ["isletmeler"]
      },
      {
        live: "codes",
        q: ["İndirim kodu var mı?", "oyuncu faresi", "kulaklık indirimi", "mouse almak istiyorum indirim", "oyuncu ekipmanı nereden alınır", "promosyon kodu", "kupon kodu", "online indirim", "internetten alışveriş indirimi", "ekipman indirimi var mı", "mouse klavye kulaklık indirimi", "indirim kodunu nasıl kullanırım"],
        keys: ["indirim kod", "promosyon kod", "kupon", "mouse", "klavye", "kulaklık", "mousepad", "fare indirim", "ekipman", "ekipman indirim"],
        a: "Şu anda yayında bir indirim kodu bulunmamaktadır.",
        links: ["isletmeler"]
      },
      {
        live: "category:İnternet Kafe",
        q: ["İnternet kafe indirimi var mı?", "hangi internet kafelerle anlaştınız", "nerede oyun oynayabilirim", "bilgisayarlı oyun salonu", "gaming center", "internet kafe öner", "saat ücreti indirimi", "anlaşmalı internet kafeler"],
        keys: ["internet kafe", "internet kafe indirim", "oyun salonu", "anlaşmalı internet kafe"],
        a: "Şu anda anlaşmalı bir internet kafe bulunmamaktadır.",
        links: ["isletmeler"]
      },
      {
        live: "category:Yeme & İçme",
        q: ["Yemek indirimi var mı?", "acıktım nereye gideyim", "tavuk burger indirimi", "yemek yiyebileceğim yer", "tatlı yiyebileceğim yer", "nerede yemek yiyebilirim", "yeme içme indirimleri", "hamburger tavuk pizza indirimi", "restoran indirimi", "karnım aç", "tatlı nerede yenir"],
        keys: ["burger indirim", "tavuk indirim", "acıktım", "yemek", "yemek indirim", "yemek anlaşmalı", "restoran", "tatlı", "waffle", "pizza", "yemek yer indirim", "karnım aç"],
        a: "Şu anda yeme içme alanında anlaşmalı bir işletme bulunmamaktadır.",
        links: ["isletmeler"]
      },
      {
        live: "category:Kafe",
        q: ["Kafe indirimi var mı?", "kahve nerede içilir", "ders çalışacak kafe", "kutu oyunu nerede oynanır", "anlaşmalı kafeler", "kahve indirimi"],
        keys: ["kahve anlaşmalı yer", "kafe anlaşmalı yer", "kahve", "kafe", "kafe indirim", "kutu oyunu", "kafe anlaşmalı", "kahve indirim", "ders çalışacak kafe"],
        a: "Şu anda anlaşmalı bir kafe bulunmamaktadır.",
        links: ["isletmeler"]
      },
      {
        live: "partner:leo-game-center",
        q: ["Kampüse en yakın internet kafe hangisi?", "okula yakın internet kafe", "ESOGÜ yakınında oyun salonu", "Meşelik yakınında internet kafe", "kampüse yakın yer"],
        keys: ["yakın internet kafe", "kampüs internet kafe", "okul yakın kafe"],
        a: "Anlaşmalı işletmelerin konumlarını İşletmeler sayfasındaki harita bağlantılarından inceleyebilirsiniz.",
        links: ["isletmeler"]
      },
      {
        q: ["Kartım olmadan indirim alabilir miyim?", "kartım yok indirim alabilir miyim", "üye olmadan indirim", "player pass olmadan", "sadece öğrenci kimliğiyle indirim"],
        keys: ["kart olmadan indirim", "üye olmadan indirim", "kart yok indirim", "üye değilim indirim", "pass olmadan"],
        a: "Anlaşmalı fiziksel işletmelerde aktif bir Player Pass kartı gereklidir. Wraith Esports indirimi ise kartla değil, ogu.edu.tr uzantılı öğrenci e-postanızla kayıt olup indirim kodunu girerek kullanılır.",
        links: ["uye", "isletmeler"]
      },
      {
        q: ["Yeni işletmeler eklenecek mi?", "başka işletmelerle anlaşacak mısınız", "şu işletmeyle de anlaşın", "işletme önermek istiyorum", "yeni indirimler gelecek mi", "daha fazla mekan"],
        keys: ["yeni işletme", "başka işletme anlaş", "işletme öner", "yeni indirim", "yeni işletme ekle"],
        a: "Evet, anlaşmalı işletme sayısını artırmayı hedefliyoruz. Yeni anlaşmalar İşletmeler sayfasına eklenir ve topluluk kanallarımızda duyurulur. Önermek istediğiniz işletmelerin adını bize iletebilirsiniz.",
        links: ["isletmeler", "eposta"]
      },
      {
        q: ["ogu.edu.tr e-postam yok, ne yapabilirim?", "öğrenci mailimi nasıl alırım", "öğrenci e-postası nedir", "okul maili", "ogu mail"],
        keys: ["öğrenci eposta", "ogu eposta", "esogü eposta yok", "okul eposta"],
        a: "Öğrenci e-posta adresi üniversite tarafından verilir; hesap açma ve şifre işlemleri için üniversitenin bilgi işlem birimine başvurmanız gerekir. Bu adres yalnızca Wraith Esports indirimi için gereklidir. Kulüp üyeliğine dilediğiniz e-posta adresiyle kaydolabilirsiniz.",
        links: ["uye"]
      }
    ]
  },
  {
    topic: "Sponsorluk",
    items: [
      {
        live: "sponsorship",
        q: ["Sponsorluk ve iş birliği nasıl yapılır?", "işletmem var anlaşma yapalım", "kafemizi listeye ekler misiniz", "işletmemizi eklemek istiyoruz", "sponsorluk", "sponsorluk görüşmesi", "kafem var anlaşmak istiyorum", "dükkanım var", "sizinle anlaşmak istiyorum", "sponsor olmak istiyorum", "sponsorluk & iş birliği", "işletmemle anlaşmak istiyorum", "markamız için iş birliği", "reklam vermek istiyoruz", "anlaşmalı işletme olmak istiyorum", "partner olmak istiyoruz", "işletme sahibiyim", "sizinle çalışmak istiyoruz firma"],
        keys: ["kafemizi ekle", "işletmemizi ekle", "restoran anlaşmalı olmak", "anlaşmalı olmak istiyorum", "sponsor", "sponsor olmak", "iş birliği", "reklam ver", "işletmem var", "işletmem indirim anlaşma", "firmayız", "firmamız", "işletmem anlaş", "kafem var", "restoranım var", "sizinle anlaş", "sponsor nasıl", "sponsor görüş", "firma sponsor olmak"],
        a: "",
        links: []
      },
      {
        q: ["Hangi iş birliği modelleri var?", "sponsorluk paketleri", "sponsorluk seçenekleri", "iş birliği türleri"],
        keys: ["sponsor paket", "iş birliği model", "sponsor seçenek"],
        a: "Üç model sunulmaktadır: Player Pass üyelerine indirim tanımlayan anlaşmalı işletme, turnuva ve etkinliklere ödül veya mekân desteği veren etkinlik partneri ve öğrencilere indirim kodu sağlayan online marka partneri. Bu modeller birlikte de uygulanabilir.",
        links: ["isbirligi", "dosya"]
      },
      {
        q: ["Anlaşmalı işletme olmak ücretli mi?", "sponsorluk ücreti", "işletmeden ücret alıyor musunuz", "sponsorluk bedeli ne kadar", "işletmeden para alıyor musunuz", "sponsorluk fiyatı", "sözleşme süresi", "taahhüt var mı"],
        keys: ["sponsor ücret", "iş birliği ücret", "işletme ücret", "anlaşmalı olmak ücret", "sponsor kaç para"],
        a: "Sabit bir ücret tarifesi veya zorunlu bir taahhüt bulunmamaktadır. Kapsam ve süre karşılıklı görüşmeyle belirlenir; indirim oranına ve geçerlilik koşullarına işletme karar verir.",
        links: ["dosya", "isbirligi"]
      },
      {
        q: ["İş birliği süreci nasıl işliyor?", "sponsorluk nasıl başlıyor", "anlaşma aşamaları", "iş birliği adımları"],
        keys: ["iş birliği süreç", "sponsor süreç"],
        a: "Süreç üç adımdan oluşur: Önce e-posta veya kısa bir görüşmeyle hedefiniz değerlendirilir, ardından indirimin ya da desteğin kapsamı birlikte netleştirilir, son olarak markanız sitemize eklenir ve topluluk kanallarımızda duyurulur. Başlamak için sponsor@esoguespor.org adresine yazabilirsiniz.",
        links: ["isbirligi", "dosya"]
      },
      {
        q: ["İş birliği işletmeye ne kazandırır?", "sponsor olursak ne elde ederiz", "markamız nerede görünecek", "sponsora ne sağlıyorsunuz", "neden sponsor olalım"],
        keys: ["sponsor ne kazan", "iş birliği ne kazan", "sponsor avantaj", "sponsora ne sağla"],
        a: "İşletmeniz logosu, indirimi ve konumuyla sitemizde yer alır; ana sayfa şeridinde, WhatsApp topluluğunda ve Instagram hesabımızda duyurulur. Player Pass üyeleri işletmenize doğrulanmış öğrenci müşteri olarak gelir. Etkinlik partnerleri ayrıca etkinlik duyurularında yer alır.",
        links: ["isbirligi", "dosya"]
      },
      {
        q: ["İşletmeye cihaz veya program gerekiyor mu?", "program kurmak gerekiyor mu", "işletme kartı nasıl doğruluyor", "pos entegrasyonu", "kasada kurulum", "personel kartı nasıl kontrol edecek", "işletmeciyim QR nasıl okutulur"],
        keys: ["pos", "işletme cihaz", "kasa program", "kasa cihaz"],
        a: "Hayır, ek cihaz, uygulama veya POS entegrasyonu gerekmez. Görevliniz karttaki QR kodu telefonunun kamerasıyla okutarak kartın aktif olup olmadığını anında görebilir.",
        links: ["isbirligi"]
      },
      {
        q: ["Sponsorluk dosyanız var mı?", "sunum dosyası", "sponsorluk pdf", "tanıtım dosyası", "sponsorluk dosyası indir"],
        keys: ["sponsor dosya", "sponsor pdf", "sunum dosya"],
        a: "Evet. Kulübümüzü, iş birliği modellerini ve süreci anlatan PDF dosyamızı indirebilirsiniz. Sorularınız için sponsor@esoguespor.org adresine yazabilirsiniz.",
        links: ["dosya", "isbirligi"]
      },
      {
        q: ["Üye listesini sponsorlarla paylaşıyor musunuz?", "işletmeler bilgilerimi alıyor mu", "öğrenci verilerini işletmeye veriyor musunuz"],
        keys: ["üye liste paylaş", "bilgi sponsor paylaş", "bilgi işletme paylaş"],
        a: "Hayır, işletmelerle üye listesi paylaşılmamaktadır. İşletmeler, kart okutulduğunda yalnızca doğrulama ekranındaki sınırlı bilgiyi görür.",
        links: ["kvkk"]
      }
    ]
  },
  {
    topic: "İletişim",
    items: [
      {
        q: ["Size nasıl ulaşırım?", "bir sorum var kime sorabilirim", "kime sorabilirim", "sizinle nasıl iletişime geçerim", "ekiple konuşmak istiyorum", "iletişim kanalları", "iletişim bilgileri", "sizinle konuşmak istiyorum", "bir yetkiliyle görüşmek", "gerçek kişiyle konuşmak", "nereye yazabilirim", "sosyal medya hesaplarınız"],
        keys: ["iletişim", "ulaşırım", "sizinle görüş", "sizinle konuş", "iletişime geç", "ekip konuş", "yetkili", "size ulaş", "ulaşabileceğim biri", "sosyal medya hesap", "iletişim adres"],
        a: "Bize iletisim@esoguespor.org adresinden, WhatsApp topluluğundan, sesli kanalımızdan, Instagram (@esogu_espor), X (@esoguespor) ve LinkedIn hesaplarımızdan ulaşabilirsiniz. Sponsorluk görüşmeleri için adresimiz sponsor@esoguespor.org'dur.",
        links: ["iletisim", "eposta", "linkler"]
      },
      {
        q: ["E-posta adresiniz ne?", "e-posta", "mail", "mail adresi", "e-posta atmak istiyorum", "kulübün maili"],
        keys: ["eposta adres", "epostanız ne"],
        a: "Genel konular için iletisim@esoguespor.org, sponsorluk ve iş birliği için sponsor@esoguespor.org adresine yazabilirsiniz.",
        links: ["eposta"]
      },
      {
        q: ["Telefon numaranız var mı?", "telefonunuzu alabilir miyim", "sizi arayabilir miyim", "telefonla ulaşmak", "numaranızı verir misiniz"],
        keys: ["telefon numara", "telefonla ara", "sizi ara"],
        a: "Yayınlanmış bir telefon numaramız bulunmamaktadır. Bize WhatsApp topluluğundan veya e-posta ile ulaşabilirsiniz.",
        links: ["whatsapp", "eposta"]
      },
      {
        q: ["WhatsApp grubunuz var mı?", "gruba nasıl girerim", "whatsapp topluluğu", "whatsapp linki", "gruba nasıl katılırım", "wp grubu", "grup linki"],
        keys: ["whatsapp", "whatsapp grup", "whatsapp link", "grup link", "grup gir", "whatsapp katıl"],
        a: "Evet, herkese açık bir WhatsApp topluluğumuz bulunmaktadır. Duyurular, buluşmalar ve oyun arkadaşı aramaları bu toplulukta paylaşılır. Katılmak için üyelik gerekmez.",
        links: ["whatsapp"]
      },
      {
        q: ["WhatsApp'ta numaram görünür mü?", "numaram gizli kalır mı", "gruptakiler numaramı görür mü", "whatsapp gizlilik"],
        keys: ["numaram gözük", "whatsapp numaram gözük", "numaram görün", "numaram gizli", "numara gör"],
        a: "WhatsApp ayarlarınıza bağlı olarak numaranız, adınız ve profil fotoğrafınız grup yöneticilerine ve diğer katılımcılara görünebilir. Kulübümüz bu numaraları ayrıca bir listeye kaydetmez. Numaranızı paylaşmak istemiyorsanız duyuruları Instagram hesabımızdan takip edebilirsiniz.",
        links: ["instagram", "kvkk"]
      },
      {
        q: ["WhatsApp bağlantısı açılmıyor", "WhatsApp linki çalışmıyor", "gruba giremiyorum", "topluluk dolu", "davet bağlantısı geçersiz", "link açılmıyor"],
        keys: ["whatsapp çalışmıyor", "whatsapp açılmıyor", "gruba giremiyorum", "whatsapp link açılmıyor", "grup dolu"],
        a: "Bağlantıyı esoguespor.org/whatsapp adresinden, WhatsApp'ın yüklü olduğu telefonda açmayı deneyebilirsiniz. Sorun devam ederse iletisim@esoguespor.org adresine yazabilirsiniz.",
        links: ["whatsapp", "eposta"]
      },
      {
        q: ["Sesli kanalınız nerede?", "sesli iletişim kanalı", "sesli sohbet", "sesli kanala nasıl girerim", "online toplanma yeri", "sunucunuz var mı", "sesli konuşma"],
        keys: ["sesli", "sesli kanal", "sesli sohbet", "sunucu link", "sunucunuz"],
        a: "Çevrimiçi buluşma yerimiz ve oyun lobilerimiz sesli iletişim kanalımızdadır. Kanal herkese açıktır; aşağıdaki bağlantıdan katılabilirsiniz. Bağlantı açılmazsa bize WhatsApp topluluğundan ulaşabilirsiniz.",
        links: ["sesli", "whatsapp"]
      },
      {
        q: ["Instagram hesabınız ne?", "instagram", "insta adresi", "instagramdan takip etmek"],
        keys: ["instagram"],
        a: "Instagram hesabımız @esogu_espor'dur.",
        links: ["instagram"]
      },
      {
        q: ["X veya LinkedIn hesabınız var mı?", "twitter hesabınız", "linkedin sayfası", "x hesabı"],
        keys: ["twitter", "linkedin", "x hesap"],
        a: "Evet. X hesabımız @esoguespor'dur; LinkedIn'de ESOGÜ E-Spor Kulübü adıyla yer almaktayız.",
        links: ["x", "linkedin"]
      },
      {
        q: ["YouTube, TikTok veya Twitch hesabınız var mı?", "twitchte yayın yapıyor musunuz", "tiktok", "youtube kanalı", "twitch yayını", "telegram", "facebook", "canlı yayın nerede"],
        keys: ["youtube", "tiktok", "twitch", "telegram", "facebook"],
        a: "Duyurulmuş bir YouTube, TikTok, Twitch, Telegram veya Facebook hesabımız bulunmamaktadır. Resmi hesaplarımızın tamamı Bağlantılar sayfasında yer alır. Bu sayfada bulunmayan bir hesapla karşılaşırsanız bize bildirmenizi rica ederiz.",
        links: ["linkler"]
      },
      {
        q: ["Ne kadar sürede cevap verirsiniz?", "kaç günde cevap veriyorsunuz", "mesajıma cevap gelmedi", "mail attım dönmediniz", "cevap vermiyorsunuz"],
        keys: ["cevap gelmedi", "cevap vermiyorsunuz", "ne zaman cevap", "eposta cevap"],
        a: "Belirli bir yanıt süresi bulunmamakla birlikte mesajlara en kısa sürede dönüş yapılmaktadır. Yanıt geciktiyse aynı e-postayı yanıtlayarak hatırlatabilir veya WhatsApp topluluğuna yazabilirsiniz.",
        links: ["eposta", "whatsapp"]
      },
      {
        q: ["Şikâyetim var, kime iletebilirim?", "şikayet etmek istiyorum", "bir üye beni rahatsız ediyor", "taciz", "hakaret eden biri var", "kavga", "küfür ediyorlar grupta", "sorun bildirmek"],
        keys: ["şikayet", "taciz", "hakaret", "küfür", "rahatsız", "biri şikayet", "grup rahatsız"],
        a: "Rahatsız edici durumları grup yöneticilerine veya iletisim@esoguespor.org adresine bildirebilirsiniz. Yaşanan durumu, yerini, zamanını ve varsa ekran görüntüsünü eklemenizi rica ederiz. Acil bir tehlike söz konusuysa 112'yi arayınız.",
        links: ["eposta"]
      },
      {
        q: ["Topluluk kuralları neler?", "whatsapp grubunun kuralları", "grupta küfür serbest mi", "grup kuralları", "neler yasak", "gruptan atılır mıyım", "reklam yapabilir miyim grupta"],
        keys: ["whatsapp kural", "grup reklam", "grup yasak", "topluluk kural", "grup kural", "yasak"],
        a: "Toplulukta saygılı bir iletişim dili esastır; küfür, hakaret ve kişisel saldırı kabul edilmez. Reklam, spam ve konu dışı bağlantı paylaşılmaz. Başkalarına ait kişisel bilgiler ve fotoğraflar izinsiz paylaşılamaz. Yaşadığınız sorunları grup yöneticilerine bildirebilirsiniz.",
        links: ["whatsapp"]
      }
    ]
  },
  {
    topic: "Gizlilik ve site",
    items: [
      {
        q: ["Kişisel verilerim nasıl kullanılıyor?", "gizlilik", "kişisel bilgilerimi ne yapıyorsunuz", "KVKK", "aydınlatma metni", "gizlilik politikası", "verilerim güvende mi", "bilgilerimi kimlerle paylaşıyorsunuz", "verilerimi satıyor musunuz"],
        keys: ["kvkk", "gizlilik", "veri", "kişisel bilgi", "bilgi güvende", "veri paylaş"],
        a: "Verileriniz yalnızca üyelik, Player Pass ve kulüp işleyişi için kullanılır; satılmaz, kiralanmaz ve reklam amacıyla paylaşılmaz. Form, e-posta ve site altyapısı için kullanılan hizmet sağlayıcıların listesi KVKK sayfasında yer alır.",
        links: ["kvkk"]
      },
      {
        q: ["Verilerimin silinmesini nasıl isterim?", "bilgilerimi silin", "kaydımın silinmesi", "KVKK başvurusu", "verilerim ne kadar saklanıyor", "veri silme talebi"],
        keys: ["veri sil", "bilgi sil", "hesap sil", "veri hesap sil"],
        a: "Kayıtta kullandığınız e-posta adresiyle iletisim@esoguespor.org adresine yazmanız yeterlidir. Kartınız hemen pasife alınır, kayıtlarınız en geç 30 gün içinde silinir; başvuru ücretsizdir. Diğer saklama süreleri KVKK sayfasında belirtilmiştir.",
        links: ["eposta", "kvkk"]
      },
      {
        q: ["Öğrenci numaramı neden istiyorsunuz?", "öğrenci numarası neden gerekli", "numaramı vermek zorunda mıyım"],
        keys: ["öğrenci numara neden", "öğrenci numara niye"],
        a: "Öğrenci numarası, ESOGÜ öğrencisi olduğunuzu doğrulamak ve kartın kötüye kullanılmasını önlemek amacıyla istenir. İşletmeler numaranızın yalnızca son 4 hanesini görür.",
        links: ["kvkk"]
      },
      {
        q: ["Duyuru e-postalarından nasıl çıkarım?", "e-posta listesinden çıkmak", "mail almak istemiyorum", "listeden çık", "e-posta aboneliğini iptal", "spam gönderiyorsunuz", "duyuru maili iptal"],
        keys: ["eposta istemiyorum", "listeden çık", "eposta abonelik", "eposta liste çık"],
        a: "Duyuru e-postasının altındaki \"listeden çık\" bağlantısını kullanabilir veya iletisim@esoguespor.org adresine \"Listeden çık\" konusuyla yazabilirsiniz. Üyeliğiniz ve kartınız bundan etkilenmez.",
        links: ["eposta"]
      },
      {
        q: ["Fotoğrafım izinsiz paylaşılır mı?", "fotoğraf izni", "etkinlikte fotoğrafım çekilirse", "fotoğrafımı kaldırın"],
        keys: ["fotoğraf izin", "fotoğrafım paylaş", "fotoğrafım kaldır"],
        a: "Tanınabildiğiniz etkinlik fotoğrafları yalnızca izniniz varsa paylaşılır. İzninizi dilediğiniz zaman iletisim@esoguespor.org adresine yazarak geri alabilirsiniz; üyeliğiniz bundan etkilenmez.",
        links: ["eposta", "kvkk"]
      },
      {
        q: ["Site çerez kullanıyor mu?", "cookie", "site beni takip ediyor mu", "site hangi bilgileri topluyor"],
        keys: ["çerez", "cookie"],
        a: "Hayır, sitemizde çerez kullanılmamaktadır. Ziyaret sayıları anonim olarak ölçülür. Görünüm tercihiniz, açtıysanız kart anahtarınız ve asistanla yazışmanız yalnızca kendi tarayıcınızda tutulur.",
        links: ["kvkk"]
      },
      {
        q: ["Bu asistan yapay zekâ mı?", "Sen yapay zekâ mısın?", "sen gerçek misin", "bot musun", "robot musun", "sen kimsin", "chatgpt misin", "gerçek insan mısın", "asistan nasıl çalışıyor", "adın ne"],
        keys: ["yapay zeka", "robot musun", "bot musun", "insan mısın", "chatgpt", "karşımda insan"],
        a: "Hayır. Bu, kulübümüzün otomatik yanıt asistanıdır; bir yapay zekâ modeli veya gerçek bir kişi değildir. Kulüp ekibinin hazırladığı bilgiler arasından sorunuzla en iyi eşleşen yanıtı gösterir. Yanıt bulunamadığında sizi ekibimize yönlendirir.",
        links: ["iletisim"]
      },
      {
        q: ["Buraya yazdıklarım kaydediliyor mu?", "sohbeti kim görüyor", "yazdıklarımı okuyor musunuz", "sohbet geçmişi siliniyor mu"],
        keys: ["yazdıklarım kaydet", "sohbet kayıt", "sohbet gör", "sohbet sil"],
        a: "Yazdıklarınız kulübümüze veya başka bir sunucuya gönderilmez; yalnızca kendi tarayıcınızda tutulur ve sekme kapatıldığında silinir. Dilerseniz \"Temizle\" düğmesiyle hemen silebilirsiniz.",
        links: ["kvkk"]
      },
      {
        live: "topics",
        q: ["Neler sorabilirim?", "ne biliyorsun", "yardım", "hangi konularda yardımcı olabilirsin", "konular", "menü", "nasıl kullanılır asistan"],
        keys: ["neler sor", "ne sorabilirim", "yardım"],
        a: "Kulübümüzle ilgili aşağıdaki konularda bilgi alabilirsiniz. Bir başlık seçebilir veya sorunuzu kendi cümlenizle yazabilirsiniz:"
      },
      {
        q: ["Açık veya koyu görünüme nasıl geçerim?", "sitenin rengini açık yapmak", "karanlık mod", "gece modu", "aydınlık tema", "site çok koyu", "renkleri değiştirmek"],
        keys: ["karanlık mod", "gece mod", "aydınlık mod", "site koyu", "site parlak", "açık tema"],
        a: "Sayfanın üst kısmındaki güneş veya ay simgesine dokunarak görünümü değiştirebilirsiniz. Tercihiniz bu cihazda hatırlanır."
      },
      {
        q: ["Sitenin görünümü neden değişti?", "tema", "site neden kar yağıyor", "sitede neden bayrak var", "tema neden değişiyor", "animasyonları kapatmak"],
        keys: ["site kar", "site bayrak", "site tema", "animasyon"],
        a: "Sitemiz; millî bayramlar, kış dönemi ve final haftası gibi zamanlarda otomatik olarak döneme özel bir görünüme geçer, ardından olağan görünümüne döner. Hareketli efektleri azaltmak için cihazınızın \"hareketi azalt\" ayarını açabilirsiniz."
      },
      {
        q: ["Sitede hata buldum, nereye bildireyim?", "sitede hata var", "site çalışmıyor", "link bozuk", "sayfa açılmıyor", "sitede yanlış bilgi var", "site bozuk"],
        keys: ["site hata", "site bozuk", "site çalışmıyor", "link bozuk", "sayfa açılmıyor"],
        a: "Hatanın hangi sayfada oluştuğunu, kullandığınız cihazı veya tarayıcıyı ve varsa ekran görüntüsünü iletisim@esoguespor.org adresine iletmenizi rica ederiz.",
        links: ["eposta"]
      },
      {
        q: ["Sitenin kodları açık mı?", "site nasıl yapıldı", "siteyi kim yaptı", "github", "açık kaynak mı", "site hangi dille yazıldı"],
        keys: ["github", "açık kaynak", "site kim yaptı", "site nasıl yapıldı"],
        a: "Evet, sitemizin kaynak kodu GitHub'da herkese açıktır. Site düz HTML, CSS ve JavaScript ile geliştirilmiştir. Katkı sunmak isterseniz ekip başvuru formunda belirtebilirsiniz.",
        links: ["ekip"]
      }
    ]
  }
];
