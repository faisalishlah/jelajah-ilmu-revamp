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

    window.addEventListener('scroll', function () {
      var scrollY = Math.max(0, window.scrollY);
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
    var tablist = tabs[0] && tabs[0].closest('[role="tablist"], .tab-choices');
    var rail = null;
    var prevBtn = null;
    var nextBtn = null;
    var settleTimer = null;
    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (tablist && tablist.parentNode) {
      if (tablist.parentElement && tablist.parentElement.classList.contains('tab-rail')) {
        rail = tablist.parentElement;
        prevBtn = rail.querySelector('.tab-rail-prev');
        nextBtn = rail.querySelector('.tab-rail-next');
      } else {
        rail = document.createElement('div');
        rail.className = 'tab-rail';
        tablist.parentNode.insertBefore(rail, tablist);

        prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'tab-rail-arrow tab-rail-prev';
        prevBtn.hidden = true;
        prevBtn.innerHTML = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12.5 5-5 5 5 5"/></svg>';

        nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'tab-rail-arrow tab-rail-next';
        nextBtn.hidden = true;
        nextBtn.innerHTML = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7.5 5 5 5-5 5"/></svg>';

        rail.append(prevBtn, tablist, nextBtn);
      }
    }

    function syncRailLabels() {
      if (!prevBtn || !nextBtn) return;
      var en = safeGetLang() === 'en';
      prevBtn.setAttribute('aria-label', en ? 'Scroll tabs left' : 'Geser tab ke kiri');
      nextBtn.setAttribute('aria-label', en ? 'Scroll tabs right' : 'Geser tab ke kanan');
    }

    function syncTabOverflow() {
      if (!tablist) return;
      var isScrollable = tablist.scrollWidth > tablist.clientWidth + 4;
      var atStart = tablist.scrollLeft <= 2;
      var atEnd = tablist.scrollLeft + tablist.clientWidth >= tablist.scrollWidth - 2;
      tablist.classList.toggle('is-scrollable', isScrollable);
      tablist.classList.toggle('is-at-start', !isScrollable || atStart);
      tablist.classList.toggle('is-at-end', !isScrollable || atEnd);
      if (rail) rail.classList.toggle('is-scrollable', isScrollable);
      if (prevBtn && nextBtn) {
        prevBtn.hidden = !isScrollable;
        nextBtn.hidden = !isScrollable;
        prevBtn.disabled = atStart;
        nextBtn.disabled = atEnd;
      }
    }

    function scheduleSyncAfterScroll() {
      syncTabOverflow();
      if (settleTimer) window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(syncTabOverflow, 280);
    }

    function select(key, userTriggered) {
      var activeTab = null;
      tabs.forEach(function (tab) {
        var active = tab.getAttribute(tabAttr) === key;
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        if (active) activeTab = tab;
      });
      panels.forEach(function (panel) {
        panel.classList.toggle('active', panel.getAttribute(panelAttr) === key);
      });
      if (userTriggered && activeTab && tablist && tablist.scrollWidth > tablist.clientWidth + 4) {
        var targetLeft = Math.max(0, activeTab.offsetLeft - (tablist.clientWidth - activeTab.offsetWidth) / 2);
        tablist.scrollTo({ left: targetLeft, behavior: reducedMotion ? 'auto' : 'smooth' });
        scheduleSyncAfterScroll();
      }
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
      tab.addEventListener('click', function () { select(key, true); });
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
        select(tabs[target].getAttribute(tabAttr), true);
        tabs[target].focus();
      });
    });

    var initial = tabs.find(function (tab) { return tab.classList.contains('active'); }) || tabs[0];
    if (initial) select(initial.getAttribute(tabAttr), false);
    if (tablist) {
      syncRailLabels();
      syncTabOverflow();
      if (prevBtn && nextBtn) {
        prevBtn.addEventListener('click', function () {
          var step = Math.max(150, Math.round(tablist.clientWidth * 0.65));
          tablist.scrollBy({ left: -step, behavior: reducedMotion ? 'auto' : 'smooth' });
          scheduleSyncAfterScroll();
        });
        nextBtn.addEventListener('click', function () {
          var step = Math.max(150, Math.round(tablist.clientWidth * 0.65));
          tablist.scrollBy({ left: step, behavior: reducedMotion ? 'auto' : 'smooth' });
          scheduleSyncAfterScroll();
        });
      }
      tablist.addEventListener('scroll', syncTabOverflow, { passive: true });
      window.addEventListener('resize', syncTabOverflow, { passive: true });
      onLangHooks.push(function () {
        syncRailLabels();
        window.requestAnimationFrame(syncTabOverflow);
      });
    }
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
        if (!entry.isIntersecting) return;
        counterObserver.unobserve(entry.target);
        var value = entry.target.querySelector('.impact-value');
        if (value && !value.dataset.counted) animateCount(value);
      });
    }, { threshold: .15 });

    var mapObserver = new IntersectionObserver(function (entries) {
      if (!entries.some(function (entry) { return entry.intersectionRatio >= .15; })) return;
      mapObserver.disconnect();
      revealPins();
    }, { threshold: .15 });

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
    }

    function finishCount(value) {
      if (!value.classList.contains('is-counting')) return;
      if (value.nextElementSibling) value.nextElementSibling.remove();
      value.classList.remove('is-counting');
    }

    function animateCount(value) {
      if (reducedMotion.matches || value.dataset.counted) return;
      var raw = value.textContent.trim();
      var target = Number(raw.replace(/[^0-9]/g, ''));
      if (!target) return;
      var suffix = raw.endsWith('+') ? '+' : '';
      value.dataset.counted = 'true';

      var animated = document.createElement('span');
      animated.setAttribute('aria-hidden', 'true');
      animated.textContent = formatter.format(0) + suffix;
      value.classList.add('is-counting');
      value.after(animated);

      var start = null;

      function frame(now) {
        if (!animated.isConnected) return;
        if (start === null) start = now;
        var progress = Math.min((now - start) / 850, 1);
        if (progress === 1 || reducedMotion.matches) {
          finishCount(value);
          return;
        }
        var eased = 1 - Math.pow(1 - progress, 3);
        animated.textContent = formatter.format(Math.floor(target * eased)) + suffix;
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
      counterObserver.observe(value.parentElement);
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
    var saveBtn = document.getElementById('wb-save-btn');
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
      if (saveBtn) saveBtn.disabled = false;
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
        if (saveBtn) saveBtn.disabled = true;
      });
    }

    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        if (saveBtn.disabled) return;
        var exportCanvas = document.createElement('canvas');
        exportCanvas.width = canvas.width;
        exportCanvas.height = canvas.height;
        var exportContext = exportCanvas.getContext('2d');
        exportContext.fillStyle = '#fff';
        exportContext.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
        exportContext.drawImage(canvas, 0, 0);
        var link = document.createElement('a');
        link.download = 'papan-tulis-interaktiva.png';
        link.href = exportCanvas.toDataURL('image/png');
        link.click();
      });
    }

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
  }

  function initInteraktivaVideo(player) {
    var poster = player.querySelector('.interaktiva-video-poster');
    var panel = player.closest('[data-tab-panel]');
    var videoId = player.dataset.interaktivaVideo;
    var frame;

    poster.addEventListener('click', function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (frame) return;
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

    if (panel) {
      new MutationObserver(function () {
        if (!frame || panel.classList.contains('active')) return;
        frame.remove();
        frame = null;
        poster.hidden = false;
      }).observe(panel, { attributeFilter: ['class'] });
    }

    onLangHooks.push(function () {
      if (frame) frame.title = poster.textContent.trim();
    });
  }


  function initInteraktivaQuiz(root, t) {
    var quiz = root.querySelector('[data-interaktiva-quiz]');
    if (!quiz) return;
    var progress = quiz.querySelector('[data-quiz-progress]');
    var question = quiz.querySelector('[data-quiz-question]');
    var choices = quiz.querySelector('.interaktiva-quiz-options');
    var options = Array.from(choices.querySelectorAll('button'));
    var feedback = quiz.querySelector('[data-quiz-feedback]');
    var next = quiz.querySelector('[data-quiz-next]');
    var correctOptions = [1, 0, 2];
    var index = 0;
    var selected = null;
    var score = 0;

    function copy(key) {
      return t('ux.interaktiva.' + key, '');
    }

    function render() {
      var complete = index === correctOptions.length;
      var answered = selected !== null;
      var key = 'quiz.' + (index + 1);
      var correct = correctOptions[index];
      choices.hidden = complete;
      progress.hidden = complete;
      progress.textContent = copy('quizStep').replace('{current}', index + 1).replace('{total}', correctOptions.length);
      question.textContent = complete
        ? copy('quizScore').replace('{score}', score).replace('{total}', correctOptions.length)
        : copy(key + '.question');
      options.forEach(function (option, optionIndex) {
        option.textContent = copy(key + '.option.' + (optionIndex + 1));
        option.classList.toggle('is-correct', answered && optionIndex === correct);
        option.classList.toggle('is-incorrect', answered && optionIndex === selected && selected !== correct);
        if (answered) option.setAttribute('aria-disabled', 'true');
        else option.removeAttribute('aria-disabled');
      });
      feedback.textContent = answered
        ? copy(selected === correct ? 'quizCorrect' : 'quizIncorrect') + ' ' + copy(key + '.explanation')
        : '';
      next.hidden = !complete && !answered;
      var nextKey = index === correctOptions.length - 1 ? 'quizFinish' : 'quizNext';
      next.textContent = copy(complete ? 'quizRestart' : nextKey);
    }

    options.forEach(function (option, optionIndex) {
      option.addEventListener('click', function () {
        if (selected !== null) return;
        selected = optionIndex;
        if (selected === correctOptions[index]) score += 1;
        render();
      });
    });
    next.addEventListener('click', function () {
      if (index === correctOptions.length) {
        index = 0;
        score = 0;
      } else {
        index += 1;
      }
      selected = null;
      render();
      question.focus();
    });

    render();
    quiz.hidden = false;
    onLangHooks.push(render);
  }

  function initInteraktivaMaterial(root, t) {
    if (!root) return;
    var picker = root.querySelector('[data-interaktiva-material]');
    if (!picker) return;
    var input = picker.querySelector('input');
    var choose = picker.querySelector('.interaktiva-file-pick');
    var preview = picker.querySelector('.interaktiva-file-preview');
    var content = picker.querySelector('[data-file-content]');
    var filename = picker.querySelector('.interaktiva-file-name');
    var status = picker.querySelector('.interaktiva-file-status');
    var open = picker.querySelector('a');
    var clear = picker.querySelector('[data-i18n="ux.interaktiva.fileClear"]');
    var types = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
    var objectUrl = '';
    var message = '';
    var selection = 0;

    function renderStatus() {
      status.textContent = message ? t('ux.interaktiva.' + message, '') : '';
      var media = content.firstElementChild;
      if (media) {
        var label = t('ux.interaktiva.filePreview', '') + ' — ' + filename.textContent;
        media.setAttribute(media.tagName === 'IMG' ? 'alt' : 'title', label);
      }
    }

    function clearPreview() {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = '';
      message = '';
      content.replaceChildren();
      filename.textContent = '';
      preview.hidden = true;
      open.removeAttribute('href');
    }

    async function showFile(file) {
      if (!file) return;
      var currentSelection = ++selection;
      clearPreview();
      var extension = file.name.split('.').pop().toLowerCase();
      var mimeType = Object.hasOwn(types, extension) ? types[extension] : '';
      try {
        if (!mimeType || !file.size) throw new Error('Unsupported file');
        if (mimeType === 'application/pdf' && await file.slice(0, 5).text() !== '%PDF-') {
          throw new Error('Invalid PDF');
        }
        if (currentSelection !== selection) return;
        var pdf = mimeType === 'application/pdf';
        objectUrl = URL.createObjectURL(new Blob([file], { type: mimeType }));
        var media = document.createElement(pdf ? 'iframe' : 'img');
        media.src = objectUrl;
        if (!pdf) await media.decode();
        if (currentSelection !== selection) return;
        content.append(media);
        filename.textContent = file.name;
        open.href = objectUrl;
        preview.hidden = false;
        message = 'fileReady';
      } catch {
        if (currentSelection !== selection) return;
        clearPreview();
        message = 'fileError';
      }
      renderStatus();
    }

    choose.addEventListener('click', function () { input.click(); });
    input.addEventListener('change', function () {
      showFile(input.files[0]);
      input.value = '';
    });
    choose.addEventListener('dragover', function (event) {
      event.preventDefault();
      choose.classList.add('is-dragging');
    });
    choose.addEventListener('dragleave', function () { choose.classList.remove('is-dragging'); });
    choose.addEventListener('drop', function (event) {
      event.preventDefault();
      choose.classList.remove('is-dragging');
      showFile(event.dataTransfer.files[0]);
    });
    clear.addEventListener('click', function () {
      selection += 1;
      clearPreview();
      renderStatus();
      choose.focus();
    });

    picker.hidden = false;
    onLangHooks.push(renderStatus);
  }

  function initInteraktivaInteractive() {
    var root = document.getElementById('interaktiva-multimedia');
    if (!root) return;

    document.querySelectorAll('[data-interaktiva-video]').forEach(initInteraktivaVideo);

    function t(key, fallback) {
      var lang = safeGetLang();
      var dict = (window.JELI_I18N && window.JELI_I18N[lang]) || {};
      return dict[key] || fallback;
    }

    initInteraktivaQuiz(root, t);
    initInteraktivaMaterial(document.getElementById('alat-mengajar'), t);

    /* m2: Interactive infographic hotspots */
    var hotspotBtns = root.querySelectorAll('[data-pid-node]');
    var hotspotDetail = document.getElementById('pid-hotspot-detail');
    var activeNode = '1';

    function renderHotspot() {
      hotspotBtns.forEach(function (btn) {
        btn.setAttribute('aria-pressed', String(btn.getAttribute('data-pid-node') === activeNode));
      });
      if (hotspotDetail) {
        var key = activeNode === '4' ? 'ux.interaktiva.cycleReturnBody' : 'interaktiva.infoDesc' + activeNode;
        hotspotDetail.textContent = t(key, hotspotDetail.textContent);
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

  function initJelajahSoalDialogs() {
    var appreciation = document.getElementById('jsoal-appreciation-dialog');
    var previewTrigger = document.querySelector('[data-open-jsoal-appreciation]');
    if (appreciation && previewTrigger && typeof appreciation.showModal === 'function') {
      var nameInput = appreciation.querySelector('#jsoal-teacher-name-input');
      var nameSlot = appreciation.querySelector('[data-teacher-name-slot]');
      var sampleName = nameSlot.textContent;
      previewTrigger.hidden = false;
      previewTrigger.addEventListener('click', function () { appreciation.showModal(); });
      nameInput.addEventListener('input', function () {
        nameSlot.textContent = nameInput.value.trim() || sampleName;
      });
    }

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
    var nameInput = document.getElementById('demo-name');
    var schoolInput = document.getElementById('demo-school');
    var nameError = document.getElementById('demo-name-error');
    var schoolError = document.getElementById('demo-school-error');
    var submitBtn = form ? form.querySelector('[type="submit"]') : null;
    var emailLink = document.getElementById('demo-email-link');
    var title = document.getElementById('demo-modal-title');
    var intro = document.getElementById('demo-modal-intro');
    var defaultIntroKey = intro.dataset.i18n;
    var productField = productSelect.closest('.demo-field') || productSelect.closest('div');
    var isTkaRegistration = false;

    var focus = dialogFocus(modal, '#demo-name');

    function tModal(key, fallback) {
      var lang = safeGetLang();
      return (window.JELI_I18N && window.JELI_I18N[lang] && window.JELI_I18N[lang][key]) || fallback || '';
    }

    function setFieldState(inputEl, errorEl, valid, msg) {
      if (!inputEl) return;
      inputEl.classList.toggle('is-invalid', !valid);
      inputEl.classList.toggle('is-valid', valid && Boolean(inputEl.value.trim()));
      inputEl.setAttribute('aria-invalid', String(!valid));
      if (errorEl) {
        errorEl.textContent = valid ? '' : msg;
        errorEl.hidden = valid;
      }
    }

    function clearValidation() {
      [nameInput, schoolInput].forEach(function (el) {
        if (!el) return;
        el.classList.remove('is-invalid', 'is-valid');
        el.removeAttribute('aria-invalid');
      });
      [nameError, schoolError].forEach(function (err) {
        if (!err) return;
        err.textContent = '';
        err.hidden = true;
      });
      if (submitBtn) {
        submitBtn.classList.remove('is-loading');
        submitBtn.disabled = false;
      }
    }

    function validateDemoForm() {
      var firstInvalid = null;
      var okName = Boolean(nameInput && nameInput.value.trim());
      var okSchool = Boolean(schoolInput && schoolInput.value.trim());
      setFieldState(nameInput, nameError, okName, tModal('form.errName', 'Mohon isi nama lengkap.'));
      setFieldState(schoolInput, schoolError, okSchool, tModal('form.errSchool', 'Mohon isi nama sekolah atau instansi.'));
      if (!okName) firstInvalid = nameInput;
      else if (!okSchool) firstInvalid = schoolInput;
      if (firstInvalid) firstInvalid.focus();
      return okName && okSchool;
    }

    function buildDemoMessage() {
      var lang = safeGetLang();
      var english = lang === 'en';
      var translations = (window.JELI_I18N && window.JELI_I18N[lang]) || {};
      var defaultIntro = english
        ? 'Hello Jelajah Ilmu team, I’d like to arrange a school demo.'
        : 'Halo Tim Jelajah Ilmu, saya ingin menjadwalkan demo sekolah.';
      var name = nameInput ? nameInput.value.trim() : '';
      var school = schoolInput ? schoolInput.value.trim() : '';
      var product = productSelect.selectedOptions[0] ? productSelect.selectedOptions[0].text : '';
      var msg = [
        (isTkaRegistration && translations['ux.tka.consultMessage']) || defaultIntro,
        ''
      ];
      if (name) msg.push((english ? 'Name: ' : 'Nama: ') + name);
      if (school) msg.push((english ? 'School: ' : 'Sekolah: ') + school);
      if (product) msg.push((english ? 'Product: ' : 'Produk: ') + product);
      if (roleSelect && roleSelect.value) msg.push((english ? 'Role: ' : 'Peran: ') + roleSelect.selectedOptions[0].text);
      return msg.join('\n');
    }

    function syncEmailHref() {
      if (!emailLink) return;
      var english = safeGetLang() === 'en';
      var subject = isTkaRegistration
        ? (english ? 'TKA Racing School Registration Inquiry' : 'Konsultasi Pendaftaran TKA Racing Sekolah')
        : (english ? 'School Demo Request — Jelajah Ilmu' : 'Permintaan Demo Sekolah — Jelajah Ilmu');
      emailLink.href = 'mailto:info@jelajahilmu.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(buildDemoMessage());
    }

    function openModal(trigger) {
      clearValidation();
      isTkaRegistration = trigger.hasAttribute('data-tka-registration');
      productSelect.value = trigger.dataset.openDemo || 'ecosystem';
      if (productSelect.selectedIndex < 0) productSelect.value = 'ecosystem';
      productField.hidden = isTkaRegistration;

      var translations = (window.JELI_I18N && window.JELI_I18N[safeGetLang()]) || {};
      title.dataset.i18n = isTkaRegistration ? 'ux.tka.consult' : 'modal.title';
      intro.dataset.i18n = isTkaRegistration ? 'ux.tka.consultIntro' : defaultIntroKey;
      title.textContent = translations[title.dataset.i18n] || title.textContent;
      intro.textContent = translations[intro.dataset.i18n] || intro.textContent;
      syncEmailHref();
      modal.classList.add('open');
      document.body.style.overflow = 'hidden';
      focus.enter(trigger);
    }

    function closeModal() {
      modal.classList.remove('open');
      document.body.style.overflow = '';
      clearValidation();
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
      if (nameInput) {
        nameInput.addEventListener('input', function () {
          setFieldState(nameInput, nameError, Boolean(nameInput.value.trim()), tModal('form.errName', 'Mohon isi nama lengkap.'));
        });
      }
      if (schoolInput) {
        schoolInput.addEventListener('input', function () {
          setFieldState(schoolInput, schoolError, Boolean(schoolInput.value.trim()), tModal('form.errSchool', 'Mohon isi nama sekolah atau instansi.'));
        });
      }
      form.addEventListener('input', syncEmailHref);
      form.addEventListener('change', syncEmailHref);
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!validateDemoForm()) return;
        if (submitBtn) {
          submitBtn.classList.add('is-loading');
          submitBtn.disabled = true;
        }
        var waUrl = 'https://wa.me/628112659268?text=' + encodeURIComponent(buildDemoMessage());
        window.setTimeout(function () {
          window.open(waUrl, '_blank', 'noopener,noreferrer');
          closeModal();
        }, 160);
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
    var results = document.getElementById('help-results');
    var reading = results.querySelector('[data-help-reading]');
    var home = reading.querySelector('[data-help-home]');
    var quickAccordion = reading.querySelector('[data-help-quick-accordion]');
    var quickFallback = reading.querySelector('[data-help-quick-fallback]');
    var directory = reading.querySelector('[data-help-directory]');
    var browse = reading.querySelector('[data-help-browse-view]');
    var viewCount = browse.querySelector('[data-help-view-count]');
    var subtopicPills = browse.querySelector('[data-help-subtopic-pills]');
    var crumbs = reading.querySelector('[data-help-crumbs]');
    var searchResults = reading.querySelector('[data-help-search-results]');
    var status = searchResults.querySelector('[data-help-status]');
    var empty = searchResults.querySelector('[data-help-empty]');
    var matchList = searchResults.querySelector('[data-help-matches]');
    var toc = results.querySelector('[data-help-toc-toggle]');
    var overviewLink = results.querySelector('[data-help-overview-link]');
    var topicGroups = Array.from(results.querySelectorAll('[data-help-category]'));
    var groupLinks = Array.from(results.querySelectorAll('[data-help-category] > h3 a'));
    var topicLinks = Array.from(results.querySelectorAll('[data-help-category] ul a'));
    var guideLinks = new Map(topicLinks.map(function (link) { return [link.hash.slice(1), link]; }));
    var entries = Array.from(directory.querySelectorAll('[data-help-entry]'));
    var quickIds = Array.from(quickFallback.querySelectorAll('a')).map(function (a) { return a.hash.slice(1); });
    var target = null;

    function t(key) {
      var lang = safeGetLang();
      return (window.JELI_I18N[lang] && window.JELI_I18N[lang][key]) || (window.JELI_I18N.id && window.JELI_I18N.id[key]) || '';
    }

    function fmtCount(n) {
      var lang = safeGetLang();
      return t('help.guideCount').replace('{count}', new Intl.NumberFormat(lang).format(n));
    }

    function normalize(text) {
      return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, ' ').replace(/\bpassword\b/g, 'sandi')
        .replace(/\b(log ?in|sign in|masuk)\b/g, 'masuk')
        .replace(/\b(e ?books?|digital books?)\b/g, 'buku digital')
        .replace(/\bperamban\b/g, 'browser').trim();
    }

    function makeLink(id, label, cls) {
      var link = document.createElement('a');
      link.href = '#' + id;
      link.textContent = label;
      if (cls) link.className = cls;
      return link;
    }

    function entryTitle(entry) {
      var span = entry.querySelector('summary [data-i18n]');
      return span ? span.textContent.trim() : entry.querySelector('summary').textContent.trim();
    }

    function countEntriesForGuide(guideId) {
      var el = document.getElementById(guideId);
      return el ? el.querySelectorAll('[data-help-entry]').length : 0;
    }

    function countEntriesForGroup(group) {
      return Array.from(group.querySelectorAll('ul a')).reduce(function (sum, link) {
        return sum + countEntriesForGuide(link.hash.slice(1));
      }, 0);
    }

    function syncSidebarCountsAndCards() {
      topicLinks.forEach(function (link) {
        var count = countEntriesForGuide(link.hash.slice(1));
        var badge = link.querySelector('.help-toc-count');
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'help-toc-count';
          link.append(badge);
        }
        badge.textContent = String(count);
      });

      topicGroups.forEach(function (group) {
        var card = home.querySelector('[data-cat-card="' + group.id + '"]');
        if (!card) return;
        var subEl = card.querySelector('[data-cat-sub]');
        var subNames = Array.from(group.querySelectorAll('ul a')).map(function (a) {
          return a.childNodes[0] ? a.childNodes[0].textContent.trim() : a.textContent.trim();
        });
        var total = countEntriesForGroup(group);
        if (subEl) subEl.textContent = fmtCount(total) + ' · ' + subNames.join(', ');
      });
    }

    function makeAccordionItem(entry, opts) {
      opts = opts || {};
      var details = document.createElement('details');
      details.className = 'help-faq-item' + (opts.highlight ? ' is-target' : '');
      if (opts.open) details.open = true;
      details.setAttribute('data-faq-id', entry.id);

      var summary = document.createElement('summary');
      var titleWrap = document.createElement('span');
      titleWrap.className = 'help-faq-q';

      if (opts.topicLabel) {
        var badge = document.createElement('span');
        badge.className = 'help-faq-badge';
        badge.textContent = opts.topicLabel;
        titleWrap.append(badge);
      }

      var qText = document.createElement('span');
      qText.className = 'help-faq-qtext';
      qText.textContent = entryTitle(entry);
      titleWrap.append(qText);

      var date = entry.querySelector('time');
      if (date) {
        var timeEl = document.createElement('time');
        timeEl.textContent = date.textContent;
        titleWrap.append(timeEl);
      }

      summary.append(titleWrap);
      details.append(summary);

      var body = document.createElement('div');
      body.className = 'help-faq-body';
      var ans = entry.querySelector('.help-guide-answer');
      if (ans) body.append(ans.cloneNode(true));

      if (opts.topicId && opts.topicLabel) {
        var footer = document.createElement('div');
        footer.className = 'help-faq-footer';
        footer.append(makeLink(opts.topicId, t('help.openTopic') + ': ' + opts.topicLabel + ' →', 'help-faq-topic-link'));
        body.append(footer);
      }

      details.append(body);
      return details;
    }

    function renderQuickAccordion() {
      var frag = document.createDocumentFragment();
      quickIds.forEach(function (id, idx) {
        var entry = document.getElementById(id);
        if (!entry) return;
        var guide = entry.closest('[data-help-guide]');
        var topicLabel = guide ? guide.querySelector('h2').textContent.trim() : '';
        frag.append(makeAccordionItem(entry, {
          open: idx === 0,
          topicLabel: topicLabel,
          topicId: guide ? guide.id : null
        }));
      });
      quickAccordion.replaceChildren(frag);
      quickFallback.hidden = true;
    }

    function renderSubtopicPills(group, activeGuide) {
      var frag = document.createDocumentFragment();
      var groupSubLinks = Array.from(group.querySelectorAll('ul a'));
      if (groupSubLinks.length <= 1) {
        subtopicPills.replaceChildren();
        subtopicPills.hidden = true;
        return;
      }
      subtopicPills.hidden = false;
      var allLink = makeLink(group.id, t('help.allInCategory') + ' (' + countEntriesForGroup(group) + ')', 'help-sub-pill' + (!activeGuide ? ' is-active' : ''));
      if (!activeGuide) allLink.setAttribute('aria-current', 'true');
      frag.append(allLink);

      groupSubLinks.forEach(function (link) {
        var gId = link.hash.slice(1);
        var label = link.childNodes[0] ? link.childNodes[0].textContent.trim() : link.textContent.trim();
        var isActive = activeGuide && activeGuide.id === gId;
        var pill = makeLink(gId, label + ' (' + countEntriesForGuide(gId) + ')', 'help-sub-pill' + (isActive ? ' is-active' : ''));
        if (isActive) pill.setAttribute('aria-current', 'true');
        frag.append(pill);
      });
      subtopicPills.replaceChildren(frag);
    }

    function renderBrowse(group, guide, entry) {
      var heading = browse.querySelector('h2');
      var items = browse.querySelector('[data-help-browse-items]');
      renderSubtopicPills(group, guide);

      if (guide) {
        heading.textContent = guide.querySelector('h2').textContent.trim();
        var guideEntries = Array.from(guide.querySelectorAll('[data-help-entry]'));
        viewCount.textContent = fmtCount(guideEntries.length);

        var wrap = document.createElement('div');
        wrap.className = 'help-faq-stack';
        var note = guide.querySelector('.help-release-note');
        if (note) wrap.append(note.cloneNode(true));
        guideEntries.forEach(function (item, idx) {
          var isTarget = entry ? item.id === entry.id : idx === 0;
          wrap.append(makeAccordionItem(item, { open: isTarget, highlight: Boolean(entry && item.id === entry.id) }));
        });
        items.replaceChildren(wrap);
        return;
      }

      heading.textContent = group.querySelector('h3').textContent.trim();
      viewCount.textContent = fmtCount(countEntriesForGroup(group));

      var sections = Array.from(group.querySelectorAll('ul a'), function (link, sIdx) {
        var subtopic = document.getElementById(link.hash.slice(1));
        var section = document.createElement('section');
        section.className = 'help-subtopic-block';
        var header = document.createElement('div');
        header.className = 'help-subtopic-head';
        var title = document.createElement('h3');
        var label = link.childNodes[0] ? link.childNodes[0].textContent.trim() : link.textContent.trim();
        title.textContent = label;
        var countSpan = document.createElement('span');
        countSpan.className = 'help-subtopic-count';
        var subEntries = Array.from(subtopic.querySelectorAll('[data-help-entry]'));
        countSpan.textContent = fmtCount(subEntries.length);
        header.append(title, countSpan);

        var stack = document.createElement('div');
        stack.className = 'help-faq-stack';
        subEntries.forEach(function (item, idx) {
          stack.append(makeAccordionItem(item, { open: sIdx === 0 && idx === 0 }));
        });
        section.append(header, stack);
        return section;
      });
      items.replaceChildren(...sections);
    }

    function renderCrumbs(group, guide) {
      var list = document.createElement('ol');
      var homeItem = document.createElement('li');
      homeItem.append(makeLink('bantuan', t('new.help')));
      list.append(homeItem);

      var groupItem = document.createElement('li');
      var label = group.querySelector('h3').textContent.trim();
      if (guide) groupItem.append(makeLink(group.id, label));
      else {
        groupItem.textContent = label;
        groupItem.setAttribute('aria-current', 'location');
      }
      list.append(groupItem);

      if (guide) {
        var topic = document.createElement('li');
        topic.textContent = guide.querySelector('h2').textContent.trim();
        topic.setAttribute('aria-current', 'location');
        list.append(topic);
      }
      crumbs.replaceChildren(list);
    }

    function filterHelp(terms) {
      var matches = [];
      var otherMatches = [];
      entries.forEach(function (entry) {
        var guide = entry.closest('[data-help-guide]');
        var topic = guide.querySelector('h2').textContent.trim();
        var title = normalize(entryTitle(entry));
        var text = normalize(topic + ' ' + entry.textContent);
        if (!terms.every(function (term) { return text.includes(term); })) return;

        var card = makeAccordionItem(entry, {
          open: false,
          topicLabel: topic,
          topicId: guide.id
        });
        if (terms.every(function (term) { return title.includes(term); })) matches.push(card);
        else otherMatches.push(card);
      });

      var allCards = matches.concat(otherMatches);
      if (allCards.length > 0 && allCards.length <= 3) allCards[0].open = true;
      matchList.replaceChildren(...allCards);
      empty.hidden = allCards.length > 0;
      var language = safeGetLang();
      var template = t('help.resultCount');
      status.textContent = template.replace('{count}', new Intl.NumberFormat(language).format(allCards.length));
    }

    function render() {
      syncSidebarCountsAndCards();
      var terms = normalize(input.value).split(' ').filter(Boolean);
      var searching = terms.length > 0;
      var guide = target && target.closest('[data-help-guide]');
      var entry = target && target.matches('[data-help-entry]') ? target : null;
      var group = guide ? guideLinks.get(guide.id).closest('[data-help-category]') : (target && target.matches('[data-help-category]') ? target : null);
      var landing = !searching && !group;

      home.hidden = !landing;
      searchResults.hidden = !searching;
      crumbs.hidden = searching || landing;
      browse.hidden = searching || landing;

      if (overviewLink) {
        if (landing) overviewLink.setAttribute('aria-current', 'location');
        else overviewLink.removeAttribute('aria-current');
      }
      groupLinks.forEach(function (link) {
        if (!searching && group && !guide && link.hash === '#' + group.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
      topicLinks.forEach(function (link) {
        if (!searching && guide && link.hash === '#' + guide.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });

      if (searching) {
        filterHelp(terms);
        return;
      }
      if (landing) {
        renderQuickAccordion();
        return;
      }

      renderCrumbs(group, guide);
      renderBrowse(group, guide, entry);
    }

    function gentleAlignIfNeeded(entryId) {
      var headerH = parseFloat(window.getComputedStyle(document.documentElement).getPropertyValue('--header-height')) || 72;
      if (entryId) {
        var el = browse.querySelector('[data-faq-id="' + entryId + '"]');
        if (el) {
          var rect = el.getBoundingClientRect();
          if (rect.top < headerH + 16 || rect.top > window.innerHeight - 120) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
          return;
        }
      }
      var readingTop = reading.getBoundingClientRect().top;
      // Only scroll smoothly if reading pane is out of view (e.g. scrolled way down or mobile drawer)
      if (readingTop < headerH || readingTop > window.innerHeight * 0.65) {
        window.scrollTo({
          top: Math.max(0, window.scrollY + readingTop - headerH - 20),
          behavior: 'smooth'
        });
      }
    }

    function restoreLocation(userTriggered) {
      var hash = window.location.hash.slice(1);
      var item = hash ? document.getElementById(hash) : null;
      if (hash && hash !== 'bantuan' && (!item || !item.matches('[data-help-category], [data-help-guide], [data-help-entry]'))) return;

      target = hash === 'bantuan' ? null : item;
      input.value = '';
      toc.setAttribute('aria-expanded', 'false');
      render();
      if (userTriggered) {
        var entryId = target && target.matches('[data-help-entry]') ? target.id : null;
        gentleAlignIfNeeded(entryId);
      }
    }

    directory.hidden = true;
    results.classList.add('is-enhanced');
    form.hidden = false;
    input.addEventListener('input', render);
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      render();
      if (!searchResults.hidden) gentleAlignIfNeeded(null);
    });
    searchResults.querySelectorAll('[data-help-clear], [data-help-clear-empty]').forEach(function (clearBtn) {
      clearBtn.addEventListener('click', function () {
        input.value = '';
        render();
        input.focus();
      });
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

      if (!featuredArticles.length) {
        var homeEmptyMsg = (window.JELI_I18N && window.JELI_I18N[lang] && window.JELI_I18N[lang]['home.newsEmpty']) || 'Belum ada kabar terbaru saat ini.';
        wrap.innerHTML = '<div class="empty-state"><p>' + escapeHtml(homeEmptyMsg) + '</p></div>';
        return;
      }

      wrap.innerHTML = featuredArticles
        .map(function (art) {
          var title = lang === 'en' ? (art.homeTitleEn || art.titleEn) : (art.homeTitleId || art.titleId);
          var category = lang === 'id' && art.category === 'News' ? 'Berita' : art.category;
          var articleHref = art.path;
          var date = lang === 'en' ? art.dateEn : art.dateId;
          var excerpt = lang === 'en' ? art.excerptEn : art.excerptId;
          var badgeClass = art.category === 'News' ? 'green' : 'amber';
          return (
            '<article class="news-card">' +
            '<a href="' + articleHref + '" class="news-card-media">' +
            '<img src="' + escapeHtml(art.homeCover || art.image) + '" alt="' + escapeHtml(title) + '" loading="lazy" decoding="async" onerror="jeliImgFallback(this,\'' + escapeHtml(art.imageFallback) + '\')" />' +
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

  function renderCompactNewsCard(art, lang) {
    var title = lang === 'en' ? art.titleEn : art.titleId;
    var category = lang === 'id' && art.category === 'News' ? 'Berita' : art.category;
    var date = lang === 'en' ? art.dateEn : art.dateId;
    var badgeClass = art.category === 'News' ? 'green' : 'amber';
    var readLbl = lang === 'en' ? 'Read article →' : 'Baca artikel →';
    var href = art.path;

    return (
      '<article class="news-card">' +
      '<a href="' + href + '" class="news-card-media">' +
      '<img src="' + escapeHtml(art.homeCover || art.image) + '" alt="' + escapeHtml(title) + '" loading="lazy" decoding="async" onerror="jeliImgFallback(this,\'' + escapeHtml(art.imageFallback) + '\')" />' +
      '</a>' +
      '<div class="news-card-body">' +
      '<div class="news-meta-row"><span class="status-pill ' + badgeClass + '">' + escapeHtml(category) + '</span><span>' + escapeHtml(date) + '</span></div>' +
      '<h3><a href="' + href + '">' + escapeHtml(title) + '</a></h3>' +
      '<div class="news-card-footer">' +
      '<a href="' + href + '" class="article-read">' + readLbl + '</a>' +
      '</div></div></article>'
    );
  }

  /* Berita Page: 4-Column Compact Grid, Toolbar Filter, Search & Pagination */
  function initBeritaPage() {
    var grid = document.getElementById('news-grid');
    if (!grid || !Array.isArray(window.JELI_BERITA)) return;

    if (window.location.hash && window.location.hash.length > 1) {
      var legacyId = window.location.hash.slice(1);
      var legacyArticle = window.JELI_BERITA.find(function (article) { return article.id === legacyId; });
      if (legacyArticle) {
        window.location.replace(legacyArticle.path);
        return;
      }
    }

    var searchInput = document.getElementById('news-search-input');
    var searchClear = document.getElementById('news-search-clear');
    var filterButtons = document.querySelectorAll('[data-news-cat]');
    var paginationEl = document.getElementById('news-pagination');
    var resultCount = document.getElementById('news-result-count');
    var toolbar = document.getElementById('topik-berita');
    var currentCategory = 'all';
    var currentQuery = '';
    var pageSize = 8;
    var currentPage = 1;

    function syncClearBtn() {
      if (searchClear) searchClear.hidden = !(searchInput && searchInput.value.trim());
    }

    function renderPagination(totalItems, totalPages, lang) {
      if (!paginationEl) return;
      if (totalPages <= 1) {
        paginationEl.innerHTML = '';
        paginationEl.hidden = true;
        return;
      }
      paginationEl.hidden = false;
      var prevWord = lang === 'en' ? 'Previous' : 'Sebelumnya';
      var nextWord = lang === 'en' ? 'Next' : 'Berikutnya';
      var html = '<button type="button" class="news-page-btn news-page-nav" data-news-page="' + (currentPage - 1) + '" aria-label="' + prevWord + '"' + (currentPage <= 1 ? ' disabled' : '') + '><span aria-hidden="true">←</span><span class="news-page-label"> ' + prevWord + '</span></button>';
      for (var p = 1; p <= totalPages; p++) {
        var active = p === currentPage;
        html += '<button type="button" class="news-page-btn' + (active ? ' is-active' : '') + '" data-news-page="' + p + '"' + (active ? ' aria-current="page"' : '') + '>' + p + '</button>';
      }
      html += '<button type="button" class="news-page-btn news-page-nav" data-news-page="' + (currentPage + 1) + '" aria-label="' + nextWord + '"' + (currentPage >= totalPages ? ' disabled' : '') + '><span class="news-page-label">' + nextWord + ' </span><span aria-hidden="true">→</span></button>';
      paginationEl.innerHTML = html;

      paginationEl.querySelectorAll('[data-news-page]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var nextPage = Number(btn.getAttribute('data-news-page'));
          if (!nextPage || nextPage < 1 || nextPage > totalPages || nextPage === currentPage) return;
          currentPage = nextPage;
          renderGrid();
          if (toolbar) toolbar.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      });
    }

    function renderGrid() {
      var lang = safeGetLang();
      var q = currentQuery.trim().toLowerCase();
      syncClearBtn();
      var filtered = window.JELI_BERITA.filter(function (art) {
        var catMatch = currentCategory === 'all' || art.category === currentCategory;
        if (!catMatch) return false;
        if (!q) return true;
        var articleText = (window.JELI_BERITA_SEARCH || {})[art.path] || '';
        var hay = [art.titleId, art.titleEn, art.excerptId, art.excerptEn, articleText].join(' ').toLowerCase();
        return hay.indexOf(q) !== -1;
      });

      var totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
      if (currentPage > totalPages) currentPage = totalPages;
      var start = (currentPage - 1) * pageSize;
      var visible = filtered.slice(start, start + pageSize);

      if (resultCount) {
        if (!filtered.length) {
          resultCount.textContent = lang === 'en' ? '0 articles' : '0 artikel';
        } else {
          resultCount.textContent = lang === 'en'
            ? 'Showing ' + (start + 1) + '–' + (start + visible.length) + ' of ' + filtered.length + ' articles'
            : 'Menampilkan ' + (start + 1) + '–' + (start + visible.length) + ' dari ' + filtered.length + ' artikel';
        }
      }

      if (!filtered.length) {
        var dict = (window.JELI_I18N && window.JELI_I18N[lang]) || {};
        var emptyTitle = dict['news.emptyTitle'] || 'Artikel tidak ditemukan';
        var emptyHint = dict['news.emptyHint'] || dict['news.emptyText'] || 'Coba kata kunci lain atau ubah kategori artikel di atas.';
        var resetLbl = dict['news.resetFilter'] || 'Reset filter & pencarian';
        grid.innerHTML =
          '<div class="news-empty empty-state">' +
          '<span class="empty-state-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="M8.5 8.5 13.5 13.5M13.5 8.5l-5 5"/></svg></span>' +
          '<h3>' + escapeHtml(emptyTitle) + '</h3>' +
          '<p>' + escapeHtml(emptyHint) + '</p>' +
          '<div class="empty-state-actions"><button type="button" class="action outline compact" data-news-reset>' + escapeHtml(resetLbl) + '</button></div>' +
          '</div>';
        var resetBtn = grid.querySelector('[data-news-reset]');
        if (resetBtn) {
          resetBtn.addEventListener('click', function () {
            currentCategory = 'all';
            currentQuery = '';
            currentPage = 1;
            if (searchInput) searchInput.value = '';
            filterButtons.forEach(function (b) {
              var isAll = b.getAttribute('data-news-cat') === 'all';
              b.classList.toggle('active', isAll);
              b.setAttribute('aria-pressed', String(isAll));
            });
            renderGrid();
            if (searchInput) searchInput.focus();
          });
        }
        renderPagination(0, 0, lang);
        return;
      }

      grid.innerHTML = visible.map(function (art) {
        return renderCompactNewsCard(art, lang);
      }).join('');
      renderPagination(filtered.length, totalPages, lang);
    }

    filterButtons.forEach(function (btn) {
      var category = btn.getAttribute('data-news-cat');
      var count = btn.querySelector('[data-news-count]');
      if (count) {
        var total = category === 'all' ? window.JELI_BERITA.length : window.JELI_BERITA.filter(function (article) {
          return article.category === category;
        }).length;
        count.textContent = ' (' + total + ')';
      }
      btn.addEventListener('click', function () {
        currentCategory = category;
        currentPage = 1;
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
        currentPage = 1;
        renderGrid();
      });
    }
    if (searchClear) {
      searchClear.addEventListener('click', function () {
        if (searchInput) searchInput.value = '';
        currentQuery = '';
        currentPage = 1;
        renderGrid();
        if (searchInput) searchInput.focus();
      });
    }

    onLangHooks.push(renderGrid);
    renderGrid();
  }

  function initArticleLanguage() {
    var localizedContent = document.querySelectorAll('[data-article-lang]');
    if (!localizedContent.length) return;

    function update(lang) {
      localizedContent.forEach(function (element) {
        element.hidden = element.dataset.articleLang !== lang;
      });
    }

    onLangHooks.push(update);
    update(safeGetLang());
  }

  function initPageTransitions() {
    window.addEventListener('pageshow', function () {
      document.body.classList.remove('is-page-leaving');
    });

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var nativeCrossDoc = 'onpagereveal' in window && window.location.protocol !== 'file:';
    if (nativeCrossDoc) return;

    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var link = e.target.closest('a[href]');
      if (!link) return;
      if (link.hasAttribute('download')) return;
      var targetAttr = (link.getAttribute('target') || '').toLowerCase();
      if (targetAttr && targetAttr !== '_self') return;

      var rawHref = link.getAttribute('href');
      if (!rawHref || rawHref.charAt(0) === '#' || /^(mailto:|tel:|javascript:)/i.test(rawHref)) return;

      var dest;
      try { dest = new URL(link.href, window.location.href); } catch (err) { return; }
      if (dest.origin !== window.location.origin) return;
      if (dest.pathname === window.location.pathname && dest.search === window.location.search) return;

      e.preventDefault();
      document.body.classList.add('is-page-leaving');
      window.setTimeout(function () {
        window.location.href = dest.href;
      }, 150);
    });
  }

  function initAboutTimeline() {
    var root = document.querySelector('[data-about-timeline]');
    if (!root) return;

    var rail = root.querySelector('.about-tl-rail-wrap');
    var nodes = Array.from(root.querySelectorAll('[data-tl-index]'));
    var panels = Array.from(root.querySelectorAll('[data-tl-panel]'));
    var progress = root.querySelector('.about-tl-progress');
    var counter = root.querySelector('[data-tl-counter]');
    var prevBtn = root.querySelector('[data-tl-prev]');
    var nextBtn = root.querySelector('[data-tl-next]');
    var activeIndex = 0;

    var AUTO_DELAY = 5500;
    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var userInteracted = false;
    var isHovered = false;
    var isFocused = false;
    var isVisible = false;
    var autoTimer = null;

    function clearAutoTimer() {
      if (autoTimer) {
        window.clearTimeout(autoTimer);
        autoTimer = null;
      }
      root.classList.remove('is-autoplaying');
    }

    function scheduleAuto() {
      clearAutoTimer();
      if (reducedMotion || userInteracted || isHovered || isFocused || !isVisible || document.hidden || nodes.length < 2) {
        return;
      }
      // Restart CSS progress bar animation cleanly on every step
      root.classList.remove('is-autoplaying');
      void root.offsetWidth;
      root.classList.add('is-autoplaying');
      autoTimer = window.setTimeout(function () {
        var nextIndex = (activeIndex + 1) % nodes.length;
        select(nextIndex, false, false);
        scheduleAuto();
      }, AUTO_DELAY);
    }

    function stopAutoPermanently() {
      userInteracted = true;
      clearAutoTimer();
    }

    function select(index, focusTab, isManual) {
      if (index < 0 || index >= nodes.length) return;
      if (isManual) stopAutoPermanently();
      activeIndex = index;
      nodes.forEach(function (node, i) {
        var active = i === activeIndex;
        node.classList.toggle('is-active', active);
        node.classList.toggle('is-past', i < activeIndex);
        node.setAttribute('aria-selected', String(active));
        node.tabIndex = active ? 0 : -1;
      });
      panels.forEach(function (panel, i) {
        var active = i === activeIndex;
        panel.hidden = !active;
        panel.classList.toggle('is-active', active);
      });
      if (progress && nodes.length > 1) {
        progress.style.setProperty('--tl-progress', String(activeIndex / (nodes.length - 1)));
      }
      if (counter) {
        counter.textContent = String(activeIndex + 1).padStart(2, '0') + ' / ' + String(nodes.length).padStart(2, '0');
      }
      if (prevBtn) prevBtn.disabled = activeIndex <= 0;
      if (nextBtn) nextBtn.disabled = activeIndex >= nodes.length - 1;
      if (rail && rail.scrollWidth > rail.clientWidth + 2 && nodes[activeIndex]) {
        var activeNode = nodes[activeIndex];
        var leftTarget = Math.max(0, activeNode.offsetLeft - (rail.clientWidth - activeNode.offsetWidth) / 2);
        rail.scrollTo({ left: leftTarget, behavior: reducedMotion ? 'auto' : 'smooth' });
      }
      if (focusTab && nodes[activeIndex]) {
        nodes[activeIndex].focus({ preventScroll: true });
      }
    }

    nodes.forEach(function (node, i) {
      node.addEventListener('click', function () { select(i, false, true); });
      node.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); select(Math.min(nodes.length - 1, activeIndex + 1), true, true); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); select(Math.max(0, activeIndex - 1), true, true); }
        else if (e.key === 'Home') { e.preventDefault(); select(0, true, true); }
        else if (e.key === 'End') { e.preventDefault(); select(nodes.length - 1, true, true); }
      });
    });
    if (prevBtn) prevBtn.addEventListener('click', function () { select(activeIndex - 1, false, true); });
    if (nextBtn) nextBtn.addEventListener('click', function () { select(activeIndex + 1, false, true); });

    root.addEventListener('mouseenter', function () {
      isHovered = true;
      clearAutoTimer();
    });
    root.addEventListener('mouseleave', function () {
      isHovered = false;
      scheduleAuto();
    });
    root.addEventListener('focusin', function () {
      isFocused = true;
      clearAutoTimer();
    });
    root.addEventListener('focusout', function (e) {
      if (!root.contains(e.relatedTarget)) {
        isFocused = false;
        scheduleAuto();
      }
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) clearAutoTimer();
      else scheduleAuto();
    });

    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          isVisible = entry.isIntersecting;
          if (isVisible) scheduleAuto();
          else clearAutoTimer();
        });
      }, { threshold: 0.2 });
      observer.observe(root);
    } else {
      isVisible = true;
    }

    select(0, false, false);
    if (isVisible) scheduleAuto();
  }

  function initAboutHeroCounters() {
    var items = Array.from(document.querySelectorAll('[data-about-counter]'));
    if (!items.length) return;

    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var hasAnimated = false;

    function formatValue(el, num) {
      var lang = safeGetLang();
      var locale = lang === 'en' ? 'en-US' : 'id-ID';
      var suffix = lang === 'en'
        ? (el.getAttribute('data-counter-suffix-en') || el.getAttribute('data-counter-suffix') || '')
        : (el.getAttribute('data-counter-suffix-id') || el.getAttribute('data-counter-suffix') || '');
      return new Intl.NumberFormat(locale).format(num) + suffix;
    }

    function renderFinal() {
      items.forEach(function (el) {
        var target = parseInt(el.getAttribute('data-about-counter'), 10) || 0;
        el.textContent = formatValue(el, target);
      });
    }

    function runAnimation() {
      if (hasAnimated) return;
      hasAnimated = true;
      if (reducedMotion) {
        renderFinal();
        return;
      }
      var duration = 1150;
      var start = performance.now();
      function frame(now) {
        var progress = Math.min(1, (now - start) / duration);
        var eased = 1 - Math.pow(1 - progress, 3);
        items.forEach(function (el) {
          var target = parseInt(el.getAttribute('data-about-counter'), 10) || 0;
          var current = progress < 1 ? Math.max(1, Math.round(target * eased)) : target;
          el.textContent = formatValue(el, current);
        });
        if (progress < 1) requestAnimationFrame(frame);
        else renderFinal();
      }
      requestAnimationFrame(frame);
    }

    onLangHooks.push(renderFinal);
    if ('IntersectionObserver' in window) {
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            obs.disconnect();
            runAnimation();
          }
        });
      }, { threshold: 0.15 });
      obs.observe(items[0].closest('.about-stats') || items[0]);
    } else {
      runAnimation();
    }
  }

  function initScrollReveal() {
    if (document.body.dataset.page !== 'index') return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!('IntersectionObserver' in window)) return;

    var targets = Array.from(document.querySelectorAll('.ecosystem-product, .ecosystem-school-panel, .ecosystem-role-card'));
    if (!targets.length) return;

    document.documentElement.classList.add('has-scroll-reveal');
    var vh = window.innerHeight || document.documentElement.clientHeight || 900;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });

    targets.forEach(function (el) {
      el.setAttribute('data-reveal', '');
      var rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.92) {
        el.classList.add('is-revealed');
      } else {
        observer.observe(el);
      }
    });

    function revealAnchorTarget() {
      var hash = window.location.hash;
      if (!hash || hash.length < 2) return;
      var targetEl = document.getElementById(hash.slice(1));
      if (targetEl && targetEl.hasAttribute('data-reveal')) {
        targetEl.classList.add('is-revealed');
        observer.unobserve(targetEl);
      }
    }
    window.addEventListener('hashchange', revealAnchorTarget);
    revealAnchorTarget();
  }

  document.addEventListener('DOMContentLoaded', function () {
    initPageTransitions();
    initNavigation();
    initPartnerMarquee();
    initViewportMotion();
    initScrollReveal();
    initTabGroups();
    initImpactSequence();
    initTestimonials();
    initAboutHeroCounters();
    initAboutTimeline();
    initWhiteboard();
    initInteraktivaInteractive();
    initJelajahSoalDialogs();
    initDemoModal();
    initHelpPage();
    initHomeNewsStrip();
    initBeritaPage();
    initArticleLanguage();
    initLanguageSwitcher();
  });
})();
