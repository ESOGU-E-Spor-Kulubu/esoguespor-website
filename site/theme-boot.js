/* Dönem teması, açık/koyu görünüm ve ziyaret sayacı kuyruğu. Sayfa boyanmadan çalışsın diye <head> içinde, defer'siz. */
(function () {
  'use strict';

  /*
   * DÖNEM TEMASI AYARI (bütün sayfalar ve Player Pass için tek yer burasıdır)
   *   'auto'  : aşağıdaki takvime göre kendiliğinden açılır
   *   'none'  : bütün temaları kapatır
   *   'finals', 'winter', 'sakura', 'campus', 'halloween' : elle açar (millî günler yine önceliklidir)
   * Denemek için: adresin sonuna ?theme=winter, ?theme=none, ?mode=light ya da ?gun=2027-04-23 ekleyin.
   */
  var AYAR = 'auto';

  /* FİNAL HAFTASI: her yıl güncellenir (ilk ve son gün, yıl-ay-gün) */
  var FINAL_ILK = '2027-01-04', FINAL_SON = '2027-01-15';

  var TEMALAR = ['winter', 'finals', 'sakura', 'campus', 'halloween', 'oct29', 'may19', 'apr23', 'aug30', 'nov10', 'none'];
  var BAYRAM = ['oct29', 'may19', 'apr23', 'aug30'];

  function milliGun(n) { /* n: ay ve gün, 23 Nisan = 423 */
    if (n === 1110) return 'nov10';
    if (n >= 1028 && n <= 1030) return 'oct29';
    if (n >= 518 && n <= 520) return 'may19';
    if (n >= 422 && n <= 424) return 'apr23';
    if (n >= 829 && n <= 831) return 'aug30';
    return '';
  }
  function mevsim(n, gun) {
    if (gun >= FINAL_ILK && gun <= FINAL_SON) return 'finals';
    if (n >= 1224 || n <= 107) return 'winter';
    if (n >= 328 && n <= 410) return 'sakura';
    if (n >= 915 && n <= 1010) return 'campus';
    if (n >= 1024 && n <= 1102) return 'halloween';
    return 'none';
  }
  function bugununTemasi(d) {
    if (AYAR === 'none') return 'none';
    var iki = function (x) { return ('0' + x).slice(-2); }, ay = d.getMonth() + 1, g = d.getDate(), n = ay * 100 + g;
    return milliGun(n) || (AYAR !== 'auto' ? AYAR : mevsim(n, d.getFullYear() + '-' + iki(ay) + '-' + iki(g)));
  }

  var k = document.documentElement, p = new URLSearchParams(location.search), tema = p.get('theme'), gorunum = p.get('mode');
  k.classList.add('js');
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };

  if (TEMALAR.indexOf(tema) < 0) tema = bugununTemasi(p.get('gun') ? new Date(p.get('gun') + 'T12:00') : new Date());
  if (TEMALAR.indexOf(tema) < 0) tema = 'none';
  k.dataset.tema = tema;
  if (BAYRAM.indexOf(tema) >= 0) k.classList.add('bayram');

  try { gorunum = gorunum || localStorage.getItem('esogu_color_mode'); } catch (e) { /* gizli pencere */ }
  if (gorunum === 'light' && tema !== 'nov10') k.classList.add('light-mode'); /* 10 Kasım her zaman koyu ve renksizdir */
  document.addEventListener('mod-degisti', function () {
    try { localStorage.setItem('esogu_color_mode', k.classList.contains('light-mode') ? 'light' : 'dark'); } catch (e) { /* gizli pencere */ }
  });

  if (tema !== 'none') {
    var l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = '/themes.css?v=b43bcaf5'; l.setAttribute('blocking', 'render');
    document.head.appendChild(l);
  }
})();
