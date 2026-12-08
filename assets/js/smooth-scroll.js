(function () {
  'use strict';

  if (typeof window.Lenis !== 'function') return;

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var scroller;

  function updateScrollMotion() {
    if (reducedMotion.matches) {
      if (scroller) scroller.destroy();
      scroller = null;
      return;
    }

    scroller = new window.Lenis({
      autoRaf: true,
      lerp: 0.14,
      allowNestedScroll: true,
      prevent: function (element) {
        return element.matches('.overlay, .product-menu-panel, .navigation.is-open, input, select, textarea');
      },
      virtualScroll: function (gesture) {
        if (gesture.event.type !== 'wheel') return true;
        return !gesture.event.defaultPrevented &&
          !gesture.event.shiftKey &&
          Math.abs(gesture.deltaY) > Math.abs(gesture.deltaX) &&
          document.body.style.overflow !== 'hidden';
      }
    });
  }

  function stopScrollAnimation() {
    if (scroller && scroller.isSmooth) scroller.reset();
  }

  // Release wheel inertia before native navigation, focus, or scrollbar movement.
  ['pointerdown', 'keydown', 'click', 'popstate'].forEach(function (eventType) {
    window.addEventListener(eventType, stopScrollAnimation, true);
  });

  updateScrollMotion();
  reducedMotion.addEventListener('change', updateScrollMotion);
})();
