/* ESOGÜ E-Spor: bütün sayfaların ortak davranışı. İçerik data.js'ten, tema theme-boot.js'ten gelir. */

/* Açık/koyu görünüm ve ana sayfadaki oyun listesi. */
(function () {
  'use strict';
  var kok = document.documentElement;
  document.querySelectorAll('[data-mode-toggle]').forEach(function (b) {
    b.addEventListener('click', function () {
      kok.classList.toggle('light-mode');
      document.dispatchEvent(new CustomEvent('mod-degisti'));
    });
  });

  /* Oyun panelleri: biri hep açık kalır (sitedeki davranış) */
  var oyunlar = Array.prototype.slice.call(document.querySelectorAll('[data-oyun]'));
  function oyunAc(p) {
    oyunlar.forEach(function (o) {
      var acik = o === p;
      o.classList.toggle('acik', acik);
      o.querySelector('button').setAttribute('aria-expanded', String(acik));
    });
  }
  oyunlar.forEach(function (o) {
    o.addEventListener('click', function () { oyunAc(o); });
    if (matchMedia('(hover: hover)').matches) o.addEventListener('mouseenter', function () { oyunAc(o); });
  });
})();

/* Katılım bağlantıları data.js'ten gelir; HTML'deki adresler yalnızca yedektir. Boş bırakılan bağlantının düğmesi gizlenir. */
(function () {
  'use strict';
  function metin(x) { return typeof x === 'string' ? x.trim() : ''; }
  function bagla(secici, adres) {
    document.querySelectorAll(secici).forEach(function (a) { if (adres) a.href = adres; else a.hidden = true; });
  }
  if (typeof MEMBER_SIGNUP_URL !== 'undefined') {
    bagla('[data-member-signup]', metin(MEMBER_SIGNUP_URL));
    document.querySelectorAll('[data-signup-soon]').forEach(function (n) { n.hidden = Boolean(metin(MEMBER_SIGNUP_URL)); });
  }
  if (typeof TEAM_APPLY_URL !== 'undefined') bagla('[data-team-apply]', metin(TEAM_APPLY_URL));
  if (typeof MEETING_URL !== 'undefined') bagla('[data-meeting]', metin(MEETING_URL));
  if (typeof SPONSORSHIP_DECK_URL !== 'undefined') bagla('[data-deck]', metin(SPONSORSHIP_DECK_URL).replace(/^(?!https?:|\/|$)/, '/'));
  document.querySelectorAll('[data-yil]').forEach(function (n) { n.textContent = new Date().getFullYear(); });

  /* ?theme=, ?mode= ya da ?gun= ile önizleme yapılırken seçim sayfalar arasında korunur */
  var p = new URLSearchParams(location.search), tasinan = ['theme', 'mode', 'gun'].filter(function (x) { return p.get(x); });
  if (tasinan.length) document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="/"]'); if (!a || a.target === '_blank') return;
    var u = new URL(a.href);
    tasinan.forEach(function (x) { u.searchParams.set(x, x === 'mode' ? (document.documentElement.classList.contains('light-mode') ? 'light' : 'dark') : p.get(x)); });
    a.href = u.pathname + u.search + u.hash;
  }, true);
})();

/* Üst çubuk, menü, iletişim penceresi, e-posta kopyalama. */
(function () {
  'use strict';
  var ust = document.querySelector('body > .ust'), bolum = document.querySelectorAll('.giris, .oyunlar');
  var dar = matchMedia('(max-width: 760px) and (max-aspect-ratio: 3/2), (max-aspect-ratio: 17/20)');
  function cubuk() { /* çubuğun altında açılış ya da oyun görseli yoksa dolu zemin */
    var h = ust.offsetHeight, sahnede = Array.prototype.some.call(bolum, function (b) {
      if (b.classList.contains('oyunlar') && document.documentElement.classList.contains('light-mode')) return false; /* açık görünümde oyunlar koyu banttır */
      var r = b.getBoundingClientRect(); if (dar.matches && r.top < -24) return false;
      return r.top <= 0 && r.bottom >= h && b.querySelector('h1, h2').getBoundingClientRect().top > h;
    });
    ust.classList.toggle('dolu', !sahnede);
  }
  var bekle = 0;
  function sonra() { if (!bekle) bekle = requestAnimationFrame(function () { bekle = 0; cubuk(); }); }
  addEventListener('scroll', sonra, { passive: true }); addEventListener('resize', sonra); document.addEventListener('mod-degisti', sonra); cubuk();

  /* tarayıcı çubuğu rengi görünümle birlikte değişir */
  var renk = document.querySelector('meta[name="theme-color"]');
  function renkle() { renk.content = document.documentElement.classList.contains('light-mode') ? '#cfdaf0' : '#0d1127'; if (document.documentElement.dataset.tema !== 'none') renk.content = getComputedStyle(document.documentElement).getPropertyValue('--zemin').trim() || renk.content; }
  document.addEventListener('mod-degisti', renkle); renkle(); addEventListener('load', renkle);

  /* sürekli hareketi (salınım, kar) durdurma; tercih hatırlanır */
  var hareket = document.querySelector('.hareket');
  function hareketAyarla(dur) {
    hareket.setAttribute('aria-pressed', String(dur));
    document.dispatchEvent(new CustomEvent('hareket', { detail: dur }));
  }
  if (hareket) hareket.addEventListener('click', function () {
    var dur = hareket.getAttribute('aria-pressed') !== 'true'; hareketAyarla(dur);
    try { localStorage.setItem('esogu_hareket_durdu', dur ? '1' : ''); } catch (e) { /* gizli pencere */ }
  });
  try { if (hareket && localStorage.getItem('esogu_hareket_durdu')) hareketAyarla(true); } catch (e) { /* gizli pencere */ }

  /* dönem temasının içeriği (söz, sayaç, fener...) yalnızca tema günlerinde yüklenir */
  if (document.documentElement.dataset.tema !== 'none') { var ek = document.createElement('script'); ek.src = '/themes.js?v=1bca1f16'; document.body.appendChild(ek); }

  var menu = document.getElementById('menu');
  document.querySelectorAll('[data-ac]').forEach(function (b) {
    b.addEventListener('click', function () { if (menu && menu.open) menu.close(); document.getElementById(b.dataset.ac).showModal(); });
  });
  document.querySelectorAll('dialog').forEach(function (d) {
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-kapat], a[href^="#"]')) d.close(); });
  });
  matchMedia('(min-width: 981px)').addEventListener('change', function (e) { if (e.matches && menu && menu.open) menu.close(); });

  var bildir = document.getElementById('bildir');
  function kopyaBagla(b) {
    var yazi = b.querySelector('.yazi'), ilk = yazi.textContent, sayac = 0;
    b.addEventListener('click', function () {
      var adres = b.dataset.kopyala;
      function goster(tamam) {
        b.classList.toggle('tamam', tamam); yazi.textContent = tamam ? 'Kopyalandı' : adres;
        bildir.textContent = tamam ? adres + ' kopyalandı' : 'Kopyalanamadı. Adres: ' + adres;
        clearTimeout(sayac); sayac = setTimeout(function () { b.classList.remove('tamam'); yazi.textContent = ilk; bildir.textContent = ''; }, tamam ? 2000 : 8000);
      }
      if (navigator.clipboard) navigator.clipboard.writeText(adres).then(function () { goster(true); }, function () { goster(false); }); else goster(false);
    });
  }
  document.querySelectorAll('[data-kopyala]').forEach(kopyaBagla);
  window.kopyaDugmesi = function (deger, etiket) { /* işletme indirim kodu için */
    var b = document.querySelector('[data-kopyala]').cloneNode(true);
    b.dataset.kopyala = deger; b.setAttribute('aria-label', etiket); b.querySelector('.yazi').textContent = deger; kopyaBagla(b); return b;
  };
})();

/* Veriden kurulanlar (data.js): Player Pass özeti, işletme logoları ve duyurular. */
(function () {
  'use strict';
  var isler = typeof sponsors !== 'undefined' && Array.isArray(sponsors) ? sponsors.filter(function (s) { return s && s.id && s.name; }) : [];
  var duyurular = typeof ANNOUNCEMENTS !== 'undefined' && Array.isArray(ANNOUNCEMENTS) ? ANNOUNCEMENTS : [];
  function el(ad, sinif, yazi) { var e = document.createElement(ad); if (sinif) e.className = sinif; if (yazi) e.textContent = yazi; return e; }

  /* indirim koduyla çalışan çevrimiçi markalar Player Pass sayısına girmez */
  var passli = isler.filter(function (s) { return !s.promoCode; }), oran = [];
  passli.forEach(function (s) { ([].concat(s.perk || []).join(' ').match(/%\s?\d{1,2}/g) || []).forEach(function (m) { oran.push(+m.replace(/\D/g, '')); }); });
  var az = Math.min.apply(null, oran), cok = Math.max.apply(null, oran), aralik = oran.length ? '%' + az + (az === cok ? '' : '–' + cok) : '';
  duyurular.forEach(function (d) { if (d && d.text) d.text = d.text.replace('{isletme}', passli.length || '').replace('{indirim}', aralik).replace(/ {2,}/g, ' '); });

  var ozet = document.querySelector('[data-ozet]');
  if (ozet && aralik) { ozet.textContent = 'Player Pass ile ' + passli.length + ' anlaşmalı işletmede '; ozet.append(el('span', 'tek', aralik), ' indirim'); }
  var liste = document.querySelector('.isletmeler ul');
  if (liste) isler.forEach(function (s) {
    if (!s.logo) return;
    var li = el('li'), a = el('a'); a.href = '/sponsorlar#' + encodeURIComponent(s.id);
    function resim(yol, sinif) { var i = el('img', sinif); i.width = 96; i.height = 44; i.alt = s.shortName || s.name; i.src = '/' + yol.replace(/^\/+/, ''); a.append(i); }
    if (s.logoDark) { resim(s.logo, 'acikta'); resim(s.logoDark, 'koyuda'); } else resim(s.logo, s.id === 'wraith-esports' ? 'koyu-zemin' : '');
    li.append(a); liste.append(li);
  });
  /* tek satıra sığmayan logolar "+4" gibi tek bağlantıda toplanır; telefonda şerit parmakla kaydığı için hepsi durur */
  if (liste && liste.children.length) (function () {
    var hepsi = Array.prototype.slice.call(liste.children), fazla = el('li', 'fazla'), a = el('a'), telefon = matchMedia('(max-width: 760px) and (max-aspect-ratio: 3/2), (max-aspect-ratio: 17/20)'), son = 0;
    a.href = '/sponsorlar'; fazla.append(a); liste.append(fazla);
    function sigdir() {
      var n = hepsi.length; hepsi.forEach(function (x) { x.hidden = false; }); fazla.hidden = true;
      if (telefon.matches) return;
      while (n > 1 && liste.scrollWidth > liste.clientWidth + 1) {
        hepsi[--n].hidden = true; fazla.hidden = false;
        a.textContent = '+' + (hepsi.length - n); a.setAttribute('aria-label', (hepsi.length - n) + ' anlaşmalı işletme daha');
      }
    }
    addEventListener('resize', function () { cancelAnimationFrame(son); son = requestAnimationFrame(sigdir); });
    if (document.fonts) document.fonts.ready.then(sigdir);
    sigdir();
  })();

  var serit = document.querySelector('.serit'), GORSEL = { member: 'd-pass', team: 'd-ekip', finals: 'd-final' }, simdi = Date.now();
  if (serit) duyurular.forEach(function (d) { /* tarihli duyuru yalnızca kendi aralığında görünür */
    if (!d || !d.title || (d.startDate && simdi < new Date(d.startDate + 'T00:00')) || (d.endDate && simdi > new Date(d.endDate + 'T23:59:59'))) return;
    var li = el('li', 'duyuru'), g = el('div', 'd-gorsel ' + (d.image ? 'd-foto' : GORSEL[d.visual] || 'd-ekip')), m = el('div');
    li.dataset.ad = d.name || d.tag || d.title;
    if (d.image) { var i = el('img'); i.src = /^https?:/.test(d.image) ? d.image : '/' + d.image.replace(/^\/+/, ''); i.alt = d.alt || ''; i.loading = 'lazy'; g.append(i); } else g.setAttribute('aria-hidden', 'true');
    m.append(el('h3', '', d.title)); if (d.text) m.append(el('p', '', d.text));
    if (/^(https?:\/\/|\/(?!\/)|#)/.test(d.link || '')) {
      var a = el('a', 'btn-3d'); a.href = d.link.replace(/^\/#/, '#'); a.append(el('span', 'btn-top', d.linkText || 'Ayrıntılar'));
      if (/^(https?:|\/(whatsapp|sesli-kanal|kayit)$)/.test(d.link)) { a.target = '_blank'; a.rel = 'noopener'; } m.append(a);
    }
    li.append(g, m); serit.append(li);
  });
})();

/* Duyurular: yerel yatay kaydırma (parmakla da çalışır), düğmeler ve otomatik geçiş. */
(function () {
  'use strict';
  var bant = document.querySelector('.duyurular'); if (!bant) return;
  var serit = bant.querySelector('.serit'), azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hepsi = Array.prototype.slice.call(serit.children); if (!hepsi.length) { bant.hidden = true; return; }
  var sekme = bant.querySelector('.sekmeler'); /* kaç duyuru olduğu ve konuları hep görünür */
  hepsi.forEach(function (d, i) {
    var b = document.createElement('button'); b.type = 'button'; b.textContent = d.dataset.ad;
    b.addEventListener('click', function () { kac.removeAttribute('aria-live'); git(i); kur(); }); sekme.append(b);
  });
  var no = 0, sayac = 0, durdur = bant.querySelector('.durdur'), kac = bant.querySelector('.kac'), engel = { uzeri: false, odak: false, gorunmez: true }, durdu = azHareket;
  function yaz() {
    kac.textContent = hepsi[no].dataset.ad + ', ' + (no + 1) + ' / ' + hepsi.length;
    Array.prototype.forEach.call(sekme.children, function (b, i) { if (i === no) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    hepsi.forEach(function (d, i) { d.inert = i !== no; });
  }
  function git(i) {
    no = (i + hepsi.length) % hepsi.length; yaz();
    serit.scrollTo({ left: no * serit.clientWidth, behavior: azHareket ? 'auto' : 'smooth' });
  }
  function kur() {
    clearTimeout(sayac); bant.classList.remove('doluyor');
    if (durdu || document.hidden || engel.uzeri || engel.odak || engel.gorunmez || hepsi.length < 2) return;
    void bant.offsetWidth; bant.classList.add('doluyor');
    sayac = setTimeout(function () { kac.setAttribute('aria-live', 'off'); git(no + 1); kur(); }, 7000);
  }
  bant.querySelectorAll('[data-yon]').forEach(function (b) { b.addEventListener('click', function () { kac.removeAttribute('aria-live'); git(no + +b.dataset.yon); kur(); }); });
  var t = 0;
  serit.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(function () { var i = Math.round(serit.scrollLeft / serit.clientWidth); if (i !== no && hepsi[i]) { no = i; yaz(); kur(); } }, 120); }, { passive: true });
  serit.addEventListener('keydown', function (e) { if (e.target !== serit) return; var y = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (y) { e.preventDefault(); git(no + y); } });
  addEventListener('resize', function () { serit.scrollTo({ left: no * serit.clientWidth, behavior: 'auto' }); });
  function durum() { durdur.setAttribute('aria-pressed', String(durdu)); durdur.setAttribute('aria-label', durdu ? 'Otomatik geçişi başlat' : 'Otomatik geçişi durdur'); }
  durdur.addEventListener('click', function () { durdu = !durdu; engel.odak = false; durum(); kur(); });
  bant.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { engel.uzeri = true; kur(); } });
  bant.addEventListener('pointerleave', function () { engel.uzeri = false; kur(); });
  bant.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible')) { engel.odak = true; kur(); } });
  bant.addEventListener('focusout', function () { engel.odak = false; kur(); });
  document.addEventListener('visibilitychange', kur);
  new IntersectionObserver(function (g) { engel.gorunmez = !g[0].isIntersecting; kur(); }, { threshold: .4 }).observe(bant);
  durdur.hidden = azHareket; if (hepsi.length < 2) bant.querySelector('.gecis').hidden = true;
  durum(); yaz();
})();

/* Sunum düzeni: fare tekerleği ya da dokunmatik yüzeyde ya da parmakla tek hareket, tek bölüm.
   Klavyeyi tarayıcının kendi oturtması (scroll-snap) yürütür. Ekrandan uzun bölümde kenara gelene kadar normal kayar. */
(function () {
  'use strict';
  var kok = document.documentElement; if (!kok.classList.contains('sunum')) return;
  var uygun = matchMedia('(min-height: 560px)'), azHareket = matchMedia('(prefers-reduced-motion: reduce)');
  var kilit = false, sayac = 0, sonOlay = 0, sonGuc = 0;
  function duraklar() {
    return Array.prototype.filter.call(document.querySelectorAll('.ilk-ekran, .duyurular, .oyunlar, .katil, .katil article, footer'), function (b) { return getComputedStyle(b).scrollSnapAlign !== 'none'; })
      .map(function (b) { var ust = parseFloat(getComputedStyle(kok).scrollPaddingTop) + parseFloat(getComputedStyle(b).scrollMarginTop || 0), r = b.getBoundingClientRect(); return { y: Math.max(0, Math.round(r.top + scrollY - ust)), alt: r.bottom + scrollY }; });
  }
  function sonraki(yon, yer) { /* gidilecek konum; uzun bölümün içindeyse ya da sayfa bittiyse null */
    var d = duraklar(), no = 0, son = kok.scrollHeight - innerHeight;
    d.forEach(function (b, i) { if (b.y <= yer + 4) no = i; });
    if (yon > 0 ? d[no].alt > yer + innerHeight + 4 : yer > d[no].y + 4) return null;
    var h = d[no + yon]; if (!h) return null;
    var y = Math.min(son, yon < 0 && h.alt - h.y > innerHeight ? h.alt - innerHeight : h.y);
    return Math.abs(y - yer) < 2 ? null : y;
  }
  function git(y) {
    kilit = true; clearTimeout(sayac); sayac = setTimeout(ac, 1400);
    scrollTo({ top: y, behavior: azHareket.matches ? 'auto' : 'smooth' });
  }
  function ac() { clearTimeout(sayac); kilit = false; }
  addEventListener('scrollend', function () { if (kilit) { clearTimeout(sayac); sayac = setTimeout(ac, 60); } });
  addEventListener('wheel', function (e) {
    if (!uygun.matches || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || document.querySelector('dialog[open]') || e.target.closest('.asst-window')) return;
    var simdi = performance.now(), guc = Math.abs(e.deltaY), yeni = simdi - sonOlay > 140 || guc > sonGuc * 1.4 + 8; /* dokunmatik yüzeyin sönen ataleti yeni hareket sayılmaz */
    sonOlay = simdi; sonGuc = guc;
    if (kilit) { e.preventDefault(); return; }
    var h = sonraki(e.deltaY > 0 ? 1 : -1, scrollY); if (h === null) return;
    e.preventDefault(); if (yeni) git(h);
  }, { passive: false });
  /* parmak: kısa kaydırma da bir sonraki bölüme geçirir, yarı yolda geri dönmez */
  var dok = null;
  addEventListener('touchstart', function (e) {
    dok = uygun.matches && e.touches.length === 1 && !e.target.closest('dialog, .asst-window') ? { x: e.touches[0].clientX, y: e.touches[0].clientY, s: scrollY } : null;
  }, { passive: true });
  addEventListener('touchend', function (e) {
    if (!dok || e.touches.length) return;
    var b = dok, dx = e.changedTouches[0].clientX - b.x, dy = e.changedTouches[0].clientY - b.y; dok = null;
    if (Math.abs(dy) < 36 || Math.abs(dy) < Math.abs(dx) * 1.2) return;
    var h = sonraki(dy < 0 ? 1 : -1, b.s); if (h !== null) git(h);
  }, { passive: true });
  addEventListener('touchcancel', function () { dok = null; }, { passive: true });
})();

/* Yukarı düğmesi: ilk ekran geçilince çıkar, halkası sayfada inilen oran kadar dolar, basınca doğrudan en başa götürür */
(function () {
  'use strict';
  var dugme = document.querySelector('.yukari'); if (!dugme) return;
  var kok = document.documentElement, dolan = dugme.querySelector('.dolan'), serit = document.querySelector('.gecis'), sira = 0;
  function yenile() {
    sira = 0;
    var yol = kok.scrollHeight - innerHeight, gor = scrollY > 420 && yol > innerHeight * .75;
    /* telefonda duyuru sekmeleri düğmenin yerine denk gelir; o sırada çekilir */
    if (gor && serit) {
      var s = serit.getBoundingClientRect(), y = dugme.offsetTop;
      if (s.right > dugme.offsetLeft && s.top < y + dugme.offsetHeight + 8 && s.bottom > y - 8) gor = false;
    }
    dugme.classList.toggle('gorunur', gor);
    dolan.style.setProperty('--kalan', yol > 0 ? (100 - Math.min(1, Math.max(0, scrollY / yol)) * 100).toFixed(1) : '100');
  }
  function iste() { if (!sira) sira = requestAnimationFrame(yenile); }
  addEventListener('scroll', iste, { passive: true }); addEventListener('resize', iste); yenile();
  dugme.addEventListener('click', function () {
    scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    var ana = document.getElementById('icerik'); if (ana) ana.focus({ preventScroll: true }); /* düğme gizlenince klavye odağı kaybolmasın */
  });
})();

/* Ekipler: tıklanan açılır, diğerleri kapanır; biri hep açık kaldığı için düzen zıplamaz */
(function () {
  'use strict';
  var satir = document.querySelectorAll('.ekipler li');
  satir.forEach(function (li) {
    li.firstElementChild.addEventListener('click', function () {
      satir.forEach(function (x) { x.classList.toggle('acik', x === li); x.firstElementChild.setAttribute('aria-expanded', String(x === li)); });
    });
  });
})();

/* Sıradaki etkinlik (ana sayfa) ve kulüp etkinliklerinin arama motoru verisi. */
(function () {
  'use strict';
  var satir = document.getElementById('siradaki-etkinlik');
  if ((!satir && !document.getElementById('gunler')) || typeof EVENTS === 'undefined' || !Array.isArray(EVENTS)) return;
  var simdi = new Date();
  var liste = EVENTS.filter(function (e) { return e && e.title && e.date; }).map(function (e) {
    var saatli = /T\d/.test(e.date), t = new Date(saatli ? e.date : e.date + 'T00:00');
    return { e: e, t: t, saatli: saatli, bitti: saatli ? simdi - t > 3 * 36e5 : simdi - t >= 864e5 };
  }).filter(function (x) { return !isNaN(x.t) && !x.bitti; }).sort(function (a, b) { return a.t - b.t; });

  /* yaklaşan etkinlik yoksa satır hiç yer kaplamaz */
  if (satir && liste.length) {
    var x = liste[0], gun = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long' }).format(x.t), b = document.createElement('b');
    b.textContent = gun + (x.saatli ? ' ' + new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' }).format(x.t) : '');
    satir.append('Sıradaki etkinlik: ', b, ' ' + x.e.title);
    satir.hidden = false;
  }

  /* yalnızca clubOrganized: true olan yaklaşan etkinlikler arama motorlarına Event olarak bildirilir */
  function iso(s) { return /T\d{2}:\d{2}$/.test(s) ? s + ':00+03:00' : /T\d{2}:\d{2}:\d{2}$/.test(s) ? s + '+03:00' : s; }
  function tam(y) { return new URL(y, 'https://esoguespor.org/').href; }
  var bizim = liste.filter(function (x) { return x.e.clubOrganized === true; }).map(function (x) {
    var e = x.e, cevrimici = /online|çevrimiçi|sesli/i.test(e.place || ''), adres = tam(e.link || '/etkinlikler');
    var n = {
      '@type': 'Event', name: e.title, startDate: iso(e.date), eventStatus: 'https://schema.org/EventScheduled',
      eventAttendanceMode: 'https://schema.org/' + (cevrimici ? 'Online' : 'Offline') + 'EventAttendanceMode',
      location: cevrimici ? { '@type': 'VirtualLocation', url: adres } : { '@type': 'Place', name: e.place || 'Eskişehir', address: { '@type': 'PostalAddress', addressLocality: 'Eskişehir', addressCountry: 'TR' } },
      image: e.image ? tam(e.image) : 'https://esoguespor.org/img/marka/og-image.jpg?v=8284c549',
      description: [e.game, e.prize].filter(Boolean).join(', ') || 'ESOGÜ E-Spor Kulübü turnuva ve topluluk etkinliği.',
      organizer: { '@id': 'https://esoguespor.org/#organization' }
    };
    if (e.endDate) n.endDate = iso(e.endDate);
    if (e.link) n.url = adres;
    if (e.isFree === true) n.offers = { '@type': 'Offer', price: '0', priceCurrency: 'TRY', availability: 'https://schema.org/InStock', url: adres };
    return n;
  });
  if (bizim.length) {
    var s = document.createElement('script'); s.type = 'application/ld+json';
    s.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': bizim }).replace(/</g, '\\u003c');
    document.head.appendChild(s);
  }
})();
