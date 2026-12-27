/* ==========================================================================
   VERNON — Homepage Controller
   File: js/pages/home.js
   Loads on: index.html only
   Reads:    window.PRODUCTS, window.Store.renderProductCard
   Provides: Trending Now card grid and scroll-in section reveals
   ========================================================================== */
(function () {
  'use strict';

  /* --- 1. Render Trending Now Product Grid --- */

  function renderTrendingProducts() {
    const gridEl = document.getElementById('trending-grid');
    if (!gridEl || !window.PRODUCTS || !window.Store) return;

    const FEATURED_IDS = [
      'uni-sh-01',    // UNIQLO Oxford Oversized Shirt
      'cos-tshi-01',  // COS Heavyweight Crewneck Tee
      'sei-wat-02',   // Seiko Automatic Field Mechanical Watch
      'bel-bac-01',   // Bellroy 22L Commuter Workpack
    ];

    const trending = FEATURED_IDS
      .map(function (id) {
        return window.PRODUCTS.find(function (item) {
          return item.id === id;
        });
      })
      .filter(Boolean);

    gridEl.innerHTML = trending
      .map(function (item) {
        return window.Store.renderProductCard(item, { showQuickAdd: true });
      })
      .join('');
  }

  /* --- 2. Scroll-In Section Reveals (IntersectionObserver) --- */

  function initScrollReveals() {
    const sections = document.querySelectorAll('.reveal-on-scroll');
    if (!sections.length) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !('IntersectionObserver' in window)) {
      sections.forEach(function (el) {
        el.classList.add('is-visible');
      });
      return;
    }

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );

    sections.forEach(function (el) {
      observer.observe(el);
    });
  }

  renderTrendingProducts();
  initScrollReveals();
})();
