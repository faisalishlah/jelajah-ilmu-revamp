/* ==========================================================================
   JELAJAH ILMU ECOSYSTEM — INTERACTIVE CONTROLLER & BILINGUAL ENGINE
   Works over both file:// and http:// with zero external dependencies.
   ========================================================================== */

(function () {
  'use strict';

  var STORAGE_KEY = 'jeli_lang';
  var memoryLang = 'id';
  var onLangHooks = [];

  function safeGetLang() {
    try {
      var saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'id' || saved === 'en') return saved;
    } catch (e) {
      /* fallback when file:// blocks localStorage */
    }
    return memoryLang;
  }

  function safeSaveLang(lang) {
    memoryLang = lang;
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch (e) {
      /* ignore storage restrictions */
    }
  }

  function translatePage(lang) {
    var dict = (window.JELI_I18N && window.JELI_I18N[lang]) || {};
    document.documentElement.setAttribute('lang', lang);

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (Object.prototype.hasOwnProperty.call(dict, key)) {
        el.textContent = dict[key];
      }
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-placeholder');
      if (Object.prototype.hasOwnProperty.call(dict, key)) {
        el.setAttribute('placeholder', dict[key]);
      }
    });

    document.querySelectorAll('[data-i18n-alt]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-alt');
      if (Object.prototype.hasOwnProperty.call(dict, key)) el.alt = dict[key];
    });

    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-aria');
      if (Object.prototype.hasOwnProperty.call(dict, key)) {
        el.setAttribute('aria-label', dict[key]);
      }
    });

    document.querySelectorAll('[data-set-lang]').forEach(function (btn) {
      var isMatch = btn.getAttribute('data-set-lang') === lang;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
    });

    onLangHooks.forEach(function (fn) {
      try {
        fn(lang);
      } catch (e) {
        /* guard hook errors */
      }
    });
  }

  function initLanguageSwitcher() {
    var currentLang = safeGetLang();
    document.querySelectorAll('[data-set-lang]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = btn.getAttribute('data-set-lang');
        if (next === 'id' || next === 'en') {
          safeSaveLang(next);
          translatePage(next);
        }
      });
    });
    translatePage(currentLang);
  }

  function initNavigation() {
    var header = document.querySelector('.masthead');
    var navigation = document.getElementById('site-navigation');
    var trigger = document.getElementById('menu-toggle');
    if (!header || !navigation || !trigger) return;

    var products = navigation.querySelector('.product-menu');
    var productSummary = products.querySelector('summary');
    var desktop = window.matchMedia('(min-width: 1000px)');
    var desktopHover = window.matchMedia('(min-width: 1000px) and (any-hover: hover)');
    var closeProductsTimer;
    var lastScrollY = window.scrollY;

    function updateHeaderSurface() {
      header.classList.toggle('is-scrolled', window.scrollY > 1);
    }

    updateHeaderSurface();
    window.addEventListener('pageshow', updateHeaderSurface);
    window.addEventListener('scroll', function () {
      var scrollY = Math.max(0, window.scrollY);
      updateHeaderSurface();
      if (scrollY <= header.offsetHeight || products.open || navigation.classList.contains('is-open')) {
        header.classList.remove('is-hidden');
        lastScrollY = scrollY;
        return;
      }

      var travel = scrollY - lastScrollY;
      if (Math.abs(travel) < 10) return;
      header.classList.toggle('is-hidden', travel > 0);
      lastScrollY = scrollY;
    }, { passive: true });

    function closeProducts() {
      window.clearTimeout(closeProductsTimer);
      products.open = false;
    }

    products.addEventListener('pointerenter', function (event) {
      if (!desktopHover.matches || event.pointerType === 'touch') return;
      window.clearTimeout(closeProductsTimer);
      products.open = true;
    });
    products.addEventListener('pointerleave', function (event) {
      if (!desktopHover.matches || event.pointerType === 'touch') return;
      closeProductsTimer = window.setTimeout(function () {
        if (!products.querySelector(':focus-visible')) closeProducts();
      }, 150);
    });
    productSummary.addEventListener('click', function (event) {
      if (!desktopHover.matches || event.detail === 0 || event.pointerType === 'touch') return;
      event.preventDefault();
      window.clearTimeout(closeProductsTimer);
      products.open = true;
    });
    products.addEventListener('focusout', function (event) {
      if (desktop.matches && !products.contains(event.relatedTarget) && !products.matches(':hover')) closeProducts();
    });

    function setMenu(open) {
      navigation.classList.toggle('is-open', open);
      trigger.setAttribute('aria-expanded', String(open));
      if (!open) closeProducts();
    }

    trigger.addEventListener('click', function (event) {
      var open = !navigation.classList.contains('is-open');
      setMenu(open);
      if (open && event.detail === 0) navigation.querySelector('a').focus({ preventScroll: true });
    });
    navigation.querySelectorAll('a').forEach(function (control) {
      control.addEventListener('click', function () { setMenu(false); });
    });
    desktop.addEventListener('change', function () { setMenu(false); });
    document.addEventListener('click', function (e) {
      if (!header.contains(e.target)) setMenu(false);
      else if (!products.contains(e.target)) closeProducts();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || document.querySelector('.overlay.open')) return;
      if (products.open) {
        closeProducts();
        productSummary.focus();
      } else if (navigation.classList.contains('is-open')) {
        setMenu(false);
        trigger.focus();
      }
    });
  }

  function connectTabs(triggers, panels, tabAttr, panelAttr, prefix) {
    var tabs = Array.from(triggers);

    function select(key) {
      tabs.forEach(function (tab) {
        var active = tab.getAttribute(tabAttr) === key;
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
      });
      panels.forEach(function (panel) {
        panel.classList.toggle('active', panel.getAttribute(panelAttr) === key);
      });
    }

    panels.forEach(function (panel) {
      var key = panel.getAttribute(panelAttr);
      panel.id = prefix + '-panel-' + key;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', prefix + '-tab-' + key);
      panel.tabIndex = 0;
    });
    tabs.forEach(function (tab, index) {
      var key = tab.getAttribute(tabAttr);
      tab.id = prefix + '-tab-' + key;
      tab.setAttribute('aria-controls', prefix + '-panel-' + key);
      tab.addEventListener('click', function () { select(key); });
      tab.addEventListener('keydown', function (e) {
        var target = {
          ArrowLeft: (index - 1 + tabs.length) % tabs.length,
          ArrowRight: (index + 1) % tabs.length,
          Home: 0,
          End: tabs.length - 1
        }[e.key];
        var verticalRail = tab.closest('[role="tablist"][aria-orientation="vertical"]');
        if (verticalRail && e.key === 'ArrowDown') target = (index + 1) % tabs.length;
        if (verticalRail && e.key === 'ArrowUp') target = (index - 1 + tabs.length) % tabs.length;
        if (target === undefined) return;
        e.preventDefault();
        select(tabs[target].getAttribute(tabAttr));
        tabs[target].focus();
      });
    });

    var initial = tabs.find(function (tab) { return tab.classList.contains('active'); }) || tabs[0];
    if (initial) select(initial.getAttribute(tabAttr));
    return select;
  }

  function initTabGroups() {
    document.querySelectorAll('[data-tab-group]').forEach(function (group, index) {
      connectTabs(group.querySelectorAll('[data-tab-target]'), group.querySelectorAll('[data-tab-panel]'),
        'data-tab-target', 'data-tab-panel', 'features-' + index);
    });
  }

  function initViewportMotion() {
    if (!('IntersectionObserver' in window)) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        entry.target.classList.toggle('is-offscreen', !entry.isIntersecting);
      });
    });
    document.querySelectorAll('.ecosystem-orbit, [data-partner-marquee]').forEach(function (item) {
      observer.observe(item);
    });
  }

  function initPartnerMarquee() {
    var marquee = document.querySelector('[data-partner-marquee]');
    if (!marquee) return;

    var logos = marquee.querySelector('.partner-logos');
    var copy = logos.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    logos.after(copy);
    marquee.classList.add('is-enhanced');
  }

  function initImpactSequence() {
    var map = document.querySelector('[data-impact-map]');
    if (!map || !('IntersectionObserver' in window)) return;

    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotion.matches) return;

    var metrics = map.parentElement.querySelector('.impact-metrics');
    var values = metrics.querySelectorAll('.impact-value');
    var formatter = new Intl.NumberFormat(safeGetLang());
    var pinAnimations = [];
    onLangHooks.push(function (lang) { formatter = new Intl.NumberFormat(lang); });

    var counterObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.intersectionRatio < .5) return;
        counterObserver.unobserve(entry.target);
        var value = entry.target.querySelector('.impact-value');
        if (value.classList.contains('is-counting')) animateCount(value);
      });
    }, { threshold: .5 });

    var mapObserver = new IntersectionObserver(function (entries) {
      if (!entries.some(function (entry) { return entry.intersectionRatio >= .25; })) return;
      mapObserver.disconnect();
      revealPins();
    }, { threshold: .25 });

    async function revealPins() {
      var image = map.querySelector('img');
      image.loading = 'eager';
      await image.decode().catch(function () {});
      if (!map.classList.contains('is-waiting-for-pins')) return;

      if (typeof map.animate === 'function') {
        pinAnimations = Array.from(map.querySelectorAll('.impact-pin-group'), function (group, index) {
          return group.animate([
            { opacity: 0, transform: 'translateY(-8px)' },
            { opacity: 1, transform: 'none' }
          ], { duration: 380, delay: index * 110, easing: 'ease-out', fill: 'backwards' });
        });
      }
      map.classList.remove('is-waiting-for-pins');
      await Promise.allSettled(pinAnimations.map(function (animation) { return animation.finished; }));
      values.forEach(function (value) {
        if (value.classList.contains('is-counting')) counterObserver.observe(value.parentElement);
      });
    }

    function finishCount(value) {
      if (!value.classList.contains('is-counting')) return;
      value.nextElementSibling.remove();
      value.classList.remove('is-counting');
    }

    function animateCount(value) {
      var target = Number(value.textContent.replace(/[^0-9]/g, ''));
      var animated = value.nextElementSibling;
      var start = null;

      function frame(now) {
        if (!animated.isConnected) return;
        if (start === null) start = now;
        var progress = Math.min((now - start) / 950, 1);
        if (progress === 1 || reducedMotion.matches) {
          finishCount(value);
          return;
        }
        var eased = 1 - Math.pow(1 - progress, 3);
        animated.textContent = formatter.format(Math.floor(target * eased)) + '+';
        window.requestAnimationFrame(frame);
      }
      window.requestAnimationFrame(frame);
    }

    reducedMotion.addEventListener('change', function () {
      if (!reducedMotion.matches) return;
      mapObserver.disconnect();
      counterObserver.disconnect();
      pinAnimations.forEach(function (animation) { animation.cancel(); });
      map.classList.remove('is-waiting-for-pins');
      values.forEach(finishCount);
    });

    values.forEach(function (value) {
      var animated = document.createElement('span');
      animated.setAttribute('aria-hidden', 'true');
      animated.textContent = '0+';
      value.classList.add('is-counting');
      value.after(animated);
    });
    map.classList.add('is-waiting-for-pins');
    mapObserver.observe(map);
    mapObserver.observe(metrics);
  }

  function initTestimonials() {
    var section = document.querySelector('[data-testimonials]');
    if (!section) return;

    var stage = section.querySelector('[data-testimonial-stage]');
    var slides = Array.from(stage.querySelectorAll('[data-testimonial-slide]'));
    var dots = Array.from(section.querySelectorAll('[data-testimonial-jump]'));
    var controls = section.querySelector('[data-testimonial-controls]');
    var status = section.querySelector('.testimonial-status');
    var motionAllowed = window.matchMedia('(prefers-reduced-motion: no-preference)');
    var stageVisible = !('IntersectionObserver' in window);
    var isHovering = false;
    var timer;
    var index = 0;
    var slideAnimations = [];

    function canRotate() {
      return stageVisible && !document.hidden && motionAllowed.matches && !isHovering &&
        !controls.contains(document.activeElement);
    }

    function syncRotation() {
      window.clearTimeout(timer);
      if (!canRotate()) return;

      timer = window.setTimeout(function () {
        if (!canRotate()) return;
        select(index + 1, false);
        syncRotation();
      }, 8000);
    }

    function stopSlideAnimations() {
      slideAnimations.forEach(function (animation) { animation.cancel(); });
      slideAnimations = [];
    }

    function animateSlides(previousIndex, forward) {
      stopSlideAnimations();
      if (!motionAllowed.matches) return;

      var incoming = forward ? 'translateX(calc(100% + 1.5rem))' : 'translateX(calc(-100% - 1.5rem))';
      var outgoing = forward ? 'translateX(calc(-100% - 1.5rem))' : 'translateX(calc(100% + 1.5rem))';
      var timing = { duration: 420, easing: 'cubic-bezier(.22, .68, .3, 1)' };
      slideAnimations = [
        slides[previousIndex].animate([
          { transform: 'translateX(0)', visibility: 'visible' },
          { transform: outgoing, visibility: 'visible' }
        ], timing),
        slides[index].animate([
          { transform: incoming },
          { transform: 'translateX(0)' }
        ], timing)
      ];
    }

    function select(nextIndex, announce) {
      var previousIndex = index;
      index = (nextIndex + slides.length) % slides.length;
      slides.forEach(function (slide, i) {
        if (i === index) slide.removeAttribute('aria-hidden');
        else slide.setAttribute('aria-hidden', 'true');
      });
      dots.forEach(function (dot, i) {
        if (i === index) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
      if (index !== previousIndex) animateSlides(previousIndex, nextIndex > previousIndex);
      if (announce) {
        status.textContent = (index + 1) + ' / ' + slides.length + ' · ' + dots[index].getAttribute('aria-label');
        syncRotation();
      }
    }

    section.querySelector('[data-testimonial-prev]').addEventListener('click', function () { select(index - 1, true); });
    section.querySelector('[data-testimonial-next]').addEventListener('click', function () { select(index + 1, true); });
    dots.forEach(function (dot, i) {
      dot.addEventListener('click', function () { select(i, true); });
    });
    controls.addEventListener('keydown', function (event) {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      select(index + (event.key === 'ArrowLeft' ? -1 : 1), true);
    });
    stage.addEventListener('pointerenter', function (event) {
      if (event.pointerType === 'touch') return;
      isHovering = true;
      syncRotation();
    });
    stage.addEventListener('pointerleave', function () {
      isHovering = false;
      syncRotation();
    });
    controls.addEventListener('focusin', syncRotation);
    controls.addEventListener('focusout', function () { queueMicrotask(syncRotation); });
    document.addEventListener('visibilitychange', syncRotation);
    motionAllowed.addEventListener('change', function () {
      if (!motionAllowed.matches) stopSlideAnimations();
      syncRotation();
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        stageVisible = entries[0].isIntersecting && entries[0].intersectionRatio >= .4;
        syncRotation();
      }, { threshold: .4 }).observe(stage);
    }

    select(0, false);
    stage.classList.add('is-enhanced');
    controls.hidden = false;
    syncRotation();
  }

  function initWhiteboard() {
    var canvas = document.getElementById('interaktiva-wb');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var palette = getComputedStyle(document.documentElement);
    var green = palette.getPropertyValue('--color-jeli-green').trim();
    var penColor = green;
    var drawing = false;
    var strokes = [];
    var activeStroke = null;
    var showHint = true;
    var lastWidth = 0;

    function configureContext(ratio) {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3.2;
    }

    function drawAll() {
      var w = canvas.clientWidth;
      var h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);
      if (showHint && !strokes.length) drawInitialHint();
      strokes.forEach(function (stroke) {
        if (!stroke.points.length) return;
        ctx.beginPath();
        ctx.strokeStyle = stroke.color;
        ctx.lineWidth = 3.2;
        ctx.moveTo(stroke.points[0].x * w, stroke.points[0].y * h);
        for (var i = 1; i < stroke.points.length; i++) {
          ctx.lineTo(stroke.points[i].x * w, stroke.points[i].y * h);
        }
        ctx.stroke();
      });
    }

    function resizeCanvas() {
      var width = Math.max(canvas.clientWidth, 1);
      if (width === lastWidth) return;
      lastWidth = width;
      var ratio = window.devicePixelRatio || 1;
      canvas.width = width * ratio;
      canvas.height = canvas.clientHeight * ratio;
      configureContext(ratio);
      drawAll();
    }

    function drawInitialHint() {
      ctx.save();
      ctx.strokeStyle = green;
      ctx.globalAlpha = .25;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(24, 110);
      ctx.quadraticCurveTo(90, 42, 165, 108);
      ctx.quadraticCurveTo(225, 156, 295, 76);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = palette.getPropertyValue('--color-jeli-silver-900').trim();
      ctx.font = '600 13px Satoshi, sans-serif';
      ctx.fillText('a² + b² = c²  ✎', 24, 38);
      ctx.restore();
    }

    function getPos(e) {
      var rect = canvas.getBoundingClientRect();
      var point = e.touches && e.touches[0] ? e.touches[0] : e;
      var x = point.clientX - rect.left - canvas.clientLeft;
      var y = point.clientY - rect.top - canvas.clientTop;
      return {
        x: x,
        y: y,
        nx: x / canvas.clientWidth,
        ny: y / canvas.clientHeight
      };
    }

    function start(e) {
      drawing = true;
      var p = getPos(e);
      if (showHint) {
        showHint = false;
        drawAll();
      }
      activeStroke = { color: penColor, points: [{ x: p.nx, y: p.ny }] };
      strokes.push(activeStroke);
      ctx.beginPath();
      ctx.strokeStyle = penColor;
      ctx.lineWidth = 3.2;
      ctx.moveTo(p.x, p.y);
      e.preventDefault();
    }

    function move(e) {
      if (!drawing || !activeStroke) return;
      var p = getPos(e);
      activeStroke.points.push({ x: p.nx, y: p.ny });
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      e.preventDefault();
    }

    function stop() {
      drawing = false;
      activeStroke = null;
    }

    canvas.addEventListener('mousedown', start);
    canvas.addEventListener('mousemove', move);
    window.addEventListener('mouseup', stop);
    canvas.addEventListener('touchstart', start, { passive: false });
    canvas.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('touchend', stop);

    document.querySelectorAll('[data-wb-color]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        penColor = palette.getPropertyValue('--color-jeli-' + btn.dataset.wbColor).trim();
        document.querySelectorAll('[data-wb-color]').forEach(function (b) {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-pressed', String(b.classList.contains('active')));
        });
      });
    });

    var clearBtn = document.getElementById('wb-clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        strokes = [];
        showHint = false;
        drawAll();
      });
    }

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
  }

  function initInteraktivaVideo(root) {
    var player = root.querySelector('[data-interaktiva-video]');
    if (!player) return;

    var poster = player.querySelector('.interaktiva-video-poster');
    var panel = player.closest('[data-tab-panel]');
    var videoId = player.dataset.interaktivaVideo;
    var frame;

    poster.addEventListener('click', function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      frame = document.createElement('iframe');
      frame.src = 'https://www.youtube-nocookie.com/embed/' + videoId + '?autoplay=1&playsinline=1';
      frame.title = poster.textContent.trim();
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.allow = 'autoplay; encrypted-media; picture-in-picture';
      frame.allowFullscreen = true;
      player.append(frame);
      poster.hidden = true;
      frame.focus({ preventScroll: true });
    });

    new MutationObserver(function () {
      if (!frame || panel.classList.contains('active')) return;
      frame.remove();
      frame = null;
      poster.hidden = false;
    }).observe(panel, { attributeFilter: ['class'] });

    onLangHooks.push(function () {
      if (frame) frame.title = poster.textContent.trim();
    });
  }

  function initInteraktivaInteractive() {
    var root = document.getElementById('interaktiva-multimedia');
    if (!root) return;

    initInteraktivaVideo(root);

    function t(key, fallback) {
      var lang = safeGetLang();
      var dict = (window.JELI_I18N && window.JELI_I18N[lang]) || {};
      return dict[key] || fallback;
    }

    /* m2: Interactive infographic hotspots */
    var hotspotBtns = root.querySelectorAll('[data-pid-node]');
    var hotspotDetail = document.getElementById('pid-hotspot-detail');
    var activeNode = '1';

    function renderHotspot() {
      hotspotBtns.forEach(function (btn) {
        btn.setAttribute('aria-pressed', String(btn.getAttribute('data-pid-node') === activeNode));
      });
      if (hotspotDetail) {
        hotspotDetail.textContent = t('interaktiva.infoDesc' + activeNode, hotspotDetail.textContent);
      }
    }

    hotspotBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeNode = btn.getAttribute('data-pid-node');
        renderHotspot();
      });
    });

    /* m3: Virtual Lab Ohm's Law */
    var voltSlider = document.getElementById('pid-volt-slider');
    var ohmSlider = document.getElementById('pid-ohm-slider');
    var voltVal = document.getElementById('pid-volt-val');
    var ohmVal = document.getElementById('pid-ohm-val');
    var ampVal = document.getElementById('pid-amp-val');
    var bulb = document.getElementById('pid-bulb-indicator');

    function updateCircuit() {
      if (!voltSlider || !ohmSlider) return;
      var v = Number(voltSlider.value);
      var r = Number(ohmSlider.value);
      var amp = v / r;
      if (voltVal) voltVal.textContent = v + ' V';
      if (ohmVal) ohmVal.textContent = r + ' Ω';
      if (ampVal) ampVal.textContent = amp.toFixed(2) + ' A';
      if (bulb) {
        var intensity = Math.min(1, Math.max(.28, amp / 4));
        bulb.style.opacity = intensity.toFixed(2);
        bulb.style.transform = 'scale(' + (0.85 + intensity * 0.3).toFixed(2) + ')';
      }
    }

    if (voltSlider) voltSlider.addEventListener('input', updateCircuit);
    if (ohmSlider) ohmSlider.addEventListener('input', updateCircuit);
    updateCircuit();

    /* m4: Spin wheel random prompt */
    var spinBtn = document.getElementById('pid-wheel-spin');
    var spinResult = document.getElementById('pid-wheel-result');
    var wheelPrompts = {
      id: [
        'Matematika: Hitung luas gabungan dua bangun datar di papan!',
        'IPA: Sebutkan 3 perubahan wujud benda dan contohnya!',
        'Bahasa Indonesia: Buat kalimat aktif & pasif dari kata “membaca”!',
        'IPS: Tunjukkan letak 3 kerajaan maritim pada peta Nusantara!'
      ],
      en: [
        'Math: Calculate the combined area of two shapes on the board!',
        'Science: Name 3 states of matter changes with real examples!',
        'Language: Build an active & passive sentence in 30 seconds!',
        'History: Locate 3 maritime kingdoms on the archipelago map!'
      ]
    };
    var spinIndex = -1;

    function renderWheel() {
      if (!spinResult || spinIndex < 0) return;
      var list = wheelPrompts[safeGetLang()] || wheelPrompts.id;
      spinResult.textContent = list[spinIndex % list.length];
    }

    if (spinBtn) {
      spinBtn.addEventListener('click', function () {
        var list = wheelPrompts[safeGetLang()] || wheelPrompts.id;
        spinIndex = (spinIndex + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
        renderWheel();
      });
    }

    onLangHooks.push(function () {
      renderHotspot();
      renderWheel();
    });
  }

  /* Jelajah Soal Page: Interactive 1-Minute AI Quiz & 4-Player ClassClash Preview */
  function initQuizSimulator() {
    var root = document.getElementById('jsoal-simulator');
    if (!root) return;

    var topics = {
      math: {
        pin: ['4', '8', '2', '9', '1', '6'],
        id: {
          q: 'Kelipatan Persekutuan Terkecil (KPK) dari 4 dan 6 adalah ...',
          opts: ['8', '12', '18', '24'],
          correctIdx: 1
        },
        en: {
          q: 'What is the Least Common Multiple (LCM) of 4 and 6?',
          opts: ['8', '12', '18', '24'],
          correctIdx: 1
        }
      },
      science: {
        pin: ['7', '3', '5', '1', '0', '4'],
        id: {
          q: 'Gas yang dihasilkan tumbuhan hijau saat proses fotosintesis adalah ...',
          opts: ['Karbon dioksida', 'Nitrogen', 'Oksigen', 'Metana'],
          correctIdx: 2
        },
        en: {
          q: 'Which gas is released by green plants during photosynthesis?',
          opts: ['Carbon dioxide', 'Nitrogen', 'Oxygen', 'Methane'],
          correctIdx: 2
        }
      },
      history: {
        pin: ['1', '9', '4', '5', '0', '8'],
        id: {
          q: 'Teks Proklamasi Kemerdekaan Indonesia dibacakan pada tanggal ...',
          opts: ['17 Agustus 1945', '18 Agustus 1945', '1 Juni 1945', '10 November 1945'],
          correctIdx: 0
        },
        en: {
          q: 'On which date was Indonesia’s Independence Proclamation read?',
          opts: ['August 17, 1945', 'August 18, 1945', 'June 1, 1945', 'November 10, 1945'],
          correctIdx: 0
        }
      }
    };

    var activeTopic = 'math';
    var laneSelections = {};
    var players = [
      { idName: 'Pemain 1', enName: 'Player 1', score: 320 },
      { idName: 'Pemain 2', enName: 'Player 2', score: 410 },
      { idName: 'Pemain 3', enName: 'Player 3', score: 380 },
      { idName: 'Pemain 4', enName: 'Player 4', score: 450 }
    ];

    function setSimStatus(text) {
      var statusEl = document.getElementById('jsoal-sim-status');
      if (statusEl) statusEl.textContent = text;
    }

    function renderTopic() {
      var lang = safeGetLang();
      var data = topics[activeTopic];
      var copy = data[lang] || data.id;

      var pinWrap = document.getElementById('jsoal-pin-boxes');
      var gridWrap = document.getElementById('jsoal-players-grid');

      if (pinWrap) {
        pinWrap.innerHTML = data.pin
          .map(function (d) {
            return '<span>' + d + '</span>';
          })
          .join('');
      }

      if (gridWrap) {
        gridWrap.innerHTML = players
          .map(function (pl, pIdx) {
            var pName = lang === 'en' ? pl.enName : pl.idName;
            var picked = laneSelections[activeTopic + ':' + pIdx];
            var optsHtml = copy.opts
              .map(function (opt, oIdx) {
                var cls = 'clash-opt';
                if (picked !== undefined) {
                  if (oIdx === copy.correctIdx && picked === oIdx) cls += ' correct';
                  else if (picked === oIdx) cls += ' wrong';
                } else if (pIdx === 3 && oIdx === copy.correctIdx) {
                  cls += ' correct';
                }
                return (
                  '<button type="button" class="' + cls + '" data-lane-idx="' + pIdx + '" data-opt-idx="' + oIdx + '">' +
                  escapeHtml(opt) +
                  '</button>'
                );
              })
              .join('');

            return (
              '<div class="clash-lane">' +
              '<div class="clash-lane-head"><span>' +
              pName +
              '</span><span>' +
              pl.score +
              ' pts</span></div>' +
              '<p>' +
              escapeHtml(copy.q) +
              '</p>' +
              optsHtml +
              '</div>'
            );
          })
          .join('');

        gridWrap.querySelectorAll('[data-lane-idx]').forEach(function (optBtn) {
          optBtn.addEventListener('click', function () {
            var pIdx = Number(optBtn.getAttribute('data-lane-idx'));
            var oIdx = Number(optBtn.getAttribute('data-opt-idx'));
            var key = activeTopic + ':' + pIdx;
            var prev = laneSelections[key];
            laneSelections[key] = oIdx;
            var isCorrect = oIdx === copy.correctIdx;
            if (isCorrect && prev !== copy.correctIdx) {
              players[pIdx].score += 50;
            }
            var pLabel = lang === 'en' ? players[pIdx].enName : players[pIdx].idName;
            setSimStatus(
              isCorrect
                ? (lang === 'en' ? pLabel + ' answered correctly (+50 pts)!' : pLabel + ' menjawab benar (+50 poin)!')
                : (lang === 'en' ? pLabel + ' missed — try the right answer!' : pLabel + ' belum tepat — coba jawaban lain!')
            );
            renderTopic();
          });
        });
      }
    }

    root.querySelectorAll('[data-quiz-topic]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeTopic = btn.getAttribute('data-quiz-topic');
        root.querySelectorAll('[data-quiz-topic]').forEach(function (b) {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-pressed', String(b.classList.contains('active')));
        });
        renderTopic();
      });
    });

    onLangHooks.push(renderTopic);
    renderTopic();
  }

  /* Jelajah Soal Page: Teacher Dashboard Tabs, Quiz Toggle, Live Teacher Name & WA Proof Modal */
  function initJelajahSoalInteractive() {
    var dashTriggers = document.querySelectorAll('[data-jsoal-dash-tab]');
    var dashPanels = document.querySelectorAll('[data-jsoal-dash-panel]');

    var switchDashTab = connectTabs(dashTriggers, dashPanels,
      'data-jsoal-dash-tab', 'data-jsoal-dash-panel', 'quiz-dashboard');

    document.querySelectorAll('[data-jsoal-goto]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchDashTab(btn.getAttribute('data-jsoal-goto'));
      });
    });

    var codeSwitch = document.getElementById('jsoal-code-switch');
    var reviewPin = document.getElementById('jsoal-review-pin');
    function syncCodeSwitchLabel() {
      if (!codeSwitch) return;
      var active = codeSwitch.getAttribute('aria-pressed') === 'true';
      var lang = safeGetLang();
      var dict = (window.JELI_I18N && window.JELI_I18N[lang]) || {};
      var label = codeSwitch.querySelector('span');
      if (label) {
        label.textContent = active
          ? (dict['new.codeToggleActive'] || 'Kode kuis aktif')
          : (dict['new.codeTogglePaused'] || 'Kode kuis nonaktif');
      }
      if (reviewPin) reviewPin.classList.toggle('is-disabled', !active);
    }
    if (codeSwitch) {
      codeSwitch.addEventListener('click', function () {
        var current = codeSwitch.getAttribute('aria-pressed') === 'true';
        codeSwitch.setAttribute('aria-pressed', current ? 'false' : 'true');
        syncCodeSwitchLabel();
      });
      onLangHooks.push(syncCodeSwitchLabel);
      syncCodeSwitchLabel();
    }

    var styleBadge = document.getElementById('jsoal-style-badge');
    var simStatus = document.getElementById('jsoal-sim-status');
    document.querySelectorAll('[data-jsoal-style]').forEach(function (pill) {
      pill.addEventListener('click', function () {
        document.querySelectorAll('[data-jsoal-style]').forEach(function (p) {
          var isCurrent = p === pill;
          p.classList.toggle('active', isCurrent);
          p.setAttribute('aria-pressed', String(isCurrent));
        });
        var modeText = pill.textContent.trim();
        if (styleBadge) styleBadge.textContent = modeText;
        if (simStatus) {
          var lang = safeGetLang();
          var dict = (window.JELI_I18N && window.JELI_I18N[lang]) || {};
          simStatus.textContent = (dict['jsoal.stylePrefix'] || 'Mode aktif:') + ' ' + modeText;
        }
      });
    });

    var nameInput = document.getElementById('jsoal-teacher-name-input');
    var presetBtns = document.querySelectorAll('[data-teacher-preset]');
    function syncTeacherName(rawName) {
      var clean = (rawName || '').trim() || 'Ibu Ratna Sari';
      document.querySelectorAll('[data-teacher-name-slot]').forEach(function (slot) {
        slot.textContent = clean;
      });
      presetBtns.forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-teacher-preset') === clean);
      });
    }

    if (nameInput) {
      nameInput.addEventListener('input', function () {
        syncTeacherName(nameInput.value);
      });
    }
    presetBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var val = btn.getAttribute('data-teacher-preset');
        if (nameInput) nameInput.value = val;
        syncTeacherName(val);
      });
    });

    var waModal = document.getElementById('wa-proof-modal');
    if (waModal) {
      var waFocus = dialogFocus(waModal, '[data-close-wa-proof]');
      function closeWaModal() {
        waModal.classList.remove('open');
        document.body.style.overflow = '';
        waFocus.leave();
      }
      document.querySelectorAll('[data-open-wa-proof]').forEach(function (trigger) {
        trigger.addEventListener('click', function () {
          waModal.classList.add('open');
          document.body.style.overflow = 'hidden';
          waFocus.enter(trigger);
        });
      });
      waModal.querySelectorAll('[data-close-wa-proof]').forEach(function (btn) {
        btn.addEventListener('click', closeWaModal);
      });
      waModal.addEventListener('click', function (e) {
        if (e.target === waModal) closeWaModal();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && waModal.classList.contains('open')) closeWaModal();
      });
    }
  }

  /* Jelajah Baca Page: Shelf Filter & School Portal Branding Customizer */
  function initJelajahBacaWidgets() {
    var filterWrap = document.getElementById('jbaca-category-filter');
    if (filterWrap) {
      var books = document.querySelectorAll('[data-book-cat]');
      filterWrap.querySelectorAll('[data-filter-cat]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var cat = btn.getAttribute('data-filter-cat');
          filterWrap.querySelectorAll('[data-filter-cat]').forEach(function (b) {
            var active = b === btn;
            b.classList.toggle('active', active);
            b.setAttribute('aria-pressed', String(active));
          });
          books.forEach(function (book) {
            book.hidden = cat !== 'all' && book.getAttribute('data-book-cat') !== cat;
          });
        });
      });
      filterWrap.hidden = false;
    }

    var brandRoot = document.getElementById('jbaca-branding-preview');
    if (brandRoot) {
      var presets = {
        sman1: {
          crest: 'S1',
          name: 'SMA Negeri 1 Merdeka',
          url: 'sman1merdeka.jelajahbaca.com',
          bg: 'var(--color-forest)'
        },
        sdit: {
          crest: 'SD',
          name: 'SDIT Harapan Bangsa',
          url: 'sditharapan.jelajahbaca.com',
          bg: 'color-mix(in srgb, var(--color-jeli-cadet-blue) 42%, var(--color-jeli-silver-900))'
        },
        smk: {
          crest: 'TN',
          name: 'SMK Teknologi Nusantara',
          url: 'smknusantara.jelajahbaca.com',
          bg: 'color-mix(in srgb, var(--color-jeli-orange) 23%, var(--color-jeli-black))'
        }
      };

      var activeSchool = 'sman1';
      function renderSchool() {
        var school = presets[activeSchool];
        var banner = document.getElementById('portal-banner-el');
        var crest = document.getElementById('portal-crest-el');
        var title = document.getElementById('portal-school-name');
        var url = document.getElementById('portal-school-url');

        if (banner) banner.style.background = school.bg;
        if (crest) crest.textContent = school.crest;
        if (title) title.textContent = school.name;
        if (url) url.textContent = school.url;
      }

      brandRoot.querySelectorAll('[data-school-preset]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeSchool = btn.getAttribute('data-school-preset');
          brandRoot.querySelectorAll('[data-school-preset]').forEach(function (b) {
            var active = b === btn;
            b.classList.toggle('active', active);
            b.setAttribute('aria-pressed', String(active));
          });
          renderSchool();
        });
      });

      renderSchool();
      brandRoot.querySelector('[data-school-options]').hidden = false;
    }
  }

  /* TKA Racing: Interactive CBT Sample & Explanation Shortcut */
  function initTkaInteractive() {
    var root = document.getElementById('simulasi-tka');
    if (!root) return;

    var optBtns = root.querySelectorAll('[data-tka-opt]');
    var feedbackEl = document.getElementById('tka-cbt-feedback');
    var selectedOpt = null;

    function renderFeedback() {
      var dict = (window.JELI_I18N && window.JELI_I18N[safeGetLang()]) || {};
      var key = 'ux.tka.hint';
      if (selectedOpt) key = selectedOpt === 'B' ? 'ux.tka.correct' : 'ux.tka.incorrect';
      feedbackEl.textContent = dict[key] || feedbackEl.textContent;
    }

    optBtns.forEach(function (button) {
      button.disabled = false;
      button.addEventListener('click', function () {
        selectedOpt = button.dataset.tkaOpt;
        optBtns.forEach(function (option) {
          var selected = option === button;
          option.setAttribute('aria-pressed', String(selected));
          option.classList.toggle('is-correct', selected && selectedOpt === 'B');
          option.classList.toggle('is-wrong', selected && selectedOpt !== 'B');
        });
        renderFeedback();
      });
    });

    root.querySelectorAll('[data-tka-goto]').forEach(function (button) {
      button.addEventListener('click', function () {
        var tab = root.querySelector('[data-tab-target="' + button.dataset.tkaGoto + '"]');
        if (!tab) return;
        tab.click();
        tab.focus();
      });
    });

    onLangHooks.push(renderFeedback);
  }

  /* TKA Racing & Global Focus Trap */
  function dialogFocus(modal, close) {
    var returnTo;

    modal.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var elements = Array.from(modal.querySelectorAll('button, a[href], input, select, textarea'))
        .filter(function (el) { return !el.disabled && el.tabIndex >= 0 && el.getClientRects().length; });
      if (!elements.length) return;
      var first = elements[0];
      var last = elements[elements.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });

    return {
      enter: function (trigger) {
        returnTo = trigger;
        var initial = modal.querySelector(close);
        if (initial) initial.focus();
      },
      leave: function () {
        if (returnTo && returnTo.getClientRects().length && getComputedStyle(returnTo).visibility === 'visible') {
          returnTo.focus();
        } else if (returnTo && returnTo.closest('#site-navigation')) {
          document.getElementById('menu-toggle').focus();
        }
      }
    };
  }

  /* Global Consultation & Demo Modal */
  function initDemoModal() {
    var modal = document.getElementById('demo-modal');
    if (!modal) return;
    var form = document.getElementById('demo-modal-form');
    var productSelect = document.getElementById('demo-product');
    var roleSelect = document.getElementById('demo-role');
    var title = document.getElementById('demo-modal-title');
    var intro = document.getElementById('demo-modal-intro');
    var productField = productSelect.closest('div');
    var isTkaRegistration = false;

    var focus = dialogFocus(modal, '[data-close-demo]');

    function openModal(trigger) {
      isTkaRegistration = trigger.hasAttribute('data-tka-registration');
      productSelect.value = trigger.dataset.openDemo || 'ecosystem';
      if (productSelect.selectedIndex < 0) productSelect.value = 'ecosystem';
      productField.hidden = isTkaRegistration;

      var translations = (window.JELI_I18N && window.JELI_I18N[safeGetLang()]) || {};
      title.dataset.i18n = isTkaRegistration ? 'ux.tka.consult' : 'modal.title';
      intro.dataset.i18n = isTkaRegistration ? 'ux.tka.consultIntro' : 'modal.subtitle';
      title.textContent = translations[title.dataset.i18n] || title.textContent;
      intro.textContent = translations[intro.dataset.i18n] || intro.textContent;
      modal.classList.add('open');
      document.body.style.overflow = 'hidden';
      focus.enter(trigger);
    }

    function closeModal() {
      modal.classList.remove('open');
      document.body.style.overflow = '';
      focus.leave();
    }

    document.querySelectorAll('[data-open-demo]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        openModal(btn);
      });
    });

    modal.querySelectorAll('[data-close-demo]').forEach(function (btn) {
      btn.addEventListener('click', closeModal);
    });

    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal.classList.contains('open')) {
        if (CSS.supports('selector(select:open)') && modal.querySelector('select:open')) return;
        closeModal();
      }
    });

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var lang = safeGetLang();
        var english = lang === 'en';
        var translations = (window.JELI_I18N && window.JELI_I18N[lang]) || {};
        var defaultIntro = english
          ? 'Hello Jelajah Ilmu team, I’d like to arrange a school demo.'
          : 'Halo Tim Jelajah Ilmu, saya ingin menjadwalkan demo sekolah.';
        var name = document.getElementById('demo-name').value.trim();
        var school = document.getElementById('demo-school').value.trim();
        var product = productSelect.selectedOptions[0].text;
        var msg = [
          (isTkaRegistration && translations['ux.tka.consultMessage']) || defaultIntro,
          '',
          (english ? 'Name: ' : 'Nama: ') + name,
          (english ? 'School: ' : 'Sekolah: ') + school,
          (english ? 'Product: ' : 'Produk: ') + product
        ];
        if (roleSelect.value) msg.push((english ? 'Role: ' : 'Peran: ') + roleSelect.selectedOptions[0].text);

        var waUrl = 'https://wa.me/628112659268?text=' + encodeURIComponent(msg.join('\n'));
        window.open(waUrl, '_blank', 'noopener,noreferrer');
        closeModal();
      });
    }
  }

  /* Shared Image Error Handler for Berita Cards */
  window.jeliImgFallback = function (imgEl, wpUrl) {
    if (!imgEl) return;
    if (wpUrl && imgEl.dataset.fallbackStage !== 'wp' && imgEl.getAttribute('src') !== wpUrl) {
      imgEl.dataset.fallbackStage = 'wp';
      imgEl.src = wpUrl;
      return;
    }
    imgEl.hidden = true;
    var media = imgEl.closest('.news-card-media, .news-featured-media');
    if (media) {
      media.classList.add('news-media-fallback');
      if (media.tagName === 'A') media.setAttribute('aria-label', imgEl.alt);
    }
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function initHelpPage() {
    var form = document.querySelector('[data-help-search]');
    if (!form || !window.JELI_I18N) return;

    var input = form.querySelector('input');
    var hero = document.getElementById('bantuan');
    var home = document.querySelector('[data-help-home]');
    var results = document.getElementById('help-results');
    var reading = results.querySelector('[data-help-reading]');
    var directory = reading.querySelector('[data-help-directory]');
    var browse = reading.querySelector('[data-help-browse-view]');
    var article = reading.querySelector('[data-help-article]');
    var crumbs = reading.querySelector('[data-help-crumbs]');
    var searchResults = reading.querySelector('[data-help-search-results]');
    var status = searchResults.querySelector('[data-help-status]');
    var empty = searchResults.querySelector('[data-help-empty]');
    var matchList = searchResults.querySelector('[data-help-matches]');
    var toc = results.querySelector('[data-help-toc-toggle]');
    var topicGroups = results.querySelectorAll('[data-help-category]');
    var topicLinks = Array.from(results.querySelectorAll('[data-help-category] a'));
    var guideLinks = new Map(topicLinks.map(function (link) { return [link.hash.slice(1), link]; }));
    var entries = Array.from(directory.querySelectorAll('[data-help-entry]'));
    var target = null;

    function normalize(text) {
      return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, ' ').replace(/\bpassword\b/g, 'sandi')
        .replace(/\b(log ?in|sign in|masuk)\b/g, 'login').trim();
    }

    function makeLink(id, label) {
      var link = document.createElement('a');
      link.href = '#' + id;
      link.textContent = label;
      return link;
    }

    function entryTitle(entry) {
      return entry.querySelector('summary [data-i18n]').textContent;
    }

    function makeEntryRow(entry, topic) {
      var row = document.createElement('li');
      var link = document.createElement('a');
      var title = document.createElement('span');
      var date = entry.querySelector('time');
      link.href = '#' + entry.id;
      title.textContent = entryTitle(entry);
      if (topic || date) {
        var label = document.createElement('span');
        label.className = 'help-match-topic';
        label.textContent = [topic, date && date.textContent].filter(Boolean).join(' · ');
        link.append(label);
      }
      link.append(title);
      row.append(link);
      return row;
    }

    function makeGuideList(guide, limit) {
      var list = document.createElement('ul');
      list.className = 'help-match-list';
      var guideEntries = Array.from(guide.querySelectorAll('[data-help-entry]'));
      guideEntries.slice(0, limit).forEach(function (entry) { list.append(makeEntryRow(entry)); });
      return list;
    }

    function renderBrowse(group, guide) {
      var heading = browse.querySelector('h2');
      var items = browse.querySelector('[data-help-browse-items]');
      if (guide) {
        heading.textContent = guide.querySelector('h2').textContent;
        items.replaceChildren(makeGuideList(guide));
        return;
      }

      heading.textContent = group.querySelector('h3').textContent;
      items.replaceChildren(...Array.from(group.querySelectorAll('a'), function (link) {
        var subtopic = document.getElementById(link.hash.slice(1));
        var section = document.createElement('section');
        var title = document.createElement('h3');
        title.append(makeLink(subtopic.id, link.textContent));
        section.append(title, makeGuideList(subtopic, 2));
        return section;
      }));
    }

    function renderArticle(entry) {
      article.querySelector('h2').textContent = entryTitle(entry);
      var body = article.querySelector('[data-help-article-body]');
      var date = entry.querySelector('time');
      body.replaceChildren();
      if (date) body.append(date.cloneNode(true));
      body.append(entry.querySelector('.help-guide-answer').cloneNode(true));
    }

    function renderCrumbs(group, guide, entry) {
      var list = document.createElement('ol');
      var homeItem = document.createElement('li');
      homeItem.append(makeLink('bantuan', window.JELI_I18N[safeGetLang()]['new.help']));
      list.append(homeItem);

      var groupItem = document.createElement('li');
      var label = group.querySelector('h3').textContent;
      if (guide) groupItem.append(makeLink(group.id, label));
      else {
        groupItem.textContent = label;
        groupItem.setAttribute('aria-current', 'location');
      }
      list.append(groupItem);

      if (guide) {
        var topic = document.createElement('li');
        var title = guide.querySelector('h2').textContent;
        if (entry) topic.append(makeLink(guide.id, title));
        else {
          topic.textContent = title;
          topic.setAttribute('aria-current', 'location');
        }
        list.append(topic);
      }
      crumbs.replaceChildren(list);
    }

    function filterHelp(terms) {
      var matches = [];
      var otherMatches = [];
      entries.forEach(function (entry) {
        var topic = entry.closest('[data-help-guide]').querySelector('h2').textContent;
        var title = normalize(entryTitle(entry));
        var text = normalize(topic + ' ' + entry.textContent);
        if (!terms.every(function (term) { return text.includes(term); })) return;

        var row = makeEntryRow(entry, topic);
        if (terms.every(function (term) { return title.includes(term); })) matches.push(row);
        else otherMatches.push(row);
      });

      matchList.replaceChildren(...matches, ...otherMatches);
      var count = matches.length + otherMatches.length;
      empty.hidden = count > 0;
      var language = safeGetLang();
      var template = window.JELI_I18N[language]['help.resultCount'];
      status.textContent = template.replace('{count}', new Intl.NumberFormat(language).format(count));
    }

    function render() {
      var terms = normalize(input.value).split(' ').filter(Boolean);
      var searching = terms.length > 0;
      var guide = target && target.closest('[data-help-guide]');
      var entry = target && target.matches('[data-help-entry]') ? target : null;
      var landing = !searching && !target;
      hero.classList.toggle('is-compact', Boolean(target));
      home.hidden = !landing;
      results.hidden = landing;
      results.classList.toggle('is-searching', searching);
      searchResults.hidden = !searching;
      crumbs.hidden = searching || landing;
      browse.hidden = searching || landing || Boolean(entry);
      article.hidden = searching || !entry;

      topicLinks.forEach(function (link) {
        if (!searching && guide && link.hash === '#' + guide.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });

      if (searching) {
        filterHelp(terms);
        return;
      }
      if (landing) return;

      var group = guide ? guideLinks.get(guide.id).closest('[data-help-category]') : target;
      topicGroups.forEach(function (topicGroup) { topicGroup.hidden = topicGroup !== group; });
      renderCrumbs(group, guide, entry);
      if (entry) renderArticle(entry);
      else renderBrowse(group, guide);
    }

    function reveal(panel) {
      var heading = panel.querySelector('h1, h2');
      var container = panel === hero ? hero : reading;
      heading.focus({ preventScroll: true });
      var top = container.getBoundingClientRect().top;
      var margin = parseFloat(window.getComputedStyle(container).scrollMarginTop);
      if (top < margin || heading.getBoundingClientRect().bottom > window.innerHeight) container.scrollIntoView({ block: 'start' });
    }

    function restoreLocation(focus) {
      var hash = window.location.hash.slice(1);
      var item = document.getElementById(hash);
      if (hash && hash !== 'bantuan' && (!item || !item.matches('[data-help-category], [data-help-guide], [data-help-entry]'))) return;

      target = hash === 'bantuan' ? null : item;
      input.value = '';
      toc.setAttribute('aria-expanded', 'false');
      render();
      if (focus) {
        var panel = article.hidden ? browse : article;
        reveal(target ? panel : hero);
      }
    }

    directory.hidden = true;
    results.classList.add('is-enhanced');
    form.hidden = false;
    input.addEventListener('input', render);
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      render();
      if (!searchResults.hidden) reveal(searchResults);
    });
    searchResults.querySelector('[data-help-clear]').addEventListener('click', function () {
      input.value = '';
      render();
      input.focus();
    });
    toc.addEventListener('click', function () {
      toc.setAttribute('aria-expanded', String(toc.getAttribute('aria-expanded') === 'false'));
    });

    document.querySelector('main').addEventListener('click', function (event) {
      var link = event.target.closest('a[href="#bantuan"], a[href^="#topik-"], a[href^="#panduan-"]');
      if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;

      event.preventDefault();
      if (link.hash !== window.location.hash) window.history.pushState(null, '', link.hash);
      restoreLocation(true);
    });

    window.addEventListener('hashchange', function () { restoreLocation(true); });
    onLangHooks.push(render);
    render();
    if (window.location.hash) restoreLocation(true);
  }

  /* Homepage: Latest 3 Ecosystem News Cards */
  function initHomeNewsStrip() {
    var wrap = document.getElementById('home-latest-news');
    if (!wrap || !Array.isArray(window.JELI_BERITA)) return;

    function renderHomeNews() {
      var lang = safeGetLang();
      var featuredArticles = window.JELI_BERITA.slice(0, 3);
      var readLbl = lang === 'en' ? 'Read article' : 'Baca selengkapnya';

      wrap.innerHTML = featuredArticles
        .map(function (art) {
          var title = lang === 'en' ? (art.homeTitleEn || art.titleEn) : (art.homeTitleId || art.titleId);
          var category = lang === 'id' && art.category === 'News' ? 'Berita' : art.category;
          var articleHref = 'berita.html#' + encodeURIComponent(art.id);
          var date = lang === 'en' ? art.dateEn : art.dateId;
          var excerpt = lang === 'en' ? art.excerptEn : art.excerptId;
          var badgeClass = art.category === 'News' ? 'green' : 'amber';
          return (
            '<article class="news-card">' +
            '<a href="' + articleHref + '" class="news-card-media">' +
            '<img src="' + escapeHtml(art.homeCover || art.image) + '" alt="' + escapeHtml(title) + '" loading="lazy" onerror="jeliImgFallback(this,\'' + escapeHtml(art.imageFallback) + '\')" />' +
            '</a>' +
            '<div class="news-card-body">' +
            '<div class="news-meta-row"><span class="status-pill ' + badgeClass + '">' + escapeHtml(category) + '</span><span>' + escapeHtml(date) + '</span></div>' +
            '<h3><a href="' + articleHref + '">' + escapeHtml(title) + '</a></h3>' +
            '<p>' + escapeHtml(excerpt) + '</p>' +
            '<div class="news-card-footer"><a href="' + articleHref + '" aria-label="' + escapeHtml(readLbl + ' — ' + title) + '">' + readLbl + '</a></div>' +
            '</div></article>'
          );
        })
        .join('');
    }

    onLangHooks.push(renderHomeNews);
    renderHomeNews();
  }

  /* Berita Page: Featured Spotlight, Filter, Search & Full Article Modal */
  function initBeritaPage() {
    var grid = document.getElementById('news-grid');
    if (!grid || !Array.isArray(window.JELI_BERITA)) return;

    var featuredSlot = document.getElementById('news-featured-slot');
    var searchInput = document.getElementById('news-search-input');
    var filterButtons = document.querySelectorAll('[data-news-cat]');
    var modal = document.getElementById('article-reader-modal');
    var readerFocus = modal && dialogFocus(modal, '[data-close-reader]');
    var currentCategory = 'all';
    var currentQuery = '';
    var currentFiltered = window.JELI_BERITA.slice();
    var openArticleIndex = 0;
    var pageSize = 6;
    var visibleCount = pageSize;
    var loadMore = document.getElementById('news-load-more');
    var resultCount = document.getElementById('news-result-count');

    function renderFeatured() {
      if (!featuredSlot || !window.JELI_BERITA.length) return;
      var lang = safeGetLang();
      var art = window.JELI_BERITA[0];
      var title = lang === 'en' ? art.titleEn : art.titleId;
      var date = lang === 'en' ? art.dateEn : art.dateId;
      var excerpt = lang === 'en' ? art.excerptEn : art.excerptId;
      var badge = lang === 'en' ? 'Featured Latest Story' : 'Berita Utama Terbaru';
      var readBtn = lang === 'en' ? 'Read Full Article' : 'Baca Selengkapnya';
      var proofLbl = lang === 'en' ? art.proofLabelEn : art.proofLabelId;
      var featuredProofHtml = art.proofUrl
        ? '<a href="' + escapeHtml(art.proofUrl) + '" target="_blank" rel="noopener noreferrer" class="action outline compact">' + escapeHtml(proofLbl || 'Proof ↗') + '</a>'
        : '';

      featuredSlot.innerHTML =
        '<div class="news-featured-card">' +
        '<div class="news-featured-media">' +
        '<img src="' + escapeHtml(art.homeCover || art.image) + '" alt="' + escapeHtml(title) + '" onerror="jeliImgFallback(this,\'' + escapeHtml(art.imageFallback) + '\')" />' +
        '</div>' +
        '<div class="news-featured-body">' +
        '<div class="news-meta-row">' +
        '<span class="status-pill green">' + badge + '</span>' +
        '<span>' + escapeHtml(date) + '</span>' +
        '</div>' +
        '<h2>' + escapeHtml(title) + '</h2>' +
        '<p>' + escapeHtml(excerpt) + '</p>' +
        '<div class="actions">' +
        '<button type="button" class="action primary compact" data-open-article="' + escapeHtml(art.id) + '">' + readBtn + '</button>' +
        featuredProofHtml +
        '</div></div></div>';

      var btn = featuredSlot.querySelector('[data-open-article]');
      if (btn) {
        btn.addEventListener('click', function () {
          openArticleById(art.id);
        });
      }
    }

    function renderGrid() {
      var lang = safeGetLang();
      var q = currentQuery.trim().toLowerCase();
      currentFiltered = window.JELI_BERITA.filter(function (art) {
        var catMatch = currentCategory === 'all' || art.category === currentCategory;
        if (!catMatch) return false;
        if (!q) return true;
        var hay = (art.titleId + ' ' + art.titleEn + ' ' + art.excerptId + ' ' + art.excerptEn + ' ' + art.contentHtml).toLowerCase();
        return hay.indexOf(q) !== -1;
      });

      var showFeatured = currentCategory === 'all' && !q && currentFiltered.length > 0;
      if (featuredSlot) featuredSlot.hidden = !showFeatured;
      var archive = showFeatured && featuredSlot ? currentFiltered.slice(1) : currentFiltered;
      var visible = archive.slice(0, visibleCount);
      if (loadMore) loadMore.hidden = visible.length >= archive.length;
      if (resultCount) {
        resultCount.textContent = lang === 'en'
          ? visible.length + ' of ' + archive.length + ' articles'
          : visible.length + ' dari ' + archive.length + ' artikel';
      }

      if (!archive.length) {
        var emptyMsg = (window.JELI_I18N && window.JELI_I18N[lang] && window.JELI_I18N[lang]['news.emptyText']) || 'Tidak ada artikel ditemukan.';
        grid.innerHTML = '<div class="panel news-empty"><p style="margin:0;font-weight:700;">' + escapeHtml(emptyMsg) + '</p></div>';
        return;
      }

      var readLbl = lang === 'en' ? 'Read full article' : 'Baca selengkapnya';

      grid.innerHTML = visible
        .map(function (art) {
          var title = lang === 'en' ? art.titleEn : art.titleId;
          var category = lang === 'id' && art.category === 'News' ? 'Berita' : art.category;
          var date = lang === 'en' ? art.dateEn : art.dateId;
          var badgeClass = art.category === 'News' ? 'green' : 'amber';
          var proofLbl = lang === 'en' ? art.proofLabelEn : art.proofLabelId;
          var cardProofHtml = art.proofUrl
            ? '<a href="' + escapeHtml(art.proofUrl) + '" target="_blank" rel="noopener noreferrer" class="proof-pill-link">' + escapeHtml(proofLbl || 'Proof ↗') + '</a>'
            : '';

          return (
            '<article class="news-card">' +
            '<div class="news-card-media">' +
            '<img src="' + escapeHtml(art.homeCover || art.image) + '" alt="' + escapeHtml(title) + '" loading="lazy" onerror="jeliImgFallback(this,\'' + escapeHtml(art.imageFallback) + '\')" />' +
            '</div>' +
            '<div class="news-card-body">' +
            '<div class="news-meta-row"><span class="status-pill ' + badgeClass + '">' + escapeHtml(category) + '</span><span>' + escapeHtml(date) + '</span></div>' +
            '<h3>' + escapeHtml(title) + '</h3>' +
            '<div class="news-card-footer">' +
            '<button type="button" class="article-read" data-open-article="' + escapeHtml(art.id) + '">' + readLbl + '</button>' +
            cardProofHtml +
            '</div></div></article>'
          );
        })
        .join('');

      grid.querySelectorAll('[data-open-article]').forEach(function (trigger) {
        trigger.addEventListener('click', function () {
          openArticleById(trigger.getAttribute('data-open-article'));
        });
      });
    }

    function openArticleById(id) {
      if (!modal) return;
      var idx = window.JELI_BERITA.findIndex(function (a) { return a.id === id; });
      if (idx === -1) return;
      openArticleIndex = idx;
      renderArticleModal();
      modal.classList.add('open');
      document.body.style.overflow = 'hidden';
      readerFocus.enter(document.activeElement);
      try {
        window.history.replaceState(null, '', '#' + encodeURIComponent(id));
      } catch (e) { /* ignore */ }
    }

    function closeArticleModal() {
      if (!modal) return;
      modal.classList.remove('open');
      document.body.style.overflow = '';
      readerFocus.leave();
    }

    function renderArticleModal() {
      if (!modal) return;
      var lang = safeGetLang();
      var art = window.JELI_BERITA[openArticleIndex];
      var title = lang === 'en' ? art.titleEn : art.titleId;
      var date = lang === 'en' ? art.dateEn : art.dateId;

      var cover = document.getElementById('reader-cover');
      var catEl = document.getElementById('reader-category');
      var dateEl = document.getElementById('reader-date');
      var titleEl = document.getElementById('reader-title');
      var bodyEl = document.getElementById('reader-body');
      var galleryEl = document.getElementById('reader-gallery');
      var origLink = document.getElementById('reader-original-link');
      var proofLink = document.getElementById('reader-proof-link');
      var prevBtn = document.getElementById('reader-prev');
      var nextBtn = document.getElementById('reader-next');

      if (cover) {
        cover.dataset.fallbackStage = '';
        cover.hidden = false;
        cover.src = art.homeCover || art.image;
        cover.alt = title;
        cover.onerror = function () { window.jeliImgFallback(cover, art.imageFallback); };
      }
      if (catEl) {
        catEl.textContent = art.category;
        catEl.className = 'status-pill ' + (art.category === 'News' ? 'green' : 'amber');
      }
      if (dateEl) dateEl.textContent = date;
      if (titleEl) titleEl.textContent = title;
      if (bodyEl) {
        var enBanner = lang === 'en'
          ? '<p class="article-summary">Summary (EN): ' + escapeHtml(art.excerptEn) + '</p>'
          : '';
        bodyEl.innerHTML = enBanner + art.contentHtml;
      }
      if (galleryEl) {
        if (art.inlineImgs && art.inlineImgs.length) {
          galleryEl.style.display = 'grid';
          galleryEl.innerHTML = art.inlineImgs
            .map(function (src) {
              return '<img src="' + escapeHtml(src) + '" alt="' + escapeHtml(title) + '" loading="lazy" onerror="this.style.display=\'none\'" />';
            })
            .join('');
        } else {
          galleryEl.style.display = 'none';
          galleryEl.innerHTML = '';
        }
      }
      if (proofLink) {
        if (art.proofUrl) {
          proofLink.href = art.proofUrl;
          proofLink.textContent = (lang === 'en' ? art.proofLabelEn : art.proofLabelId) || 'Proof ↗';
          proofLink.hidden = false;
        } else {
          proofLink.hidden = true;
        }
      }
      if (origLink) origLink.href = art.originalUrl;
      if (prevBtn) prevBtn.disabled = openArticleIndex <= 0;
      if (nextBtn) nextBtn.disabled = openArticleIndex >= window.JELI_BERITA.length - 1;
      var scroller = modal.querySelector('.article-reader');
      if (scroller) scroller.scrollTop = 0;
    }

    filterButtons.forEach(function (btn) {
      var category = btn.getAttribute('data-news-cat');
      var count = btn.querySelector('[data-news-count]');
      if (count) {
        var total = category === 'all' ? window.JELI_BERITA.length : window.JELI_BERITA.filter(function (article) {
          return article.category === category;
        }).length;
        count.textContent = '(' + total + ')';
      }
      btn.addEventListener('click', function () {
        currentCategory = category;
        visibleCount = pageSize;
        filterButtons.forEach(function (b) {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-pressed', String(b === btn));
        });
        renderGrid();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        currentQuery = searchInput.value || '';
        visibleCount = pageSize;
        renderGrid();
      });
    }

    if (loadMore) {
      loadMore.addEventListener('click', function () {
        var previousCount = visibleCount;
        visibleCount += pageSize;
        renderGrid();
        var newCard = grid.querySelectorAll('[data-open-article]')[previousCount];
        if (newCard) newCard.focus();
      });
    }

    if (modal) {
      modal.querySelectorAll('[data-close-reader]').forEach(function (btn) {
        btn.addEventListener('click', closeArticleModal);
      });
      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeArticleModal();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && modal.classList.contains('open')) closeArticleModal();
      });
      var prevBtn = document.getElementById('reader-prev');
      var nextBtn = document.getElementById('reader-next');
      if (prevBtn) {
        prevBtn.addEventListener('click', function () {
          if (openArticleIndex > 0) {
            openArticleIndex--;
            renderArticleModal();
          }
        });
      }
      if (nextBtn) {
        nextBtn.addEventListener('click', function () {
          if (openArticleIndex < window.JELI_BERITA.length - 1) {
            openArticleIndex++;
            renderArticleModal();
          }
        });
      }
    }

    onLangHooks.push(function () {
      renderFeatured();
      renderGrid();
      if (modal && modal.classList.contains('open')) renderArticleModal();
    });

    renderFeatured();
    renderGrid();

    if (window.location.hash && window.location.hash.length > 1) {
      var hashId = decodeURIComponent(window.location.hash.slice(1));
      openArticleById(hashId);
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    initNavigation();
    initPartnerMarquee();
    initViewportMotion();
    initTabGroups();
    initImpactSequence();
    initTestimonials();
    initWhiteboard();
    initInteraktivaInteractive();
    initQuizSimulator();
    initJelajahSoalInteractive();
    initJelajahBacaWidgets();
    initTkaInteractive();
    initDemoModal();
    initHelpPage();
    initHomeNewsStrip();
    initBeritaPage();
    initLanguageSwitcher();
  });
})();
