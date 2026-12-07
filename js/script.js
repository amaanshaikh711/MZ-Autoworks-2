// MZ Autoworks — Interactive Frontend Controller
// Navigation, Before/After Sliders, Gallery Filters, Lightbox, FAQ Accordion, Forms & GSAP Reveals

document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

    range.addEventListener('input', (e) => update(e.target.value));
    update(range.value || 50);
  }

  document.querySelectorAll('.ba-slider').forEach(initComparisonSlider);

  // Homepage Before/After Showcase Switcher
  const showcaseTabs = document.querySelectorAll('[data-ba-case]');
  const homeSlider = document.getElementById('homeBaSlider');
  if (showcaseTabs.length > 0 && homeSlider) {
    const cases = {
      collision: {
        before: 'images/accidental-repairs.jpg',
        beforeAlt: 'Front-end accident damage before restoration at MZ Autoworks',
        after: 'images/repaired-mercedes.webp',
        afterAlt: 'Restored glossy finish after collision repair and painting',
        title: 'Front-End Accident Restoration',
        meta: 'Collision Repair · Bandra & Juhu Workshop',
        steps: [
          'Complete damage & frame alignment assessment',
          'Body panel reshaping and OEM-quality fitment',
          'Computerized color matching & clear coat finish',
        ],
        cta: 'get-a-quote.html?service=Accident+Repair',
      },
      denting: {
        before: 'images/car-denting-4.png',
        beforeAlt: 'Door dent removal using precision puller tools',
        after: 'images/car-painting-5.jpg',
        afterAlt: 'Smooth factory-finish paint restoration',
        title: 'Door Panel Denting & Paint Match',
        meta: 'Denting & Painting · Seamless Panel Blending',
        steps: [
          'Paintless & panel dent removal without unnecessary replacement',
          'Surface leveling, primer coat, and dust-free prep',
          '100% computerized color match and UV clear coat',
        ],
        cta: 'get-a-quote.html?service=Car+Denting+%26+Painting',
      },
      polish: {
        before: 'images/car-denting-2.jpg',
        beforeAlt: 'Body panel prep and surface restoration stage',
        after: 'images/polish-final.jpg',
        afterAlt: 'Mirror-gloss black paint finish after multi-stage correction',
        title: 'Scratch Removal & Mirror Gloss Polish',
        meta: 'Paint Correction · Multi-Stage Machine Polishing',
        steps: [
          'Deep wash and surface decontamination',
          'Multi-stage compound & swirl mark elimination',
          'High-gloss sealant protection for lasting depth',
        ],
        cta: 'get-a-quote.html?service=Scratch+Removal+%26+Polish',
      },
    };

    const beforeImg = homeSlider.querySelector('.ba-before-layer img');
    const afterImg = homeSlider.querySelector('.ba-after-layer img');
    const rangeInput = homeSlider.querySelector('.ba-range-input');
    const titleEl = document.getElementById('homeBaTitle');
    const metaEl = document.getElementById('homeBaMeta');
    const listEl = document.getElementById('homeBaList');
    const quoteLink = document.getElementById('homeBaQuoteLink');

    showcaseTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-ba-case');
        const item = cases[key];
        if (!item) return;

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

    const applyFilters = () => {
      let visibleCount = 0;
      workCards.forEach((card) => {
        const cardService = card.getAttribute('data-service') || '';
        const cardVehicle = card.getAttribute('data-vehicle') || 'all';
        const matchService = activeService === 'all' || cardService === activeService;
        const matchVehicle = activeVehicle === 'all' || cardVehicle === activeVehicle || cardVehicle === 'all';
        const show = matchService && matchVehicle;
        card.classList.toggle('is-hidden', !show);
        if (show) visibleCount += 1;
      });
      if (emptyWorkState) {
        emptyWorkState.style.display = visibleCount === 0 ? 'block' : 'none';
      }
    };

    serviceFilterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeService = btn.getAttribute('data-filter-service') || 'all';
        serviceFilterBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        applyFilters();
      });
    });

    if (vehicleFilterSelect) {
      vehicleFilterSelect.addEventListener('change', (e) => {
        activeVehicle = e.target.value || 'all';
        applyFilters();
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
     5. FAQ ACCORDION
     ============================================================== */
  document.querySelectorAll('.faq-trigger').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const item = trigger.closest('.faq-item');
      if (!item) return;
      const isOpen = item.classList.toggle('open');
      trigger.setAttribute('aria-expanded', String(isOpen));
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
          statusBox.innerHTML = `<div class="form-status-title"><i class="fas fa-exclamation-circle"></i> Please check the highlighted fields</div><p style="color:#FECACA;font-size:0.88rem;">Complete all required details so we can prepare an accurate estimate.</p>`;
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
            statusBox.innerHTML = `<div class="form-status-title"><i class="fas fa-exclamation-circle"></i> Could not submit request</div><p style="color:#FECACA;font-size:0.88rem;">${data.message || 'Please review your entries and try again.'}</p>`;
          }
          return;
        }

        if (statusBox) {
          statusBox.className = 'form-status success visible';
          statusBox.innerHTML = `
            <div class="form-status-title"><i class="fas fa-check-circle"></i> Quote Request Received — Ref: ${data.referenceId}</div>
            <p style="color:#DCFCE7;font-size:0.9rem;margin-bottom:0.85rem;">${data.message}</p>
            <div style="display:flex;flex-wrap:wrap;gap:0.65rem;">
              <a href="${data.whatsappUrl}" target="_blank" rel="noopener" class="btn btn-primary btn-sm"><i class="fab fa-whatsapp"></i> Share Photos &amp; Ref on WhatsApp</a>
              <a href="tel:+917718071864" class="btn btn-outline btn-sm"><i class="fas fa-phone"></i> Call +91 77180 71864</a>
            </div>
          `;
        }
        quoteForm.reset();
        selectedFiles = [];
        renderPreviews();
      } catch (err) {
        if (statusBox) {
          statusBox.className = 'form-status error visible';
          statusBox.innerHTML = `
            <div class="form-status-title"><i class="fas fa-wifi"></i> Connection issue</div>
            <p style="color:#FECACA;font-size:0.88rem;">We could not reach the server right now. Please try again or call us directly at <a href="tel:+917718071864" style="text-decoration:underline;color:#FFFFFF;">+91 77180 71864</a>.</p>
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
            statusBox.innerHTML = `<div class="form-status-title"><i class="fas fa-exclamation-circle"></i> Submission error</div><p style="color:#FECACA;font-size:0.88rem;">${data.message || 'Please check the form fields.'}</p>`;
          }
          return;
        }

        if (statusBox) {
          statusBox.className = 'form-status success visible';
          statusBox.innerHTML = `
            <div class="form-status-title"><i class="fas fa-check-circle"></i> Message Sent — Ref: ${data.referenceId}</div>
            <p style="color:#DCFCE7;font-size:0.9rem;margin-bottom:0.85rem;">${data.message}</p>
            <a href="${data.whatsappUrl}" target="_blank" rel="noopener" class="btn btn-primary btn-sm"><i class="fab fa-whatsapp"></i> Continue on WhatsApp</a>
          `;
        }
        contactForm.reset();
      } catch (err) {
        if (statusBox) {
          statusBox.className = 'form-status error visible';
          statusBox.innerHTML = `<div class="form-status-title"><i class="fas fa-wifi"></i> Connection issue</div><p style="color:#FECACA;font-size:0.88rem;">Please try again or call us directly at +91 77180 71864.</p>`;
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
     8. SUBTLE RESTRAINED GSAP SCROLL REVEALS (With Safe Fallback)
     ============================================================== */
  if (!prefersReducedMotion && typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined') {
    window.gsap.registerPlugin(window.ScrollTrigger);
    window.gsap.utils.toArray('.reveal').forEach((el) => {
      window.gsap.from(el, {
        y: 22,
        opacity: 0,
        duration: 0.55,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: el,
          start: 'top 90%',
          once: true,
        },
      });
    });
  }
});
