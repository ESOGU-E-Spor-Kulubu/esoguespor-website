/* Dönem temalarının içeriği ve Player Pass'teki hava. Yalnızca tema günlerinde yüklenir (script.js ekler). Tarihler ve hangi temanın açılacağı: theme-boot.js */
(function () {
  'use strict';
  var kok = document.documentElement, t = kok.dataset.tema, metin = document.querySelector('.giris .metin'), ana = !!metin && !document.body.classList.contains('ic');
  function el(ad, sinif, yazi) { var n = document.createElement(ad); if (sinif) n.className = sinif; if (yazi) n.textContent = yazi; return n; }
  var SOZ = {
    oct29: ['29 Ekim Cumhuriyet Bayramımız kutlu olsun!', 'Benim naçiz vücudum elbet bir gün toprak olacaktır, ancak Türkiye Cumhuriyeti ilelebet payidar kalacaktır.'],
    may19: ['19 Mayıs Atatürk’ü Anma, Gençlik ve Spor Bayramımız kutlu olsun!', 'Bütün ümidim gençliktedir.'],
    apr23: ['23 Nisan Ulusal Egemenlik ve Çocuk Bayramımız kutlu olsun!', 'Egemenlik kayıtsız şartsız milletindir.'],
    aug30: ['30 Ağustos Zafer Bayramımız kutlu olsun!', 'Zafer, “Zafer benimdir” diyebilenindir.'],
    nov10: ['Saygı, sevgi ve özlemle anıyoruz.', 'Beni görmek demek mutlaka yüzümü görmek değildir. Benim fikirlerimi, benim duygularımı anlıyorsanız ve hissediyorsanız bu kâfidir.']
  }[t];
  if (ana && SOZ) {
    var k = el('blockquote', 'tema-soz'), alt = el('div'); if (t === 'nov10') k.appendChild(el('p', 'saat', '09.05'));
    k.appendChild(el('b', '', SOZ[0])); k.appendChild(el('p', '', '“' + SOZ[1] + '”'));
    alt.appendChild(el('span', '', t === 'nov10' ? 'Mustafa Kemal Atatürk, 1881\u2013193∞' : 'Gazi Mustafa Kemal Atatürk'));
    if (t !== 'nov10' && !matchMedia('(prefers-reduced-motion: reduce)').matches && !kok.classList.contains('webgl-yok')) {
      var d = el('button', '', 'Kutla'); d.type = 'button'; d.addEventListener('click', function () { document.dispatchEvent(new Event('kutla')); scrollTo({ top: 0, behavior: 'smooth' }); }); alt.appendChild(d);
    }
    k.appendChild(alt); metin.appendChild(k);
  }
  if (ana && t === 'finals') { /* çalışma sayacı: 25 dakika odak, 5 dakika mola */
    var s = el('div', 'sayac'), ad = el('span'), sure = el('output'), bas = el('button'), gec = el('button'), sifir = el('button', '', 'Sıfırla'), mola = false, bitis = 0, kalan = 0, zaman = 0, baslik = document.title;
    s.setAttribute('role', 'group'); s.setAttribute('aria-label', 'Çalışma sayacı'); sure.setAttribute('aria-live', 'off'); ad.setAttribute('role', 'status');
    var yaz = function () {
      var x = Math.max(0, Math.round(kalan / 1000)), y = ('0' + Math.floor(x / 60)).slice(-2) + ':' + ('0' + x % 60).slice(-2);
      if (sure.textContent !== y) sure.textContent = y; bas.textContent = zaman ? 'Duraklat' : 'Başlat'; gec.textContent = mola ? '25 dk odaklan' : '5 dk mola'; document.title = zaman ? y + (mola ? ' mola' : ' odak') : baslik;
    };
    var dur = function () { clearInterval(zaman); zaman = 0; };
    var kur = function (m, not) { dur(); mola = m; kalan = (m ? 5 : 25) * 60000; ad.textContent = not || (m ? 'Mola' : 'Final haftası çalışma sayacı'); yaz(); };
    bas.addEventListener('click', function () {
      if (zaman) dur(); else { bitis = Date.now() + kalan; zaman = setInterval(function () { kalan = bitis - Date.now(); if (kalan <= 0) kur(!mola, mola ? 'Mola bitti, odaklanma zamanı' : 'Süre doldu, mola zamanı'); else yaz(); }, 250); }
      yaz();
    });
    gec.addEventListener('click', function () { kur(!mola); }); sifir.addEventListener('click', function () { kur(mola); });
    bas.type = gec.type = sifir.type = 'button'; [ad, sure, bas, gec, sifir].forEach(function (n) { s.appendChild(n); }); kur(false); metin.appendChild(s);
  }
  if (ana && kok.classList.contains('bayram')) document.getElementById('sahne').setAttribute('aria-label', 'Gönderde dalgalanan Türk bayrağı');
  if (ana && t === 'halloween' && !kok.classList.contains('webgl-yok')) { /* fener */
    var fn = el('button', 'fener', 'Feneri aç'); fn.type = 'button'; fn.setAttribute('aria-pressed', 'false');
    fn.addEventListener('click', function () { var a = fn.getAttribute('aria-pressed') !== 'true'; fn.setAttribute('aria-pressed', String(a)); fn.textContent = a ? 'Feneri kapat' : 'Feneri aç'; document.dispatchEvent(new CustomEvent('fener', { detail: a })); });
    metin.appendChild(fn);
  }
  if (ana && t === 'campus') {
    var b = el('section', 'adimlar'), h = el('h2', '', 'Yeni dönem başladı, hoş geldin'), ol = el('ol'); h.id = 'adim'; b.setAttribute('aria-labelledby', 'adim'); b.appendChild(h);
    [['Üye Ol', 'Ücretsiz üye kaydını doldur', typeof MEMBER_SIGNUP_URL === 'string' ? MEMBER_SIGNUP_URL.trim() : ''], ['WhatsApp Topluluğu', 'Anlık duyuruları kaçırma', '/whatsapp'], ['Sesli İletişim Kanalı', 'Takım arkadaşı ve lobiler', '/sesli-kanal'], ['Player Pass', 'Onaydan sonra kartını aç', '/pass']].forEach(function (x) {
      if (!x[2]) return;
      var li = el('li'), a = el('a'); a.href = x[2]; if (/^(https:|\/whatsapp|\/sesli-kanal)/.test(x[2])) { a.target = '_blank'; a.rel = 'noopener'; } a.appendChild(el('b', '', x[0])); a.appendChild(el('span', '', x[1])); li.appendChild(a); ol.appendChild(li);
    });
    b.appendChild(ol); metin.appendChild(b);
  }

  /* Player Pass: 3B sahne yok; yağış küçük bir tuvalde çizilir */
  var TUR = { winter: 'kar', sakura: 'yaprak', campus: 'kagit', halloween: 'kivilcim' }[t] || (kok.classList.contains('bayram') ? 'kagit' : '');
  if (document.body.classList.contains('pass') && TUR && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var giris = document.querySelector('.giris'), c = el('canvas', 'pass-hava'), x = c.getContext('2d'), W, H, P = [], son = 0, acik = true, durdu = false, oran = Math.min(devicePixelRatio || 1, 1.5);
    c.setAttribute('aria-hidden', 'true'); giris.insertBefore(c, giris.firstChild);
    var RENK = { winter: ['#e6f0ff'], sakura: ['#f6a9c6', '#fbd3e0', '#f38bb2'], campus: ['#5fd0c9', '#f79650', '#fbc94a', '#e8edff'], halloween: ['#ff7a18', '#a78bfa', '#ff7a18', '#34d399'] }[t] || ['#e30a17', '#fff3f2', '#e30a17'];
    var olc = function () { W = giris.clientWidth; H = giris.clientHeight; c.width = W * oran; c.height = H * oran; var n = Math.round(Math.min(W * H / (TUR === 'kar' ? 11000 : 21000), 130)); while (P.length < n) P.push({ x: Math.random(), y: Math.random(), z: Math.random(), a: Math.random() * 6.3, r: RENK[P.length % RENK.length] }); P.length = n; };
    var ciz = function (z) {
      if (!acik || durdu || document.hidden) { son = 0; return; }
      var dt = son ? Math.min((z - son) / 1000, .05) : 0; son = z; x.setTransform(oran, 0, 0, oran, 0, 0); x.clearRect(0, 0, W, H); var yon = TUR === 'kivilcim' ? -1 : 1, gun = kok.classList.contains('light-mode');
      P.forEach(function (p) {
        p.y += yon * dt * (18 + 34 * p.z) / H; p.x += dt * (TUR === 'yaprak' ? 14 : 0) / W; p.a += dt * (.5 + p.z); if (p.y > 1.03) { p.y = -.03; p.x = Math.random(); } if (p.y < -.03) { p.y = 1.03; p.x = Math.random(); } if (p.x > 1.02) p.x = -.02;
        var X = p.x * W + Math.sin(p.a) * 12, Y = p.y * H, b = TUR === 'yaprak' ? 5 + 6 * p.z : TUR === 'kagit' ? 3 + 3.5 * p.z : 1 + 2 * p.z;
        x.globalAlpha = (TUR === 'kivilcim' ? .3 + .5 * Math.abs(Math.sin(p.a * 2)) : .45 + .45 * p.z); x.fillStyle = TUR === 'kar' && gun ? '#fff' : p.r; x.save(); x.translate(X, Y); x.beginPath();
        if (TUR === 'kar' || TUR === 'kivilcim') x.arc(0, 0, b, 0, 7);
        else { x.rotate(p.a); x.scale(1, Math.max(.2, Math.abs(Math.cos(p.a * 1.4)))); if (TUR === 'kagit') x.rect(-b * .55, -b, b * 1.1, b * 2); else { x.moveTo(0, -b); x.bezierCurveTo(b * .95, -b * .7, b * .8, b * .6, 0, b * .85); x.bezierCurveTo(-b * .8, b * .6, -b * .95, -b * .7, 0, -b); } }
        x.fill(); x.restore();
      });
      requestAnimationFrame(ciz);
    };
    var basla = function () { if (!son) { son = performance.now(); requestAnimationFrame(ciz); } };
    new IntersectionObserver(function (e) { acik = e[0].isIntersecting; if (acik) basla(); }).observe(giris); new ResizeObserver(olc).observe(giris);
    document.addEventListener('visibilitychange', basla); document.addEventListener('hareket', function (e) { durdu = e.detail; if (!durdu) basla(); });
    try { durdu = Boolean(localStorage.getItem('esogu_hareket_durdu')); } catch (e) { /* gizli pencere */ }
  }
})();
