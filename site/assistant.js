/* ==========================================================================
   ESOGÜ E-SPOR — Sıfır API Maliyetli Yerel Kulüp Asistanı (assistant.js)
   - Yalnızca data.js'ten yanıt üretir: bilgi bankası (KNOWLEDGE), SSS, işletme, etkinlik ve duyuru listeleri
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
      ? '/' + SPONSORSHIP_DECK_URL.trim().replace(/^\/+/, '')
      : '';
  }

  function getMeetingUrl() {
    return typeof MEETING_URL === 'string' ? MEETING_URL.trim() : '';
  }

  // Sponsor kartını bot mesajına dönüştür
  function buildSponsorReply(sp) {
    const perks = Array.isArray(sp.perk) ? sp.perk : (sp.perk ? [String(sp.perk)] : []);
    const actions = [];
    if (sp.id) {
      actions.push({ label: 'Ayrıntılar', href: `/sponsorlar#${encodeURIComponent(String(sp.id))}`, primary: true });
    } else {
      actions.push({ label: 'Anlaşmalı İşletmeler', href: '/sponsorlar', primary: true });
    }
    if (sp.mapUrl) {
      actions.push({ label: 'Haritada Göster', href: sp.mapUrl, external: true });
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

  // Bilgi bankasındaki "links" anahtarlarının düğme karşılıkları
  const LINKS = {
    uye: () => (memberSignupUrl()
      ? { label: 'Üyelik Formu', href: memberSignupUrl(), external: true }
      : { label: 'Katılım Yolları', href: '/#katil' }),
    ekip: () => ({ label: 'Ekip Başvuru Formu', href: teamApplyUrl(), external: true }),
    katil: () => ({ label: 'Katılım Yolları', href: '/#katil' }),
    whatsapp: () => ({ label: 'WhatsApp Topluluğu', href: '/whatsapp', external: true }),
    sesli: () => ({ label: 'Sesli Kanal', href: '/sesli-kanal', external: true }),
    instagram: () => ({ label: 'Instagram', href: 'https://www.instagram.com/esogu_espor/', external: true }),
    x: () => ({ label: 'X', href: 'https://x.com/esoguespor', external: true }),
    linkedin: () => ({ label: 'LinkedIn', href: 'https://www.linkedin.com/company/esoguespor/', external: true }),
    eposta: () => ({ label: 'E-posta Gönder', href: 'mailto:iletisim@esoguespor.org' }),
    iletisim: () => ({ label: 'İletişim Kanalları', switchTab: 'contact' }),
    pass: () => ({ label: 'Player Pass Sayfası', href: '/pass' }),
    isletmeler: () => ({ label: 'Anlaşmalı İşletmeler', href: '/sponsorlar' }),
    isbirligi: () => ({ label: 'İş Birliği Detayları', href: '/sponsorlar#isbirligi' }),
    takvim: () => ({ label: 'Etkinlik Takvimi', href: '/etkinlikler' }),
    duyurular: () => ({ label: 'Duyurular', href: '/#duyurular' }),
    oyunlar: () => ({ label: 'Odak Oyunlar', href: '/#oyunlar' }),
    hakkimizda: () => ({ label: 'Hakkımızda', href: '/hakkimizda' }),
    sss: () => ({ label: 'Sıkça Sorulan Sorular', href: '/hakkimizda#sss' }),
    linkler: () => ({ label: 'Tüm Bağlantılar', href: '/linkler' }),
    kvkk: () => ({ label: 'KVKK Metni', href: '/kvkk' }),
    dosya: () => (getDeckUrl() ? { label: 'Sponsorluk Dosyası (PDF)', href: getDeckUrl(), external: true } : null),
    gorusme: () => (getMeetingUrl() ? { label: 'Görüşme Saati Seç', href: getMeetingUrl(), external: true, primary: true } : null),
    optimi: () => ({ label: 'optimi.gg', href: 'https://optimi.gg', external: true })
  };
  function buildActions(keys) {
    const list = (keys || []).map(k => (LINKS[k] ? LINKS[k]() : null)).filter(Boolean);
    return list.map((a, i) => (i === 0 ? Object.assign({ primary: true }, a) : a));
  }

  // --------------------------------------------------------------------------
  // Soru eşleştirme: her soruluş biçimi sözcük sözcük karşılaştırılır. Ekler, yaygın kısaltmalar ve küçük yazım
  // hataları tolere edilir; az geçen (ayırt edici) sözcükler daha ağır basar.
  // --------------------------------------------------------------------------
  const PHRASES = [
    [/\be[- ]?(spor|posta)/g, 'e$1'],
    [/\bleague of legends?\b/g, 'lol'],
    [/\bteamfight( tactics)?\b/g, 'tft'],
    [/\bis ?birlig/g, 'isbirlig'],
    [/\bplayer ?pass?\b/g, 'pass'],
    [/\b(wp|wpp|watsap|whatsap|watsapp|vatsap|whatsup)\b/g, 'whatsapp'],
    [/\bwhats app\b/g, 'whatsapp'],
    [/\b(insta|ig)\b/g, 'instagram'],
    [/\b(e?mail|mail)(?=[a-z]*\b)/g, 'eposta'],
    [/\b(valo|valorent)(?=[a-z]{0,3}\b)/g, 'valorant'],
    [/\b(ss|screenshot)\b/g, 'ekran goruntusu'],
    [/\b(sifre|parola)/g, 'pin'],
    [/\bkaydi|\bkaydol|\bkayd(?=[a-z])/g, 'kayit '],
    [/\bucretsiz|\bbedava|\bbeles\b|\bkac para\b|\bparali\b/g, 'ucret'],
    [/\bnezaman\b/g, 'ne zaman'],
    [/\bekipman/g, 'donanim'],
    [/([iu])yo(?=s|m|n|\b)/g, '$1yor'],
    [/\bnerde/g, 'nerede'],
    [/\bn[ae]p(?=[iau])/g, 'ne yap'],
    [/\bcs( ?go| ?2)?\b/g, 'cs2'],
    [/\bdark ?mode?\b/g, 'karanlik mod'],
    [/\b(naber|nasilsin|napiyorsun|ne haber)\b/g, 'merhaba'],
    [/\b(pc|laptop|bilgisayar)/g, 'bilgisayar'],
    [/\b(net|internet) ?(kafe|cafe)/g, 'internet kafe'],
    [/\bcafe/g, 'kafe'],
    [/\b(ogu|osmangazi)\b/g, 'esogu'],
    [/\banladolu\b/g, 'anadolu'],
    [/\btelim\b/g, 'telefonum']
  ];
  // Tek başına anlam taşımayan sözcükler
  const SKIP = new Set(('ve ile bir bi bu su o da de ki mi mu misin misiniz musun musunuz miyim muyum miyiz icin gibi ama fakat ya veya peki acaba ' +
    'lutfen yani iste hani sey ben sen biz siz bana beni benim sana size sizin bizim onun merhaba selam selamlar hocam kanka abi arkadaslar ' +
    'simdi hemen tam olarak the is a hakkinda ilgili dair ise eger cunku daha diye soyle soyler tesekkurler biraz artik hala falan filan').split(' '));
  // Soruyu kuran ama konuyu belirlemeyen sözcükler (düşük ağırlık)
  const WEAK = new Set(('en cok iyi ne nasil var yok hangi hangisi hangileri neler nedir olur oluyor olabilir olabilirim miydi istiyorum istiyoruz isterim yapmaliyim ' +
    'yapabilirim yapabilir yapilir yapiyor yapiyorsunuz gerek gerekiyor lazim bilgi alabilir alabilirim edebilir ediyor verir kadar sizde kulup kulube kulubun ' +
    'kulupte kulubunuz esogu espor kulubu yapmak etmek olmak musait mevcut ogrenmek').split(' '));

  const WEAK_STEMS = new Set(['ol', 'yap', 'et', 'iste', 'gerek', 'kulup', 'ver']);
  const isWeak = w => WEAK.has(w) || WEAK_STEMS.has(stem(w));
  // Soru sözcükleri: yanıtı ayırt eder ama tek başına eşleşme saydırmaz ("2+2 kaç eder" kulüp sorusu değildir)
  const ASKING = new Set('kac kacta kacinci nerede nereden nereye neresi nerde kim kime kimler kimin neden niye zaman bugun yarin'.split(' '));

  function prep(raw) {
    let t = norm(raw);
    PHRASES.forEach(([re, to]) => { t = t.replace(re, to); });
    const words = t.replace(/[^a-z0-9%]+/g, ' ').trim().split(' ').filter(Boolean);
    return Array.from(new Set(words.filter(w => !SKIP.has(w) && !/^(mi|mu)[a-z]{0,5}$/.test(w) && (w.length > 1 || w === 'x'))));
  }
  // Türkçe ekleri kabaca ayırır: odanız/odası → oda, ulaşabilirim/ulaşırım → ulaş
  const VERB = /(?:l[ae]n|[iu]l|[iu]?n)?(?:y?[ae]bil|m[ae](?=d|m|y|z)|m[iu](?=yor))?(?:[iu]?yor|[iuae]r|y?[ae]ca[kg]|y?[ae]c[ae]|[iu]?c[ae]|m[ae]l[iy]|d[iu]|t[iu]|m[iu]s|s[ae]|y?[ae]|m[ae])(?:y?[iu]m|y?[iu]z|s[iu]n|s[iu]n[iu]z|n[iu]z|l[ae]r|m|k|n)?$/;
  const NOUN = /(?:l[iu][kg]|l[ae]r|[iu]?m[iu]z|[iu]?n[iu]z|[iu]m|[iu]n|s[iu]|y?[iu]|y?[ae]|n?[dt][ae]|n?[dt][ae]n|n?[iu]n|y?l[ae]|m|n)$/;
  const stemCache = new Map();
  function stem(w) {
    if (stemCache.has(w)) return stemCache.get(w);
    let s = w.replace(/m[ae]k$/, '');
    const verb = /yor|[ae]bil|[ae]ca[kg]|m[ae]l[iy]|[iu]r[iu]|[iuae]r$|d[iu](m|k|n|niz|nuz|lar|ler)?$|s[ae]m$|[iu]c[ae][mnkz]$/.test(w) && !ASKING.has(w);
    if (s === w && verb) {
      const v = w.replace(VERB, '');
      if (v.length >= 2) s = v;
    }
    if (s === w && !ASKING.has(w)) {
      for (let i = 0; i < 4; i++) {
        const cut = s.replace(NOUN, '');
        if (cut === s || cut.length < 3) break;
        s = cut;
      }
    }
    s = s.replace(/g$/, 'k').replace(/b$/, 'p').replace(/d$/, 't');
    stemCache.set(w, s);
    return s;
  }
  // Aynı şeyi anlatan sözcükler. Her satır bir küme; sözcüğün başı tutması yeterli ("ucret" → ücreti, ücretli)
  const SYNONYMS = [
    'ucret para fiyat odeme oduyor odeniyor odeyecek aidat bedel',
    'kayit uye katil yazilmak yaziliyor basvur gir',
    'isletme mekan yerler yer dukkan nokta',
    'konus ulas iletisim gorus irtibat',
    'yemek yiye yiyebil restoran tatli karnim acik doyur',
    'fare mouse klavye kulaklik mousepad donanim',
    'birak ayril iptal sonlandir vazgec',
    'rank seviye elo demir bronz gumus gold altin platin elmas iron silver diamond immortal radiant master acemi',
    'robot bot yapay chatgpt',
    'bilgiler bilgim veri kisisel',
    'yaklasan onumuzdeki planlanan siradaki sonraki gelecek',
    'arkadas kardes baskasi sevgili adam',
    'bolum fakulte sinif muhendis hazirlik lisans',
    'karanlik koyu dark parlak aydinlik gece mod',
    'vize final but sinav',
    'kaybet kayip cal',
    'tasarim tasarla afis grafik poster logo',
    'baskan yonetici yonetim',
    'kabul tani uygula',
    'haber duyuru bildirim',
    'yardim destek gonullu',
    'sec secil secme kadro roster',
    'mezun bitir',
    'kisi kisilik ogrenci uye',
    'sil sildir',
    'foto fotograf'
  ].map(s => s.split(' '));
  const groupCache = new Map();
  function groupsOf(w) {
    if (!groupCache.has(w)) {
      groupCache.set(w, SYNONYMS.reduce((acc, list, i) => {
        if (list.some(s => w === s || (s.length >= 3 && w.startsWith(s) && w.length - s.length <= 7))) acc.push(i);
        return acc;
      }, []));
    }
    return groupCache.get(w);
  }
  // Ünsüz yumuşaması (kayıt/kaydı, kitap/kitabı) eşleşmeyi bozmasın
  const soft = w => w.replace(/d/g, 't').replace(/b/g, 'p').replace(/g/g, 'k');

  function editDistance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let before = [];
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], before[j - 2] + 1);
      }
      before = prev;
      prev = cur;
    }
    return prev[b.length];
  }

  const simCache = new Map();
  // İki sözcüğün benzerliği: 0–1
  function similarity(a, b) {
    if (a === b) return 1;
    const key = a + '|' + b;
    const hit = simCache.get(key);
    if (hit !== undefined) return hit;
    const x = soft(a);
    const y = soft(b);
    const short = Math.min(x.length, y.length);
    const long = Math.max(x.length, y.length);
    let out = 0;
    if (/\d/.test(a + b)) out = 0;
    else if (x === y) out = 0.98;
    else {
      let c = 0;
      while (c < short && x[c] === y[c]) c++;
      if (c === short && short >= 3) out = long - short <= (short === 3 ? 3 : short === 4 ? 4 : 8) ? 0.92 : 0;
      else if (c >= 5 && c / short >= 0.7) out = 0.84;
      else if (c === 4 && short <= 6) out = 0.72;
      const sx = stem(a);
      const sy = stem(b);
      if (out < 0.94 && sx === sy && sx.length >= 2) out = 0.94;
      else if (out < 0.9 && Math.min(sx.length, sy.length) >= 3 && Math.abs(sx.length - sy.length) === 1 && (sx.startsWith(sy) || sy.startsWith(sx))) out = 0.9;
      if (out < 0.8 && short >= 6 && x[0] === y[0]) {
        const head = y.length > x.length ? y.slice(0, x.length) : y;
        const max = short >= 9 ? 2 : 1;
        if (editDistance(x, y, max) <= max) out = 0.8;
        else if (x.length >= 6 && y.length > x.length && editDistance(x, head, 1) <= 1) out = 0.76;
      }
    }
    if (out < 0.78 && groupsOf(a).some(g => groupsOf(b).includes(g))) out = 0.78;
    simCache.set(key, out);
    return out;
  }

  // Bilgi bankası + SSS tek dizinde toplanır; ilk soruda bir kez kurulur
  let kbIndex = null;
  function getIndex() {
    if (kbIndex) return kbIndex;
    const items = [];
    const bank = typeof KNOWLEDGE !== 'undefined' && Array.isArray(KNOWLEDGE) ? KNOWLEDGE : [];
    bank.forEach(group => ((group && group.items) || []).forEach(it => {
      const q = [].concat((it && it.q) || []).filter(Boolean);
      if (q.length) items.push({ topic: group.topic, q, keys: [].concat(it.keys || []), a: it.a || '', links: it.links || [], live: it.live || '', weight: 1 });
    }));
    // Bankada aynen bulunan SSS soruları atlanır (bankanın resmi dilli yanıtı gösterilir);
    // SSS'ye sonradan eklenenler bankaya ayrıca yazılmasa da yanıtlanır
    const known = new Set([].concat(...items.map(it => it.q)).map(norm));
    getFaqs().filter(f => !known.has(norm(f.q))).forEach(f => items.push({ topic: '', q: [f.q], keys: [], a: f.a, links: ['sss'], live: '', weight: 0.94 }));
    const seen = new Map();
    items.forEach(it => {
      it.forms = it.q.map(prep).filter(f => f.length);
      it.keySets = it.keys.map(prep).filter(f => f.length);
      const stems = new Set();
      it.forms.forEach(f => f.forEach(w => stems.add(stem(w))));
      stems.forEach(s => seen.set(s, (seen.get(s) || 0) + 1));
    });
    const total = Math.log(items.length + 1);
    const weigh = w => {
      if (w === 'nasil' || w === 'hangi') return 0.35;
      if (isWeak(w)) return 0.22;
      if (ASKING.has(w)) return 0.45;
      const n = seen.get(stem(w)) || 0;
      return n ? Math.max(0.4, Math.min(1, Math.log((items.length + 1) / n) / total + 0.12)) : 0.55;
    };
    kbIndex = { items, weigh };
    return kbIndex;
  }

  // Soruyu dizindeki bütün soruluş biçimleriyle karşılaştırıp puana göre sıralar
  function rankItems(rawQuery) {
    const { items, weigh } = getIndex();
    const qWords = prep(rawQuery);
    if (!qWords.length) return [];
    const qWeights = qWords.map(weigh);
    const qTotal = qWeights.reduce((a, b) => a + b, 0);
    const topicCount = qWords.filter(w => !isWeak(w) && !ASKING.has(w)).length;
    const ranked = [];
    items.forEach(item => {
      let best = 0;
      let bestForm = null;
      let share = 0;
      const reach = qWords.map(() => 0);
      item.forms.forEach(form => {
        let hitQ = 0;
        let strong = 0;
        const covered = form.map(() => 0);
        qWords.forEach((w, i) => {
          let top = 0;
          form.forEach((f, j) => {
            const s = similarity(w, f);
            if (s > top) top = s;
            if (s > covered[j]) covered[j] = s;
          });
          hitQ += top * qWeights[i];
          if (top > reach[i]) reach[i] = top;
          if (top >= 0.76 && !isWeak(w) && !ASKING.has(w)) strong += 1;
        });
        // Yalnızca "ne, nasıl, var" gibi sözcükler tutuyorsa eşleşme sayılmaz (sorunun tamamı öyle değilse)
        if (!strong && qWords.some(w => !isWeak(w) && !ASKING.has(w))) return;
        let hitF = 0;
        let fTotal = 0;
        form.forEach((f, j) => { const w = weigh(f); fTotal += w; hitF += covered[j] * w; });
        const p = hitQ / qTotal;
        const r = hitF / fTotal;
        const score = p + r ? (2 * p * r) / (p + r) : 0;
        if (score > best) { best = score; bestForm = form; share = topicCount ? strong / topicCount : 1; }
      });
      // Sorudaki sözcüklerin konunun öteki soruluş biçimlerinde geçmesi de puan kazandırır
      const cover = reach.reduce((acc, s, i) => acc + s * qWeights[i], 0) / qTotal;
      let score = (best * 0.75 + cover * 0.25) * item.weight;
      // Anahtar sözcükler: hepsi geçiyorsa puan, geçen sözcük sayısıyla artar
      item.keySets.forEach(set => {
        let sum = 0;
        for (const k of set) {
          const top = Math.max(...qWords.map(w => similarity(w, k)));
          if (top < 0.78) return;
          sum += top * (isWeak(k) ? 0.5 : 1);
        }
        const s = Math.min(0.92, 0.46 + 0.11 * sum + cover * 0.16);
        if (s > score) { score = s; bestForm = set; share = 1; }
      });
      if (score > 0 && bestForm) ranked.push({ item, score, form: bestForm, share });
    });
    return ranked.sort((a, b) => b.score - a.score);
  }

  const firstPerk = sp => (Array.isArray(sp.perk) ? sp.perk[0] : sp.perk) || '';
  const perkLine = sp => `${sp.shortName || sp.name}${sp.area ? ` (${sp.area})` : ''}${firstPerk(sp) ? ': ' + firstPerk(sp) : ''}`;
  const percents = sp => (String([].concat(sp.perk || []).join(' ')).match(/%\s?\d+/g) || []).map(s => Number(s.replace(/\D/g, '')));
  const eventLine = ev => {
    const d = new Date(ev.date);
    const day = d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    const hour = /T\d/.test(ev.date) ? ' ' + String(ev.date).slice(11, 16) : '';
    return `${day}${hour}: ${ev.title}${ev.place ? ', ' + ev.place : ''}${ev.organizer ? ` (düzenleyen: ${ev.organizer})` : ''}`;
  };

  // Yanıttaki {isletme}, {passIsletme}, {oran} alanlarını güncel listeden doldurur
  function fillText(text) {
    const all = getSponsors();
    const local = all.filter(sp => !sp.promoCode);
    const nums = local.reduce((acc, sp) => acc.concat(percents(sp)), []);
    const min = Math.min(...nums);
    const max = Math.max(...nums);
    return String(text || '')
      .replace(/\{isletme\}/g, String(all.length))
      .replace(/\{passIsletme\}/g, String(local.length))
      .replace(/\{oran\}/g, nums.length ? (min === max ? `%${min}` : `%${min}–${max}`) : 'özel');
  }

  // Yanıtı data.js'teki güncel listelerden üreten konular
  function buildLive(item) {
    const [kind, arg] = item.live.split(/:(.+)/);
    const all = getSponsors();
    if (kind === 'events' || kind === 'past') {
      const upcoming = getUpcomingEvents();
      const list = kind === 'events'
        ? upcoming
        : (typeof EVENTS !== 'undefined' && Array.isArray(EVENTS) ? EVENTS : [])
            .filter(ev => ev && ev.date && !upcoming.includes(ev) && !Number.isNaN(new Date(ev.date).getTime()))
            .sort((a, b) => new Date(b.date) - new Date(a.date));
      if (!list.length) return null;
      return {
        text: kind === 'events' ? `Takvimde ${list.length} yaklaşan etkinlik bulunmaktadır:` : 'Takvimdeki geçmiş etkinlikler:',
        bullets: list.slice(0, 5).map(eventLine)
      };
    }
    if (kind === 'announcements') {
      const list = getAnnouncements();
      return list.length ? { text: 'Yayındaki duyurular:', bullets: list.slice(0, 5).map(a => a.title) } : null;
    }
    if (kind === 'partners' && all.length) {
      const more = all.length > 10 ? [`ve ${all.length - 10} işletme daha`] : [];
      return {
        text: `Şu anda ${all.length} anlaşmalı işletme ve markamız bulunmaktadır. İşletmenin adını yazarak konumunu ve avantajını görüntüleyebilirsiniz.`,
        bullets: all.slice(0, 10).map(perkLine).concat(more)
      };
    }
    if (kind === 'best') {
      const scored = all.map(sp => ({ sp, n: Math.max(0, ...percents(sp)) })).filter(x => x.n).sort((a, b) => b.n - a.n);
      if (!scored.length) return null;
      return { text: `En yüksek indirim oranı ${scored[0].sp.shortName || scored[0].sp.name} işletmesindedir. İlk üç işletme:`, bullets: scored.slice(0, 3).map(x => perkLine(x.sp)) };
    }
    if (kind === 'codes' || kind === 'category') {
      const list = all.filter(sp => (kind === 'codes' ? sp.promoCode : norm(sp.category) === norm(arg)));
      if (!list.length) return null;
      if (list.length === 1) return buildSponsorReply(list[0]);
      return { text: `${list.length} seçenek bulunmaktadır:`, bullets: list.map(sp => perkLine(sp) + (sp.promoCode ? ` (kod: ${sp.promoCode})` : '')) };
    }
    if (kind === 'partner') {
      const sp = all.find(s => s.id === arg);
      return sp ? buildSponsorReply(sp) : null;
    }
    if (kind === 'sponsorship') {
      return {
        text: 'Player Pass indirimi, turnuva ve etkinlik desteği ya da online indirim kodu üzerinden iş birliği yapılabilir. ' + (getMeetingUrl() ? 'Takvimimizden size uyan saati seçebilir veya e-posta gönderebilirsiniz.' : 'Sponsorluk ekibimize e-posta gönderebilirsiniz.'),
        copyValue: 'sponsor@esoguespor.org',
        copyLabel: 'Sponsorluk E-postası',
        actions: [
            ...(getMeetingUrl() ? [LINKS.gorusme()] : []),
            { label: 'E-posta Gönder', href: 'mailto:sponsor@esoguespor.org' },
            ...(getDeckUrl() ? [LINKS.dosya()] : []),
            LINKS.isbirligi()
        ]
      };
    }
    if (kind === 'topics') {
      const bank = typeof KNOWLEDGE !== 'undefined' && Array.isArray(KNOWLEDGE) ? KNOWLEDGE : [];
      return { followUps: bank.filter(g => g.items && g.items.length).map(g => g.items[0].q[0]) };
    }
    return null;
  }

  // Yanıtın altında önerilecek sorular: önce soruya yakın olanlar, sonra aynı konudan komşular
  function suggestions(item, ranked) {
    const { items } = getIndex();
    const near = ranked.filter(r => r.item !== item && r.item.topic && r.score >= 0.45).slice(0, 2).map(r => r.item);
    const same = items.filter(it => it.topic && it.topic === item.topic);
    const at = same.indexOf(item);
    const next = same.slice(at + 1).concat(same.slice(0, Math.max(at, 0)));
    return Array.from(new Set(near.concat(next))).filter(it => it !== item).slice(0, 3).map(it => it.q[0]);
  }

  function buildItemReply(item, ranked) {
    const live = item.live ? buildLive(item) : null;
    const reply = Object.assign({
      title: item.q[0],
      text: fillText(item.a),
      actions: buildActions(item.links),
      followUps: suggestions(item, ranked)
    }, live || {});
    if (!live && /iletisim@esoguespor\.org/.test(reply.text)) {
      reply.copyValue = 'iletisim@esoguespor.org';
      reply.copyLabel = 'Genel İletişim';
    }
    return reply;
  }

  const startsWord = (words, stem) => Boolean(stem) && words.some(w => w === stem || (stem.length >= 3 && w.startsWith(stem)));

  // Sorudaki işletme adı (ör. "leo", "pizzamax'ta indirim")
  function findNamedSponsor(words, text) {
    return getSponsors().find(sp => {
      const names = [sp.shortName, sp.name, String(sp.id || '').replace(/-/g, ' ')].map(norm).filter(Boolean);
      return names.some(n => ` ${text}`.includes(' ' + n)) ||
        names.some(n => n.split(' ').length > 1 && ` ${text}`.includes(' ' + n.split(' ').slice(0, 2).join(' '))) ||
        names.some(n => n.split(' ')[0].length >= 3 && startsWord(words, n.split(' ')[0]));
    });
  }

  // Yanıt sırası: selamlama → işletme adı → semt → bilgi bankası → yakın sorular → dürüst yedek yanıt
  function generateReply(rawQuery) {
    const q = norm(rawQuery);
    if (!q) return null;
    const words = q.replace(/[^a-z0-9]+/g, ' ').trim().split(' ');
    const topical = prep(rawQuery).filter(w => !isWeak(w));

    const GREET = /^(merhabalar?|selamlar|selam|slm|sa|as|selamun|aleykum|gunaydin|iyi|gunler|aksamlar|geceler|hey|hi|hello|naber|nasilsin|nasilsiniz)$/;
    if (/^(merhabalar|merhaba|selamlar|selam|slm|sa|selamun aleykum|gunaydin|iyi gunler|iyi aksamlar|iyi geceler|hey|hi|hello|naber|nasilsin)\b/.test(q) && words.length <= 4 && topical.length <= 1 && !findNamedSponsor(words, q)) {
      const r = rankItems(rawQuery)[0];
      if (!r || r.score < 0.6 || words.every(w => GREET.test(w))) {
        return {
          title: 'Merhaba',
          text: 'ESOGÜ E-Spor Kulübü asistanına hoş geldiniz. Üyelik, ekip, Player Pass, indirimler, etkinlikler, oyunlar ve sponsorluk hakkındaki sorularınızı yazabilirsiniz.',
          followUps: STARTER_CHIPS.slice(0, 4)
        };
      }
    }
    if (/^(cok )?(tesekkur|tesekkurler|sagol|sag ol|saol|eyvallah|eyw|tsk|harika|super|tamam|tamamdir|anladim)\b/.test(q) && words.length <= 4 && topical.length <= 2) {
      return {
        title: 'Rica ederiz',
        text: 'Başka bir sorunuz olursa buraya yazabilir veya doğrudan ekibimize ulaşabilirsiniz.',
        actions: [LINKS.iletisim()]
      };
    }

    // Hesap soruları kulüp sorusu değildir
    const isMath = /\d\s*([+*x×÷/]|çarpı|artı|eksi|bölü|kere)\s*\d/i.test(String(rawQuery));
    const ranked = isMath ? [] : rankItems(rawQuery);
    const best = ranked[0];

    const sponsor = findNamedSponsor(words, q);
    if (sponsor) {
      const first = norm(sponsor.shortName || sponsor.name).split(' ')[0];
      const bankKnows = topical.length > 1 && best && best.score >= 0.7 && best.form.some(f => f.startsWith(first));
      if (!bankKnows) return buildSponsorReply(sponsor);
    }
    const inArea = getSponsors().filter(sp => {
      const a = norm(sp.area);
      return a.length >= 4 && a !== 'online' && startsWord(words, a);
    });
    if (inArea.length && !(best && best.score >= 0.85)) {
      return {
        title: `${inArea[0].area} Bölgesindeki İşletmeler`,
        text: `Bu bölgede ${inArea.length} anlaşmalı işletmemiz bulunmaktadır:`,
        bullets: inArea.map(sp => `${sp.shortName || sp.name}${firstPerk(sp) ? ': ' + firstPerk(sp) : ''}`),
        actions: buildActions(['isletmeler']),
        followUps: ['İndirimi nasıl kullanırım?', 'Anlaşmalı işletmeler hangileri?']
      };
    }
    if (best && best.score >= 0.62 && (best.share >= 0.5 || best.score >= 0.75)) return buildItemReply(best.item, ranked);
    // Öne çıkan tek aday varsa yanıtla; birkaç yakın aday varsa hangisini sorduğunu kullanıcıya bırak
    if (best && best.score >= 0.56 && best.share >= 0.5 && (!ranked[1] || best.score - ranked[1].score >= 0.08)) return buildItemReply(best.item, ranked);
    const close = ranked.filter(r => r.item.topic && r.score >= 0.42 && r.share >= 0.5).slice(0, 4);
    if (close.length) {
      return {
        title: 'Bunu mu sormak istediniz?',
        text: 'Sorunuz tam olarak eşleştirilemedi. Aşağıdaki başlıklardan birini seçebilir veya sorunuzu daha ayrıntılı yazabilirsiniz.',
        actions: [LINKS.iletisim()],
        followUps: close.map(r => r.item.q[0])
      };
    }
    return {
      title: 'Bu konuda bilgi bulunmuyor',
      text: 'Asistan yalnızca kulübümüzle ilgili soruları yanıtlar. Aşağıdaki konulardan birini seçebilir veya sorunuzu doğrudan ekibimize iletebilirsiniz.',
      actions: [Object.assign({ primary: true }, LINKS.iletisim())],
      followUps: STARTER_CHIPS.slice(0, 4).concat('Neler sorabilirim?')
    };
  }

  // Node.js test ortamı için dışa aktarım
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { generateReply, norm, rankItems };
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
  status.appendChild(document.createTextNode('Otomatik yanıt verir'));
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
  input.placeholder = 'Sorunuzu yazın';
  input.setAttribute('aria-label', 'Kulüp asistanına sorunuzu yazın');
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

  function setAssistantOpen(open) {
    win.hidden = !open;
    fab.setAttribute('aria-expanded', String(open));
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
  document.querySelectorAll('[data-ac="iletisim-pencere"]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!win.hidden) setAssistantOpen(false);
    });
  });

  function openContactDrawerFromBot() {
    setAssistantOpen(false);
    const trigger = document.querySelector('[data-ac="iletisim-pencere"]');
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
      text: 'Merhaba. Kulüp üyeliği, anlaşmalı işletmeler, indirim kodları, Player Pass ve etkinlikler hakkındaki sorularınızı yazabilirsiniz.',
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
    const asked = el('div', 'asst-msg asst-msg--user', clean);
    messagesEl.appendChild(asked);
    const reply = generateReply(clean);
    if (reply) {
      history.push({ role: 'bot', reply });
      renderBotReply(reply);
    }
    saveHistory();
    // Uzun yanıtta başı görünsün: en alta değil, sorulan soruya kaydır
    requestAnimationFrame(() => {
      messagesEl.scrollTop += asked.getBoundingClientRect().top - messagesEl.getBoundingClientRect().top - 8;
    });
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

  // Sayfa sonundaki "Aklında bir soru mu var?" alanı asistanı açar ve soruyu sorar
  const sor = soru => {
    if (!soru.trim()) return;
    setAssistantOpen(true);
    handleQuery(soru);
  };
  document.querySelectorAll('[data-sor]').forEach(form => form.addEventListener('submit', e => {
    e.preventDefault();
    const alan = form.querySelector('input');
    if (!alan.value.trim()) { alan.focus(); return; }
    sor(alan.value);
    alan.value = '';
  }));
  document.querySelectorAll('[data-soru]').forEach(btn => btn.addEventListener('click', () => sor(btn.textContent)));
})();
