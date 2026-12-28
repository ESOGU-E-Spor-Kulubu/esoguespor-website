/* ==========================================================================
   ESOGÜ E-SPOR KULÜBÜ — Sponsorlar & İş Birlikleri Etkileşimleri
   Katı CSP uyumlu (sıfır inline style/script), data.js tabanlı dinamik kurgu.
   ========================================================================== */
(function () {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function el(tag, props, children) {
    const n = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else n.setAttribute(k, String(v));
    });
    (children || []).forEach(c => {
      if (!c) return;
      n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return n;
  }

  function icon(name) {
    const s = document.createElementNS(SVG_NS, 'svg');
    s.setAttribute('class', 'icon');
    s.setAttribute('aria-hidden', 'true');
    const u = document.createElementNS(SVG_NS, 'use');
    u.setAttribute('href', '#i-' + name);
    s.appendChild(u);
    return s;
  }

  function isSafeHttpUrl(raw) {
    if (!raw || typeof raw !== 'string') return false;
    try {
      const u = new URL(raw, window.location.href);
      return u.protocol === 'https:' || u.protocol === 'http:';
    } catch (_) {
      return false;
    }
  }

  function buildMonogram(name) {
    const cleaned = String(name || '')
      .replace(/\([^)]*\)/g, ' ')
      .replace(/^örnek\s*:\s*/i, '')
      .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
      .trim();
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (!parts.length) return 'ES';
    if (parts.length === 1) return parts[0].slice(0, 2).toLocaleUpperCase('tr-TR');
    return (parts[0][0] + parts[1][0]).toLocaleUpperCase('tr-TR');
  }

  function getTierClass(tier) {
    const t = String(tier || '').toLocaleLowerCase('tr-TR');
    if (t.includes('ana')) return 'sp-tier-badge sp-tier-badge--main';
    if (t.includes('etkinlik')) return 'sp-tier-badge sp-tier-badge--partner';
    return 'sp-tier-badge';
  }

  function getExternalLabel(url) {
    try {
      const host = new URL(url).hostname.toLowerCase();
      if (host.includes('instagram.com')) return { text: 'Instagram', icon: 'instagram' };
    } catch (_) {}
    return { text: 'Web Sitesi', icon: 'arrow-up-right' };
  }

  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // ==========================================================================
  // 1. Toast Bildirimi & Tek Tık E-posta Kopyalama (İkon Çapraz Geçişli)
  // ==========================================================================
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  let toastHideTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    clearTimeout(toastTimer);
    clearTimeout(toastHideTimer);
    toastEl.textContent = '';
    toastEl.appendChild(icon('check'));
    toastEl.appendChild(document.createTextNode(msg));
    toastEl.hidden = false;
    requestAnimationFrame(() => toastEl.classList.add('show'));
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
      toastHideTimer = setTimeout(() => {
        toastEl.hidden = true;
      }, 190);
    }, 2800);
  }
  window.showEsoguToast = showToast;

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.className = 'sr-only';
    ta.setAttribute('readonly', '');
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (_) {}
    ta.remove();
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    fallbackCopy(text);
    return Promise.resolve();
  }

  document.querySelectorAll('[data-copy-email]').forEach(btn => {
    const labelEl = btn.querySelector('.copy-btn-label');
    const defaultLabel = labelEl ? labelEl.textContent : '';
    let resetTimer = null;

    btn.addEventListener('click', () => {
      const email = (btn.getAttribute('data-copy-email') || '').trim();
      if (!email) return;
      copyText(email).then(() => {
        clearTimeout(resetTimer);
        btn.classList.add('is-copied');
        if (labelEl) labelEl.textContent = 'Kopyalandı';
        showToast(`${email} panoya kopyalandı!`);
        resetTimer = setTimeout(() => {
          btn.classList.remove('is-copied');
          if (labelEl) labelEl.textContent = defaultLabel;
        }, 2000);
      });
    });
  });

  // ==========================================================================
  // 2. Sponsor & Anlaşmalı İşletme Listesi (data.js -> sponsors)
  // ==========================================================================
  const rawList = typeof sponsors !== 'undefined' && Array.isArray(sponsors)
    ? sponsors
    : (typeof SPONSORS !== 'undefined' && Array.isArray(SPONSORS) ? SPONSORS : []);

  const CATEGORY_PRIORITY = [
    'internet kafe',
    'ekipman & teknoloji',
    'kafe',
    'kafe & kahve',
    'yeme & içme'
  ];

  const AREA_PRIORITY = [
    'büyükdere',
    'eskibağlar',
    'yenibağlar',
    'tepebaşı',
    'adalar',
    'online'
  ];

  function getCategoryRank(cat) {
    const key = String(cat || '').trim().toLocaleLowerCase('tr-TR');
    const idx = CATEGORY_PRIORITY.indexOf(key);
    return idx === -1 ? 99 : idx;
  }

  function compareCategories(a, b) {
    const ra = getCategoryRank(a);
    const rb = getCategoryRank(b);
    if (ra !== rb) return ra - rb;
    return String(a || '').localeCompare(String(b || ''), 'tr', { sensitivity: 'base' });
  }

  function getAreaRank(area) {
    const key = String(area || '').trim().toLocaleLowerCase('tr-TR');
    const idx = AREA_PRIORITY.indexOf(key);
    return idx === -1 ? 99 : idx;
  }

  function compareAreas(a, b) {
    const ra = getAreaRank(a);
    const rb = getAreaRank(b);
    if (ra !== rb) return ra - rb;
    return String(a || '').localeCompare(String(b || ''), 'tr', { sensitivity: 'base' });
  }

  function compareSponsors(a, b) {
    const featDiff = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    if (featDiff !== 0) return featDiff;
    const catDiff = compareCategories(a.category, b.category);
    if (catDiff !== 0) return catDiff;
    return String(a.name || '').localeCompare(String(b.name || ''), 'tr', { sensitivity: 'base' });
  }

  const items = rawList
    .filter(item => item && typeof item === 'object' && String(item.name || '').trim())
    .slice()
    .sort(compareSponsors);

  const gridEl = document.getElementById('sp-grid');
  const filterGroupsEl = document.getElementById('sp-filter-groups');
  const catRowEl = document.getElementById('sp-cat-row');
  const areaRowEl = document.getElementById('sp-area-row');
  const filtersEl = document.getElementById('sp-filters');
  const areaFiltersEl = document.getElementById('sp-area-filters');
  const filterMetaEl = document.getElementById('sp-filter-meta');
  const resultCountEl = document.getElementById('sp-result-count');
  const clearFiltersBtn = document.getElementById('sp-clear-filters');
  const emptyEl = document.getElementById('sp-empty');
  const emptyTitleEl = document.getElementById('sp-empty-title');
  const emptyDescEl = document.getElementById('sp-empty-desc');
  const emptyResetBtn = document.getElementById('sp-empty-reset');
  const emptyCollabBtn = document.getElementById('sp-empty-collab');
  const liveEl = document.getElementById('sp-filter-live');

  let activeCategory = 'ALL';
  let activeArea = 'ALL';
  let activeFilterAnims = [];
  let hasRenderedOnce = false;
  let highlightTimer = null;
  let catButtons = [];
  let areaButtons = [];

  function createBrandStage(item) {
    const monogram = buildMonogram(item.name);
    const stageClasses = ['sp-logo-stage'];
    if (item.logoBg === 'light') stageClasses.push('sp-logo-stage--light');
    else if (item.logoBg === 'dark') stageClasses.push('sp-logo-stage--dark');

    const wrap = el('div', { class: stageClasses.join(' ') });

    const renderFallback = () => {
      wrap.textContent = '';
      wrap.classList.add('is-monogram');
      wrap.setAttribute('aria-hidden', 'true');
      wrap.appendChild(el('span', { class: 'sp-monogram', text: monogram }));
    };

    const lightLogo = item.logo && typeof item.logo === 'string' ? item.logo.trim() : '';
    const darkLogo = item.logoDark && typeof item.logoDark === 'string' ? item.logoDark.trim() : '';

    if (lightLogo && darkLogo) {
      let failed = 0;
      const onErr = () => {
        failed += 1;
        if (failed >= 2) renderFallback();
      };
      const imgLight = el('img', {
        class: 'sp-logo-img sp-logo-img--light',
        src: lightLogo,
        alt: `${item.name} logosu`,
        loading: 'lazy',
        decoding: 'async'
      });
      const imgDark = el('img', {
        class: 'sp-logo-img sp-logo-img--dark',
        src: darkLogo,
        alt: `${item.name} logosu`,
        loading: 'lazy',
        decoding: 'async'
      });
      imgLight.addEventListener('error', onErr);
      imgDark.addEventListener('error', onErr);
      wrap.appendChild(imgDark);
      wrap.appendChild(imgLight);
    } else if (lightLogo || darkLogo) {
      const img = el('img', {
        class: 'sp-logo-img',
        src: lightLogo || darkLogo,
        alt: `${item.name} logosu`,
        loading: 'lazy',
        decoding: 'async'
      });
      img.addEventListener('error', renderFallback);
      wrap.appendChild(img);
    } else {
      renderFallback();
    }
    return wrap;
  }

  function normalizePerks(item) {
    const raw = Array.isArray(item.perks) ? item.perks : item.perk;
    if (Array.isArray(raw)) {
      return raw.map(v => String(v || '').trim()).filter(Boolean);
    }
    if (typeof raw === 'string' && raw.trim()) {
      return raw.split(/\r?\n/).map(v => v.trim()).filter(Boolean);
    }
    return [];
  }

  function buildSponsorCard(item) {
    const isFeatured = Boolean(item.featured);
    const classes = ['sp-card', 'spotlight-card'];
    if (isFeatured) classes.push('is-featured');

    const badges = [];
    if (item.tier) {
      badges.push(
        el('span', { class: getTierClass(item.tier) }, [
          isFeatured ? icon('star') : null,
          String(item.tier)
        ])
      );
    }
    if (item.category) {
      badges.push(el('span', { class: 'sp-cat-pill', text: String(item.category) }));
    }

    const mainCol = el('div', { class: 'sp-card-main' }, [
      el('div', { class: 'sp-head-meta' }, [
        badges.length ? el('div', { class: 'sp-badges' }, badges) : null,
        el('h3', { text: String(item.name) })
      ]),
      item.description ? el('p', { class: 'sp-desc', text: String(item.description) }) : null,
      item.location
        ? el('div', { class: 'sp-location' }, [
          icon('pin'),
          el('span', { text: String(item.location) })
        ])
        : null
    ]);

    const sideChildren = [];

    const perks = normalizePerks(item);
    const promoCode = item.promoCode && typeof item.promoCode === 'string' ? item.promoCode.trim() : '';
    const customPerkTitle = item.perkTitle && typeof item.perkTitle === 'string' ? item.perkTitle.trim() : '';
    const defaultPerkTitle = (promoCode && !isSafeHttpUrl(item.mapUrl))
      ? 'ESOGÜ Öğrenci Avantajı'
      : (perks.length > 1 ? 'Player Pass Avantajları' : 'Player Pass Avantajı');

    if (perks.length || promoCode) {
      const perkBodyChildren = [
        el('span', {
          class: 'sp-perk-label',
          text: customPerkTitle || defaultPerkTitle
        })
      ];

      if (perks.length) {
        perkBodyChildren.push(
          el('ul', { class: 'sp-perk-list' }, perks.map(p => el('li', { text: p })))
        );
      }

      if (promoCode) {
        const codeBtn = el('button', {
          type: 'button',
          class: 'sp-promo-btn',
          'aria-label': `${promoCode} indirim kodunu kopyala`
        }, [
          el('span', { class: 'sp-promo-caption', text: 'İndirim Kodu' }),
          el('span', { class: 'sp-promo-code', text: promoCode }),
          el('span', { class: 'sp-promo-copy', 'aria-hidden': 'true' }, [
            icon('copy'),
            icon('check')
          ])
        ]);

        let resetTimer = null;
        codeBtn.addEventListener('click', () => {
          copyText(promoCode).then(() => {
            clearTimeout(resetTimer);
            codeBtn.classList.add('is-copied');
            showToast(`${promoCode} indirim kodu panoya kopyalandı!`);
            resetTimer = setTimeout(() => {
              codeBtn.classList.remove('is-copied');
            }, 2000);
          });
        });

        perkBodyChildren.push(el('div', { class: 'sp-promo-row' }, [codeBtn]));
      }

      sideChildren.push(
        el('div', { class: 'sp-perk' }, [
          el('span', { class: 'sp-perk-icon', 'aria-hidden': 'true' }, [icon('card')]),
          el('div', { class: 'sp-perk-body' }, perkBodyChildren)
        ])
      );
    }

    const linkNodes = [];
    if (isSafeHttpUrl(item.mapUrl)) {
      linkNodes.push(
        el('a', {
          class: 'sp-link-pill',
          href: item.mapUrl,
          target: '_blank',
          rel: 'noopener noreferrer',
          'aria-label': `${item.name} konumunu haritada aç`
        }, [
          icon('pin'),
          'Haritada Aç'
        ])
      );
    }
    if (isSafeHttpUrl(item.url)) {
      const ext = getExternalLabel(item.url);
      linkNodes.push(
        el('a', {
          class: 'sp-link-pill',
          href: item.url,
          target: '_blank',
          rel: 'noopener noreferrer',
          'aria-label': `${item.name} — ${ext.text}`
        }, [
          icon(ext.icon),
          ext.text
        ])
      );
    }

    if (linkNodes.length) {
      sideChildren.push(el('div', { class: 'sp-card-links' }, linkNodes));
    }

    const sideCol = el('div', { class: 'sp-card-side' }, sideChildren);

    return el('article', {
      class: classes.join(' '),
      id: item.id || null,
      'data-sponsor-id': item.id || ''
    }, [createBrandStage(item), mainCol, sideCol]);
  }

  function cancelFilterAnims() {
    activeFilterAnims.forEach(anim => {
      try { anim.cancel(); } catch (_) {}
    });
    activeFilterAnims = [];
  }

  function syncUrlParams() {
    if (!window.history || typeof window.history.replaceState !== 'function') return;
    try {
      const u = new URL(window.location.href);
      u.searchParams.delete('category');
      u.searchParams.delete('area');
      if (activeCategory === 'ALL') u.searchParams.delete('kategori');
      else u.searchParams.set('kategori', activeCategory);
      if (activeArea === 'ALL') u.searchParams.delete('bolge');
      else u.searchParams.set('bolge', activeArea);
      const nextUrl = u.pathname + u.search + u.hash;
      window.history.replaceState(null, '', nextUrl);
    } catch (_) {}
  }

  function syncFilterButtons() {
    catButtons.forEach(b => {
      const active = b.getAttribute('data-cat') === activeCategory;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    areaButtons.forEach(b => {
      const active = b.getAttribute('data-area') === activeArea;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
  }

  function updateFilterMeta(filteredCount) {
    const hasFilter = activeCategory !== 'ALL' || activeArea !== 'ALL';
    if (filterMetaEl) {
      filterMetaEl.hidden = items.length === 0;
    }
    if (resultCountEl) {
      resultCountEl.textContent = hasFilter
        ? `${filteredCount} / ${items.length} anlaşmalı nokta`
        : `${items.length} anlaşmalı nokta`;
    }
    if (clearFiltersBtn) {
      clearFiltersBtn.hidden = !hasFilter;
    }
  }

  function announceFilter(filteredCount) {
    if (!liveEl) return;
    const parts = [];
    if (activeCategory !== 'ALL') parts.push(`Kategori: ${activeCategory}`);
    if (activeArea !== 'ALL') parts.push(`Bölge: ${activeArea}`);
    liveEl.textContent = parts.length
      ? `${parts.join(', ')}. ${filteredCount} kayıt gösteriliyor.`
      : `Tüm kategoriler ve bölgeler gösteriliyor, ${filteredCount} kayıt.`;
  }

  function renderSponsors(animateTransition) {
    if (!gridEl) return;

    const filtered = items.filter(x => {
      const catMatch = activeCategory === 'ALL' || String(x.category || '').trim() === activeCategory;
      const areaMatch = activeArea === 'ALL' || String(x.area || '').trim() === activeArea;
      return catMatch && areaMatch;
    });

    updateFilterMeta(filtered.length);
    cancelFilterAnims();
    gridEl.textContent = '';

    if (!filtered.length) {
      gridEl.hidden = true;
      if (emptyEl) {
        const isFilterEmpty = items.length > 0 && (activeCategory !== 'ALL' || activeArea !== 'ALL');
        if (emptyTitleEl) {
          emptyTitleEl.textContent = isFilterEmpty ? 'Bu Filtrede İşletme Bulunamadı' : 'Yeni İş Birlikleri Yolda';
        }
        if (emptyDescEl) {
          emptyDescEl.textContent = isFilterEmpty
            ? 'Seçili kategori ve bölge kombinasyonunda kayıtlı bir anlaşmalı nokta yok. Filtreleri sıfırlayarak tüm listeyi görebilirsin.'
            : 'Anlaşmalı işletme ve destekçi listemiz güncelleniyor. Markanızla ESOGÜ E-Spor topluluğunun parçası olmak isterseniz aşağıdan bize ulaşabilirsiniz.';
        }
        if (emptyResetBtn) emptyResetBtn.hidden = !isFilterEmpty;
        if (emptyCollabBtn) emptyCollabBtn.hidden = isFilterEmpty;
        emptyEl.hidden = false;
      }
      return;
    }

    gridEl.hidden = false;
    if (emptyEl) emptyEl.hidden = true;

    gridEl.classList.toggle('is-initial-enter', !hasRenderedOnce && !animateTransition);

    const frag = document.createDocumentFragment();
    const cards = filtered.map(item => {
      const card = buildSponsorCard(item);
      frag.appendChild(card);
      return card;
    });
    gridEl.appendChild(frag);
    hasRenderedOnce = true;

    // 3. Kategori / bölge geçişinde Web Animations API ile kesilebilir 180ms yumuşak geçiş
    if (animateTransition && typeof Element.prototype.animate === 'function') {
      if (reducedMotion) {
        const anim = gridEl.animate(
          [{ opacity: 0 }, { opacity: 1 }],
          { duration: 140, easing: 'ease-out', fill: 'both' }
        );
        activeFilterAnims.push(anim);
      } else {
        cards.forEach(card => {
          const anim = card.animate(
            [
              { opacity: 0, transform: 'translateY(8px) scale(0.99)' },
              { opacity: 1, transform: 'translateY(0) scale(1)' }
            ],
            {
              duration: 180,
              easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
              fill: 'both'
            }
          );
          activeFilterAnims.push(anim);
        });
      }
    }
  }

  function resetAllFilters(shouldAnimate) {
    if (activeCategory === 'ALL' && activeArea === 'ALL') return;
    activeCategory = 'ALL';
    activeArea = 'ALL';
    syncFilterButtons();
    syncUrlParams();
    renderSponsors(shouldAnimate);
    announceFilter(items.length);
  }

  function buildFilters() {
    const categoryOrder = [];
    const catCounts = new Map();
    const areaOrder = [];
    const areaCounts = new Map();

    items.forEach(item => {
      const cat = String(item.category || '').trim();
      if (cat) {
        if (!catCounts.has(cat)) {
          catCounts.set(cat, 0);
          categoryOrder.push(cat);
        }
        catCounts.set(cat, catCounts.get(cat) + 1);
      }
      const area = String(item.area || '').trim();
      if (area) {
        if (!areaCounts.has(area)) {
          areaCounts.set(area, 0);
          areaOrder.push(area);
        }
        areaCounts.set(area, areaCounts.get(area) + 1);
      }
    });

    const showCategories = categoryOrder.length >= 2 && filtersEl;
    const showAreas = areaOrder.length >= 2 && areaFiltersEl;

    if (showCategories) {
      categoryOrder.sort(compareCategories);
      const pills = [
        { key: 'ALL', label: 'Tümü', count: items.length },
        ...categoryOrder.map(cat => ({ key: cat, label: cat, count: catCounts.get(cat) }))
      ];
      filtersEl.textContent = '';
      catButtons = pills.map(p => {
        const isCurrent = p.key === activeCategory;
        const btn = el('button', {
          type: 'button',
          class: 'sp-filter-btn' + (isCurrent ? ' is-active' : ''),
          'data-cat': p.key,
          'aria-pressed': String(isCurrent)
        }, [
          el('span', { text: p.label }),
          el('span', { class: 'sp-filter-count', text: String(p.count) })
        ]);
        btn.addEventListener('click', () => {
          if (activeCategory === p.key) return;
          activeCategory = p.key;
          syncFilterButtons();
          syncUrlParams();
          renderSponsors(true);
          const cnt = gridEl ? gridEl.children.length : 0;
          announceFilter(cnt);
        });
        filtersEl.appendChild(btn);
        return btn;
      });
      if (catRowEl) catRowEl.hidden = false;
    } else if (catRowEl) {
      catRowEl.hidden = true;
    }

    if (showAreas) {
      areaOrder.sort(compareAreas);
      const areaPills = [
        { key: 'ALL', label: 'Tüm Bölgeler', count: items.length },
        ...areaOrder.map(area => ({ key: area, label: area, count: areaCounts.get(area) }))
      ];
      areaFiltersEl.textContent = '';
      areaButtons = areaPills.map(p => {
        const isCurrent = p.key === activeArea;
        const btn = el('button', {
          type: 'button',
          class: 'sp-filter-btn' + (isCurrent ? ' is-active' : ''),
          'data-area': p.key,
          'aria-pressed': String(isCurrent)
        }, [
          el('span', { text: p.label }),
          el('span', { class: 'sp-filter-count', text: String(p.count) })
        ]);
        btn.addEventListener('click', () => {
          if (activeArea === p.key) return;
          activeArea = p.key;
          syncFilterButtons();
          syncUrlParams();
          renderSponsors(true);
          const cnt = gridEl ? gridEl.children.length : 0;
          announceFilter(cnt);
        });
        areaFiltersEl.appendChild(btn);
        return btn;
      });
      if (areaRowEl) areaRowEl.hidden = false;
    } else if (areaRowEl) {
      areaRowEl.hidden = true;
    }

    if (filterGroupsEl) {
      filterGroupsEl.hidden = !showCategories && !showAreas;
    }
  }

  function applyQueryFiltersFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const reqCat = (params.get('kategori') || params.get('category') || '').trim();
    const reqArea = (params.get('bolge') || params.get('area') || '').trim();

    if (reqCat) {
      const matchCat = items.find(x => String(x.category || '').trim().toLocaleLowerCase('tr-TR') === reqCat.toLocaleLowerCase('tr-TR'));
      if (matchCat) activeCategory = String(matchCat.category).trim();
    }
    if (reqArea) {
      const matchArea = items.find(x => String(x.area || '').trim().toLocaleLowerCase('tr-TR') === reqArea.toLocaleLowerCase('tr-TR'));
      if (matchArea) activeArea = String(matchArea.area).trim();
    }
  }

  function focusSponsorHash(isInitial) {
    const rawHash = (window.location.hash || '').replace(/^#/, '').trim();
    if (!rawHash) return;
    let targetId = rawHash;
    try { targetId = decodeURIComponent(rawHash); } catch (_) {}

    const targetItem = items.find(x => String(x.id || '') === targetId);
    if (!targetItem) return;

    let card = document.getElementById(targetId);
    if (!card || card.hidden) {
      activeCategory = 'ALL';
      activeArea = 'ALL';
      syncFilterButtons();
      syncUrlParams();
      renderSponsors(false);
      card = document.getElementById(targetId);
    }
    if (!card) return;

    clearTimeout(highlightTimer);
    document.querySelectorAll('.sp-card.is-highlighted').forEach(el => el.classList.remove('is-highlighted'));

    const doFocus = () => {
      card.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
      void card.offsetWidth;
      card.classList.add('is-highlighted');
      highlightTimer = setTimeout(() => {
        card.classList.remove('is-highlighted');
      }, 1750);
    };

    if (isInitial) {
      requestAnimationFrame(() => requestAnimationFrame(doFocus));
    } else {
      doFocus();
    }
  }

  if (clearFiltersBtn) {
    clearFiltersBtn.addEventListener('click', () => resetAllFilters(true));
  }
  if (emptyResetBtn) {
    emptyResetBtn.addEventListener('click', () => resetAllFilters(true));
  }

  applyQueryFiltersFromUrl();
  buildFilters();
  syncFilterButtons();
  renderSponsors(false);
  focusSponsorHash(true);
  window.addEventListener('hashchange', () => focusSponsorHash(false));

  // Sponsorluk Dosyası PDF Butonu (SPONSORSHIP_DECK_URL doluysa otomatik görünür)
  const deckBtn = document.getElementById('sp-deck-btn');
  const deckUrl = typeof SPONSORSHIP_DECK_URL === 'string' ? SPONSORSHIP_DECK_URL.trim() : '';
  if (deckBtn && deckUrl && (isSafeHttpUrl(deckUrl) || !/^[a-z]+:/i.test(deckUrl))) {
    deckBtn.setAttribute('href', deckUrl);
    deckBtn.hidden = false;
  }

  // ==========================================================================
  // 3. rAF Kısıtlamalı Spotlight Parlaması (Yalnızca fine pointer)
  // ==========================================================================
  if (finePointer) {
    let spotCard = null;
    let spotRect = null;
    let spotRaf = 0;
    let spotX = 0;
    let spotY = 0;

    const invalidateSpotRect = () => {
      spotRect = null;
    };
    window.addEventListener('scroll', invalidateSpotRect, { passive: true });
    window.addEventListener('resize', invalidateSpotRect, { passive: true });

    document.addEventListener('pointerenter', e => {
      const target = e.target;
      if (target && target.classList && target.classList.contains('spotlight-card')) {
        spotCard = target;
        spotRect = target.getBoundingClientRect();
      }
    }, { capture: true, passive: true });

    document.addEventListener('pointerleave', e => {
      if (e.target === spotCard) {
        spotCard = null;
        spotRect = null;
      }
    }, { capture: true, passive: true });

    document.addEventListener('pointermove', e => {
      const card = e.target && e.target.closest ? e.target.closest('.spotlight-card') : null;
      if (!card) return;
      if (card !== spotCard) {
        spotCard = card;
        spotRect = card.getBoundingClientRect();
      } else if (!spotRect) {
        spotRect = card.getBoundingClientRect();
      }
      spotX = e.clientX;
      spotY = e.clientY;
      if (spotRaf) return;
      spotRaf = requestAnimationFrame(() => {
        spotRaf = 0;
        if (!spotCard || !spotRect) return;
        spotCard.style.setProperty('--mouse-x', `${(spotX - spotRect.left).toFixed(1)}px`);
        spotCard.style.setProperty('--mouse-y', `${(spotY - spotRect.top).toFixed(1)}px`);
      });
    }, { passive: true });
  }

  // ==========================================================================
  // 4. Yüzen Ada Navbar & İnce Scroll İlerleme Çubuğu (index.html ile uyumlu)
  // ==========================================================================
  const headerNav = document.querySelector('.nav');
  const progressBar = document.querySelector('.scroll-progress-bar');
  const parallaxGrid = document.querySelector('.bg-grid-parallax');

  function getParallaxTileY() {
    const cl = document.body.classList;
    if (cl.contains('theme-winter')) return 76;
    if (cl.contains('theme-sakura')) return 36;
    if (cl.contains('theme-spring')) return 56;
    if (cl.contains('theme-halloween')) return 84;
    if (cl.contains('theme-autumn')) return 72;
    if (cl.contains('theme-finals')) return 32;
    if (cl.contains('theme-tournament')) return 99;
    if (cl.contains('theme-summer') || cl.contains('theme-national')) return 0;
    return 52;
  }

  function updateOnScroll() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (headerNav) {
      const scrolled = scrollTop > 44;
      headerNav.classList.toggle('is-scrolled', scrolled);
      document.body.classList.toggle('is-nav-scrolled', scrolled);
    }
    if (progressBar && docHeight > 0) {
      const ratio = Math.min(1, Math.max(0, scrollTop / docHeight));
      progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }
    if (parallaxGrid && !reducedMotion) {
      const tileY = getParallaxTileY();
      if (tileY > 0) {
        const offsetY = -((scrollTop * 0.28) % tileY);
        parallaxGrid.style.transform = `translate3d(0, ${offsetY.toFixed(2)}px, 0)`;
      }
    }
  }

  let scrollTicking = false;
  window.addEventListener('scroll', () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      updateOnScroll();
      scrollTicking = false;
    });
  }, { passive: true });
  updateOnScroll();

  // ==========================================================================
  // 5. Mobil Menü & İletişim Çekmecesi / Bottom Sheet
  // ==========================================================================
  const menuBtn = document.querySelector('.menu-btn');
  const navEl = document.querySelector('.nav nav');
  // Mobil menü açıkken sayfanın geri kalanı klavye ve ekran okuyucu için devre dışı kalır
  function setMenuBackgroundInert(on) {
    document.querySelectorAll('main, footer, .back-to-top, .asst-widget').forEach(node => {
      node.inert = on;
    });
  }
  function closeMenu(restoreFocus = false) {
    if (!navEl || !navEl.classList.contains('open')) return;
    navEl.classList.remove('open');
    document.body.classList.remove('menu-open');
    setMenuBackgroundInert(false);
    document.documentElement.classList.remove('menu-open');
    if (menuBtn) {
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.setAttribute('aria-label', 'Menüyü aç');
      if (restoreFocus) menuBtn.focus();
    }
  }
  if (menuBtn && navEl) {
    menuBtn.addEventListener('click', () => {
      const open = navEl.classList.toggle('open');
    setMenuBackgroundInert(open);
      document.body.classList.toggle('menu-open', open);
      document.documentElement.classList.toggle('menu-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 1024 && navEl.classList.contains('open')) closeMenu(false);
    });
    navEl.addEventListener('click', e => {
      const modeBtn = e.target.closest('[data-mode-toggle]');
      if (modeBtn) {
        e.stopPropagation();
        const realToggle = document.getElementById('mode-toggle');
        if (realToggle) realToggle.click();
        return;
      }
      closeMenu(false);
    });
    document.addEventListener('click', e => {
      if (navEl.classList.contains('open') && headerNav && !headerNav.contains(e.target)) {
        closeMenu(false);
      }
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && navEl.classList.contains('open')) closeMenu(true);
    });
  }

  const contactDrawer = document.getElementById('contact-drawer');
  const drawerCloseBtn = document.getElementById('drawer-close-btn');
  let lastDrawerTrigger = null;

  // Çekmece açıkken arka plandaki her şey klavye ve ekran okuyucu için devre dışı (aria-modal ile tutarlı)
  function setDrawerBackgroundInert(on) {
    if (!contactDrawer) return;
    Array.from(document.body.children).forEach(node => {
      if (!(node instanceof HTMLElement) || node === contactDrawer || node.id === 'toast' || node.tagName === 'SCRIPT') return;
      if (on) {
        if (!node.inert) {
          node.inert = true;
          node.dataset.drawerInert = '1';
        }
      } else if (node.dataset.drawerInert) {
        node.inert = false;
        delete node.dataset.drawerInert;
      }
    });
  }

  function openContactDrawer(triggerEl) {
    if (!contactDrawer) return;
    lastDrawerTrigger = triggerEl || document.activeElement;
    contactDrawer.hidden = false;
    contactDrawer.setAttribute('aria-hidden', 'false');
    setDrawerBackgroundInert(true);
    document.documentElement.classList.add('drawer-open');
    document.body.classList.add('drawer-open');
    requestAnimationFrame(() => {
      contactDrawer.classList.add('is-open');
      if (drawerCloseBtn) drawerCloseBtn.focus();
    });
  }

  function closeContactDrawer() {
    if (!contactDrawer || contactDrawer.hidden) return;
    contactDrawer.classList.remove('is-open');
    contactDrawer.setAttribute('aria-hidden', 'true');
    setDrawerBackgroundInert(false);
    document.documentElement.classList.remove('drawer-open');
    document.body.classList.remove('drawer-open');
    const finishClose = () => {
      contactDrawer.hidden = true;
      if (lastDrawerTrigger && typeof lastDrawerTrigger.focus === 'function') {
        lastDrawerTrigger.focus();
      }
    };
    if (reducedMotion) finishClose();
    else setTimeout(finishClose, 280);
  }

  document.querySelectorAll('[data-drawer-open="contact"]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault();
      openContactDrawer(btn);
    });
  });
  document.querySelectorAll('[data-drawer-close]').forEach(elClose => {
    elClose.addEventListener('click', () => closeContactDrawer());
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && contactDrawer && !contactDrawer.hidden) {
      closeContactDrawer();
    }
  });
  if (window.location.hash === '#iletisim') {
    openContactDrawer(null);
  }
})();
