/* ==========================================================================
   ESOGÜ E-SPOR — Sıfır API Maliyetli Yerel Kulüp Asistanı (assistant.js)
   - Yalnızca data.js içindeki gerçek verilerden yanıt üretir (0 halüsinasyon)
   - %100 CSP & XSS uyumlu: yalnızca createElement + textContent kullanır
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 'esogu_asst_history_v1';
  const MAX_HISTORY = 24;

  const STARTER_CHIPS = [
    'Nasıl üye olurum?',
    'Anlaşmalı işletmeler & indirimler',
    'Yaklaşan etkinlik var mı?',
    'Player Pass nedir?',
    'Sponsorluk & iş birliği'
  ];

  // Katılım bağlantıları data.js'ten okunur (MEMBER_SIGNUP_URL / TEAM_APPLY_URL)
  function memberSignupUrl() {
    return typeof MEMBER_SIGNUP_URL === 'string' ? MEMBER_SIGNUP_URL.trim() : '';
  }
  function teamApplyUrl() {
    return typeof TEAM_APPLY_URL === 'string' && TEAM_APPLY_URL.trim() ? TEAM_APPLY_URL.trim() : '/kayit';
  }

  // Türkçe normalizasyon (İngilizce klavye / yazım toleransı)
  function norm(raw) {
    return String(raw || '')
      .toLocaleLowerCase('tr-TR')
      .replace(/ç/g, 'c')
      .replace(/ğ/g, 'g')
      .replace(/ı/g, 'i')
      .replace(/i̇/g, 'i')
      .replace(/ö/g, 'o')
      .replace(/ş/g, 's')
      .replace(/ü/g, 'u')
      .replace(/[^a-z0-9\s@.&/-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function tokenize(text) {
    const STOP = new Set([
      've', 'ile', 'bir', 'bu', 'su', 'o', 'da', 'de', 'mi', 'mu', 'icin',
      'gibi', 'daha', 'cok', 'var', 'yok', 'ne', 'nasil', 'nerede', 'hangi',
      'kim', 'kadar', 'ben', 'sen', 'biz', 'siz', 'ama', 'fakat', 'ya', 'veya',
      'olan', 'olarak', 'olur', 'olabilir', 'edebilir', 'yapilir', 'veriliyor',
      'misin', 'musun', 'miyim', 'muyum', 'neler'
    ]);
    return norm(text)
      .split(/\s+/)
      .filter(w => w.length >= 2 && !STOP.has(w));
  }

  function getSponsors() {
    return (typeof sponsors !== 'undefined' && Array.isArray(sponsors))
      ? sponsors.filter(s => s && typeof s === 'object' && String(s.name || '').trim())
      : [];
  }

  function getAnnouncements() {
    if (typeof ANNOUNCEMENTS === 'undefined' || !Array.isArray(ANNOUNCEMENTS)) return [];
    const now = Date.now();
    const parseBound = (raw, isEnd) => {
      const str = String(raw || '').trim();
      if (!str) return null;
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
      if (m) {
        return isEnd
          ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 23, 59, 59, 999).getTime()
          : new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0, 0).getTime();
      }
      const t = new Date(str).getTime();
      return Number.isNaN(t) ? null : t;
    };
    return ANNOUNCEMENTS.filter(a => {
      if (!a) return false;
      const s = parseBound(a.startDate, false);
      if (s !== null && now < s) return false;
      const e = parseBound(a.endDate, true);
      if (e !== null && now > e) return false;
      return true;
    });
  }

  function getUpcomingEvents() {
    if (typeof EVENTS === 'undefined' || !Array.isArray(EVENTS)) return [];
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    return EVENTS.filter(ev => {
      if (!ev || !ev.date) return false;
      const d = new Date(ev.date);
      return !Number.isNaN(d.getTime()) && d.getTime() >= todayStart.getTime();
    }).sort((a, b) => new Date(a.date) - new Date(b.date));
  }

  function getFaqs() {
    return (typeof FAQS !== 'undefined' && Array.isArray(FAQS)) ? FAQS.filter(f => f && f.q && f.a) : [];
  }

  function getDeckUrl() {
    return (typeof SPONSORSHIP_DECK_URL === 'string' && SPONSORSHIP_DECK_URL.trim())
      ? SPONSORSHIP_DECK_URL.trim()
      : '';
  }

  // Sponsor kartını bot mesajına dönüştür
  function buildSponsorReply(sp) {
    const perks = Array.isArray(sp.perk) ? sp.perk : (sp.perk ? [String(sp.perk)] : []);
    const actions = [];
    if (sp.id) {
      actions.push({ label: 'Detayları Gör', href: `/sponsorlar#${encodeURIComponent(String(sp.id))}`, primary: true });
    } else {
      actions.push({ label: 'Sponsorlar Sayfası', href: '/sponsorlar', primary: true });
    }
    if (sp.mapUrl) {
      actions.push({ label: 'Haritada Aç', href: sp.mapUrl, external: true });
    }
    if (sp.url) {
      actions.push({ label: 'Web / Instagram', href: sp.url, external: true });
    }
    return {
      title: sp.name,
      badges: [sp.category, sp.area, sp.tier].filter(Boolean),
      text: sp.description || (sp.location ? `Konum: ${sp.location}` : ''),
      bullets: perks.length
        ? [...perks, sp.location ? `Konum: ${sp.location}` : null].filter(Boolean)
        : (sp.location ? [`Konum: ${sp.location}`] : []),
      copyValue: sp.promoCode || '',
      copyLabel: sp.promoCode ? 'İndirim Kodu' : '',
      actions,
      followUps: ['Tüm anlaşmalı işletmeler', 'Player Pass nedir?']
    };
  }

  // 5 katmanlı deterministik yanıt motoru
  function generateReply(rawQuery) {
    const q = norm(rawQuery);
    if (!q) return null;

    const allSponsors = getSponsors();
    const allAnnouncements = getAnnouncements();
    const upcomingEvents = getUpcomingEvents();
    const allFaqs = getFaqs();
    const deckUrl = getDeckUrl();

    // 1. Selamlama & Teşekkür
    if (/^(merhaba|selam|slm|sa|selamun aleykum|gunaydin|iyi gunler|iyi aksamlar|hey|hi|hello)\b/.test(q) && q.split(' ').length <= 4) {
      return {
        title: 'Merhaba!',
        text: 'ESOGÜ E-Spor Kulübü asistanıyım. Üyelik, anlaşmalı işletmeler, indirim kodları, Player Pass, etkinlikler veya sponsorluk hakkında istediğini sorabilirsin.',
        followUps: STARTER_CHIPS.slice(0, 4)
      };
    }
    if (/^(tesekkur|tesekkurler|sagol|sag ol|eyvallah|eyw|harika|super)\b/.test(q) && q.split(' ').length <= 4) {
      return {
        title: 'Rica ederim!',
        text: 'Başka merak ettiğin bir şey olursa buradayım. İstersen doğrudan İletişim Kanalları sekmesinden ekibimize de ulaşabilirsin.',
        actions: [{ label: 'İletişim Kanalları', switchTab: 'contact' }]
      };
    }

    // 2. Doğrudan Sponsor / İşletme Adı Eşleşmesi
    const matchedSponsor = allSponsors.find(sp => {
      const idNorm = norm(sp.id || '').replace(/-/g, ' ');
      const nameNorm = norm(sp.name || '');
      const shortNorm = norm(sp.shortName || '');
      const firstToken = shortNorm.split(' ')[0] || '';
      const idFirst = idNorm.split(' ')[0] || '';
      if (shortNorm && q.includes(shortNorm)) return true;
      if (nameNorm && q.includes(nameNorm)) return true;
      if (idNorm && q.includes(idNorm)) return true;
      if (firstToken && firstToken.length >= 3 && q.split(' ').some(t => t.startsWith(firstToken))) return true;
      if (idFirst && idFirst.length >= 3 && q.split(' ').some(t => t.startsWith(idFirst))) return true;
      return false;
    });
    if (matchedSponsor) {
      return buildSponsorReply(matchedSponsor);
    }

    // 3. Kategori / Bölge Sponsor Filtresi
    const areaMatches = allSponsors.filter(sp => {
      const a = norm(sp.area || '');
      return a && a.length >= 4 && q.includes(a);
    });
    if (areaMatches.length) {
      return {
        title: `${areaMatches[0].area} Bölgesindeki İşletmeler`,
        text: `Bu bölgede ${areaMatches.length} anlaşmalı işletmemiz bulunuyor:`,
        bullets: areaMatches.map(sp => {
          const p = Array.isArray(sp.perk) ? sp.perk[0] : (sp.perk || '');
          return `${sp.shortName || sp.name}${p ? ' — ' + p : ''}`;
        }),
        actions: [{ label: 'Tümünü Sponsorlar Sayfasında Gör', href: '/sponsorlar', primary: true }],
        followUps: ['Player Pass nedir?', 'Ekipman indirimi var mı?']
      };
    }

    const catRules = [
      { keys: ['internet kafe', 'game center', 'oyun kafe', 'bilgisayar', 'pc'], cat: 'İnternet Kafe', label: 'İnternet Kafe Avantajları' },
      { keys: ['ekipman', 'mouse', 'klavye', 'kulaklik', 'mousepad', 'promo', 'indirim kodu'], cat: 'Ekipman & Teknoloji', label: 'Ekipman & Teknoloji Partneri' },
      { keys: ['yeme', 'yemek', 'pizza', 'waffle', 'hamburger', 'patates', 'restoran'], cat: 'Yeme & İçme', label: 'Yeme & İçme Avantajları' },
      { keys: ['kahve', 'kafe', 'kutu oyunu', 'board game'], cat: 'Kafe', label: 'Kafe Avantajları' }
    ];
    for (const rule of catRules) {
      if (rule.keys.some(k => q.includes(k))) {
        const list = allSponsors.filter(sp => norm(sp.category || '') === norm(rule.cat));
        if (list.length) {
          if (list.length === 1) return buildSponsorReply(list[0]);
          return {
            title: rule.label,
            text: `Bu kategoride ${list.length} anlaşmalı noktamız var:`,
            bullets: list.map(sp => {
              const p = Array.isArray(sp.perk) ? sp.perk[0] : (sp.perk || '');
              return `${sp.shortName || sp.name} (${sp.area || 'Eskişehir'})${p ? ' — ' + p : ''}`;
            }),
            actions: [{ label: 'Sponsorlar Sayfası', href: '/sponsorlar', primary: true }],
            followUps: ['Tüm anlaşmalı işletmeler', 'Player Pass nedir?']
          };
        }
      }
    }

    // 4. Ağırlıklı Niyet (Intent) Puanlama
    const intents = [
      {
        id: 'sponsor_inquiry',
        score: [
          ['sponsorluk', 5], ['sponsor olmak', 6], ['is birligi', 5], ['isbirligi', 5],
          ['partnerlik', 5], ['reklam', 4], ['marka', 3], ['dosya', 3], ['sunum', 3], ['pdf', 3]
        ],
        reply: () => ({
          title: 'Sponsorluk & İş Birliği',
          text: 'ESOGÜ öğrencileriyle buluşan turnuva, forma, dijital içerik ve Player Pass anlaşmalı işletme iş birliklerine açığız. Doğrudan sponsorluk ekibimize e-posta gönderebilirsiniz.',
          copyValue: 'sponsor@esoguespor.org',
          copyLabel: 'Sponsorluk E-postası',
          actions: [
            { label: 'E-posta Gönder', href: 'mailto:sponsor@esoguespor.org', primary: true },
            ...(deckUrl ? [{ label: 'Sponsorluk Dosyası (PDF)', href: deckUrl, external: true }] : []),
            { label: 'İş Birliği Detayları', href: '/sponsorlar#isbirligi' }
          ],
          followUps: ['Anlaşmalı işletmeler & indirimler', 'İletişim kanalları']
        })
      },
      {
        id: 'partners_list',
        score: [
          ['anlasmali', 5], ['isletme', 4], ['indirim', 4], ['avantaj', 4], ['mekan', 3],
          ['sponsorlar', 4], ['sponsor', 2], ['kod', 3], ['kampanya', 3]
        ],
        reply: () => ({
          title: 'Anlaşmalı İşletmeler & Avantajlar',
          text: `Şu anda ${allSponsors.length} anlaşmalı işletme ve markada ESOGÜ öğrencilerine özel avantajlarımız bulunuyor:`,
          bullets: allSponsors.slice(0, 6).map(sp => {
            const p = Array.isArray(sp.perk) ? sp.perk[0] : (sp.perk || '');
            return `${sp.shortName || sp.name}${p ? ' — ' + p : ''}`;
          }),
          actions: [{ label: 'Tüm İşletmeleri Gör', href: '/sponsorlar', primary: true }],
          followUps: ['Wraith Esports indirim kodu', 'İnternet kafe indirimleri', 'Player Pass nedir?']
        })
      },
      {
        id: 'pass',
        score: [
          ['player pass', 6], ['pass', 4], ['dijital kart', 5], ['uyelik karti', 5],
          ['qr', 4], ['kart', 2], ['kimlik', 3]
        ],
        reply: () => ({
          title: 'Dijital Player Pass',
          text: 'Player Pass, anlaşmalı işletmelerde gösterdiğin QR doğrulamalı dijital üye kartıdır. Kısa üye kaydını dolduran ESOGÜ öğrencileri Üye Kartı, kulüpte görev alan ekip üyeleri Ekip Kartı alır.' +
            (memberSignupUrl() ? '' : ' Üye kaydı açıldığında WhatsApp topluluğumuzdan duyuracağız.'),
          actions: [
            ...(memberSignupUrl()
              ? [{ label: 'Üye Ol', href: memberSignupUrl(), external: true, primary: true }]
              : [{ label: 'WhatsApp Topluluğu', href: '/whatsapp', external: true, primary: true }]),
            { label: "Player Pass'i Aç", href: '/pass' },
            { label: 'Anlaşmalı İşletmeler', href: '/sponsorlar' }
          ],
          followUps: ['Nasıl üye olurum?', 'Anlaşmalı işletmeler & indirimler']
        })
      },
      {
        id: 'events',
        score: [
          ['etkinlik', 4], ['turnuva', 4], ['takvim', 4], ['ne zaman', 3], ['yaklasan', 4],
          ['watchparty', 4], ['gamenight', 4], ['bulusma', 3], ['mac', 2]
        ],
        reply: () => {
          if (upcomingEvents.length) {
            return {
              title: 'Yaklaşan Turnuva & Etkinlikler',
              text: `Takvimde ${upcomingEvents.length} yaklaşan etkinlik bulunuyor:`,
              bullets: upcomingEvents.slice(0, 4).map(ev => `${ev.title} (${ev.game || 'Genel'}${ev.place ? ' · ' + ev.place : ''})`),
              actions: [{ label: 'Takvime Git', href: '/#etkinlikler', primary: true }],
              followUps: ['Güncel duyurular', 'Nasıl üye olurum?']
            };
          }
          return {
            title: 'Yaklaşan Etkinlikler',
            text: 'Şu an takvimde planlanmış yaklaşan bir etkinlik görünmüyor. Yeni turnuva ve buluşmalar açıklandığında WhatsApp topluluğumuzdan, Instagram’dan ve sitemizdeki Duyurular alanından anlık paylaşıyoruz.',
            actions: [
              { label: 'WhatsApp Topluluğu', href: '/whatsapp', external: true, primary: true },
              { label: 'Instagram', href: 'https://www.instagram.com/esogu_espor/', external: true }
            ],
            followUps: ['Güncel duyurular', 'Nasıl üye olurum?']
          };
        }
      },
      {
        id: 'announcements',
        score: [['duyuru', 5], ['haber', 4], ['guncel', 3], ['son gelisme', 4]],
        reply: () => {
          if (allAnnouncements.length) {
            const top = allAnnouncements[0];
            return {
              title: top.title || 'Güncel Duyuru',
              text: top.text || 'En güncel duyurularımızı ana sayfadaki Duyurular bölümünden takip edebilirsin.',
              badges: top.tag ? [top.tag] : [],
              actions: [
                ...(top.link ? [{ label: top.linkText || 'Detaylar', href: top.link, external: /^https?:|^\//.test(top.link), primary: true }] : []),
                { label: 'Duyurulara Git', href: '/#duyurular' }
              ],
              followUps: ['Yaklaşan etkinlik var mı?', 'Nasıl üye olurum?']
            };
          }
          return {
            title: 'Duyurular',
            text: 'Şu an aktif özel bir duyuru görünmüyor. Anlık gelişmeler için WhatsApp topluluğumuzu takip edebilirsin.',
            actions: [{ label: 'WhatsApp Topluluğu', href: '/whatsapp', external: true, primary: true }]
          };
        }
      },
      {
        id: 'join',
        score: [
          ['uye', 4], ['uyelik', 5], ['kayit', 5], ['katil', 4], ['basvur', 4], ['form', 4], ['nasil gir', 4]
        ],
        reply: () => ({
          title: 'Kulübe Katılım',
          text: 'Üç yol var ve üçü de ücretsiz. Oynamak, takım arkadaşı bulmak ve etkinlikleri takip etmek için WhatsApp topluluğumuza katılman yeterli. Anlaşmalı işletmelerde indirim istersen üye ol: kısa kaydı doldur, onaylanınca Player Pass Üye Kartın e-postana gelsin. Kulüpte düzenli görev almak istiyorsan (organizasyon, sosyal medya ve tasarım, sponsorluk) ekibe başvur.',
          actions: [
            ...(memberSignupUrl() ? [{ label: 'Üye Ol', href: memberSignupUrl(), external: true, primary: true }] : []),
            { label: 'WhatsApp Topluluğu', href: '/whatsapp', external: true, primary: !memberSignupUrl() },
            { label: 'Ekibe Başvur', href: teamApplyUrl(), external: true },
            { label: 'Katılım Yolları', href: '/#katil' }
          ],
          followUps: ['Player Pass nedir?', 'Rank şartı var mı?', 'Ücretli mi?']
        })
      },
      {
        id: 'fee',
        score: [['ucret', 5], ['para', 4], ['bedava', 5], ['ucretsiz', 5], ['aidat', 5], ['fiyat', 3]],
        reply: () => ({
          title: 'Üyelik Ücretli mi?',
          text: 'Hayır, kulübümüze üyelik ve düzenlediğimiz topluluk etkinliklerine katılım tamamen ücretsizdir.',
          actions: [{ label: 'Katılım Yolları', href: '/#katil', primary: true }],
          followUps: ['Nasıl üye olurum?', 'Anlaşmalı işletmeler & indirimler']
        })
      },
      {
        id: 'rank',
        score: [['rank', 5], ['seviye', 5], ['lig', 4], ['elo', 5], ['iyi oynamak', 4], ['acemi', 4]],
        reply: () => ({
          title: 'Rank / Seviye Şartı',
          text: 'Hayır, belirli bir rank veya seviye şartı yok. İster rekabetçi turnuvalarda yarışmak iste, ister sadece keyif için oyna; her seviyeden oyuncuya kapımız açık.',
          actions: [{ label: 'WhatsApp Topluluğu', href: '/whatsapp', external: true, primary: true }],
          followUps: ['Hangi oyunlar var?', 'Nasıl üye olurum?']
        })
      },
      {
        id: 'team',
        score: [
          ['organizasyon', 5], ['tasarim', 5], ['grafik', 5], ['yayin', 4], ['kurgu', 4],
          ['video', 3], ['sosyal medya', 5], ['ekip', 4], ['yonetim', 4], ['gorev', 3], ['gonullu', 4]
        ],
        reply: () => ({
          title: 'Kulüp Ekibi',
          text: 'Kulüp yeni kuruldu ve ilk ekibini oluşturuyor. Organizasyon ve saha, sosyal medya ve tasarım ya da sponsorluk ve kurumsal iletişim alanlarında düzenli görev almak istiyorsan ekip başvuru formunu doldur. Ekip üyeleri Player Pass Ekip Kartı alır.',
          actions: [{ label: 'Ekibe Başvur', href: teamApplyUrl(), external: true, primary: true }],
          followUps: ['Nasıl üye olurum?', 'İletişim kanalları']
        })
      },
      {
        id: 'games',
        score: [
          ['hangi oyun', 5], ['oyunlar', 4], ['lol', 4], ['league of legends', 5],
          ['valorant', 4], ['valo', 3], ['tft', 4], ['teamfight', 5], ['cs', 3], ['fifa', 3]
        ],
        reply: () => ({
          title: 'Odak Oyunlarımız',
          text: 'Ana turnuva odağımız League of Legends, VALORANT ve Teamfight Tactics. Sesli iletişim kanalımızda farklı oyunlar için de takım arkadaşları bulabilir, talebe göre düzenlenen özel etkinliklere katılabilirsin.',
          actions: [
            { label: 'Odak Oyunlara Git', href: '/#oyunlar', primary: true },
            { label: 'Sesli Kanal', href: '/sesli-kanal', external: true }
          ],
          followUps: ['Rank şartı var mı?', 'Yaklaşan etkinlik var mı?']
        })
      },
      {
        id: 'contact',
        score: [
          ['iletisim', 5], ['ulasmak', 4], ['ulasirim', 4], ['whatsapp', 5], ['instagram', 5],
          ['insta', 4], ['discord', 5], ['sesli', 4], ['twitter', 4], ['linkedin', 4], ['mail', 4], ['eposta', 4], ['e-posta', 4]
        ],
        reply: () => ({
          title: 'İletişim Kanallarımız',
          text: 'Bize WhatsApp topluluğu, Instagram, X, LinkedIn, sesli iletişim kanalımız veya e-posta üzerinden doğrudan ulaşabilirsin.',
          copyValue: 'iletisim@esoguespor.org',
          copyLabel: 'Genel İletişim',
          actions: [
            { label: 'İletişim Kanallarını Aç', switchTab: 'contact', primary: true },
            { label: 'Tüm Bağlantılar', href: '/linkler' }
          ]
        })
      },
      {
        id: 'about',
        score: [['hakkimizda', 5], ['kimsiniz', 5], ['kulup ne', 4], ['esogu espor', 4], ['hikaye', 4]],
        reply: () => ({
          title: 'ESOGÜ E-Spor Kulübü',
          text: 'Eskişehir Osmangazi Üniversitesi öğrencilerinin kurduğu, SKS\'ye bağlı yeni bir e-spor topluluğuyuz. Oyun kültürünü, rekabetçi ruhu ve kampüs içi sosyalleşmeyi tek çatı altında buluşturmayı amaçlıyoruz.',
          actions: [{ label: 'Hakkımızda & SSS', href: '/hakkimizda', primary: true }],
          followUps: ['Nasıl üye olurum?', 'Hangi oyunlar var?']
        })
      },
      {
        id: 'kvkk',
        score: [['kvkk', 6], ['gizlilik', 5], ['veri', 4], ['aydinlatma', 5]],
        reply: () => ({
          title: 'KVKK Aydınlatma Metni',
          text: 'Kişisel verilerin işlenmesi ve korunmasına ilişkin aydınlatma metnimize KVKK sayfamızdan ulaşabilirsin.',
          actions: [{ label: 'KVKK Sayfasını Aç', href: '/kvkk', primary: true }]
        })
      }
    ];

    let bestIntent = null;
    let bestScore = 0;
    for (const intent of intents) {
      let sc = 0;
      for (const [phrase, weight] of intent.score) {
        if (q.includes(phrase)) sc += weight;
      }
      if (sc > bestScore) {
        bestScore = sc;
        bestIntent = intent;
      }
    }
    if (bestIntent && bestScore >= 3) {
      return bestIntent.reply();
    }

    // 5. Dinamik FAQS Kelime Örtüşmesi
    const queryTokens = tokenize(rawQuery);
    if (queryTokens.length && allFaqs.length) {
      let bestFaq = null;
      let bestFaqScore = 0;
      for (const faq of allFaqs) {
        const hay = norm(faq.q + ' ' + faq.a);
        let matches = 0;
        for (const tok of queryTokens) {
          if (hay.includes(tok)) matches += 1;
        }
        if (matches > bestFaqScore) {
          bestFaqScore = matches;
          bestFaq = faq;
        }
      }
      if (bestFaq && bestFaqScore >= 2) {
        return {
          title: bestFaq.q,
          text: bestFaq.a,
          actions: [{ label: 'Tüm SSS Soruları', href: '/hakkimizda#sss', primary: true }],
          followUps: ['Nasıl üye olurum?', 'İletişim kanalları']
        };
      }
    }

    // Güvenli Yedek (Halüsinasyon yok)
    return {
      title: 'Bunu tam eşleştiremedim',
      text: 'Bu konuda kesin bir bilgim yok; yanlış yönlendirmek istemem. Aşağıdaki hızlı konulardan birini seçebilir veya doğrudan ekibimize ulaşabilirsin.',
      actions: [{ label: 'İletişim Kanallarına Geç', switchTab: 'contact', primary: true }],
      followUps: STARTER_CHIPS.slice(0, 4)
    };
  }

  // Node.js test ortamı için dışa aktarım
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { generateReply, norm };
    return;
  }
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  // ==========================================================================
  // Tarayıcı UI — Sağ Alt Bağımsız Yüzen Asistan Widget'ı
  // ==========================================================================
  const SVG_NS = 'http://www.w3.org/2000/svg';
  function svgIcon(symbolId) {
    const s = document.createElementNS(SVG_NS, 'svg');
    s.setAttribute('class', 'icon');
    s.setAttribute('aria-hidden', 'true');
    const u = document.createElementNS(SVG_NS, 'use');
    u.setAttribute('href', '#' + symbolId);
    s.appendChild(u);
    return s;
  }

  function showToast(msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    t.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      t.classList.remove('show');
      setTimeout(() => { t.hidden = true; }, 220);
    }, 2200);
  }

  function copyText(text, btn) {
    const onDone = () => {
      showToast(`Kopyalandı: ${text}`);
      if (btn) {
        const old = btn.textContent;
        btn.textContent = 'Kopyalandı';
        setTimeout(() => { btn.textContent = old; }, 1600);
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onDone).catch(() => {});
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.className = 'sr-only';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); onDone(); } catch (_) {}
      document.body.removeChild(ta);
    }
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (typeof text === 'string') node.textContent = text;
    return node;
  }

  // Yüzen Widget DOM İskeleti
  const widget = el('div', 'asst-widget');

  const win = el('section', 'asst-window');
  win.id = 'assistant-window';
  win.setAttribute('role', 'dialog');
  win.setAttribute('aria-label', 'ESOGÜ E-Spor Kulüp Asistanı');
  win.hidden = true;

  const winHead = el('div', 'asst-win-head');
  const titleWrap = el('div', 'asst-win-title-wrap');
  titleWrap.appendChild(el('strong', 'asst-win-title', 'Kulüp Asistanı'));
  const status = el('span', 'asst-status');
  status.appendChild(document.createTextNode('Otomatik yanıt · Hızlı Rehber'));
  titleWrap.appendChild(status);

  const winControls = el('div', 'asst-win-controls');
  const clearBtn = el('button', 'asst-clear-btn', 'Temizle');
  clearBtn.type = 'button';
  clearBtn.title = 'Sohbet geçmişini temizle';
  const closeWinBtn = el('button', 'asst-win-close');
  closeWinBtn.type = 'button';
  closeWinBtn.setAttribute('aria-label', 'Asistanı kapat');
  closeWinBtn.appendChild(svgIcon('i-plus'));
  winControls.appendChild(clearBtn);
  winControls.appendChild(closeWinBtn);

  winHead.appendChild(titleWrap);
  winHead.appendChild(winControls);

  const root = el('div', 'asst-root');
  const messagesEl = el('div', 'asst-messages');
  messagesEl.setAttribute('role', 'log');
  messagesEl.setAttribute('aria-live', 'polite');

  const form = el('form', 'asst-form');
  const input = el('input', 'asst-input');
  input.type = 'text';
  input.maxLength = 240;
  input.placeholder = 'Bir soru yaz… (örn. wraith kodu)';
  input.setAttribute('aria-label', 'Kulüp asistanına soru yaz');
  const sendBtn = el('button', 'asst-send', 'Gönder');
  sendBtn.type = 'submit';
  form.appendChild(input);
  form.appendChild(sendBtn);

  root.appendChild(messagesEl);
  root.appendChild(form);
  win.appendChild(winHead);
  win.appendChild(root);

  const fab = el('button', 'asst-fab');
  fab.type = 'button';
  fab.setAttribute('aria-expanded', 'false');
  fab.setAttribute('aria-controls', 'assistant-window');
  fab.setAttribute('aria-label', 'Otomatik kulüp asistanını aç');
  fab.title = 'Kulüp Asistanı (otomatik yanıt)';
  fab.appendChild(svgIcon('i-voice'));
  fab.appendChild(el('span', 'asst-fab-label', 'Asistan'));

  widget.appendChild(win);
  widget.appendChild(fab);
  document.body.appendChild(widget);

  // Mobilde sayfanın en üstünde Asistan düğmesi hero metninin üstüne binmesin:
  // kısa bir kaydırmadan sonra görünür (pencere açıksa her zaman görünür)
  const compactMq = window.matchMedia('(max-width: 900px)');
  function syncFabIdle() {
    const idle = compactMq.matches && window.scrollY < 160 && win.hidden;
    widget.classList.toggle('asst-widget--idle', idle);
  }
  window.addEventListener('scroll', syncFabIdle, { passive: true });
  if (compactMq.addEventListener) compactMq.addEventListener('change', syncFabIdle);
  syncFabIdle();

  function setAssistantOpen(open) {
    win.hidden = !open;
    fab.setAttribute('aria-expanded', String(open));
    syncFabIdle();
    if (open) {
      scrollToBottom();
      const isDesktopPointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches && window.innerWidth > 900;
      if (isDesktopPointer) {
        requestAnimationFrame(() => input.focus());
      }
    }
  }

  fab.addEventListener('click', () => setAssistantOpen(win.hidden));
  closeWinBtn.addEventListener('click', () => {
    setAssistantOpen(false);
    fab.focus();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !win.hidden) {
      setAssistantOpen(false);
      fab.focus();
    }
  });
  document.querySelectorAll('[data-assistant-open]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault();
      setAssistantOpen(true);
    });
  });
  // İletişim çekmecesi açılırsa asistan penceresini kapat (çakışmasın)
  document.querySelectorAll('[data-drawer-open="contact"]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!win.hidden) setAssistantOpen(false);
    });
  });

  function openContactDrawerFromBot() {
    setAssistantOpen(false);
    const trigger = document.querySelector('[data-drawer-open="contact"]');
    if (trigger) trigger.click();
  }

  let history = [];
  function loadHistory() {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }
  function saveHistory() {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(-MAX_HISTORY)));
    } catch (_) {}
  }

  function scrollToBottom() {
    requestAnimationFrame(() => {
      messagesEl.scrollTop = messagesEl.scrollHeight;
    });
  }

  function renderBotReply(reply) {
    const bubble = el('div', 'asst-msg asst-msg--bot');
    if (reply.badges && reply.badges.length) {
      const meta = el('div', 'asst-meta');
      reply.badges.forEach(b => meta.appendChild(el('span', 'asst-badge', String(b))));
      bubble.appendChild(meta);
    }
    if (reply.title) bubble.appendChild(el('div', 'asst-msg-title', reply.title));
    if (reply.text) bubble.appendChild(el('p', 'asst-msg-text', reply.text));
    if (reply.bullets && reply.bullets.length) {
      const ul = el('ul', 'asst-list');
      reply.bullets.forEach(b => ul.appendChild(el('li', '', String(b))));
      bubble.appendChild(ul);
    }
    if (reply.copyValue) {
      const row = el('div', 'asst-copy-row');
      row.appendChild(el('span', 'asst-copy-val', reply.copyValue));
      const cbtn = el('button', 'asst-copy-btn', 'Kopyala');
      cbtn.type = 'button';
      cbtn.addEventListener('click', () => copyText(reply.copyValue, cbtn));
      row.appendChild(cbtn);
      bubble.appendChild(row);
    }
    if (reply.actions && reply.actions.length) {
      const actRow = el('div', 'asst-actions');
      reply.actions.forEach(act => {
        if (act.switchTab === 'contact') {
          const b = el('button', 'asst-action-btn' + (act.primary ? ' asst-action-btn--primary' : ''), act.label);
          b.type = 'button';
          b.addEventListener('click', openContactDrawerFromBot);
          actRow.appendChild(b);
        } else if (act.href) {
          const a = el('a', 'asst-action-btn' + (act.primary ? ' asst-action-btn--primary' : ''), act.label);
          a.href = act.href;
          if (act.external) {
            a.target = '_blank';
            a.rel = 'noopener';
          }
          actRow.appendChild(a);
        }
      });
      bubble.appendChild(actRow);
    }
    if (reply.followUps && reply.followUps.length) {
      const chips = el('div', 'asst-chips');
      reply.followUps.forEach(label => {
        const chip = el('button', 'asst-chip', label);
        chip.type = 'button';
        chip.addEventListener('click', () => handleQuery(label));
        chips.appendChild(chip);
      });
      bubble.appendChild(chips);
    }
    messagesEl.appendChild(bubble);
  }

  function renderWelcome() {
    renderBotReply({
      title: 'ESOGÜ E-Spor Asistanı',
      text: 'Merhaba! Kulüp üyeliği, anlaşmalı işletmeler, indirim kodları, Player Pass ve etkinlikler hakkında hızlıca yardımcı olabilirim.',
      followUps: STARTER_CHIPS
    });
  }

  function renderAll() {
    messagesEl.textContent = '';
    if (!history.length) {
      renderWelcome();
      return;
    }
    history.forEach(entry => {
      if (entry.role === 'user') {
        messagesEl.appendChild(el('div', 'asst-msg asst-msg--user', entry.text));
      } else if (entry.reply) {
        renderBotReply(entry.reply);
      }
    });
    scrollToBottom();
  }

  function handleQuery(rawText) {
    const clean = String(rawText || '').trim();
    if (!clean) return;
    history.push({ role: 'user', text: clean });
    messagesEl.appendChild(el('div', 'asst-msg asst-msg--user', clean));
    const reply = generateReply(clean);
    if (reply) {
      history.push({ role: 'bot', reply });
      renderBotReply(reply);
    }
    saveHistory();
    scrollToBottom();
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    const val = input.value;
    if (!val.trim()) return;
    input.value = '';
    handleQuery(val);
  });

  clearBtn.addEventListener('click', () => {
    history = [];
    saveHistory();
    renderAll();
    input.focus();
  });

  history = loadHistory();
  renderAll();
})();
