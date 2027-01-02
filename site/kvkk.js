/* KVKK: okunan bölüm soldaki listede işaretlenir. */
(function () {
  'use strict';
  var bag = Array.prototype.slice.call(document.querySelectorAll('.bolumler a')), bas = bag.map(function (a) { return document.querySelector(a.getAttribute('href')); }), bekle = 0;
  function isaretle() {
    bekle = 0; var no = 0;
    bas.forEach(function (h, i) { if (h.getBoundingClientRect().top < innerHeight * .35) no = i; });
    bag.forEach(function (a, i) { if (i === no) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  addEventListener('scroll', function () { if (!bekle) bekle = requestAnimationFrame(isaretle); }, { passive: true });
  addEventListener('resize', isaretle); isaretle();
})();
