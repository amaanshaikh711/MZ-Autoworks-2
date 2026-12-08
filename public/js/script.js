// MZ Autoworks — Interactive Frontend Controller
// Navigation, Before/After Sliders, Gallery Filters, Lightbox, FAQ Accordion, Forms & GSAP Reveals

document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ==============================================================
     0. CENTRALIZED LIGHT / DARK / SYSTEM THEME CONTROLLER
     ============================================================== */
  const THEME_STORAGE_KEY = 'mz-theme';
  const systemLightQuery = window.matchMedia('(prefers-color-scheme: light)');
  const preloadedAssets = [];
  let themeTransitionTimer = null;
  let vtSafetyTimer = null;
  let activeVtToken = 0;

  function resolveEffectiveTheme(mode) {
    if (mode === 'system') {
      return systemLightQuery.matches ? 'light' : 'dark';
    }
    return mode === 'light' ? 'light' : 'dark';
  }

  function getSavedThemeMode() {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    } catch {
      // Ignore storage access errors in private browsing
    }
    return 'dark';
  }

  function syncThemeControls(mode, effectiveTheme) {
    const nextThemeLabel = effectiveTheme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode';
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.setAttribute('aria-label', nextThemeLabel);
      btn.setAttribute('title', nextThemeLabel);
      btn.setAttribute('aria-pressed', String(effectiveTheme === 'light'));
    });

    document.querySelectorAll('[data-theme-choice]').forEach((btn) => {
      const choice = btn.getAttribute('data-theme-choice');
      btn.setAttribute('aria-pressed', String(choice === mode));
    });

    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', effectiveTheme === 'light' ? '#F5F3EF' : '#101010');
    }
  }

  function commitThemeState(normalizedMode, effectiveTheme, persist) {
    const root = document.documentElement;
    root.dataset.theme = effectiveTheme;
    root.dataset.themeMode = normalizedMode;
    syncThemeControls(normalizedMode, effectiveTheme);

    if (persist) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, normalizedMode);
      } catch {
        // Ignore storage write errors
      }
    }
  }

  function preloadThemeAssets() {
    if (preloadedAssets.length > 0) return;
    const isMobileHeroViewport = window.matchMedia('(max-width: 767px)').matches;
    const urls = [
      '/images/MZ%20Autoworks%20Light%20Mode%20Logo.png',
      '/images/mz-autoworks-logo.png',
      isMobileHeroViewport ? '/images/hero-background-mobile-light.png' : '/images/hero-background-light-mode.png',
      isMobileHeroViewport ? '/images/hero-background-mobile.png' : '/images/hero-background.png',
    ];
    urls.forEach((url) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {});
      }
      preloadedAssets.push(img);
    });
  }

  function applyTheme(mode, { animate = false, persist = true } = {}) {
    const normalizedMode = mode === 'light' || mode === 'dark' || mode === 'system' ? mode : 'dark';
    const effectiveTheme = resolveEffectiveTheme(normalizedMode);
    const root = document.documentElement;
    const currentEffective = root.dataset.theme === 'light' ? 'light' : 'dark';
    const themeChanged = currentEffective !== effectiveTheme;

    if (!animate || !themeChanged || prefersReducedMotion) {
      commitThemeState(normalizedMode, effectiveTheme, persist);
      return;
    }

    preloadThemeAssets();

    // Skiper26 Circular Center View Transition (variant: circle, start: center, blur: false)
    if (typeof document.startViewTransition === 'function') {
      root.classList.remove('theme-transitioning');
      if (themeTransitionTimer) window.clearTimeout(themeTransitionTimer);
      if (vtSafetyTimer) window.clearTimeout(vtSafetyTimer);

      const vtToken = ++activeVtToken;
      root.classList.add('vt-theme-switching');

      let transition;
      try {
        transition = document.startViewTransition(() => {
          commitThemeState(normalizedMode, effectiveTheme, persist);
        });
      } catch {
        root.classList.remove('vt-theme-switching');
        commitThemeState(normalizedMode, effectiveTheme, persist);
        return;
      }

      const cleanupVt = () => {
        if (vtToken === activeVtToken) {
          root.classList.remove('vt-theme-switching');
          if (vtSafetyTimer) {
            window.clearTimeout(vtSafetyTimer);
            vtSafetyTimer = null;
          }
        }
      };

      vtSafetyTimer = window.setTimeout(cleanupVt, 1100);
      if (transition.ready) transition.ready.catch(() => {});
      if (transition.finished) {
        transition.finished.catch(() => {}).finally(cleanupVt);
      } else {
        cleanupVt();
      }
      return;
    }

    // Graceful CSS crossfade fallback for browsers without View Transitions API
    root.classList.add('theme-transitioning');
    if (themeTransitionTimer) window.clearTimeout(themeTransitionTimer);
    themeTransitionTimer = window.setTimeout(() => {
      root.classList.remove('theme-transitioning');
    }, 420);

    commitThemeState(normalizedMode, effectiveTheme, persist);
  }

  // Initial sync without animation flash (early head script already set dataset.theme)
  applyTheme(getSavedThemeMode(), { animate: false, persist: false });

  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(preloadThemeAssets, { timeout: 600 });
  } else {
    window.setTimeout(preloadThemeAssets, 150);
  }

  // Desktop Navbar Sun/Moon Toggle
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const currentEffective = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
      const nextMode = currentEffective === 'light' ? 'dark' : 'light';
      applyTheme(nextMode, { animate: true, persist: true });
    });
  });

  // Mobile Menu Segmented Control (Light | Dark | System) — keeps mobile drawer open
  document.querySelectorAll('[data-theme-choice]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const chosenMode = btn.getAttribute('data-theme-choice');
      if (!chosenMode) return;
      applyTheme(chosenMode, { animate: true, persist: true });
    });
  });

  // Live sync with OS theme changes when System Mode is active
  const onSystemThemeChange = () => {
    if (getSavedThemeMode() === 'system') {
      applyTheme('system', { animate: true, persist: false });
    }
  };
  if (typeof systemLightQuery.addEventListener === 'function') {
    systemLightQuery.addEventListener('change', onSystemThemeChange);
  } else if (typeof systemLightQuery.addListener === 'function') {
    systemLightQuery.addListener(onSystemThemeChange);
  }

  // Keep multiple open tabs synchronized seamlessly
  window.addEventListener('storage', (e) => {
    if (e.key === THEME_STORAGE_KEY) {
      applyTheme(getSavedThemeMode(), { animate: true, persist: false });
    }
  });

  /* ==============================================================
     1. STICKY HEADER & ACCESSIBLE DROPDOWN / MOBILE DRAWER
     ============================================================== */
  const header = document.querySelector('.site-header');
  if (header) {
    const onScroll = () => {
      header.classList.toggle('scrolled', window.scrollY > 24);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Desktop Services Dropdown (click + keyboard support)
  document.querySelectorAll('.nav-dropdown').forEach((dropdown) => {
    const trigger = dropdown.querySelector('.nav-dropdown-trigger');
    if (!trigger) return;

    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      const isOpen = dropdown.classList.toggle('open');
      trigger.setAttribute('aria-expanded', String(isOpen));
    });

    dropdown.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        dropdown.classList.remove('open');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.focus();
      }
    });

    document.addEventListener('click', (e) => {
      if (!dropdown.contains(e.target)) {
        dropdown.classList.remove('open');
        trigger.setAttribute('aria-expanded', 'false');
      }
    });
  });

  // Mobile Drawer
  const mobileBtn = document.querySelector('.mobile-menu-btn');
  const mobileDrawer = document.querySelector('.mobile-drawer');
  if (mobileBtn && mobileDrawer) {
    const toggleDrawer = (forceState) => {
      const open = typeof forceState === 'boolean' ? forceState : !mobileDrawer.classList.contains('open');
      mobileDrawer.classList.toggle('open', open);
      mobileBtn.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';

      if (open && !prefersReducedMotion && typeof window.gsap !== 'undefined') {
        const drawerItems = mobileDrawer.querySelectorAll(
          '.mobile-nav-link, .mobile-services-toggle, .mobile-theme-section, .mobile-drawer-actions .btn'
        );
        if (drawerItems.length) {
          window.gsap.fromTo(
            drawerItems,
            { x: -14, opacity: 0 },
            {
              x: 0,
              opacity: 1,
              duration: 0.36,
              stagger: 0.045,
              ease: 'power2.out',
              clearProps: 'transform,opacity',
              overwrite: 'auto',
            }
          );
        }
      }
    };

    mobileBtn.addEventListener('click', () => toggleDrawer());

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileDrawer.classList.contains('open')) {
        toggleDrawer(false);
        mobileBtn.focus();
      }
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => toggleDrawer(false));
    });
  }

  // Mobile Services Accordion inside Drawer
  document.querySelectorAll('.mobile-services-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const subnav = btn.nextElementSibling;
      if (!subnav) return;
      const open = subnav.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
      const icon = btn.querySelector('i');
      if (icon) {
        icon.style.transform = open ? 'rotate(180deg)' : 'rotate(0deg)';
      }
    });
  });

  /* ==============================================================
     2. BEFORE & AFTER COMPARISON SLIDERS
     ============================================================== */
  function initComparisonSlider(slider) {
    const beforeLayer = slider.querySelector('.ba-before-layer');
    const divider = slider.querySelector('.ba-divider');
    const handle = slider.querySelector('.ba-handle');
    const range = slider.querySelector('.ba-range-input');
    if (!beforeLayer || !divider || !handle || !range) return;

    const update = (val) => {
      const clamped = Math.min(100, Math.max(0, Number(val)));
      beforeLayer.style.clipPath = `inset(0 ${100 - clamped}% 0 0)`;
      divider.style.left = `${clamped}%`;
      handle.style.left = `${clamped}%`;
    };

    const setDragging = (active) => {
      slider.classList.toggle('is-dragging', active);
    };

    range.addEventListener('input', (e) => update(e.target.value));
    range.addEventListener('pointerdown', () => setDragging(true));
    range.addEventListener('pointerup', () => setDragging(false));
    range.addEventListener('pointercancel', () => setDragging(false));
    range.addEventListener('blur', () => setDragging(false));
    window.addEventListener('pointerup', () => setDragging(false), { passive: true });
    update(range.value || 50);
  }

  document.querySelectorAll('.ba-slider').forEach(initComparisonSlider);

  // Homepage Before/After Showcase Switcher
  const showcaseTabs = document.querySelectorAll('[data-ba-case]');
  const homeSlider = document.getElementById('homeBaSlider');
  if (showcaseTabs.length > 0 && homeSlider) {
    const cases = {
      collision: {
        before: '/images/workshop/front-bumper-collision-before.jpg',
        beforeAlt: 'Silver hatchback front bumper and left fender collision damage before repair at MZ AutoWorks Juhu',
        after: '/images/workshop/front-bumper-collision-after.jpg',
        afterAlt: 'Same silver hatchback after front bumper collision restoration and color-matched painting at MZ AutoWorks Juhu',
        title: 'Front Bumper & Fender Collision Restoration',
        meta: 'Accident Repair · Juhu, Mumbai Workshop',
        steps: [
          'Complete damage & headlamp mounting alignment assessment',
          'Front bumper reshaping, fender restoration, and OEM-grade fitment',
          'Computerized metallic silver color match & UV clear coat finish',
        ],
        cta: 'get-a-quote.html?service=Accident+Repair',
      },
      denting: {
        before: '/images/workshop/door-dent-repair-before.jpg',
        beforeAlt: 'Crimson red sedan side door dent and paint transfer scrape before denting and painting at MZ AutoWorks Juhu',
        after: '/images/workshop/door-dent-repair-after.jpg',
        afterAlt: 'Same crimson red sedan after precision door dent pulling and seamless metallic repainting at MZ AutoWorks Juhu',
        title: 'Side Door Dent Pulling & Seamless Repaint',
        meta: 'Denting & Painting · Seamless Panel Blending',
        steps: [
          'Precision metal dent pulling without unnecessary door replacement',
          'Body line crease restoration, primer sealing, and dust-free prep',
          '100% computerized crimson color match and protective clear coat',
        ],
        cta: 'get-a-quote.html?service=Car+Denting+%26+Painting',
      },
      painting: {
        before: '/images/workshop/full-body-painting-before.jpg',
        beforeAlt: 'Blue SUV with faded sun-oxidized paint and peeling clear coat before full body painting at MZ AutoWorks Juhu',
        after: '/images/workshop/full-body-painting-after.jpg',
        afterAlt: 'Same blue SUV after complete oven-baked metallic sapphire blue full body painting at MZ AutoWorks Juhu',
        title: 'Full Body Repaint & Oven-Baked Curing',
        meta: 'Full Body Painting · 3-Year Paint Warranty',
        steps: [
          'Full exterior sanding, dent leveling, and anti-corrosion primer',
          'Multi-layer metallic base coat inside dust-controlled paint booth',
          'Oven-baked clear coat curing backed by a 3-year paint warranty',
        ],
        cta: 'get-a-quote.html?service=Full+Body+Painting',
      },
      polish: {
        before: '/images/workshop/scratch-removal-polish-before.jpg',
        beforeAlt: 'Black luxury sedan hood with swirl marks, haze, and surface scratches before polishing at MZ AutoWorks Juhu',
        after: '/images/workshop/scratch-removal-polish-after.jpg',
        afterAlt: 'Same black luxury sedan hood with mirror-gloss reflection after multi-stage paint correction at MZ AutoWorks Juhu',
        title: 'Scratch Removal & Mirror Gloss Correction',
        meta: 'Scratch Removal & Polish · Multi-Stage Paint Correction',
        steps: [
          'Two-bucket wash and clay bar surface decontamination',
          'Multi-stage machine compounding & swirl mark elimination',
          'Mirror-gloss refinement and protective wax sealant application',
        ],
        cta: 'get-a-quote.html?service=Scratch+Removal+%26+Polish',
      },
    };

    const beforeImg = homeSlider.querySelector('.ba-before-layer img');
    const afterImg = homeSlider.querySelector('.ba-after-layer img');
    const rangeInput = homeSlider.querySelector('.ba-range-input');
    const infoPanel = homeSlider.closest('.ba-showcase-grid')?.querySelector('.ba-info-panel');
    const titleEl = document.getElementById('homeBaTitle');
    const metaEl = document.getElementById('homeBaMeta');
    const listEl = document.getElementById('homeBaList');
    const quoteLink = document.getElementById('homeBaQuoteLink');

    showcaseTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-ba-case');
        const item = cases[key];
        if (!item || btn.classList.contains('active')) return;

        showcaseTabs.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');

        if (beforeImg) {
          beforeImg.src = item.before;
          beforeImg.alt = item.beforeAlt;
        }
        if (afterImg) {
          afterImg.src = item.after;
          afterImg.alt = item.afterAlt;
        }
        if (titleEl) titleEl.textContent = item.title;
        if (metaEl) metaEl.textContent = item.meta;
        if (listEl) {
          listEl.innerHTML = item.steps
            .map((step) => `<li><i class="fas fa-check"></i><span>${step}</span></li>`)
            .join('');
        }
        if (quoteLink) quoteLink.href = item.cta;
        if (rangeInput) {
          rangeInput.value = '50';
          rangeInput.dispatchEvent(new Event('input'));
        }

        if (!prefersReducedMotion && typeof window.gsap !== 'undefined') {
          window.gsap.fromTo(
            [beforeImg, afterImg].filter(Boolean),
            { opacity: 0.45 },
            { opacity: 1, duration: 0.42, ease: 'power2.out', clearProps: 'opacity', overwrite: 'auto' }
          );
          if (infoPanel) {
            window.gsap.fromTo(
              infoPanel.children,
              { y: 12, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.44,
                stagger: 0.055,
                ease: 'power3.out',
                clearProps: 'transform,opacity',
                overwrite: 'auto',
              }
            );
          }
        }
      });
    });
  }

  /* ==============================================================
     3. OUR WORK GALLERY FILTERING
     ============================================================== */
  const serviceFilterBtns = document.querySelectorAll('[data-filter-service]');
  const vehicleFilterSelect = document.getElementById('vehicleTypeFilter');
  const workCards = document.querySelectorAll('.work-card[data-service]');
  const emptyWorkState = document.getElementById('workEmptyState');

  if (workCards.length > 0) {
    let activeService = 'all';
    let activeVehicle = 'all';

    const applyFilters = (animate) => {
      const visibleCards = [];
      workCards.forEach((card) => {
        const cardService = card.getAttribute('data-service') || '';
        const cardVehicle = card.getAttribute('data-vehicle') || 'all';
        const matchService = activeService === 'all' || cardService === activeService;
        const matchVehicle = activeVehicle === 'all' || cardVehicle === activeVehicle || cardVehicle === 'all';
        const show = matchService && matchVehicle;
        card.classList.toggle('is-hidden', !show);
        if (show) visibleCards.push(card);
      });
      if (emptyWorkState) {
        emptyWorkState.style.display = visibleCards.length === 0 ? 'block' : 'none';
      }
      if (animate && visibleCards.length > 0 && !prefersReducedMotion && typeof window.gsap !== 'undefined') {
        window.gsap.fromTo(
          visibleCards,
          { y: 18, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.42,
            stagger: 0.055,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            overwrite: 'auto',
          }
        );
      }
      if (typeof window.ScrollTrigger !== 'undefined') {
        window.ScrollTrigger.refresh();
      }
    };

    serviceFilterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeService = btn.getAttribute('data-filter-service') || 'all';
        serviceFilterBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        applyFilters(true);
      });
    });

    if (vehicleFilterSelect) {
      vehicleFilterSelect.addEventListener('change', (e) => {
        activeVehicle = e.target.value || 'all';
        applyFilters(true);
      });
    }
  }

  /* ==============================================================
     4. LIGHTBOX IMAGE VIEWER
     ============================================================== */
  const lightboxTriggers = Array.from(document.querySelectorAll('[data-lightbox-src]'));
  if (lightboxTriggers.length > 0) {
    const modal = document.createElement('div');
    modal.className = 'lightbox-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Project photo viewer');
    modal.innerHTML = `
      <div class="lightbox-dialog">
        <button type="button" class="lightbox-close" aria-label="Close image viewer"><i class="fas fa-times"></i></button>
        <div class="lightbox-media">
          <button type="button" class="lightbox-nav lightbox-prev" aria-label="Previous image"><i class="fas fa-chevron-left"></i></button>
          <img src="" alt="" id="lightboxImg">
          <button type="button" class="lightbox-nav lightbox-next" aria-label="Next image"><i class="fas fa-chevron-right"></i></button>
        </div>
        <div class="lightbox-footer">
          <div>
            <h4 id="lightboxTitle">Workshop Photo</h4>
            <p id="lightboxCaption" style="font-size:0.85rem;margin-top:0.2rem;"></p>
          </div>
          <a href="get-a-quote.html" class="btn btn-primary btn-sm" id="lightboxCta">Request Similar Repair <i class="fas fa-arrow-right"></i></a>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const imgEl = modal.querySelector('#lightboxImg');
    const titleEl = modal.querySelector('#lightboxTitle');
    const captionEl = modal.querySelector('#lightboxCaption');
    const ctaEl = modal.querySelector('#lightboxCta');
    const closeBtn = modal.querySelector('.lightbox-close');
    const prevBtn = modal.querySelector('.lightbox-prev');
    const nextBtn = modal.querySelector('.lightbox-next');

    let currentIndex = 0;

    const showItem = (index) => {
      currentIndex = (index + lightboxTriggers.length) % lightboxTriggers.length;
      const el = lightboxTriggers[currentIndex];
      imgEl.src = el.getAttribute('data-lightbox-src') || '';
      imgEl.alt = el.getAttribute('data-lightbox-title') || 'MZ Autoworks Repair';
      titleEl.textContent = el.getAttribute('data-lightbox-title') || 'MZ Autoworks Workshop';
      captionEl.textContent = el.getAttribute('data-lightbox-caption') || '';
      const serviceParam = el.getAttribute('data-lightbox-service');
      ctaEl.href = serviceParam
        ? `get-a-quote.html?service=${encodeURIComponent(serviceParam)}`
        : 'get-a-quote.html';
    };

    const openLightbox = (index) => {
      showItem(index);
      modal.classList.add('open');
      document.body.style.overflow = 'hidden';
      closeBtn.focus();
    };

    const closeLightbox = () => {
      modal.classList.remove('open');
      document.body.style.overflow = '';
    };

    lightboxTriggers.forEach((trigger, idx) => {
      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        openLightbox(idx);
      });
    });

    closeBtn.addEventListener('click', closeLightbox);
    prevBtn.addEventListener('click', () => showItem(currentIndex - 1));
    nextBtn.addEventListener('click', () => showItem(currentIndex + 1));

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeLightbox();
    });

    document.addEventListener('keydown', (e) => {
      if (!modal.classList.contains('open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') showItem(currentIndex - 1);
      if (e.key === 'ArrowRight') showItem(currentIndex + 1);
    });
  }

  /* ==============================================================
     5. FAQ ACCORDION (GPU-Friendly Grid Reveal + ScrollTrigger Sync)
     ============================================================== */
  document.querySelectorAll('.faq-panel').forEach((panel) => {
    if (!panel.querySelector('.faq-panel-inner')) {
      const inner = document.createElement('div');
      inner.className = 'faq-panel-inner';
      while (panel.firstChild) {
        inner.appendChild(panel.firstChild);
      }
      panel.appendChild(inner);
    }
  });

  let faqRefreshTimer = null;
  document.querySelectorAll('.faq-trigger').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const item = trigger.closest('.faq-item');
      if (!item) return;
      const list = item.closest('.faq-list') || document;
      const willOpen = !item.classList.contains('open');

      if (willOpen) {
        list.querySelectorAll('.faq-item.open').forEach((openItem) => {
          if (openItem !== item) {
            openItem.classList.remove('open');
            const openTrigger = openItem.querySelector('.faq-trigger');
            if (openTrigger) openTrigger.setAttribute('aria-expanded', 'false');
          }
        });
      }

      item.classList.toggle('open', willOpen);
      trigger.setAttribute('aria-expanded', String(willOpen));

      if (typeof window.ScrollTrigger !== 'undefined') {
        if (faqRefreshTimer) window.clearTimeout(faqRefreshTimer);
        faqRefreshTimer = window.setTimeout(() => window.ScrollTrigger.refresh(), 380);
      }
    });
  });

  /* ==============================================================
     6. GET A QUOTE FORM + MULTI-PHOTO UPLOAD + REAL /api/quote
     ============================================================== */
  const quoteForm = document.getElementById('quoteForm');
  if (quoteForm) {
    // Pre-select service from URL ?service=...
    const params = new URLSearchParams(window.location.search);
    const presetService = params.get('service');
    const serviceSelect = quoteForm.querySelector('#quoteService');
    if (presetService && serviceSelect) {
      const match = Array.from(serviceSelect.options).find(
        (opt) => opt.value.toLowerCase() === presetService.toLowerCase()
      );
      if (match) serviceSelect.value = match.value;
    }

    const dropzone = document.getElementById('photoDropzone');
    const fileInput = document.getElementById('damagePhotos');
    const previewContainer = document.getElementById('photoPreviews');
    const photoError = document.getElementById('error-photos');
    const statusBox = document.getElementById('quoteFormStatus');
    const submitBtn = quoteForm.querySelector('button[type="submit"]');

    let selectedFiles = [];

    const renderPreviews = () => {
      if (!previewContainer) return;
      previewContainer.innerHTML = '';
      selectedFiles.forEach((file, idx) => {
        const card = document.createElement('div');
        card.className = 'upload-thumb';
        const img = document.createElement('img');
        img.alt = file.name;
        img.src = URL.createObjectURL(file);
        const rmBtn = document.createElement('button');
        rmBtn.type = 'button';
        rmBtn.className = 'upload-thumb-remove';
        rmBtn.setAttribute('aria-label', `Remove ${file.name}`);
        rmBtn.innerHTML = '<i class="fas fa-times"></i>';
        rmBtn.addEventListener('click', () => {
          selectedFiles.splice(idx, 1);
          renderPreviews();
        });
        card.appendChild(img);
        card.appendChild(rmBtn);
        previewContainer.appendChild(card);
      });
    };

    const handleFiles = (fileList) => {
      if (photoError) {
        photoError.textContent = '';
        photoError.classList.remove('visible');
      }
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
      const incoming = Array.from(fileList || []);

      for (const file of incoming) {
        if (selectedFiles.length >= 5) {
          if (photoError) {
            photoError.textContent = 'You can attach up to 5 damage photographs.';
            photoError.classList.add('visible');
          }
          break;
        }
        if (!allowedTypes.includes(file.type)) {
          if (photoError) {
            photoError.textContent = `"${file.name}" is not a supported image format (use JPG, PNG, or WebP).`;
            photoError.classList.add('visible');
          }
          continue;
        }
        if (file.size > 10 * 1024 * 1024) {
          if (photoError) {
            photoError.textContent = `"${file.name}" exceeds the 10MB file size limit.`;
            photoError.classList.add('visible');
          }
          continue;
        }
        selectedFiles.push(file);
      }
      renderPreviews();
    };

    if (dropzone && fileInput) {
      dropzone.addEventListener('click', () => fileInput.click());
      dropzone.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          fileInput.click();
        }
      });
      fileInput.addEventListener('change', (e) => {
        handleFiles(e.target.files);
        fileInput.value = '';
      });
      dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('dragover');
      });
      dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        handleFiles(e.dataTransfer.files);
      });
    }

    const clearFieldErrors = () => {
      quoteForm.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
      quoteForm.querySelectorAll('.field-error').forEach((el) => {
        el.textContent = '';
        el.classList.remove('visible');
      });
    };

    const showFieldError = (fieldKey, msg) => {
      const errEl = document.getElementById(`error-${fieldKey}`);
      const inputEl = quoteForm.querySelector(`[name="${fieldKey}"]`);
      if (inputEl) inputEl.classList.add('is-invalid');
      if (errEl) {
        errEl.textContent = msg;
        errEl.classList.add('visible');
      }
    };

    quoteForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearFieldErrors();
      if (statusBox) {
        statusBox.className = 'form-status';
        statusBox.innerHTML = '';
      }

      const formData = new FormData(quoteForm);
      const payload = {
        name: String(formData.get('name') || '').trim(),
        phone: String(formData.get('phone') || '').trim(),
        email: String(formData.get('email') || '').trim(),
        brand: String(formData.get('brand') || '').trim(),
        model: String(formData.get('model') || '').trim(),
        year: String(formData.get('year') || '').trim(),
        service: String(formData.get('service') || '').trim(),
        damageDescription: String(formData.get('damageDescription') || '').trim(),
        preferredContact: String(formData.get('preferredContact') || 'WhatsApp'),
        photos: selectedFiles.map((f) => ({
          name: f.name,
          size: f.size,
          type: f.type,
        })),
      };

      // Client-side validation
      let hasError = false;
      if (payload.name.length < 2) {
        showFieldError('name', 'Please enter your full name.');
        hasError = true;
      }
      const digits = payload.phone.replace(/\D/g, '');
      if (digits.length < 10 || digits.length > 15) {
        showFieldError('phone', 'Please enter a valid 10-digit mobile number.');
        hasError = true;
      }
      if (payload.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
        showFieldError('email', 'Please enter a valid email address.');
        hasError = true;
      }
      if (!payload.brand) {
        showFieldError('brand', 'Please select your vehicle brand.');
        hasError = true;
      }
      if (!payload.model) {
        showFieldError('model', 'Please enter your vehicle model.');
        hasError = true;
      }
      if (!payload.service) {
        showFieldError('service', 'Please choose the service required.');
        hasError = true;
      }
      if (payload.damageDescription.length < 8) {
        showFieldError('damageDescription', 'Please describe the damage or repair needed (at least 8 characters).');
        hasError = true;
      }

      if (hasError) {
        if (statusBox) {
          statusBox.className = 'form-status error visible';
          statusBox.innerHTML = `<div class="form-status-title"><i class="fas fa-exclamation-circle"></i> Please check the highlighted fields</div><p style="color:inherit;font-size:0.88rem;">Complete all required details so we can prepare an accurate estimate.</p>`;
        }
        return;
      }

      const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting Estimate Request...';
      }

      try {
        const res = await fetch('/api/quote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();

        if (!res.ok || !data.ok) {
          if (data.errors) {
            Object.entries(data.errors).forEach(([k, msg]) => showFieldError(k, msg));
          }
          if (statusBox) {
            statusBox.className = 'form-status error visible';
            statusBox.innerHTML = `<div class="form-status-title"><i class="fas fa-exclamation-circle"></i> Could not submit request</div><p style="color:inherit;font-size:0.88rem;">${data.message || 'Please review your entries and try again.'}</p>`;
          }
          return;
        }

        if (statusBox) {
          statusBox.className = 'form-status success visible';
          statusBox.innerHTML = `
            <div class="form-status-title"><i class="fas fa-check-circle"></i> Quote Request Received — Ref: ${data.referenceId}</div>
            <p style="color:inherit;font-size:0.9rem;margin-bottom:0.85rem;">${data.message}</p>
            <div style="display:flex;flex-wrap:wrap;gap:0.65rem;">
              <a href="${data.whatsappUrl}" target="_blank" rel="noopener" class="btn btn-primary btn-sm"><i class="fab fa-whatsapp"></i> Share Photos &amp; Ref on WhatsApp</a>
              <a href="tel:+917718071864" class="btn btn-outline btn-sm"><i class="fas fa-phone"></i> Call +91 77180 71864</a>
            </div>
          `;
        }
        trackEvent('quote_form_submit', {
          service_type: payload.service,
          vehicle_brand: payload.brand,
          reference_id: data.referenceId,
        });
        quoteForm.reset();
        selectedFiles = [];
        renderPreviews();
      } catch (err) {
        if (statusBox) {
          statusBox.className = 'form-status error visible';
          statusBox.innerHTML = `
            <div class="form-status-title"><i class="fas fa-wifi"></i> Connection issue</div>
            <p style="color:inherit;font-size:0.88rem;">We could not reach the server right now. Please try again or call us directly at <a href="tel:+917718071864" style="text-decoration:underline;color:inherit;font-weight:700;">+91 77180 71864</a>.</p>
          `;
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnHtml;
        }
      }
    });
  }

  /* ==============================================================
     7. CONTACT PAGE ENQUIRY FORM + REAL /api/contact
     ============================================================== */
  const contactForm = document.getElementById('contactForm');
  if (contactForm) {
    const statusBox = document.getElementById('contactFormStatus');
    const submitBtn = contactForm.querySelector('button[type="submit"]');

    const clearErrors = () => {
      contactForm.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
      contactForm.querySelectorAll('.field-error').forEach((el) => {
        el.textContent = '';
        el.classList.remove('visible');
      });
    };

    const showErr = (key, msg) => {
      const errEl = document.getElementById(`cerror-${key}`);
      const inputEl = contactForm.querySelector(`[name="${key}"]`);
      if (inputEl) inputEl.classList.add('is-invalid');
      if (errEl) {
        errEl.textContent = msg;
        errEl.classList.add('visible');
      }
    };

    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearErrors();
      if (statusBox) {
        statusBox.className = 'form-status';
        statusBox.innerHTML = '';
      }

      const fd = new FormData(contactForm);
      const payload = {
        name: String(fd.get('name') || '').trim(),
        phone: String(fd.get('phone') || '').trim(),
        email: String(fd.get('email') || '').trim(),
        service: String(fd.get('service') || '').trim(),
        message: String(fd.get('message') || '').trim(),
      };

      let hasError = false;
      if (payload.name.length < 2) {
        showErr('name', 'Please enter your name.');
        hasError = true;
      }
      const digits = payload.phone.replace(/\D/g, '');
      if (digits.length < 10 || digits.length > 15) {
        showErr('phone', 'Please enter a valid 10-digit phone number.');
        hasError = true;
      }
      if (payload.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
        showErr('email', 'Please enter a valid email address.');
        hasError = true;
      }
      if (payload.message.length < 8) {
        showErr('message', 'Please enter a short message (at least 8 characters).');
        hasError = true;
      }

      if (hasError) return;

      const origHtml = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending Enquiry...';
      }

      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();

        if (!res.ok || !data.ok) {
          if (data.errors) {
            Object.entries(data.errors).forEach(([k, msg]) => showErr(k, msg));
          }
          if (statusBox) {
            statusBox.className = 'form-status error visible';
            statusBox.innerHTML = `<div class="form-status-title"><i class="fas fa-exclamation-circle"></i> Submission error</div><p style="color:inherit;font-size:0.88rem;">${data.message || 'Please check the form fields.'}</p>`;
          }
          return;
        }

        if (statusBox) {
          statusBox.className = 'form-status success visible';
          statusBox.innerHTML = `
            <div class="form-status-title"><i class="fas fa-check-circle"></i> Message Sent — Ref: ${data.referenceId}</div>
            <p style="color:inherit;font-size:0.9rem;margin-bottom:0.85rem;">${data.message}</p>
            <a href="${data.whatsappUrl}" target="_blank" rel="noopener" class="btn btn-primary btn-sm"><i class="fab fa-whatsapp"></i> Continue on WhatsApp</a>
          `;
        }
        trackEvent('contact_form_submit', {
          service_type: payload.service || 'General',
          reference_id: data.referenceId,
        });
        contactForm.reset();
      } catch (err) {
        if (statusBox) {
          statusBox.className = 'form-status error visible';
          statusBox.innerHTML = `<div class="form-status-title"><i class="fas fa-wifi"></i> Connection issue</div><p style="color:inherit;font-size:0.88rem;">Please try again or call us directly at +91 77180 71864.</p>`;
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = origHtml;
        }
      }
    });
  }

  /* ==============================================================
     8. MZ AUTOWORKS PREMIUM GSAP MOTION CHOREOGRAPHY ENGINE
     ============================================================== */
  function initMotionSystem() {
    if (prefersReducedMotion || typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') {
      return;
    }

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    // Subtle multi-page fade transition on internal navigation
    window.addEventListener('pageshow', () => {
      document.body.classList.remove('mz-page-leaving');
      const mainEl = document.querySelector('main');
      if (mainEl) {
        mainEl.style.opacity = '';
        mainEl.style.transform = '';
      }
    });

    document.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const link = e.target.closest('a[href]');
      if (!link) return;
      if (link.target === '_blank' || link.hasAttribute('download')) return;

      const rawHref = link.getAttribute('href') || '';
      if (
        !rawHref ||
        rawHref.startsWith('#') ||
        rawHref.startsWith('tel:') ||
        rawHref.startsWith('mailto:') ||
        rawHref.startsWith('javascript:')
      ) {
        return;
      }

      let destUrl;
      try {
        destUrl = new URL(link.href, window.location.href);
      } catch {
        return;
      }
      if (destUrl.origin !== window.location.origin) return;
      if (destUrl.pathname === window.location.pathname && destUrl.search === window.location.search && destUrl.hash) {
        return;
      }

      e.preventDefault();
      document.body.classList.add('mz-page-leaving');
      window.setTimeout(() => {
        window.location.href = destUrl.href;
      }, 210);
    });

    // Helper: Mark animated elements so fallback .reveal never duplicates triggers
    const markAnimated = (nodes) => {
      if (!nodes) return;
      const list = nodes instanceof Element ? [nodes] : Array.from(nodes);
      list.forEach((node) => {
        if (node && node.dataset) {
          node.dataset.mzAnimated = '1';
        }
      });
    };

    // Helper: Accessible line-by-line mask wrapper for display headings
    const splitHeadingLines = (heading) => {
      if (!heading) return [];
      if (heading.dataset.mzSplit === '1') {
        return Array.from(heading.querySelectorAll('.mz-line-inner'));
      }

      const plainText = (heading.textContent || '').replace(/\s+/g, ' ').trim();
      if (plainText && !heading.getAttribute('aria-label')) {
        heading.setAttribute('aria-label', plainText);
      }

      // Split on explicit <br> breaks when present, otherwise wrap whole heading as a single line mask
      const rawHtml = heading.innerHTML.trim();
      const segments = rawHtml.split(/<br\s*\/?>/i).map((seg) => seg.trim()).filter(Boolean);
      if (segments.length === 0) return [];

      heading.innerHTML = segments
        .map(
          (seg, idx) =>
            `<span class="mz-line-mask" aria-hidden="true"><span class="mz-line-inner">${seg}</span></span>${
              idx < segments.length - 1 ? '<br>' : ''
            }`
        )
        .join('');
      heading.dataset.mzSplit = '1';
      return Array.from(heading.querySelectorAll('.mz-line-inner'));
    };

    // Helper: Animate ONLY existing verified numeric figures (preserves exact formatting & suffix)
    const animateCountUp = (el, delaySec = 0) => {
      if (!el || el.dataset.mzCounted === '1') return;
      const originalText = (el.textContent || '').trim();
      const match = originalText.match(/^([\d,]+)(.*)$/);
      if (!match) return;

      const rawNumStr = match[1];
      const suffix = match[2] || '';
      const targetVal = parseInt(rawNumStr.replace(/,/g, ''), 10);
      if (!Number.isFinite(targetVal) || targetVal <= 0) return;

      const useCommas = rawNumStr.includes(',');
      el.dataset.mzCounted = '1';

      const counter = { val: 0 };
      gsap.to(counter, {
        val: targetVal,
        duration: 1.35,
        delay: delaySec,
        ease: 'power2.out',
        onUpdate: () => {
          const rounded = Math.round(counter.val);
          const formatted = useCommas ? rounded.toLocaleString('en-US') : String(rounded);
          el.textContent = `${formatted}${suffix}`;
        },
        onComplete: () => {
          el.textContent = originalText;
        },
      });
    };

    // Responsive matchMedia ensures tailored motion for desktop, tablet, and mobile
    const mm = gsap.matchMedia();

    mm.add(
      {
        isDesktop: '(min-width: 1024px)',
        isTablet: '(min-width: 640px) and (max-width: 1023px)',
        isMobile: '(max-width: 639px)',
        canHover: '(hover: hover) and (pointer: fine)',
      },
      (context) => {
        const { isDesktop, isMobile, canHover } = context.conditions;
        const cleanups = [];

        // 1. NAVBAR ENTRANCE
        const siteHeader = document.querySelector('.site-header');
        if (siteHeader) {
          gsap.from(siteHeader, {
            y: -12,
            opacity: 0,
            duration: 0.65,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          });
        }

        // 2. HOMEPAGE CINEMATIC HERO CHOREOGRAPHY
        const homeHero = document.querySelector('.home-hero');
        if (homeHero) {
          const heroImg = homeHero.querySelector('.home-hero-img');
          const heroLightLayer = homeHero.querySelector('.home-hero-light-layer');
          const heroKicker = homeHero.querySelector('.hero-kicker');
          const heroTitle = homeHero.querySelector('.home-hero-title');
          const heroSubtitle = homeHero.querySelector('.home-hero-subtitle');
          const heroBtns = homeHero.querySelectorAll('.hero-cta-group .btn');
          const heroPillars = homeHero.querySelectorAll('.hero-pillars .hero-pillar');
          const titleLines = splitHeadingLines(heroTitle);

          const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });

          if (heroImg) {
            heroTl.fromTo(
              heroImg,
              isMobile ? { opacity: 0.25 } : { opacity: 0.22, scale: 1.045 },
              {
                opacity: 1,
                scale: 1,
                duration: isMobile ? 0.9 : 1.4,
                ease: 'power2.out',
                clearProps: 'transform,opacity',
              },
              0.04
            );
          }

          if (heroLightLayer && document.documentElement.dataset.theme === 'light' && !isMobile) {
            heroTl.fromTo(
              heroLightLayer,
              { scale: 1.045 },
              {
                scale: 1,
                duration: 1.4,
                ease: 'power2.out',
                clearProps: 'transform',
              },
              0.04
            );
          }

          if (heroKicker) {
            heroTl.from(
              heroKicker,
              { y: 14, opacity: 0, duration: 0.58, clearProps: 'transform,opacity' },
              0.16
            );
          }

          if (titleLines.length) {
            heroTl.from(
              titleLines,
              {
                yPercent: 108,
                opacity: 0,
                duration: isMobile ? 0.78 : 1.0,
                stagger: 0.12,
                ease: 'power4.out',
                clearProps: 'transform,opacity',
              },
              0.24
            );
          }

          if (heroSubtitle) {
            heroTl.from(
              heroSubtitle,
              { y: 20, opacity: 0, duration: 0.72, clearProps: 'transform,opacity' },
              0.54
            );
          }

          if (heroBtns.length) {
            heroTl.from(
              heroBtns,
              {
                y: 16,
                scale: 0.96,
                opacity: 0,
                duration: 0.62,
                stagger: 0.1,
                ease: 'power3.out',
                clearProps: 'transform,opacity',
              },
              0.68
            );
          }

          if (heroPillars.length) {
            heroTl.from(
              heroPillars,
              {
                y: 14,
                opacity: 0,
                duration: 0.56,
                stagger: 0.08,
                clearProps: 'transform,opacity',
              },
              0.84
            );
          }
        }

        // 3. SUBPAGE HERO CHOREOGRAPHY (.page-hero)
        const pageHero = document.querySelector('.page-hero');
        if (pageHero) {
          const bgImg = pageHero.querySelector('.page-hero-bg img');
          const bgLightLayer = pageHero.querySelector('.page-hero-light-layer');
          const breadcrumb = pageHero.querySelector('.breadcrumb');
          const eyebrow = pageHero.querySelector('.section-eyebrow');
          const h1 = pageHero.querySelector('h1');
          const lead = pageHero.querySelector('p');
          const actions = pageHero.querySelectorAll('.page-hero-actions .btn');
          const h1Lines = splitHeadingLines(h1);

          const subTl = gsap.timeline({ defaults: { ease: 'power3.out' } });

          if (bgImg && !(bgLightLayer && document.documentElement.dataset.theme === 'light')) {
            subTl.fromTo(
              bgImg,
              isMobile ? { opacity: 0 } : { opacity: 0, scale: 1.06 },
              {
                opacity: document.documentElement.dataset.theme === 'light' ? 0.55 : 0.34,
                scale: isDesktop ? 1.05 : 1,
                duration: 1.1,
                ease: 'power2.out',
                clearProps: 'opacity',
              },
              0.04
            );
          }
          if (bgLightLayer && document.documentElement.dataset.theme === 'light' && !isMobile) {
            subTl.fromTo(
              bgLightLayer,
              { scale: 1.06 },
              { scale: isDesktop ? 1.05 : 1, duration: 1.1, ease: 'power2.out' },
              0.04
            );
          }
          if (breadcrumb) {
            subTl.from(breadcrumb, { y: 10, opacity: 0, duration: 0.48, clearProps: 'transform,opacity' }, 0.1);
          }
          if (eyebrow) {
            subTl.from(eyebrow, { x: -12, opacity: 0, duration: 0.5, clearProps: 'transform,opacity' }, 0.16);
          }
          if (h1Lines.length) {
            subTl.from(
              h1Lines,
              {
                yPercent: 105,
                opacity: 0,
                duration: 0.85,
                stagger: 0.1,
                ease: 'power4.out',
                clearProps: 'transform,opacity',
              },
              0.22
            );
          }
          if (lead) {
            subTl.from(lead, { y: 18, opacity: 0, duration: 0.68, clearProps: 'transform,opacity' }, 0.42);
          }
          if (actions.length) {
            subTl.from(
              actions,
              { y: 14, opacity: 0, duration: 0.56, stagger: 0.09, clearProps: 'transform,opacity' },
              0.52
            );
          }

          // Subtle desktop-only parallax on subpage hero background
          if (isDesktop && (bgImg || bgLightLayer)) {
            const parallaxTargets = [bgImg, bgLightLayer].filter(Boolean);
            gsap.to(parallaxTargets, {
              yPercent: 7,
              ease: 'none',
              scrollTrigger: {
                trigger: pageHero,
                start: 'top top',
                end: 'bottom top',
                scrub: 0.7,
              },
            });
          }
        }

        // 4. TRUST STRIP & VERIFIED STAT COUNT-UP
        document.querySelectorAll('.trust-strip').forEach((strip) => {
          const items = strip.querySelectorAll('.trust-item');
          if (!items.length) return;
          markAnimated([strip, ...items]);

          const numNodes = strip.querySelectorAll('.trust-text strong, .trust-text span');
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: strip,
              start: 'top 92%',
              once: true,
            },
          });

          tl.from(items, {
            y: 18,
            opacity: 0,
            duration: 0.64,
            stagger: 0.085,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          });

          tl.add(() => {
            numNodes.forEach((node, idx) => {
              if (/^\d[\d,]*\+/.test((node.textContent || '').trim())) {
                animateCountUp(node, idx * 0.08);
              }
            });
          }, 0.12);
        });

        // 5. SECTION HEADERS & EYEBROWS
        document.querySelectorAll('.section-header, .section-split-header').forEach((hdr) => {
          if (
            hdr.dataset.mzAnimated === '1' ||
            (hdr.closest('.section-split-header') && hdr.classList.contains('section-header'))
          ) {
            return;
          }
          markAnimated(hdr);
          const nestedHeader = hdr.querySelector('.section-header');
          if (nestedHeader) markAnimated(nestedHeader);

          const eyebrow = hdr.querySelector('.section-eyebrow');
          const heading = hdr.querySelector('h2, h3');
          const desc = hdr.querySelector('p');
          const sideAction = hdr.classList.contains('section-split-header')
            ? hdr.querySelector(':scope > .btn, :scope > a')
            : null;

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: hdr,
              start: 'top 87%',
              once: true,
            },
          });

          if (eyebrow) {
            tl.from(eyebrow, { x: -14, opacity: 0, duration: 0.52, ease: 'power3.out', clearProps: 'transform,opacity' }, 0);
          }
          if (heading) {
            tl.from(heading, { y: 24, opacity: 0, duration: 0.78, ease: 'power3.out', clearProps: 'transform,opacity' }, 0.08);
          }
          if (desc) {
            tl.from(desc, { y: 16, opacity: 0, duration: 0.66, ease: 'power3.out', clearProps: 'transform,opacity' }, 0.18);
          }
          if (sideAction) {
            tl.from(sideAction, { y: 14, opacity: 0, duration: 0.58, ease: 'power3.out', clearProps: 'transform,opacity' }, 0.2);
          }
        });

        // 6. STAGGERED CARD GRIDS (Services, Features, Reviews, Packages, Work, Value Pillars)
        const cardGridSelectors = [
          '.services-grid-4',
          '.services-grid-3',
          '.services-grid-2',
          '.feature-grid-4',
          '.feature-grid-3',
          '.reviews-grid',
          '.packages-grid',
          '.work-grid',
          '.pricing-value-pillars',
        ];

        cardGridSelectors.forEach((selector) => {
          document.querySelectorAll(selector).forEach((grid) => {
            const cards = Array.from(grid.children).filter((child) => !child.classList.contains('is-hidden'));
            if (!cards.length) return;
            markAnimated([grid, ...cards]);
            cards.forEach((c) => markAnimated(c.querySelectorAll('.reveal')));

            gsap.from(cards, {
              y: isMobile ? 20 : 30,
              opacity: 0,
              duration: isMobile ? 0.58 : 0.78,
              stagger: isMobile ? 0.06 : 0.095,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: grid,
                start: 'top 86%',
                once: true,
              },
            });
          });
        });

        // 7. ABOUT STATS BAND (Count-up on verified numbers only: 500+, 1,000+, 15+, 100%)
        document.querySelectorAll('.stats-band').forEach((band) => {
          const tiles = band.querySelectorAll('.stat-tile');
          if (!tiles.length) return;
          markAnimated([band, ...tiles]);

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: band,
              start: 'top 86%',
              once: true,
            },
          });

          tl.from(tiles, {
            y: 24,
            opacity: 0,
            duration: 0.72,
            stagger: 0.09,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          });

          tl.add(() => {
            band.querySelectorAll('.stat-tile-value').forEach((valEl, idx) => {
              animateCountUp(valEl, idx * 0.09);
            });
          }, 0.14);
        });

        // 8. CONNECTED 5-STEP REPAIR PROCESS SEQUENCE (.process-flow)
        document.querySelectorAll('.process-flow').forEach((flow) => {
          const cards = flow.querySelectorAll('.process-card');
          if (!cards.length) return;
          markAnimated([flow, ...cards]);

          let progressLine = flow.querySelector('.process-progress-line');
          if (!progressLine) {
            progressLine = document.createElement('div');
            progressLine.className = 'process-progress-line';
            progressLine.setAttribute('aria-hidden', 'true');
            flow.prepend(progressLine);
          }

          const icons = flow.querySelectorAll('.process-card-icon');
          const isWideFlow = window.matchMedia('(min-width: 1100px)').matches;
          const isVerticalFlow = window.matchMedia('(max-width: 639px)').matches;

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: flow,
              start: 'top 83%',
              once: true,
            },
          });

          if (isWideFlow) {
            tl.fromTo(
              progressLine,
              { scaleX: 0, transformOrigin: 'left center' },
              { scaleX: 1, duration: 1.15, ease: 'power2.out' },
              0.08
            );
          } else if (isVerticalFlow) {
            tl.fromTo(
              progressLine,
              { scaleY: 0, transformOrigin: 'top center' },
              { scaleY: 1, duration: 1.05, ease: 'power2.out' },
              0.08
            );
          }

          tl.from(
            cards,
            {
              y: isMobile ? 18 : 26,
              opacity: 0,
              duration: 0.7,
              stagger: 0.11,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            },
            0.05
          );

          if (icons.length) {
            tl.from(
              icons,
              {
                scale: 0.8,
                duration: 0.5,
                stagger: 0.11,
                ease: 'back.out(1.5)',
                clearProps: 'transform',
              },
              0.14
            );
          }
        });

        // 9. BEFORE & AFTER COMPARISON SLIDER REVEALS (No autoplay, full manual control preserved)
        document.querySelectorAll('.ba-slider').forEach((slider) => {
          const showcaseParent = slider.closest('.ba-showcase-grid');
          const infoPanel = showcaseParent ? showcaseParent.querySelector('.ba-info-panel') : null;
          const divider = slider.querySelector('.ba-divider');
          const handle = slider.querySelector('.ba-handle');
          const tagBefore = slider.querySelector('.ba-tag-before');
          const tagAfter = slider.querySelector('.ba-tag-after');

          markAnimated(slider);
          if (showcaseParent) markAnimated(showcaseParent);
          if (infoPanel) markAnimated(infoPanel);

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: slider,
              start: 'top 86%',
              once: true,
            },
          });

          tl.fromTo(
            slider,
            { clipPath: 'inset(0 0 10% 0)', opacity: 0 },
            {
              clipPath: 'inset(0 0 0% 0)',
              opacity: 1,
              duration: isMobile ? 0.72 : 0.95,
              ease: 'expo.out',
              clearProps: 'clipPath,opacity',
            },
            0
          );

          if (divider) {
            tl.fromTo(
              divider,
              { scaleY: 0, transformOrigin: 'top center' },
              { scaleY: 1, duration: 0.62, ease: 'power3.out', clearProps: 'transform' },
              0.24
            );
          }

          if (handle) {
            tl.fromTo(
              handle,
              { scale: 0.74, opacity: 0, xPercent: -50, yPercent: -50 },
              {
                scale: 1,
                opacity: 1,
                xPercent: -50,
                yPercent: -50,
                duration: 0.52,
                ease: 'back.out(1.5)',
                clearProps: 'transform,opacity',
              },
              0.38
            );
          }

          if (tagBefore) {
            tl.from(tagBefore, { x: -12, opacity: 0, duration: 0.45, ease: 'power2.out', clearProps: 'transform,opacity' }, 0.42);
          }
          if (tagAfter) {
            tl.from(tagAfter, { x: 12, opacity: 0, duration: 0.45, ease: 'power2.out', clearProps: 'transform,opacity' }, 0.42);
          }
          if (infoPanel) {
            tl.from(
              infoPanel.children,
              {
                y: 18,
                opacity: 0,
                duration: 0.65,
                stagger: 0.08,
                ease: 'power3.out',
                clearProps: 'transform,opacity',
              },
              0.18
            );
          }
        });

        // 10. VARIED CLIP-MASK IMAGE REVEALS & SUBTLE DESKTOP PARALLAX
        const clipDirections = [
          'inset(10% 0% 0% 0%)',
          'inset(0% 10% 0% 0%)',
          'inset(0% 0% 0% 10%)',
        ];
        const mediaContainers = document.querySelectorAll('.media-frame, .detail-gallery-grid .gallery-photo-card');
        mediaContainers.forEach((frame, idx) => {
          if (frame.dataset.mzAnimated === '1') return;
          markAnimated(frame);
          const img = frame.querySelector('img');
          const fromClip = clipDirections[idx % clipDirections.length];
          const useDesktopParallax = isDesktop && img && frame.classList.contains('media-frame');

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: frame,
              start: 'top 86%',
              once: true,
            },
          });

          tl.fromTo(
            frame,
            { clipPath: fromClip, opacity: 0 },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              opacity: 1,
              duration: isMobile ? 0.72 : 1.0,
              ease: 'expo.out',
              clearProps: 'clipPath,opacity',
            },
            0
          );

          if (img && !useDesktopParallax) {
            tl.fromTo(
              img,
              { scale: 1.07 },
              { scale: 1, duration: isMobile ? 0.8 : 1.15, ease: 'power2.out', clearProps: 'transform' },
              0.04
            );
          }

          // Subtle desktop-only scroll parallax on large editorial media frames (no conflict with scale settle)
          if (useDesktopParallax) {
            gsap.fromTo(
              img,
              { yPercent: -3.5, scale: 1.08 },
              {
                yPercent: 3.5,
                scale: 1.08,
                ease: 'none',
                scrollTrigger: {
                  trigger: frame,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: 0.75,
                },
              }
            );
          }
        });

        // 11. RESTRAINED DESKTOP MAGNETIC PRIMARY CTAs (Max ±5px, zero touch/mobile effect)
        if (canHover && isDesktop) {
          const magneticBtns = document.querySelectorAll(
            '.home-hero .btn-primary, .cta-banner .btn-primary, .page-hero .btn-primary'
          );

          magneticBtns.forEach((btn) => {
            const xTo = gsap.quickTo(btn, 'x', { duration: 0.35, ease: 'power3.out' });
            const yTo = gsap.quickTo(btn, 'y', { duration: 0.35, ease: 'power3.out' });

            const onMove = (e) => {
              const rect = btn.getBoundingClientRect();
              const relX = (e.clientX - rect.left) / rect.width - 0.5;
              const relY = (e.clientY - rect.top) / rect.height - 0.5;
              xTo(relX * 10);
              yTo(relY * 8);
            };

            const onLeave = () => {
              xTo(0);
              yTo(0);
            };

            btn.addEventListener('mousemove', onMove);
            btn.addEventListener('mouseleave', onLeave);
            cleanups.push(() => {
              btn.removeEventListener('mousemove', onMove);
              btn.removeEventListener('mouseleave', onLeave);
            });
          });
        }

        // 11B. LUXURY FAQ HERO BANNER & SPLIT ACCORDION CHOREOGRAPHY
        document.querySelectorAll('.faq-section').forEach((faqSection) => {
          const heroBanner = faqSection.querySelector('.faq-hero-banner');
          const heroImg = faqSection.querySelector('.faq-hero-media img');
          const breadcrumb = faqSection.querySelector('.faq-hero-breadcrumb');
          const heroTitle = faqSection.querySelector('.faq-hero-title');

          if (heroBanner) {
            const bannerTl = gsap.timeline({
              scrollTrigger: {
                trigger: heroBanner,
                start: 'top 86%',
                once: true,
              },
            });

            if (heroImg) {
              bannerTl.fromTo(
                heroImg,
                { scale: isMobile ? 1.04 : 1.07 },
                { scale: 1, duration: isMobile ? 0.85 : 1.15, ease: 'power2.out', clearProps: 'transform' },
                0
              );
            }

            const heroTexts = [breadcrumb, heroTitle].filter(Boolean);
            if (heroTexts.length) {
              bannerTl.from(
                heroTexts,
                {
                  y: 22,
                  opacity: 0,
                  duration: 0.72,
                  stagger: 0.1,
                  ease: 'power3.out',
                  clearProps: 'transform,opacity',
                },
                0.12
              );
            }
          }

          const split = faqSection.querySelector('.faq-split');
          if (split) {
            const splitMedia = split.querySelector('.faq-split-media');
            const splitImg = split.querySelector('.faq-split-media img');
            const eyebrow = split.querySelector('.faq-eyebrow');
            const splitHeading = split.querySelector('.faq-split-heading');
            const faqItems = split.querySelectorAll('.faq-item');

            const splitTl = gsap.timeline({
              scrollTrigger: {
                trigger: split,
                start: 'top 84%',
                once: true,
              },
            });

            if (splitMedia) {
              splitTl.fromTo(
                splitMedia,
                { clipPath: 'inset(6% 0% 0% 0%)', opacity: 0 },
                {
                  clipPath: 'inset(0% 0% 0% 0%)',
                  opacity: 1,
                  duration: isMobile ? 0.72 : 0.95,
                  ease: 'expo.out',
                  clearProps: 'clipPath,opacity',
                },
                0
              );
            }

            if (splitImg) {
              splitTl.fromTo(
                splitImg,
                { scale: 1.06 },
                { scale: 1, duration: isMobile ? 0.8 : 1.15, ease: 'power2.out', clearProps: 'transform' },
                0.04
              );
            }

            const rightHeadings = [eyebrow, splitHeading].filter(Boolean);
            if (rightHeadings.length) {
              splitTl.from(
                rightHeadings,
                {
                  y: 20,
                  opacity: 0,
                  duration: 0.72,
                  stagger: 0.09,
                  ease: 'power3.out',
                  clearProps: 'transform,opacity',
                },
                0.12
              );
            }

            if (faqItems.length) {
              splitTl.from(
                faqItems,
                {
                  y: 16,
                  opacity: 0,
                  duration: 0.56,
                  stagger: 0.06,
                  ease: 'power3.out',
                  clearProps: 'transform,opacity',
                },
                0.24
              );
            }
          }
        });

        // 12. FOOTER REVEAL
        const footer = document.querySelector('.site-footer');
        if (footer) {
          const cols = footer.querySelectorAll('.footer-grid > *');
          const bottom = footer.querySelector('.footer-bottom');
          if (cols.length) {
            gsap.from(cols, {
              y: 20,
              opacity: 0,
              duration: 0.72,
              stagger: 0.085,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: footer,
                start: 'top 92%',
                once: true,
              },
            });
          }
          if (bottom) {
            gsap.from(bottom, {
              y: 12,
              opacity: 0,
              duration: 0.65,
              ease: 'power2.out',
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: footer,
                start: 'top 90%',
                once: true,
              },
            });
          }
        }

        // 13. FALLBACK REVEALS (Any remaining .reveal not already choreographed)
        gsap.utils.toArray('.reveal').forEach((el) => {
          if (el.dataset.mzAnimated === '1') return;
          markAnimated(el);
          gsap.from(el, {
            y: isMobile ? 18 : 26,
            opacity: 0,
            duration: isMobile ? 0.6 : 0.78,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 87%',
              once: true,
            },
          });
        });

        return () => {
          cleanups.forEach((fn) => fn());
        };
      }
    );

    // Ensure accurate trigger measurements once web fonts & images settle
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => ScrollTrigger.refresh());
    }
    window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
  }

  initMotionSystem();

  /* ==============================================================
     9. ANALYTICS CONVERSION HOOKS (Owner-Configured GA4 / GTM Ready)
     ============================================================== */
  function trackEvent(eventName, params) {
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, params);
    } else if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push({ event: eventName, ...params });
    }
  }

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href') || '';
    if (href.startsWith('tel:')) {
      trackEvent('phone_click', { link_url: href, page_path: window.location.pathname });
    } else if (href.includes('wa.me')) {
      trackEvent('whatsapp_click', { link_url: href, page_path: window.location.pathname });
    } else if (href.includes('goo.gl/maps') || href.includes('google.com/maps')) {
      trackEvent('directions_click', { link_url: href, page_path: window.location.pathname });
    }
  });
});
