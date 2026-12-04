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

    trigger.addEventListener('click', function () {
      setMenu(!navigation.classList.contains('is-open'));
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

  function initHeroVideo() {
    var video = document.querySelector('[data-hero-video]');
    if (!video || !video.canPlayType('video/webm')) return;

    var hero = video.closest('.landing-hero');
    var playbackAllowed = window.matchMedia('(min-width: 1000px) and (prefers-reduced-motion: no-preference)');
    var heroVisible = !('IntersectionObserver' in window);

    function syncPlayback() {
      if (!playbackAllowed.matches) {
        video.pause();
        hero.classList.remove('is-video-ready');
        if (video.hasAttribute('src')) {
          video.removeAttribute('src');
          video.load();
        }
        return;
      }

      if (!heroVisible || document.hidden) {
        video.pause();
        return;
      }

      if (!video.hasAttribute('src')) video.src = video.dataset.heroVideo;
      if (video.paused) {
        video.play().catch(function () { /* Keep the poster if autoplay is unavailable. */ });
      }
    }

    video.addEventListener('playing', function () {
      if (!playbackAllowed.matches) return;
      hero.classList.add('is-video-ready');
    });
    video.addEventListener('error', function () {
      hero.classList.remove('is-video-ready');
    });
    playbackAllowed.addEventListener('change', syncPlayback);
    document.addEventListener('visibilitychange', syncPlayback);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        heroVisible = entries[0].intersectionRatio > .1;
        syncPlayback();
      }, { threshold: .1 }).observe(hero);
    }
    syncPlayback();
  }

  function initProductTiles() {
    document.querySelectorAll('.product-tile-link').forEach(function (tile) {
      tile.addEventListener('pointerenter', function (event) {
        if (event.pointerType === 'touch') return;
        var bounds = tile.getBoundingClientRect();
        var distances = [
          ['left', event.clientX - bounds.left],
          ['right', bounds.right - event.clientX],
          ['top', event.clientY - bounds.top],
          ['bottom', bounds.bottom - event.clientY]
        ];
        var edge = distances.reduce(function (nearest, side) {
          return side[1] < nearest[1] ? side : nearest;
        });
        tile.dataset.waveFrom = edge[0];
        tile.classList.add('is-wave-hovered');
      });

      tile.addEventListener('pointerleave', function () {
        tile.classList.remove('is-wave-hovered');
      });
    });
  }

  function initProductShowcase() {
    var layout = document.querySelector('[data-showcase]');
    if (!layout) return;

    var steps = Array.from(layout.querySelectorAll('[data-showcase-step]'));
    var links = Array.from(layout.closest('.school-needs').querySelectorAll('.showcase-link'));
    var pin = layout.querySelector('.showcase-pin');
    var track = pin.querySelector('.showcase-track');
    var desktop = window.matchMedia('(min-width: 960px) and (min-height: 600px)');
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var scheduledFrame = 0;
    var currentIndex = -1;
    var renderedPosition = null;
    var lastFrameTime = 0;

    function update(frameTime) {
      scheduledFrame = 0;
      if (!desktop.matches) return;

      var readingLine = parseFloat(getComputedStyle(pin).top) + pin.offsetHeight / 2;
      var centers = steps.map(function (step) {
        var box = step.getBoundingClientRect();
        return box.top + box.height / 2;
      });
      var after = centers.findIndex(function (center) { return center > readingLine; });
      var position = after === -1 ? steps.length - 1 : 0;
      if (after > 0) {
        var fraction = (readingLine - centers[after - 1]) / (centers[after] - centers[after - 1]);
        var blend = Math.max(0, Math.min(1, (fraction - .15) / .70));
        position = after - 1 + blend * blend * (3 - 2 * blend);
      }

      var elapsed = Math.min(frameTime - lastFrameTime, 24);
      lastFrameTime = frameTime;
      if (reducedMotion.matches) {
        renderedPosition = Math.round(position);
      } else if (renderedPosition === null || Math.abs(position - renderedPosition) < .001) {
        renderedPosition = position;
      } else {
        // Smooth uneven scroll events without introducing a fixed transition lag.
        renderedPosition += (position - renderedPosition) * (1 - Math.exp(-elapsed / 44));
        requestUpdate();
      }

      var index = Math.round(renderedPosition);
      track.style.setProperty('--showcase-shift', (-100 * renderedPosition).toFixed(2) + '%');
      pin.style.setProperty('--showcase-drift', reducedMotion.matches ? '0px' : (-9 * renderedPosition).toFixed(2) + 'px');
      if (index !== currentIndex) {
        links.forEach(function (link, i) {
          if (i === index) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        });
        currentIndex = index;
      }
    }

    function requestUpdate() {
      if (desktop.matches && !scheduledFrame) scheduledFrame = window.requestAnimationFrame(update);
    }

    function syncMode() {
      if (desktop.matches && !track.children.length) {
        steps.forEach(function (step) {
          var slide = document.createElement('div');
          slide.className = 'showcase-slide';
          var graphic = step.querySelector('.needs-stage').cloneNode(true);
          graphic.querySelectorAll('img').forEach(function (img) { img.loading = 'eager'; });
          slide.appendChild(graphic);
          track.appendChild(slide);
        });
      }
      layout.classList.toggle('is-sticky', desktop.matches);
      if (!desktop.matches) {
        links.forEach(function (link) { link.removeAttribute('aria-current'); });
        currentIndex = -1;
        renderedPosition = null;
      }
      requestUpdate();
    }

    desktop.addEventListener('change', syncMode);
    reducedMotion.addEventListener('change', requestUpdate);
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    onLangHooks.push(requestUpdate);
    syncMode();
  }

  function initImpactSequence() {
    var map = document.querySelector('[data-impact-map]');
    if (!map || !('IntersectionObserver' in window)) return;

    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotion.matches) return;

    var values = map.parentElement.querySelectorAll('.impact-value');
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
    mapObserver.observe(map.nextElementSibling);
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
      var rect = canvas.getBoundingClientRect();
      var w = rect.width || canvas.parentElement.getBoundingClientRect().width;
      var h = 185;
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
      var rect = canvas.parentElement.getBoundingClientRect();
      var width = Math.max(Math.round(rect.width), 300);
      if (width === lastWidth) return;
      lastWidth = width;
      var ratio = window.devicePixelRatio || 1;
      canvas.width = width * ratio;
      canvas.height = 185 * ratio;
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
      var x = point.clientX - rect.left;
      var y = point.clientY - rect.top;
      return {
        x: x,
        y: y,
        nx: rect.width ? x / rect.width : 0,
        ny: rect.height ? y / rect.height : 0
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

  function initInteraktivaInteractive() {
    var root = document.getElementById('interaktiva-multimedia');
    if (!root) return;

    function t(key, fallback) {
      var lang = safeGetLang();
      var dict = (window.JELI_I18N && window.JELI_I18N[lang]) || {};
      return dict[key] || fallback;
    }

    /* m1: Video preview play/pause */
    var videoBtn = document.getElementById('pid-video-toggle');
    var progressBar = document.getElementById('pid-video-progress-bar');
    var videoTime = document.getElementById('pid-video-time');
    var videoPlaying = false;
    var videoPct = 32;
    var videoTimer = null;

    function renderVideoState() {
      if (!videoBtn) return;
      videoBtn.setAttribute('aria-pressed', String(videoPlaying));
      var span = videoBtn.querySelector('span');
      if (span) {
        span.textContent = videoPlaying
          ? t('interaktiva.videoPause', 'Jeda pratinjau')
          : t('interaktiva.videoPlay', 'Putar pratinjau');
      }
      if (progressBar) progressBar.style.width = videoPct + '%';
      if (videoTime) {
        var totalSec = 225;
        var cur = Math.round((videoPct / 100) * totalSec);
        var mins = String(Math.floor(cur / 60)).padStart(2, '0');
        var secs = String(cur % 60).padStart(2, '0');
        videoTime.textContent = mins + ':' + secs + ' / 03:45';
      }
    }

    if (videoBtn) {
      videoBtn.addEventListener('click', function () {
        videoPlaying = !videoPlaying;
        if (videoPlaying) {
          videoTimer = window.setInterval(function () {
            videoPct = videoPct >= 100 ? 0 : videoPct + 4;
            renderVideoState();
          }, 500);
        } else if (videoTimer) {
          window.clearInterval(videoTimer);
          videoTimer = null;
        }
        renderVideoState();
      });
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
      renderVideoState();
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
            b.classList.toggle('active', b === btn);
          b.setAttribute('aria-pressed', String(b.classList.contains('active')));
          });
          books.forEach(function (book) {
            var show = cat === 'all' || book.getAttribute('data-book-cat') === cat;
            book.hidden = !show;
          });
        });
      });
    }

    var brandRoot = document.getElementById('jbaca-branding-preview');
    if (brandRoot) {
      var presets = {
        sman1: {
          crest: 'S1',
          name: 'SMA Negeri 1 Merdeka',
          url: 'sman1merdeka.jelajahbaca.com',
          bg: 'var(--color-forest)',
          idSub: 'Perpustakaan Digital Resmi · Akreditasi A',
          enSub: 'Official Digital Library · Accredited School'
        },
        sdit: {
          crest: 'SD',
          name: 'SDIT Harapan Bangsa',
          url: 'sditharapan.jelajahbaca.com',
          bg: 'color-mix(in srgb, var(--color-jeli-cadet-blue) 42%, var(--color-jeli-silver-900))',
          idSub: 'Portal Literasi Siswa & Karya Guru',
          enSub: 'Student Literacy & Teacher Works Portal'
        },
        smk: {
          crest: 'TN',
          name: 'SMK Teknologi Nusantara',
          url: 'smknusantara.jelajahbaca.com',
          bg: 'color-mix(in srgb, var(--color-jeli-orange) 23%, var(--color-jeli-black))',
          idSub: 'Pusat Referensi Vokasi & Modul Industri',
          enSub: 'Vocational Reference & Industry Modules'
        }
      };

      var activeSchool = 'sman1';
      function renderSchool() {
        var lang = safeGetLang();
        var s = presets[activeSchool];
        var banner = document.getElementById('portal-banner-el');
        var crest = document.getElementById('portal-crest-el');
        var title = document.getElementById('portal-school-name');
        var sub = document.getElementById('portal-school-sub');
        var url = document.getElementById('portal-school-url');

        if (banner) banner.style.background = s.bg;
        if (crest) crest.textContent = s.crest;
        if (title) title.textContent = s.name;
        if (sub) sub.textContent = lang === 'en' ? s.enSub : s.idSub;
        if (url) url.textContent = s.url;
      }

      brandRoot.querySelectorAll('[data-school-preset]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeSchool = btn.getAttribute('data-school-preset');
          brandRoot.querySelectorAll('[data-school-preset]').forEach(function (b) {
            b.classList.toggle('active', b === btn);
          b.setAttribute('aria-pressed', String(b.classList.contains('active')));
          });
          renderSchool();
        });
      });

      onLangHooks.push(renderSchool);
      renderSchool();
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
      if (!feedbackEl) return;
      var lang = safeGetLang();
      var dict = (window.JELI_I18N && window.JELI_I18N[lang]) || {};
      if (!selectedOpt) {
        feedbackEl.textContent = dict['tka.cbtHint'] || 'Pilih salah satu opsi A–D di atas untuk mengecek jawaban Anda.';
        return;
      }
      feedbackEl.textContent = selectedOpt === 'B'
        ? (dict['tka.cbtCorrect'] || 'Benar! Keliling taman 60 m dibagi jarak lampu 6 m menghasilkan 10 buah lampu.')
        : (dict['tka.cbtWrong'] || 'Belum tepat. Hitung dulu keliling taman 2 × (18 + 12), lalu bagi jarak antar lampu.');
    }

    optBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectedOpt = btn.getAttribute('data-tka-opt');
        optBtns.forEach(function (b) {
          var val = b.getAttribute('data-tka-opt');
          b.classList.toggle('is-correct', val === 'B' && selectedOpt === 'B');
          b.classList.toggle('is-wrong', val === selectedOpt && val !== 'B');
        });
        renderFeedback();
      });
    });

    root.querySelectorAll('[data-tka-goto]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = btn.getAttribute('data-tka-goto');
        var tab = root.querySelector('[data-tab-target="' + target + '"]');
        if (tab) tab.click();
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

    var focus = dialogFocus(modal, '[data-close-demo]');

    function openModal(presetProduct, trigger) {
      productSelect.value = presetProduct || 'ecosystem';
      if (productSelect.selectedIndex < 0) productSelect.value = 'ecosystem';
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
        openModal(btn.getAttribute('data-open-demo'), btn);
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
        var english = safeGetLang() === 'en';
        var name = document.getElementById('demo-name').value.trim();
        var school = document.getElementById('demo-school').value.trim();
        var product = productSelect.selectedOptions[0].text;
        var msg = [
          english
            ? 'Hello Jelajah Ilmu team, I’d like to arrange a school demo.'
            : 'Halo Tim Jelajah Ilmu, saya ingin menjadwalkan demo sekolah.',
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

  /* Homepage: Latest 3 Ecosystem News Cards */
  function initHomeNewsStrip() {
    var wrap = document.getElementById('home-latest-news');
    if (!wrap || !Array.isArray(window.JELI_BERITA)) return;

    var archiveLink = document.getElementById('home-news-archive');

    function renderHomeNews() {
      var lang = safeGetLang();
      var featuredArticles = window.JELI_BERITA.slice(0, 3);
      var articleCount = window.JELI_BERITA.length;
      if (archiveLink) archiveLink.textContent = lang === 'en' ? 'Browse all ' + articleCount + ' articles' : 'Lihat seluruh ' + articleCount + ' berita';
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
    initHeroVideo();
    initProductTiles();
    initTabGroups();
    initProductShowcase();
    initImpactSequence();
    initTestimonials();
    initWhiteboard();
    initInteraktivaInteractive();
    initQuizSimulator();
    initJelajahSoalInteractive();
    initJelajahBacaWidgets();
    initTkaInteractive();
    initDemoModal();
    initHomeNewsStrip();
    initBeritaPage();
    initLanguageSwitcher();
  });
})();
