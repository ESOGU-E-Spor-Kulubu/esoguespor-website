/* İç sayfaların davranışı: SSS, işletme listesi, etkinlik takvimi. İçerik data.js dosyasından. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function el(ad, oz, ic) {
    var n = document.createElement(ad);
    Object.keys(oz || {}).forEach(function (k) {
      if (oz[k] === null || oz[k] === undefined || oz[k] === false) return;
      if (k === 'yazi') n.textContent = oz[k]; else n.setAttribute(k === 'sinif' ? 'class' : k, String(oz[k]));
    });
    (ic || []).forEach(function (c) { if (c) n.append(c); });
    return n;
  }
  function ikon(ad) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    s.setAttribute('class', 'ik'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#i-' + ad); s.append(u); return s;
  }
  function baglanti(yazi, href, etiket) { return el('a', { sinif: 'bag', href: href, target: '_blank', rel: 'noopener', 'aria-label': etiket }, [yazi, ikon('arrow-up-right')]); }
  function guvenli(u) { return /^https?:\/\//.test(u || ''); }

  /* ---------- Sıkça sorulan sorular ---------- */
  var sss = $('sss-liste');
  if (sss) {
    /* iki bağımsız sütun: bir yandaki cevap açılınca öbür sütun kaymaz; birden çok soru açık kalabilir */
    var yari = Math.ceil(FAQS.length / 2), sutun = [el('div'), el('div')];
    FAQS.forEach(function (s, n) {
      var git = [[/ekip başvuru/i, 'Ekibe Başvur', '/#ekip'], [/üye kaydı/i, 'Üye Ol', '/#katil'], [/WhatsApp/, 'WhatsApp topluluğu', '/whatsapp']].filter(function (g) { return g[0].test(s.a); }).slice(0, 2);
      sutun[n < yari ? 0 : 1].append(el('details', {}, [el('summary', { yazi: s.q }), el('div', { sinif: 'cevap' }, [el('p', { yazi: s.a })].concat(git.map(function (g) { return el('a', { sinif: 'bag', href: g[2], yazi: g[1] }); })))]));
    });
    sss.append(sutun[0], sutun[1]);
  }

  /* ---------- Neden ESOGÜ: seçilen pano genişler, diğerleri daralır ---------- */
  var panolar = document.querySelectorAll('.pano');
  panolar.forEach(function (p) {
    p.querySelector('button').addEventListener('click', function () {
      panolar.forEach(function (x) { var acik = x === p; x.classList.toggle('acik', acik); x.querySelector('button').setAttribute('aria-expanded', String(acik)); });
    });
  });

  /* ---------- Anlaşmalı işletmeler ---------- */
  var liste = $('isletme-liste');
  if (liste) {
    var KATEGORI = ['İnternet Kafe', 'Ekipman & Teknoloji', 'Kafe', 'Yeme & İçme'], BOLGE = ['Büyükdere', 'Eskibağlar', 'Yenibağlar', 'Tepebaşı', 'Adalar', 'Online'];
    var sira = function (d, x) { var i = d.indexOf(x); return i < 0 ? 99 : i; };
    var isler = sponsors.slice().sort(function (a, b) {
      return (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || sira(KATEGORI, a.category) - sira(KATEGORI, b.category) || a.name.localeCompare(b.name, 'tr');
    });
    var secili = { category: '', area: '' }, AD = { category: 'kategori', area: 'bolge' };
    var logo = function (i) {
      var yol = function (p) { return '/' + p.replace(/^\/+/, ''); };
      var img = function (p, c) { return el('img', { src: yol(p), sinif: c, width: 150, height: 84, alt: '', loading: 'lazy' }); };
      if (!i.logo) return el('div', { sinif: 'logo' });
      /* tek renkli açık yazılı logo, açık modda koyu zemine oturur */
      if (i.id === 'wraith-esports') return el('div', { sinif: 'logo' }, [img(i.logo, 'koyu-zemin')]);
      return el('div', { sinif: 'logo' }, i.logoDark ? [img(i.logo, 'acikta'), img(i.logoDark, 'koyuda')] : [img(i.logo)]);
    };
    var git = function (y, ik, u, etiket) { return el('a', { href: u, target: '_blank', rel: 'noopener', 'aria-label': etiket + ' (yeni sekme)' }, [ikon(ik), el('span', { yazi: y })]); };
    var satir = function (i) {
      /* oran ayrıca büyütülmez, cümlenin içinde renkle seçilir */
      var oran = function (a) { return a.split(/(%\s*\d+)/).filter(Boolean).map(function (x) { return x[0] === '%' ? el('b', { yazi: x }) : document.createTextNode(x); }); };
      var av = [].concat(i.perk || []);
      return el('li', { id: i.id, sinif: i.featured ? 'one-cikan' : null }, [
        logo(i),
        el('div', { sinif: 'tanim' }, [
          el('div', { sinif: 'ad' }, [
            el('h3', { yazi: i.name.replace(/-/g, '\u2011'), translate: 'no' }),
            el('p', { sinif: 'tur' }, [el('span', { yazi: i.category }), i.featured ? el('span', { sinif: 'rozet' }, [ikon('star'), 'Öne çıkan']) : null])
          ]),
          i.description ? el('p', { sinif: 'anlatim', yazi: i.description }) : null,
          el('p', { sinif: 'yer' }, [ikon('pin'), el('span', { yazi: i.location || i.area })])
        ]),
        el('div', { sinif: 'avantaj' }, [
          el('h4', { yazi: i.perkTitle || (i.promoCode && !i.mapUrl ? 'ESOGÜ Öğrenci Avantajı' : av.length > 1 ? 'Player Pass Avantajları' : 'Player Pass Avantajı') }),
          el('ul', { sinif: av.length > 1 ? 'cok' : null }, av.map(function (a) { return el('li', {}, oran(a)); })),
          i.promoCode ? el('div', { sinif: 'kod' }, [el('span', { yazi: 'İndirim kodu' }), window.kopyaDugmesi(i.promoCode, i.promoCode + ' kodunu kopyala')]) : null
        ]),
        el('div', { sinif: 'gitme' }, [
          guvenli(i.mapUrl) ? git('Harita', 'pin', i.mapUrl, i.name + ' konumunu haritada aç') : null,
          guvenli(i.url) ? (/instagram\.com/.test(i.url) ? git('Instagram', 'instagram', i.url, i.name + ' Instagram hesabı') : git('Web sitesi', 'arrow-up-right', i.url, i.name + ' web sitesi')) : null
        ])
      ]);
    };
    var uyan = function (k) { return isler.filter(function (i) { return ['category', 'area'].every(function (a) { return a === k || !secili[a] || i[a] === secili[a]; }); }); };
    var ciz = function () {
      var son = uyan();
      liste.replaceChildren.apply(liste, son.map(satir)); liste.hidden = !son.length; $('bos').hidden = !!son.length;
      var suz = secili.category || secili.area;
      $('sayi').textContent = suz ? isler.length + ' işletmeden ' + son.length + ' tanesi' : isler.length + ' anlaşmalı işletme ve marka';
      $('temizle').hidden = !suz;
      ['category', 'area'].forEach(function (k) {
        $(AD[k]).querySelectorAll('button').forEach(function (b) {
          b.setAttribute('aria-pressed', String(b.dataset.d === secili[k]));
          b.querySelector('small').textContent = uyan(k).filter(function (i) { return !b.dataset.d || i[k] === b.dataset.d; }).length;
        });
      });
      var u = new URL(location.href); ['category', 'area'].forEach(function (k) { if (secili[k]) u.searchParams.set(AD[k], secili[k]); else u.searchParams.delete(AD[k]); });
      history.replaceState(null, '', u);
    };
    var istek = new URLSearchParams(location.search);
    [['category', KATEGORI, 'Tümü'], ['area', BOLGE, 'Tüm bölgeler']].forEach(function (g) {
      var k = g[0], var_ = Array.from(new Set(isler.map(function (i) { return i[k]; }))).sort(function (a, b) { return sira(g[1], a) - sira(g[1], b); });
      if (var_.includes(istek.get(AD[k]))) secili[k] = istek.get(AD[k]);
      [''].concat(var_).forEach(function (d) {
        var b = el('button', { type: 'button', 'data-d': d, yazi: d || g[2] }); b.append(el('small'));
        b.addEventListener('click', function () { secili[k] = d; ciz(); });
        b.addEventListener('focus', function () { b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
        $(AD[k]).append(b);
      });
    });
    $('temizle').addEventListener('click', function () { secili.category = secili.area = ''; ciz(); $('kategori').querySelector('button').focus(); });
    ciz();
    var hedefe = function () {
      var id = decodeURIComponent(location.hash.slice(1));
      if (!isler.some(function (i) { return i.id === id; })) return;
      if (!$(id)) { secili.category = secili.area = ''; ciz(); }
      $(id).scrollIntoView({ block: 'center', behavior: azHareket ? 'auto' : 'smooth' });
      $(id).classList.remove('vurgu'); void $(id).offsetWidth; $(id).classList.add('vurgu');
    };
    addEventListener('hashchange', hedefe); if (document.readyState === 'complete') hedefe(); else addEventListener('load', hedefe);
  }

  /* ---------- Etkinlik takvimi ---------- */
  var gunler = $('gunler');
  if (gunler) {
    var OYUN = { lol: 'LoL', val: 'VALORANT', tft: 'TFT', gen: 'Genel' };
    var bic = function (o) { return new Intl.DateTimeFormat('tr-TR', o); };
    var ayUzun = bic({ month: 'long', year: 'numeric' }), ayKisa = bic({ month: 'long' }), haftaGun = bic({ weekday: 'long' }), gunTam = bic({ day: 'numeric', month: 'long', year: 'numeric' }), saat = bic({ hour: '2-digit', minute: '2-digit' });
    var anahtar = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    var buyuk = function (s) { return s.charAt(0).toLocaleUpperCase('tr') + s.slice(1); };
    var simdi = new Date(), gunBasi = function (d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
    var olaylar = EVENTS.map(function (e) {
      var saatli = /T\d/.test(e.date), t = new Date(saatli ? e.date : e.date + 'T00:00'), fark = Math.round((gunBasi(t) - gunBasi(simdi)) / 864e5), ms = t - simdi;
      var gecti = saatli ? ms < -3 * 36e5 : fark < 0;
      var durum = gecti ? 'Tamamlandı' : saatli && ms <= 0 ? 'Şu an oynanıyor' : fark === 0 ? (saatli ? 'Bugün ' + saat.format(t) : 'Bugün') : fark === 1 ? 'Yarın' : fark + ' gün kaldı';
      return { e: e, t: t, k: anahtar(t), saatli: saatli, gecti: gecti, durum: durum, o: e.gameCode || 'gen' };
    }).filter(function (x) { return !isNaN(x.t); }).sort(function (a, b) { return a.t - b.t; });
    var siradaki = olaylar.find(function (x) { return !x.gecti; }), ilk = siradaki || olaylar[olaylar.length - 1];
    var ay = ilk ? new Date(ilk.t.getFullYear(), ilk.t.getMonth(), 1) : new Date(simdi.getFullYear(), simdi.getMonth(), 1), oyun = '', gun = '';
    $('sakin').hidden = !!siradaki;

    var takvimBagi = function (x) {
      var p = function (d) { return d.toISOString().replace(/[-:]|\.\d{3}/g, ''); }, d = x.t;
      var ara = x.saatli ? p(d) + '/' + p(new Date(+d + 3 * 36e5)) : anahtar(d).replace(/-/g, '') + '/' + anahtar(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)).replace(/-/g, '');
      return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: x.e.title, dates: ara, details: [x.e.game && 'Oyun: ' + x.e.game, x.e.link && 'Ayrıntılar: ' + new URL(x.e.link, 'https://esoguespor.org/').href].filter(Boolean).join('\n'), location: x.e.place || '' });
    };
    var kart = function (x, no) {
      var e = x.e, dis = { target: '_blank', rel: 'noopener' };
      return el('li', { sinif: 'r-' + x.o + (no === 0 ? ' one' : ''), 'data-k': x.k }, [
        el('div', { sinif: 'tarih' }, [el('b', { yazi: x.t.getDate() }), el('span', { yazi: ayKisa.format(x.t) }), el('span', { yazi: haftaGun.format(x.t) })]),
        el('div', {}, [
          el('p', { sinif: 'tur' }, [el('b', { yazi: e.game || OYUN[x.o], translate: 'no' }), el('span', { yazi: x.durum })]),
          el('h3', { yazi: e.title }),
          el('div', { sinif: 'kunye' }, [
            el('span', {}, [ikon('clock'), x.saatli ? saat.format(x.t) : 'Saat açıklanacak']),
            e.place ? (guvenli(e.placeLink) ? el('a', { href: e.placeLink, target: '_blank', rel: 'noopener' }, [ikon('pin'), e.place]) : el('span', {}, [ikon('pin'), e.place])) : null,
            e.organizer ? el('span', {}, [ikon('users'), 'Düzenleyen: ' + e.organizer]) : null
          ]),
          el('div', { sinif: 'islem' }, x.gecti
            ? [guvenli(e.link) ? baglanti(e.pastLinkText || 'Etkinlik sayfası', e.link, e.title + ' etkinlik sayfası') : null]
            : [e.link ? el('a', { sinif: 'btn-3d', href: e.link, target: dis.target, rel: dis.rel }, [el('span', { sinif: 'btn-top', yazi: e.linkText || 'Kayıt Ol' })]) : null, baglanti('Takvime ekle', takvimBagi(x), e.title + ' etkinliğini Google Takvim’e ekle')])
        ])
      ]);
    };
    var listele = function () {
      var s = olaylar.filter(function (x) { return (!oyun || x.o === oyun) && (!gun || x.k === gun); });
      var gel = s.filter(function (x) { return !x.gecti; }), eski = s.filter(function (x) { return x.gecti; }).reverse();
      var ic = gel.map(kart), bas = gel.length;
      if (eski.length) { if (gel.length) ic.push(el('li', { sinif: 'ayrac', yazi: 'Geçmiş etkinlikler' })); ic = ic.concat(eski.map(function (x, n) { return kart(x, bas + n); })); }
      if (!s.length) ic.push(el('li', { sinif: 'bos-satir', yazi: olaylar.length ? 'Bu filtrede etkinlik yok. Başka bir oyun ya da tarih seçebilirsin.' : 'Yeni etkinlikler açıklandığında burada yer alacak.' }));
      $('etkinlik-liste').replaceChildren.apply($('etkinlik-liste'), ic);
      $('liste-ad').textContent = (gun ? gunTam.format(new Date(gun + 'T00:00')) : oyun ? OYUN[oyun] + ' etkinlikleri' : gel.length ? 'Yaklaşan etkinlikler' : 'Son etkinlikler');
      $('temizle').hidden = !(gun || oyun);
      gunler.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.k === gun)); });
    };
    var cizAy = function (yon) {
      $('ay-ad').textContent = buyuk(ayUzun.format(ay));
      var y = ay.getFullYear(), m = ay.getMonth(), bos = (ay.getDay() + 6) % 7, son = new Date(y, m + 1, 0).getDate(), onc = new Date(y, m, 0).getDate(), ic = [], n = 0, bugun = anahtar(simdi);
      for (var i = bos; i > 0; i--) ic.push(el('div', { sinif: 'yok', yazi: onc - i + 1, 'aria-hidden': 'true' }));
      for (i = 1; i <= son; i++) {
        var d = new Date(y, m, i), k = anahtar(d), s = olaylar.filter(function (x) { return x.k === k && (!oyun || x.o === oyun); }), bg = k === bugun;
        if (s.length) {
          n++;
          ic.push(el('button', { type: 'button', 'data-k': k, 'aria-pressed': 'false', sinif: 'r-' + s[0].o + (bg ? ' bugun' : ''), 'aria-label': gunTam.format(d) + ', ' + s.length + ' etkinlik' }, [String(i), el('span', { yazi: s.length > 1 ? s.length + ' etkinlik' : OYUN[s[0].o] }), s.length === 1 && s[0].saatli ? el('span', { sinif: 'saat', yazi: saat.format(s[0].t) }) : null]));
        } else ic.push(el('div', { sinif: bg ? 'bugun' : d < simdi ? 'gecmis' : null, 'aria-current': bg ? 'date' : null, yazi: i }));
      }
      gunler.replaceChildren.apply(gunler, ic);
      var havuz = olaylar.filter(function (x) { return !oyun || x.o === oyun; }), bosluk = $('ay-bos');
      bosluk.replaceChildren();
      if (!n) {
        bosluk.append(havuz.length ? 'Bu ayda etkinlik yok.' : oyun ? 'Bu oyun için etkinlik yok.' : 'Planlı etkinlik yok.');
        var h = havuz.find(function (x) { return !x.gecti; }) || havuz[havuz.length - 1];
        if (h) {
          var b = el('button', { type: 'button', yazi: buyuk(ayUzun.format(h.t)) + ' ayını göster' });
          b.addEventListener('click', function () { var g = new Date(h.t.getFullYear(), h.t.getMonth(), 1), yon = g > ay ? 1 : -1; ay = g; cizAy(yon); $('onceki').focus(); });
          bosluk.append(b);
        }
      }
      listele();
      if (yon && !azHareket) gunler.animate([{ opacity: 0, transform: 'translateX(' + yon * 12 + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.23,1,.32,1)' });
    };
    gunler.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { gun = gun === b.dataset.k ? '' : b.dataset.k; listele(); } });
    /* fareyle gezilen etkinlik ile takvimdeki günü birbirini gösterir */
    var esle = function (kutu, sec) {
      kutu.addEventListener('pointerover', function (e) {
        if (e.pointerType !== 'mouse') return;
        var h = e.target.closest('[data-k]'), k = h && h.dataset.k;
        document.querySelectorAll(sec).forEach(function (x) { x.classList.toggle('isaret', x.dataset.k === k); });
      });
      kutu.addEventListener('pointerleave', function () { document.querySelectorAll(sec).forEach(function (x) { x.classList.remove('isaret'); }); });
    };
    esle($('etkinlik-liste'), '#gunler button'); esle(gunler, '#etkinlik-liste > li');
    $('onceki').addEventListener('click', function () { ay = new Date(ay.getFullYear(), ay.getMonth() - 1, 1); cizAy(-1); });
    $('sonraki').addEventListener('click', function () { ay = new Date(ay.getFullYear(), ay.getMonth() + 1, 1); cizAy(1); });
    var oyunSec = function (o) {
      oyun = o; gun = '';
      $('oyun-sec').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.o === o)); });
      document.dispatchEvent(new CustomEvent('sahne-renk', { detail: o && o !== 'gen' ? o : null })); cizAy(0);
    };
    Object.keys(OYUN).forEach(function (o) {
      var b = el('button', { type: 'button', 'data-o': o, 'aria-pressed': 'false', sinif: 'r-' + o, yazi: OYUN[o], translate: 'no' });
      b.addEventListener('click', function () { oyunSec(oyun === o ? '' : o); });
      $('oyun-sec').append(b);
    });
    $('temizle').addEventListener('click', function () { oyunSec(''); $('oyun-sec').querySelector('button').focus(); });
    cizAy(0);
  }
})();
